<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { QURAN_VIEWS, showsArabic } from '@/data/hatimReader'
import { rangesOfPage, versesOfPage, juzOfPage, surahOfPage, clampPage, diyanetPage, PAGE_COUNT } from '@/utils/mushaf'
import { fetchRange, eastern } from '@/utils/kuran'
import { authorById } from '@/data/kuranMeta'
import { mealFontById } from '@/data/mealFonts'
import { scriptById, pageTajweed } from '@/utils/qpc'
import MushafSheet from '@/components/quran/MushafSheet.vue'
import { createDoubleTap } from '@/utils/doubleTap'
import GestureHint from '@/components/ui/GestureHint.vue'
import { centerInScroller } from '@/utils/scrollCenter'
import { playing as reciting } from '@/stores/recitation'
import VerseActions from '@/components/quran/VerseActions.vue'
import SurahHeader from '@/components/quran/SurahHeader.vue'

/**
 * Mushaf sayfası — okuma görünümü.
 *
 * Sayfa BASILI numarasıyla gezilir (1–604). İki görünüm var ve ikisi de
 * aynı sayfa biriminde çalışır, tepedeki tek dokunuşla değişir:
 *
 *  - **Mushaf**: basılı sayfanın satır satır kendisi (15 satır, sayfaya
 *    ait font). Hat seçilebilir; tecvitli hat da burada.
 *  - **Esnek**: ayetler akar, yazı boyu ayarlanır. Küçük ekranda ve
 *    meal eşliğinde okumak için.
 *
 * Hatim işaretlemesi, gezinme ve adres çubuğu iki görünümde de aynıdır:
 * değişen şey yalnızca sayfanın nasıl dizildiği.
 */
const props = defineProps({
  page: { type: Number, required: true },
  reader: { type: Object, required: true },
  /** Hatim okuyucusundayken o hatmin adı; serbest okumada null. */
  hatimName: { type: String, default: '' },
  /** Hatim okuyucusunda bu sayfa okundu mu. */
  read: { type: Boolean, default: false },
  /** Gitme kutusundan gelen ayet: `{ surah, verse }` — vurgulanır. */
  focusVerse: { type: Object, default: null },
  /** Tam ekran okuma açık mı. */
  immersive: { type: Boolean, default: false },
  /** Dinleme şeridi açık mı — düğme basılı görünsün. */
  listening: { type: Boolean, default: false },
  /**
   * Açık bir "şuraya git" isteği sayacı.
   *
   * Oto kaydırma yalnızca ses ÇALARKEN çalışıyor (elle okurken sayfanın
   * kendiliğinden kayması okuyanı yerinden eder). Ama üstten bir sure
   * seçmek açık bir istektir: sayfa değişiyordu ve sure sayfanın
   * ortasında başlıyorsa ekran onun başında değil sayfanın başında
   * kalıyordu. Çağıran her hedefte bu sayıyı artırır, burada bir kerelik
   * kaydırma yapılır.
   */
  jump: { type: Number, default: 0 },
})
const emit = defineEmits(['update:page', 'toggle-read', 'info', 'settings', 'listen', 'ayah', 'update:immersive', 'pick', 'edit-hatim', 'update:reader'])

const state = ref({ loading: false, error: '', groups: [] })
/** Ayet anahtarına göre tecvitli metin; boşsa düz metin basılır. */
const tajweed = ref({})

let tajweedRequest = 0
async function loadTajweed(page) {
  const request = ++tajweedRequest
  if (mushaf.value || !showArabic.value || !props.reader.quranTajweed) { tajweed.value = {}; return }
  try {
    const map = await pageTajweed(page)
    if (request === tajweedRequest) tajweed.value = map
  } catch {
    // Tecvit gelmezse metin düz basılır; okumayı engellemeye değmez.
    if (request === tajweedRequest) tajweed.value = {}
  }
}

const juz = computed(() => juzOfPage(props.page))
const surah = computed(() => surahOfPage(props.page))
// Türk mushafında numara bir eksiktir (tezhipli açılış sayfası
// numarasızdır); elindeki nüshayla karşılaştırabilmek için yan yana
// yazılıyor. Son sayfalarda eşleme ölçülmediği için boş geçiliyor.
const diyanet = computed(() => diyanetPage(props.page))
/**
 * Seçili mealler — ÇOKLU.
 *
 * Birincisi (listedeki ilk) dizimi belirler: satırların nerede
 * başlayıp bittiği onun gruplamasından çıkar (bkz. `rowsOf`). Boş
 * liste "meal kapalı" demektir.
 */
const meals = computed(() =>
  props.reader.quranMeals.map((id) => authorById(id)).filter(Boolean))
const hasMeal = computed(() => meals.value.length > 0)
const showArabic = computed(() => showsArabic(props.reader))
const mealFamily = computed(() => mealFontById(props.reader.quranMealFont).family)

/**
 * Oto kaydırma: okunan ayeti ekranın ortasında tut.
 *
 * YALNIZCA ses çalarken: elle okurken sayfanın kendiliğinden kayması
 * okuyanı yerinden ediyor. Ayet ayet görünümünde grup bloğu, esnekte
 * ayetin kendisi, mushafta o ayetin ilk kelimesi hedeftir — üçü de
 * `data-v` taşıyor, bu yüzden tek arama yetiyor.
 *
 * Bekleme (`nextTick`) gerekiyor: sayfa kıraatle birlikte çevrildiğinde
 * vurgu yeni sayfa çizilmeden önce yazılıyor ve eleman henüz yok.
 */
const root = ref(null)

/**
 * Hedefi ekranın ortasına getir.
 *
 * Eleman hemen var olmayabiliyor: sayfa kıraatle çevrildiğinde vurgu
 * yeni sayfa çizilmeden yazılıyor, mushaf görünümünde ayrıca dizim ve
 * font bekleniyor. Bu yüzden bir kaç tur denenir ve hedef değişirse
 * bırakılır (iki kaydırma birbiriyle yarışmasın).
 *
 * Surenin BAŞI hedefse önce künye bloğu aranır (`data-sh`): ayetin ilk
 * kelimesi ortalandığında başlık ekranın üstünde kalıyor ve "sureye
 * gittim" hissi vermiyordu.
 */
async function centerFocus(tries = 16) {
  const f = props.focusVerse
  if (!f) return
  const key = `${f.surah}:${f.verse}`
  for (let i = 0; i < tries; i++) {
    await nextTick()
    if (props.focusVerse && `${props.focusVerse.surah}:${props.focusVerse.verse}` !== key) return
    const el = (f.verse === 1 && root.value?.querySelector(`[data-sh="${f.surah}"]`))
      || root.value?.querySelector(`[data-v="${key}"]`)
      || root.value?.querySelector('.meal-row.focus, .vb.focus')
    if (el) { centerInScroller(el); return }
    await new Promise((r) => setTimeout(r, 120))
  }
}

watch(() => props.focusVerse, (f) => {
  if (!f || !props.reader.quranAutoScroll || !reciting.value) return
  centerFocus(3)
})

// Açık istek (sure/ayet seçimi): çalma şartı yok, bekleme payı uzun —
// mushafta dizim ve font gelene kadar hedef DOM'da olmuyor.
watch(() => props.jump, () => centerFocus())

// Sayfa dışarıdan bir ayetle açıldıysa (adres çubuğu ya da mini
// oynatıcıdan "okunan yere dön") oraya kaydırılır.
onMounted(() => { if (props.focusVerse) centerFocus() })

/**
 * Üst şerit: aşağı kaydırınca bantlar (görünüm, arama ve düğmeler)
 * saklanır, yukarı kaydırınca geri gelir; sure adı satırı tepede kalır.
 *
 * Bantlar yükseklik değiştirerek değil `transform` ile gider: yapışkan bir
 * kutunun boyu değişseydi metin zıplar, zıplama da yeni bir kaydırma
 * sayılıp şeridi titretirdi. Eşik 12px: parmağın titremesi yön sayılmasın.
 */
const head = ref(null)
const bands = ref(null)
const stuck = ref(false)
const tucked = ref(false)
const heights = ref({ head: 0, bands: 0 })
let scroller = null
let turn = 0 // son yön değişiminin uç noktası
let tall = 0
let sizes = null

function onScroll() {
  const max = scroller.scrollHeight - scroller.clientHeight
  const y = Math.max(0, Math.min(scroller.scrollTop, max)) // iOS esnemesi yön sayılmaz
  stuck.value = head.value.getBoundingClientRect().top - scroller.getBoundingClientRect().top <= 1 && y > 0
  // İçerik boyu değiştiyse (dinleme şeridi, yeni sayfa) kaymayı tarayıcı
  // yapmıştır: yön sayılmaz.
  if (scroller.scrollHeight !== tall) { tall = scroller.scrollHeight; turn = y }
  if (!stuck.value || bands.value.contains(document.activeElement?.closest('input'))) {
    tucked.value = false
    turn = y
  } else if (tucked.value) {
    turn = Math.max(turn, y)
    if (turn - y > 12) { tucked.value = false; turn = y }
  } else {
    turn = Math.min(turn, y)
    if (y - turn > 12) { tucked.value = true; turn = y }
  }
}

onMounted(() => {
  scroller = root.value.closest('.app-content')
  scroller?.addEventListener('scroll', onScroll, { passive: true })
  sizes = new ResizeObserver(() => {
    heights.value = { head: head.value.offsetHeight, bands: bands.value.offsetHeight }
  })
  sizes.observe(head.value)
  sizes.observe(bands.value)
})
onUnmounted(() => {
  scroller?.removeEventListener('scroll', onScroll)
  sizes?.disconnect()
})

const tap = createDoubleTap()
// İki kez dokunmak kıraati o ayetten başlatıyor ve bunu söyleyen hiçbir
// iz yok. İlk gelen kullanıcıya hareket gösteriliyor; bir kez yaptıysa
// öğrenmiştir, ipucu kapanır.
const ayahHint = ref(null)
const onVerseTap = (surah, verse) =>
  tap(`${surah}:${verse}`, () => {
    ayahHint.value?.dismiss()
    emit('ayah', { surah, verse })
  })

/**
 * Üç görünüm var ve üçü de aynı sayfa biriminde çalışır:
 *
 *  - `mushaf` — basılı sayfanın satır satır kendisi
 *  - `esnek`  — ayetler akar, meal altta ayrı bir liste
 *  - `ayet`   — ayet, hemen altında meali; sonra sonraki ayet
 *
 * Üçüncüsü akan metinde "bu cümlenin karşılığı hangisiydi" sorusunu
 * ortadan kaldırıyor: karşılaştırarak okuyan için ayrı listeye bakmak
 * sürekli göz kaydırmak demekti.
 *
 * Bilinmeyen bir değer mushafa düşer (kayıtta eski bir ad durabilir).
 */
/**
 * Görünümler ve işaretleri.
 *
 * İkonlar metni TARİF ediyor, bir nesneyi değil: mushaf = dolu
 * satırlardan oluşan bir sayfa, esnek = akan paragraf, ayet ayet =
 * blok + altında karşılığı. Üç ad yan yana ("Mushaf Esnek Ayet ayet")
 * bir şerit metni gibi okunuyordu; şekil hangi dizim olduğunu addan
 * önce söylüyor.
 */
const VIEW_ICONS = {
  // Basılı SAYFA: çerçeve + içinde satırlar. Sekmedeki açık kitap
  // burada tekrarlanmıyor — o "serbest okuma", bu "sayfa dizimi".
  mushaf: 'M5 2.5h14v19H5zM7.2 6h9.6v1.6H7.2zm0 3.6h9.6v1.6H7.2zm0 3.6h9.6v1.6H7.2zm0 3.6h9.6v1.6H7.2z',
  // Esneklik: aynı metin geniş ekranda da dar ekranda da. Ekran +
  // telefon, yani "duyarlı" işaretinin bilinen hâli.
  esnek: 'M2 5h11v9H2zM3.6 6.6h7.8v5.8H3.6zM5.3 15.3h4.5v1.5H5.3zM14.8 7.8h6.2v11.4h-6.2zM16.4 9.9h3v7.2h-3z',
  // Ayet ayet: alt alta iki BLOK — her blok bir ayet ve karşılığı.
  // Üç ince çubuk denendi ve bırakıldı: küçük boyda hem bir menü
  // işaretine hem de yanındaki satırlı sayfaya benziyordu. İki kalın
  // blok "burada parçalar var" diyor.
  ayet: 'M3.5 3.8h17v7h-17zM3.5 13.2h17v7h-17z',
}

const view = computed(() =>
  (QURAN_VIEWS.some(({ id }) => id === props.reader.quranView) ? props.reader.quranView : 'mushaf'))
const mushaf = computed(() => view.value === 'mushaf')
const flowing = computed(() => view.value === 'esnek')
const byVerse = computed(() => view.value === 'ayet')
// Kayıtta artık sunulmayan bir hat durabilir (V4 kaldırıldı):
// listeyi değil, listenin çözdüğü kimliği ölçüt al.
const scriptId = computed(() => scriptById(props.reader.quranScript).id)
const setView = (id) => emit('update:reader', 'quranView', id)

/**
 * Satır dizimi — hem "ayet ayet" görünümünün blokları hem meal listesi.
 *
 * Satırlar BİRİNCİ mealin gruplamasından çıkıyor: bazı mealler ayetleri
 * gruplayarak çeviriyor (Diyanet'te Fâtiha 2-4) ve API grubun metnini o
 * gruptaki HER ayet için döndürüyor — ayrı ayrı basılsa aynı cümle art
 * arda üç kez çıkardı. Meal kapalıyken her ayet kendi satırıdır.
 *
 * Çoklu mealde dizimi tek bir mealin belirlemesi bilinçli: her mütercim
 * başka yerde gruplarsa satırlar hiç hizalanmaz ve karşılaştırma
 * imkânsızlaşır. Öbür mealler o aralığa düşen metinlerini verir;
 * aralıkta farklı metinler varsa birleştirilir.
 */
const STRIP_NO = /^\(\s*\d+(?:\s*[-–]\s*\d+)*\s*\)\s*/

function joinText(verses, id, grouped) {
  const out = []
  for (const v of verses) {
    const t = (v.trs?.[id] ?? '').trim()
    if (!t) continue
    // Baştaki numara işareti atılır: satırın kendisi zaten "2–4" diyor.
    // Kalıp meale göre değişiyor — kimi "(2-4)" yazıyor, kimi
    // "(1-2-3-4)" diye tek tek sayıyor; ikisi de yalnızca rakam, tire
    // ve boşluktan oluştuğu için tek desenle yakalanıyor.
    const clean = grouped ? t.replace(STRIP_NO, '') : t
    if (out[out.length - 1] !== clean) out.push(clean)
  }
  return out.join(' ')
}

function rowsOf(verses) {
  const primary = meals.value[0]?.id
  const raw = []
  for (const v of verses) {
    const key = primary ? (v.trs?.[primary] ?? '') : ''
    const last = raw[raw.length - 1]
    if (primary && key && last && last.key === key && v.no === last.to + 1) {
      last.to = v.no
      last.verses.push(v)
    } else {
      raw.push({ key, from: v.no, to: v.no, verses: [v] })
    }
  }
  return raw.map((r) => {
    const grouped = r.from !== r.to
    return {
      from: r.from,
      to: r.to,
      label: grouped ? `${r.from}–${r.to}` : String(r.from),
      verses: r.verses,
      texts: meals.value
        .map((a) => ({ id: a.id, name: a.name, lang: a.lang, text: joinText(r.verses, a.id, grouped) }))
        .filter((t) => t.text),
    }
  })
}

let textRequest = 0
async function load(page) {
  const request = ++textRequest
  const want = rangesOfPage(page)
  if (!want.length) return
  // Mushaf görünümünde metin sayfanın kendi fontundan gelir; meal de
  // kapalıysa bu isteğin getireceği bir şey yok.
  if (mushaf.value && !hasMeal.value) {
    state.value = { loading: false, error: '', groups: [] }
    return
  }
  // Eski meal de yerinde kalır: aynı sebeple (kutu çöküp kaydırma
  // sıfırlanıyordu).
  state.value = { ...state.value, loading: true, error: '' }
  try {
    const ids = meals.value.map((a) => a.id)
    const parts = await Promise.all(
      want.map((g) => fetchRange(g.surah, g.from, g.to, ids)))
    if (request !== textRequest) return
    const groups = parts.map((res, i) => {
      const g = want[i]
      const verses = res.ar.map((ar, n) => ({
        no: g.from + n,
        ar,
        tx: res.tx?.[n] ?? '',
        // Mealler kimliğe göre: tek bir `tr` alanı çoklu seçimi
        // taşıyamıyor ve satır dizimi hangi mealin ne dediğini
        // ayrı ayrı bilmek zorunda.
        trs: Object.fromEntries(ids.map((id) => [id, res.trs?.[id]?.[n] ?? ''])),
      }))
      return { surah: g.surah, name: g.surahName, from: g.from, verses, rows: rowsOf(verses) }
    })
    // Sayfa veya mealler değişmiş olabilir; eski yanıt son seçimi ezmesin.
    state.value = { loading: false, error: '', groups }
  } catch (e) {
    if (request === textRequest)
      state.value = { loading: false, error: e.message ?? 'Ayetler alınamadı', groups: [] }
  }
}

watch([() => props.page, () => props.reader.quranMeals, () => props.reader.quranView],
  ([page]) => load(page), { deep: true, immediate: true })
watch([() => props.page, () => props.reader.quranTajweed, mushaf, showArabic],
  ([page]) => loadTajweed(page), { immediate: true })

const go = (delta) => emit('update:page', clampPage(props.page + delta))


/**
 * Parmakla sayfa çevirme.
 *
 * Yön mushafın yönüdür: sonraki sayfa SOLDADIR, yani parmağı sola doğru
 * değil SAĞA doğru kaydırmak ileri götürür (soldaki sayfa sağa doğru
 * çekilerek açılır). Latin kitaplardaki kaydırmanın aynadaki hâli.
 *
 * Dikey kaydırma kaçırılmasın diye üç şart aranıyor: yeterli yatay yol,
 * yatayın dikeyden baskın olması ve hareketin kısa sürmesi. Uzun basıp
 * metin seçen biri sayfayı çevirmiş olmaz.
 */
const SWIPE_PX = 60
const SWIPE_MS = 800
let start = null

function onDown(e) {
  if (e.pointerType === 'mouse') return   // farede sürükleme metin seçmektir
  start = { x: e.clientX, y: e.clientY, t: Date.now() }
}

function onUp(e) {
  if (!start) return
  const dx = e.clientX - start.x
  const dy = e.clientY - start.y
  const dt = Date.now() - start.t
  start = null
  if (dt > SWIPE_MS) return
  if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return
  go(dx > 0 ? 1 : -1)
}
</script>

<template>
  <div
    ref="root"
    class="mushaf"
    :class="{ sticky: !immersive, stuck, tucked }"
    :style="{
      '--quran-scale': reader.quranFontSize / 100, '--meal-font': mealFamily,
      '--head-h': `${heights.head}px`, '--bands-h': `${heights.bands}px`,
    }"
  >
    <!-- Hatim okuyucusunda hangi hatimde olduğun her an yazılı durur:
         işaretleme ona yazıyor, belirsiz kalmamalı. -->
    <p v-if="hatimName" class="in-hatim">
      <span class="in-hatim-label">Hatim</span>
      <button type="button" class="in-hatim-name" :aria-label="`Hatmi düzenle: ${hatimName}`" @click="emit('edit-hatim')">
        {{ hatimName }} <span class="in-hatim-edit" aria-hidden="true">✎</span>
      </button>
      <button class="in-hatim-state" :class="{ on: read }" @click="emit('toggle-read')">
        {{ read ? '✓ okundu' : 'okunmadı' }}
      </button>
    </p>

    <!-- Gezinme ÜSTTE ve başlıkla aynı satırda: altta olduğunda sayfanın
         uzunluğuna göre yer değiştiriyordu ve her sayfada başka bir yere
         basmak gerekiyordu. Burada sabit. -->
    <header ref="head" class="sheet-head">
      <button class="page-btn" :disabled="page >= PAGE_COUNT" @click="go(1)" aria-label="Sonraki sayfa">‹</button>
      <!-- Başlık SEÇİCİNİN KENDİSİ.
           Önce ayrı bir "Seç ▾" düğmesi vardı: neyi seçtiği de nerede
           olduğun da yazmıyordu, üstelik sure adı bir satır yukarıda
           zaten duruyordu — aynı bilgi iki yerde, biri tıklanabilir
           biri değil. Şimdi bulunduğun yer hem başlık hem düğme.
           Sure adı da büyüdü: 0.78rem'de sayfa numarasıyla aynı
           ağırlıktaydı ve "hangi suredeyim" okunmuyordu. -->
      <button class="meta" :aria-label="`${surah?.id}. sure ${surah?.name}, ${juz}. cüz, sayfa ${page}. Sure, sayfa veya cüz seç`" @click="emit('pick')">
        <span class="meta-main"><span class="meta-no">{{ surah?.id }}</span>{{ surah?.name }}<span class="caret" aria-hidden="true">▾</span></span>
        <span class="meta-sub">
          {{ juz }}. cüz · sayfa {{ page }}/{{ PAGE_COUNT }}
          <span
            v-if="diyanet && diyanet !== page"
            class="meta-alt"
            title="Türkiye'de basılan mushaflarda bu sayfanın numarası"
          >· Diyanet {{ diyanet }}</span>
        </span>
      </button>
      <button class="page-btn" :disabled="page <= 1" @click="go(-1)" aria-label="Önceki sayfa">›</button>
    </header>

    <!-- İki bant: görünüm; arama + dinle, ayarlar, tam ekran. Yazı tipi,
         boyut, tecvit, hat ve meal tek panelde (ReadingSettings), önce ⋯
         kutusuna ve küre düğmesine dağılmışlardı. -->
    <div ref="bands" class="toolbar">
      <div class="view-toggle" role="group" aria-label="Görünüm">
        <button
          v-for="v in QURAN_VIEWS" :key="v.id"
          class="view-opt" :class="{ on: view === v.id }" :aria-pressed="view === v.id" @click="setView(v.id)"
        >
          <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path :d="VIEW_ICONS[v.id]" /></svg>
          {{ v.label }}
        </button>
      </div>

      <div class="tools">
        <slot name="jump" />
        <button class="tool" :class="{ on: listening }" :aria-pressed="listening" title="Dinle" aria-label="Dinle" @click="emit('listen')">
          <!-- Nota değil kulaklık: buradaki iş kıraat dinlemek. -->
          <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
            <path d="M12 2.5c-5 0-9 4-9 9v5.5A2.5 2.5 0 0 0 5.5 19H8a.5.5 0 0 0 .5-.5v-7A.5.5 0 0 0 8 11H5.2C5.9 7.4 8.6 5 12 5s6.1 2.4 6.8 6H16a.5.5 0 0 0-.5.5v7a.5.5 0 0 0 .5.5h2.5A2.5 2.5 0 0 0 21 17v-5.5c0-5-4-9-9-9z" />
          </svg>
        </button>
        <button class="tool" title="Okuma ayarları" aria-label="Okuma ayarları" @click="emit('settings')">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
            <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
          </svg>
        </button>
        <button
          class="tool" :class="{ on: immersive }" :aria-pressed="immersive"
          :title="immersive ? 'Tam ekrandan çık' : 'Tam ekran oku'" :aria-label="immersive ? 'Tam ekrandan çık' : 'Tam ekran oku'"
          @click="emit('update:immersive', !immersive)"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 3L3 21M21 3h-5M21 3v5M3 21h5M3 21v-5" />
          </svg>
        </button>
      </div>
    </div>

    <!-- Dinleme şeridi: sayfanın ÜSTÜNDE, denetimlerin hemen altında.
         Altta denendi ve gezinme düğmelerinde olduğu gibi sayfanın
         uzunluğuna göre yer değiştiriyordu — her sayfada başka bir
         yere bakmak gerekiyordu. -->
    <slot name="bar" />

    <GestureHint
      ref="ayahHint"
      id="ayah-double"
      gesture="double"
      class="tap-hint"
      text="Bir ayete iki kez dokunarak, kıraati dinlemeye başlayabilirsiniz"
    />

    <!-- Kaydırma iki görünümde de aynı: sayfa birimi değişmiyor. -->
    <div
      class="sheet"
      @pointerdown="onDown"
      @pointerup="onUp"
      @pointercancel="start = null"
    >
      <MushafSheet
        v-if="mushaf"
        :page="page"
        :script="scriptId"
        :focus-verse="focusVerse"
        :fit="immersive"
        @info="emit('info', $event)"
        @ayah="emit('ayah', $event)"
      />

      <div v-if="state.error" class="sheet-note sheet-note--error">{{ state.error }}</div>
      <div v-else-if="state.loading && !state.groups.length" class="sheet-note">Yükleniyor…</div>

      <article
        v-else
        class="flow"
        :class="{ busy: state.loading, 'flow--meal-only': mushaf }"
      >
      <section v-for="g in state.groups" :key="g.surah + '-' + g.from" class="surah-block">
        <SurahHeader
          v-if="g.from === 1 && !mushaf"
          :surah="g.surah"
          :name="g.name"
          :data-sh="g.surah"
          @info="emit('info', $event)"
          @play="emit('ayah', { surah: $event, verse: 1 })"
        />

        <p v-if="flowing && showArabic" class="ar" dir="rtl" lang="ar">
          <template v-for="v in g.verses" :key="v.no">
            <span
              v-if="tajweed[`${g.surah}:${v.no}`]"
              class="ar-verse"
              :class="{ focus: focusVerse && focusVerse.surah === g.surah && focusVerse.verse === v.no }"
              :data-v="`${g.surah}:${v.no}`"
              v-html="tajweed[`${g.surah}:${v.no}`]"
              @pointerup="onVerseTap(g.surah, v.no)"
            />
            <span
              v-else
              class="ar-verse"
              :class="{ focus: focusVerse && focusVerse.surah === g.surah && focusVerse.verse === v.no }"
              :data-v="`${g.surah}:${v.no}`"
              @pointerup="onVerseTap(g.surah, v.no)"
            >{{ v.ar }}</span>
            <span class="ar-no">{{ eastern(v.no) }}</span>
          </template>
        </p>

        <!-- Ayet ayet: her satır ayetin kendisi ve hemen altında
             karşılığı. Gruplanmış mealde grubun ayetleri aynı satırda
             toplanır, karşılık bir kez yazılır. -->
        <div v-if="byVerse" class="vrs">
          <div
            v-for="r in g.rows"
            :key="r.from"
            class="vb"
            :class="{ focus: focusVerse && focusVerse.surah === g.surah
                      && focusVerse.verse >= r.from && focusVerse.verse <= r.to }"
            :data-v="`${g.surah}:${r.from}`"
          >
            <!-- Gruplu meal tek kalır, işlemin hedefi her zaman tek bir ayettir. -->
            <template v-if="showArabic">
              <div
                v-for="v in r.verses"
                :key="`${page}:${v.no}`"
                class="vb-line"
              >
                <VerseActions :ayah="{ ...v, surah: g.surah, verse: v.no, name: g.name }" />
                <p class="ar vb-ar" dir="rtl" lang="ar">
                  <span
                    v-if="tajweed[`${g.surah}:${v.no}`]"
                    class="ar-verse"
                    :data-v="`${g.surah}:${v.no}`"
                    v-html="tajweed[`${g.surah}:${v.no}`]"
                    @pointerup="onVerseTap(g.surah, v.no)"
                  />
                  <span
                    v-else
                    class="ar-verse"
                    :data-v="`${g.surah}:${v.no}`"
                    @pointerup="onVerseTap(g.surah, v.no)"
                  >{{ v.ar }}</span>
                  <span class="ar-no">{{ eastern(v.no) }}</span>
                </p>
              </div>
            </template>
            <!-- Karşılıklar: tek meal seçiliyse mütercim adı yazmaz
                 (zaten tepedeki düğmede duruyor); birden fazlaysa
                 hangisinin kim olduğu satırın kendisinde olmalı. -->
            <div v-if="r.texts.length" class="vb-trs"
              @pointerup="!showArabic && onVerseTap(g.surah, r.from)">
              <p v-for="t in r.texts" :key="t.id" class="vb-tr">
                <span class="vb-no">{{ r.label }}</span>
                <span class="vb-body">
                  <span v-if="r.texts.length > 1" class="tr-who">{{ t.name }}</span>
                  {{ t.text }}
                </span>
              </p>
            </div>
          </div>
        </div>

        <ul v-if="hasMeal && !byVerse" class="meal">
          <li
            v-for="r in g.rows"
            :key="r.from"
            class="meal-row"
            @pointerup="!showArabic && onVerseTap(g.surah, r.from)"
            :class="{ focus: focusVerse && focusVerse.surah === g.surah
                      && focusVerse.verse >= r.from && focusVerse.verse <= r.to }"
          >
            <span class="meal-no">{{ r.label }}</span>
            <span class="meal-texts">
              <span v-for="t in r.texts" :key="t.id" class="meal-text">
                <span v-if="r.texts.length > 1" class="tr-who">{{ t.name }}</span>
                {{ t.text }}
              </span>
            </span>
          </li>
        </ul>
      </section>
      </article>
    </div>

    <!-- Sayfanın dibinde de bir "sonraki": uzun sayfada başa dönmemek
         için. Tek düğme, çünkü oraya gelmişsen yön bellidir. -->
    <footer v-if="!state.loading && !state.error" class="sheet-foot">
      <button class="next-wide" :disabled="page >= PAGE_COUNT" @click="go(1)">
        ‹ Sonraki sayfa
      </button>
    </footer>
  </div>
</template>

<style scoped>
.mushaf {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.sheet-head {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding-bottom: 0.6rem;
  border-bottom: 1px solid var(--border);
}

.meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  text-align: center;
  font: inherit;
  padding: 0.2rem 0.4rem;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--text);
  cursor: pointer;
}

.meta:hover { border-color: var(--border); }
.meta:focus-visible { outline: 2px solid var(--accent-ui); outline-offset: 1px; }

.caret { margin-left: 0.3rem; font-size: 0.6rem; color: var(--text-muted); vertical-align: 0.15em; }

.meta-main {
  font-size: 1.15rem;
  font-weight: 500;
  letter-spacing: -0.01em;
  line-height: 1.1;
  color: var(--text);
}

/* Kaçıncı sure: adın önünde çerçeveli numara. */
.meta-no {
  display: inline-block;
  min-width: 1.5em;
  margin-right: 0.45rem;
  padding: 0.2em 0.35em;
  border: 1px solid color-mix(in srgb, var(--accent-ui) 55%, transparent);
  border-radius: 6px;
  font-size: 0.8em;
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  text-align: center;
  vertical-align: 0.08em;
}

.meta-sub {
  font-size: 0.58rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.meta-alt { opacity: 0.75; }

.sheet-note {
  padding: 3rem 0;
  text-align: center;
  font-size: 0.85rem;
  color: var(--text-muted);
}

.sheet-note--error { color: var(--primary); }

.surah-block + .surah-block {
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--border);
}

.surah-title {
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--text-muted);
  text-align: center;
  margin-bottom: 1rem;
}

/* Arapça metin: mushaf sayfası gibi iki yana yaslı tek blok.
   `--quran-ar` ayarlardan gelen yazı tipi. */
/* Dikey kaydırma serbest kalsın, yatay jest bize ait olsun. */
.sheet { touch-action: pan-y; }

/* Dar ekranda iki bant, genişte tek satır. */
.toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; }
.tools { flex: 1 1 19rem; display: flex; align-items: stretch; justify-content: flex-end; gap: 0.4rem; min-width: 0; }

.view-toggle {
  flex: 1 1 auto;
  display: flex;
  padding: 2px;
  gap: 2px;
  border: 1px solid var(--border);
  border-radius: 8px;
}
.view-opt {
  flex: 1 1 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  min-height: 1.8rem;
  padding: 0 0.6rem;
  font: inherit;
  font-size: 0.74rem;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  white-space: nowrap;
}
.view-opt.on { background: var(--text); color: var(--bg); }

.tool {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  width: 2.25rem;
  min-height: 2.1rem;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
}
.tool:hover { border-color: var(--text); color: var(--text); }
.tool.on { border-color: var(--accent-ui); color: var(--text); }
.tool:focus-visible, .view-opt:focus-visible { outline: 2px solid var(--accent-ui); outline-offset: 1px; }

/* Tam ekranda arama yok: hepsi tek satıra sığar, sayfaya yer kalır. */
.mushaf:not(.sticky) .tools { flex: 0 0 auto; margin-left: auto; }
.mushaf:not(.sticky) .view-toggle { flex: 0 1 auto; }
.mushaf:not(.sticky) .view-opt { padding: 0 0.45rem; font-size: 0.68rem; }
@media (max-width: 419px) { .mushaf:not(.sticky) .view-opt svg { display: none; } }

@media (max-width: 899px) {
  .mushaf.sticky { gap: 0.6rem; }
  .sticky .sheet-head, .sticky .toolbar {
    position: sticky;
    margin-inline: -1.25rem; /* `.app-content` payı: zemin kenardan kenara */
    padding-inline: 1.25rem;
  }
  .sticky .sheet-head { top: 0; z-index: 8; padding-block: 0.4rem; }
  .sticky .toolbar {
    top: var(--head-h);
    z-index: 7;
    margin-top: -0.4rem;
    padding-block: 0.4rem 0.5rem;
    transition: transform 0.2s ease, opacity 0.2s ease, visibility 0.2s;
  }
  /* Zemin yalnızca yapışınca: tepede sayfa gradyanı kesilmesin. */
  .stuck .sheet-head, .stuck .toolbar {
    background: color-mix(in srgb, var(--bg) 78%, transparent);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
  }
  .stuck .toolbar { box-shadow: 0 1px 0 var(--border); } /* kenarlık boyu değiştirirdi */
  .tucked .toolbar { transform: translateY(-100%); opacity: 0; visibility: hidden; }
  /* Dinleme şeridi bantların altında durur, onlar gidince yukarı çıkar. */
  .sticky :deep(.listen) { top: calc(var(--head-h) + var(--bands-h) + 0.4rem); transition: top 0.2s ease; }
  .tucked :deep(.listen) { top: calc(var(--head-h) + 0.4rem); }
}
@media (max-width: 899px) and (prefers-reduced-motion: reduce) {
  .sticky .toolbar, .sticky :deep(.listen) { transition: none; }
}

/* Mushaf görünümünde akan metin yok, yalnızca meal: sayfanın altındaki
   blok kendi ayracını taşır. */
.flow.busy { opacity: 0.45; transition: opacity 0.12s; }

.tap-hint { margin: 0.5rem 0 0.25rem; }

.flow--meal-only .surah-block + .surah-block {
  margin-top: 1rem;
  padding-top: 1rem;
}

.flow--meal-only .meal {
  margin-top: 1.5rem;
}

.ar {
  font-family: var(--quran-ar);
  font-size: calc(1.6rem * var(--quran-scale, 1));
  line-height: 2.5;
  text-align: justify;
  text-align-last: center;
  color: var(--text);
}

.ar-verse { padding-inline-end: 0.15em; }

/* Aranan ayet: renk değil ZEMİN. Metnin rengini değiştirmek hat
   okunurluğunu bozuyor, arkasına ince bir vurgu koymak bozmuyor. */
.ar-verse.focus {
  background: color-mix(in srgb, var(--accent-ui) 18%, transparent);
  border-radius: 4px;
  /* Satır içi bir vurgu: kutusu yazıya yapışık olduğu için nefes payı
     yayılan bir gölgeden geliyor, dolgudan değil (dolgu satır
     yüksekliğini bozuyor). */
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-ui) 18%, transparent);
}

.meal-row.focus {
  background: color-mix(in srgb, var(--accent-ui) 18%, transparent);
  border-radius: 6px;
}

.meal-row.focus .meal-no { color: var(--text); }

/* Ayet numarası bir MADALYONDUR, metnin içinde kaybolan bir rakam
   değil: mushafta da ayet sonu süslemeli bir durak işaretidir.
   Önce düz rakamdı (aksan renginde, küçük) ve akan metinde seçilmiyordu
   — nerede bittiğini anlamak için gözle aramak gerekiyordu.

   Ölçü `em` cinsinden: yazı boyu %70–180 arasında değişiyor, madalyon
   onunla birlikte büyüyüp küçülmeli. */
.ar-no {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.5em;
  height: 1.5em;
  margin: 0 0.25em;
  font-size: 0.5em;
  line-height: 1;
  vertical-align: 0.5em;
  color: var(--accent-ui);
  border: 1px solid color-mix(in srgb, var(--accent-ui) 45%, transparent);
  border-radius: 50%;
  /* İçteki ince halka basılı mushafın çift konturlu durağını andırır;
     ayrı bir eleman istemesin diye kutu gölgesiyle çizildi. */
  box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--accent-ui) 12%, transparent);
}

.meal {
  list-style: none;
  margin: 1.25rem 0 0;
  padding: 1.25rem 0 0;
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
}

/* Dolgu HER satırda var, yalnızca vurgulananda değil: vurgu bir zemin
   ve zeminsiz satırla aynı yerden başlamalı, yoksa okunan ayet
   öbürlerinden kayıyor. Yatayda negatif kenar boşluğuyla geri alınır —
   metin yine kolonun hizasında durur, zemin ise iki yandan taşar.
   Satır arası boşluk da buradan gelir (`gap` yok): dolgu + gap
   üst üste binince vurgulu satır yüzmeye başlıyordu. */
.meal-row {
  display: grid;
  grid-template-columns: 2.4rem 1fr;
  gap: 0.5rem;
  font-size: 0.88rem;
  line-height: 1.6;
  padding: 0.45rem 0.7rem;
  margin-inline: -0.7rem;
}

/* Meal yazı tipi ayardan gelir (`--meal-font`): Arapça metnin hattı
   seçilebiliyordu ama uzun uzun okunan şey karşılığıdır. */
.meal-texts, .vb-trs { display: flex; flex-direction: column; gap: 0.6rem; }
.meal-text, .vb-body { font-family: var(--meal-font, var(--font1)); }

/* Mütercim adı yalnızca birden fazla meal seçiliyken yazar; metnin
   kendi yazısında değil arayüzün yazısında, çünkü bir etikettir. */
.tr-who {
  display: block;
  font-family: var(--font1);
  font-size: 0.55rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
  margin-bottom: 0.1rem;
}

.meal-no {
  font-size: 0.66rem;
  color: var(--text-muted);
  padding-top: 0.35em;
}

/* Ayet ayet: her ayet kendi bloğu, aralarında ince bir çizgi. Kutu
   ya da zemin verilseydi sayfa kart listesine dönerdi; okunan şey
   hâlâ akan bir metin. */
.vrs { display: flex; flex-direction: column; }

/* Yan pay her blokta: vurgu zemini gelince metin kenara yapışmasın,
   vurgusuz bloklarla da hizası kaymasın. */
.vb { padding: 0.9rem 0.6rem; border-top: 1px solid var(--border); }
.vb:first-child { border-top: none; padding-top: 0.2rem; }

/* Vurgu bloğun TAMAMINA: burada ayet ve meali bir birimdir. */
.vb.focus {
  background: color-mix(in srgb, var(--accent-ui) 12%, transparent);
  border-radius: 6px;
}

.vb-line {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: 0.35rem;
}
/* Düğmeler ayetin yanında alt alta: satırdan en az yer yesin.
   Dokunmatikte HEP görünür: önce ayete dokununca çıkıyorlardı ve var
   oldukları anlaşılmıyordu (yerleri zaten ayrılmıştı, boş duruyordu).
   Farede yalnızca imleç ayetin üzerindeyken; kayıtlı ayetin yer imi hep. */
.vb-line :deep(.verse-tools) { flex-direction: column; }
@media (hover: hover) and (pointer: fine) {
  .vb-line:not(:hover) :deep(.verse-tools:not(:focus-within) .verse-btn:not(.saved, [aria-expanded="true"])) {
    opacity: 0;
    pointer-events: none;
  }
}

/* Blok içindeki Arapça ortalanmaz: tek ayet iki yana yaslanınca
   kelimeler arası uçuyor. */
.vb-ar {
  margin: 0;
  text-align: right;
  text-align-last: right;
}

.vb-trs { margin-top: 0.45rem; }

.vb-tr {
  display: grid;
  grid-template-columns: 2.4rem 1fr;
  gap: 0.5rem;
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.6;
  color: var(--text-muted);
}

/* İkinci ve sonraki mealde numara tekrar yazılmaz: aynı sayı alt alta
   üç kez okunuyordu. Kolon yerinde kalır ki metinler hizalı dursun. */
.vb-trs .vb-tr + .vb-tr .vb-no { visibility: hidden; }

.vb.focus .vb-no { color: var(--text); }

.vb-no { font-size: 0.66rem; color: var(--text-muted); padding-top: 0.35em; }

.sheet-foot {
  padding-top: 1rem;
  border-top: 1px solid var(--border);
}

.next-wide {
  width: 100%;
  height: 2.5rem;
  font: inherit;
  font-size: 0.8rem;
  letter-spacing: 0.04em;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
}

.next-wide:hover:not(:disabled) { color: var(--text); border-color: var(--text); }
.next-wide:disabled { opacity: 0.3; cursor: default; }

.in-hatim {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.5rem 0.7rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 0.78rem;
}

.in-hatim-label {
  font-size: 0.55rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.in-hatim-name {
  padding: 0.15rem 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.in-hatim-edit { color: var(--text-muted); }

.in-hatim-state {
  flex: 0 0 auto;
  font: inherit;
  font-size: 0.65rem;
  letter-spacing: 0.06em;
  padding: 0.25rem 0.55rem;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
}

.in-hatim-state.on {
  background: var(--accent-ui);
  border-color: var(--accent-ui);
  color: #fff;
}

.foot-page {
  flex: 1;
  text-align: center;
  font-size: 0.7rem;
  letter-spacing: 0.08em;
  color: var(--text-muted);
}

.page-btn {
  flex: 0 0 auto;
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  font-size: 1.1rem;
  cursor: pointer;
}

.page-btn:disabled { opacity: 0.3; cursor: default; }


@media (min-width: 900px) {
  .ar { font-size: calc(2rem * var(--quran-scale, 1)); line-height: 2.6; }
  .meal-row { font-size: 0.95rem; }
}
</style>
