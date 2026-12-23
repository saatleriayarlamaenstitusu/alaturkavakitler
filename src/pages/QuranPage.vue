<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import { useHatimStore } from '@/stores/hatim'
import { useSeo, seoBreadcrumb } from '@/composables/useSeo'
import { ensureFont } from '@/composables/useShareFonts'
import { getFont } from '@/data/shareFonts'
import { clampPage, juzOfPage, surahOfPage, pageOfSurah, pageOfJuz, pageOfVerse } from '@/utils/mushaf'
import { AUTHORS, DEFAULT_AUTHOR } from '@/data/kuranMeta'
import { mealFontById } from '@/data/mealFonts'
import { QURAN_SHORTCUTS } from '@/data/quranShortcuts'
import GoTo from '@/components/quran/GoTo.vue'
import MushafView from '@/components/quran/MushafView.vue'
import SavedVerses from '@/components/quran/SavedVerses.vue'
import ClipGrid from '@/components/kiraat/ClipGrid.vue'
import BottomSheet from '@/components/ui/BottomSheet.vue'
import HatimForm from '@/components/quran/HatimForm.vue'
import HatimPanel from '@/components/quran/HatimPanel.vue'
import PickerSheet from '@/components/quran/PickerSheet.vue'
import ReadingSettings from '@/components/quran/ReadingSettings.vue'
import SurahInfoSheet from '@/components/quran/SurahInfoSheet.vue'
import ListenBar from '@/components/quran/ListenBar.vue'
import * as player from '@/stores/recitation'
import ReciterSheet from '@/components/quran/ReciterSheet.vue'
import PlayerSheet from '@/components/quran/PlayerSheet.vue'

/**
 * Kur’an sayfası — serbest okuma, hatimler ve kaydedilen ayetler.
 *
 * Sayfa numarası adres çubuğunda (`?s=12`): okuduğun yeri paylaşabilmek
 * ve geri tuşunun sayfalar arasında çalışması için.
 */
useSeo({
  title: 'Kur\'an-ı Kerim',
  description: 'Mushaf sayfası, meal ve hatim takibi.',
  path: '/kuran',
  jsonLd: seoBreadcrumb([{ name: 'Kur\'an-ı Kerim', path: '/kuran' }]),
})

const route = useRoute()
const router = useRouter()
const globalSettings = useSettingsStore()
const hatim = useHatimStore()

/**
 * Sekmeler ne YAPTIĞINI söyler, nereye gittiğini değil.
 *
 * "Oku" ve "Hatim" iki ayrı işin adı gibi duruyordu ve hangisinin
 * hangisi olduğu ancak girince anlaşılıyordu: ikisinde de Kur'an
 * okunuyor, fark okumanın bir hatme YAZILIP yazılmaması. İkonlar da
 * bunu taşıyor — açık kitap serbest okuma, halka hatim (hatim
 * görselleştirmesi zaten halkadır).
 */
const TABS = [
  {
    id: 'oku',
    label: 'Serbest okuma',
    short: 'Serbest okuma', // mobilde dört sekme tek satıra sığsın diye
    icon: 'M11 6.1C9.2 4.9 7.1 4.2 5 4.1A1.5 1.5 0 0 0 3.5 5.6v11.3c0 .8.6 1.5 1.4 1.5 2 .1 4.1.7 6.1 1.9V6.1zm2 0v14.2c2-1.2 4.1-1.8 6.1-1.9.8 0 1.4-.7 1.4-1.5V5.6A1.5 1.5 0 0 0 19 4.1c-2.1.1-4.2.8-6 2z',
  },
  {
    id: 'hatim',
    label: 'Hatimlerim',
    short: 'Hatimlerim',
    icon: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3.2a6.8 6.8 0 1 1 0 13.6 6.8 6.8 0 0 1 0-13.6zm0 3.3a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  },
  {
    id: 'kaydedilenler',
    label: 'Kaydedilen Ayetler',
    short: 'Kaydedilenler',
    icon: 'M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z',
  },
  // Seçme kıraatler: kısa kıraat videoları. Okumayla aynı bölümde, çünkü
  // her kesit bir ayet aralığıdır ve oradan ayetlere geçilir.
  {
    id: 'kiraatler',
    label: 'Seçme Kıraatler',
    short: 'Kıraatler',
    icon: 'M7 2.5h10A2.5 2.5 0 0 1 19.5 5v14a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 19V5A2.5 2.5 0 0 1 7 2.5zm2.6 5.7v7.6l6.3-3.8z',
  },
]
const tab = ref(TABS.find((t) => t.id === route.query.b)?.id ?? 'oku')

/**
 * İki okuyucu var ve bu bilinçli.
 *
 * Oku SERBESTTİR: hiçbir hatme yazmaz. Hatim okuyucusu ise bir hatmin
 * İÇİNDEDİR — hangi hatimde olduğun tepede yazılı durur ve çevirdiğin
 * sayfa okundu sayılır. Önceden tek okuyucu vardı ve "Okudum" düğmesi
 * görünmeyen bir "etkin hatme" yazıyordu: hangi hatmi okuduğun ekranda
 * hiçbir yerde yazmıyordu.
 */
// Okunan hatim ADRESTE durur (`?h=`): sayfayı yenileyince okuduğun yerden
// düşmemek için. Kayıtta olmayan bir kimlik gelirse yok sayılır.
const known = (id) => (hatim.list.some((h) => h.id === id) ? id : null)
const reading = ref(tab.value === 'hatim' ? known(route.query.h ?? null) : null)

const readingHatim = computed(() => hatim.list.find((h) => h.id === reading.value) ?? null)
// Okuyucu doğrudan etkin profil üzerinde çalışır. Global değerlere geçici
// kopyalama yapmak, değişikliklerin serbest okumaya sızmasına yol açardı.
const settings = computed(() => readingHatim.value?.reader ?? globalSettings)
const editHatim = ref(false)
const updateReader = (key, value) => { settings.value[key] = value }

function saveHatim(draft) {
  const previousReciter = settings.value.quranReciter
  hatim.edit(reading.value, draft)
  if (previousReciter !== settings.value.quranReciter) selectReciter(settings.value.quranReciter)
  editHatim.value = false
}

/**
 * Adresteki ayet (`?a=2:255`).
 *
 * Önce yalnızca sayfa yazılıyordu: aranan ayet bulunuyor, vurgulanıyor,
 * ama sayfa yenilenince ya da bağlantı paylaşılınca vurgu kayboluyordu —
 * "ayete gitmek" sayfaya gitmeye düşüyordu. Ayet de adrese yazılıyor ve
 * açılışta geri kuruluyor.
 */
function parseAyah(q) {
  const m = /^(\d+):(\d+)$/.exec(String(q ?? ''))
  if (!m) return null
  const surah = Number(m[1])
  const verse = Number(m[2])
  return surah >= 1 && surah <= 114 && verse >= 1 ? { surah, verse } : null
}

/**
 * Açılışta işaretli ayet.
 *
 * Adreste `a` varsa o. Yoksa ve kıraat SÜRÜYORSA çalan ayet: başka bir
 * sayfaya geçip (vakitler, takvim) Kur'an'a dönünce takip açık olduğu
 * hâlde mushaf birinci sayfada açılıyordu — ses Kehf'i okurken ekran
 * Fâtiha'yı gösteriyordu.
 */
const startAyah = parseAyah(route.query.a)
  ?? (player.active.value && (!reading.value || player.playbackHatimId.value === reading.value)
    ? { surah: player.curSurah.value, verse: player.curVerse.value || 1 }
    : null)

// Açılış sayfası: adres verilmişse o; ayet verilmişse ayetin sayfası;
// hatim okunuyorsa kaldığı yer; yoksa baştan.
const page = ref(clampPage(
  route.query.s
  ?? (startAyah ? pageOfVerse(startAyah.surah, startAyah.verse) : null)
  ?? (readingHatim.value ? hatim.nextPage(readingHatim.value) : 1)))

// Arapça yazı tipi ayardan gelir; yalnızca o aile indirilir.
const fontFamily = computed(() => getFont(settings.value.quranFont).family)
onMounted(() => ensureFont(settings.value.quranFont))
watch(() => settings.value.quranFont, (id) => ensureFont(id))


const read = computed(() => hatim.isRead(readingHatim.value, page.value))

/**
 * Sayfa çevrilince ayrılınan sayfa okundu sayılır.
 *
 * "Okudum" düğmesine basmak, okuma akışının ortasına konmuş bir iştir;
 * sayfayı çevirmek zaten o sayfayı bitirdiğini söylüyor. Yanlışlıkla
 * sayılan sayfa tepedeki rozete dokunarak geri alınır — bu yüzden
 * işaretleme sessiz değil, her sayfada görünür bir durum taşıyor.
 *
 * Geri giderken de sayılır: bir sayfayı tekrar okuyup ileri gitmek onu
 * yine okunmuş yapacaktı, ayrıca "okudum ama geri döndüm" diye bir
 * durumu ayırmak kullanıcının aklında olmayan bir ayrım.
 */
watch([page, reading], ([now, id], [before, previousId]) => {
  if (id !== previousId) {
    skipMark.clear()
    return
  }
  if (tab.value !== 'hatim' || !readingHatim.value) return
  if (before == null || before === now) return
  // "Okunmadı" denmiş sayfanın BİR KERELİK muafiyeti var: o sayfadan
  // ayrılmak kararı sessizce geri alıyordu (arka arkaya geri alınan
  // sayfalardan yalnızca sonuncusu kalıyordu, çünkü her çevirme bir
  // öncekini yeniden işaretliyordu). Muafiyet kalıcı DEĞİL: sayfaya
  // tekrar gelip tekrar çıkmak onu yine okundu yapar — o zaman sayfa
  // gerçekten yeniden okunmuştur.
  if (skipMark.has(before)) { skipMark.delete(before); return }
  if (hatim.isRead(readingHatim.value, before)) return
  hatim.togglePage(before, reading.value)
})

/**
 * Bir kerelik işaretleme muafiyeti taşıyan sayfalar.
 *
 * Reaktif değil, çünkü ekranda hiçbir şey göstermiyor: yalnızca bir
 * sonraki sayfa çevirmesinin ne yapacağını belirliyor ve o anda
 * okunup tüketiliyor. Kalıcı da değil — sayfa yenilenince düşer,
 * zaten "şu an verdiğim karar" demek.
 */
const skipMark = new Set()

function toggle() {
  if (!readingHatim.value) return
  const wasRead = read.value
  hatim.togglePage(page.value, reading.value)
  // Okundu → okunmadı: bu sayfadan çıkarken yeniden işaretlenmesin.
  // Ters yönde muafiyet kalkar, yoksa "okundu" deyip çıkınca bir
  // sonraki çevirme onu boşuna atlardı.
  if (wasRead) skipMark.add(page.value)
  else skipMark.delete(page.value)
}

/** Hatim listesinden "oku" — o hatmin kaldığı yerden açar. */
function openHatim(id, p) {
  reading.value = id
  hatim.setActive(id)
  goTo(clampPage(p), null)
}

const closeReader = () => {
  reading.value = null
  editHatim.value = false
}

// Sekme değişince okuyucudan çıkılır: Oku serbest okumadır, hatim rozeti
// ve "hatme dön" oraya sızmamalı.
watch(tab, closeReader)

/**
 * Seçili mealler.
 *
 * Seçim çoklu olduğu için tek bir ad yetmiyor: biri seçiliyse adı,
 * fazlası seçiliyse kaç tane. Hiç yoksa meal kapalı.
 */
const mealPicked = computed(() => settings.value.quranMeals.map((id) => AUTHORS.find((a) => a.id === id)).filter(Boolean))
/** Satıra dokunmak meali açar/kapatır; sıra AUTHORS sırasında kalır. */
function toggleMeal(id) {
  const want = new Set(settings.value.quranMeals)
  if (want.has(id)) want.delete(id)
  else want.add(id)
  if (!want.size) clearMeals()
  else settings.value.quranMeals = AUTHORS.filter((a) => want.has(a.id)).map((a) => a.id)
}

function clearMeals() {
  settings.value.quranMeals = []
  // İki metin aynı anda gizlenirse okuma sayfası boş kalır.
  settings.value.quranArabicHidden = false
}

function setArabicHidden(hidden) {
  if (hidden && !mealPicked.value.length) settings.value.quranMeals = [DEFAULT_AUTHOR]
  settings.value.quranArabicHidden = hidden
}

/** Meal yazı tipi: seçilen aile yalnızca gerektiğinde indirilir. */
const mealFont = computed(() => mealFontById(settings.value.quranMealFont))
watch(() => mealFont.value.font, (f) => { if (f) ensureFont(f) }, { immediate: true })



/** Sure/sayfa/cüz seçici açık mı. */
const picker = ref(false)
/** Okuma ayarları (Arapça ve meal) açık mı. */
const readingSettings = ref(false)
/**
 * Dinleme.
 *
 * Oynatıcının kendisi uygulama düzeyinde yaşıyor
 * (`stores/recitation.js`), bu sayfa yalnızca iki şeyi yapıyor:
 * şeridi göstermek ve ÇALAN AYETİ sayfaya bağlamak — vurgu ve sayfa
 * çevirme. Sayfa numarasını bilen burası, o yüzden çevirme kuralı da
 * burada.
 */
const reciterPick = ref(false)
/** Oynatıcı ekranı (sürgü + okunan ayet ve mealleri) açık mı. */
const playerOpen = ref(false)

// Mevcut kıraat gezinirken sürer. Başka bir hatimde dinlemeye
// başlanınca o hatmin kârîsi ve sayfa takibi devreye girer.
function selectReciter(id) {
  settings.value.quranReciter = id
  if (!player.active.value || player.playbackHatimId.value === reading.value) player.setReciter(id)
}

async function startPlayback(verse, toggle = false) {
  const id = reading.value
  const reciter = settings.value.quranReciter
  const sameContext = player.playbackHatimId.value === id && player.reciterId.value === reciter
  if (player.playbackHatimId.value !== id && player.playing.value) player.pause()
  player.playbackHatimId.value = id
  await player.setReciter(reciter)
  if (reading.value !== id || player.reciterId.value !== reciter) return
  if (toggle && sameContext) await player.requestVerse(verse.surah, verse.verse)
  else await player.playVerse(verse.surah, verse.verse)
}

/**
 * Ayete çift dokunmak o ayeti seslendirir; çalıyorsa durdurur.
 * Karar oynatıcıya ait — hangi ayetin çaldığını yalnızca o biliyor.
 */
const onAyahTap = (v) => startPlayback(v, true)

/** Kulaklık düğmesi: şeridi açar; kapatırken kıraati de bırakır. */
function toggleBar() {
  if (player.barOpen.value) player.stop()
  else player.barOpen.value = true
}

/**
 * Çalan ayet vurgulanır ve gerekirse sayfa çevrilir.
 *
 * Çevirme yalnızca İLERİ ve yalnızca bir adım: hedef sayfa o ankinin
 * tam bir fazlaysa çevrilir. Kullanıcı elle başka bir yere giderse ses
 * onu geri sürüklemesin diye.
 */
watch([player.curSurah, player.curVerse], ([s, v]) => {
  if (reading.value && player.playbackHatimId.value !== reading.value) return
  if (!s || !v) {
    if (!player.playing.value) focus.value = null
    return
  }
  const p = pageOfVerse(s, v)
  focus.value = { surah: s, verse: v, page: p }
  if (p === page.value + 1) page.value = p
})

/**
 * Elle sarma: okunan ayete GİT.
 *
 * Kendiliğinden çevirme bir adımla sınırlı (bkz. aşağıdaki izleyici),
 * ama sürgüyü çekmek ya da bildirim alanından ileri almak açık bir
 * istek: ses Kehf 19'u okurken ekran 293. sayfada kalıyordu.
 */
watch(player.seekSeq, () => {
  if (reading.value && player.playbackHatimId.value !== reading.value) return
  const s = player.curSurah.value
  const v = player.curVerse.value
  if (!s || !v) return
  goTo(pageOfVerse(s, v), { surah: s, verse: v })
})

/** Künyesi açılan sure (null = kapalı). */
const infoSurah = ref(null)
/**
 * Tam ekran okuma.
 *
 * Gezinme ve üst çubuk `<html>`e yazılan bir imle gizleniyor
 * (`base.css`). `z-index` yetmedi ve sebebi ölçüldü: `.app-content`
 * kendi yığın bağlamını açıyor (`position: relative; z-index: 1`),
 * içerideki 50 o bağlamın İÇİNDE kalıyor ve üst çubuk sayfanın üstüne
 * biniyordu — mobilde logo ve şehir seçici mushafın başlığının üstünde
 * görünüyordu.
 */
const freeImmersive = ref(false)
const immersive = computed({
  get: () => readingHatim.value ? settings.value.immersive : tab.value === 'oku' && freeImmersive.value,
  set: (on) => {
    if (readingHatim.value) settings.value.immersive = on
    else freeImmersive.value = on
  },
})

watch(immersive, (on) => {
  document.documentElement.toggleAttribute('data-immersive', on)
}, { immediate: true })
// Sayfadan çıkarken imi bırakma: gezinme bir daha hiç görünmezdi.
onUnmounted(() => document.documentElement.removeAttribute('data-immersive'))

/**
 * Gitme kutusundan gelen hedef. Vurgu SAYFAYA bağlı tutuluyor: sayfa
 * başka bir yolla değişince (ok, kaydırma) vurgu kendiliğinden düşer,
 * ayrı bir temizleme izleyicisi gerekmez.
 */
// Vurgunun sayfası AYETTEN hesaplanır, o anki sayfadan değil:
// paylaşılmış bir `?s=` ile çalan ayet başka sayfalarda olabiliyor ve
// vurgu yanlış sayfaya yazılıyordu.
const focus = ref(startAyah
  ? { ...startAyah, page: pageOfVerse(startAyah.surah, startAyah.verse) }
  : null)
/**
 * Açık "şuraya git" isteği sayacı — MushafView onu izleyip bir kerelik
 * kaydırma yapıyor. Oto kaydırma yalnızca ses çalarken devrede, ama
 * üstten bir sure seçmek açık bir istektir ve kaydırılmalı.
 */
const jump = ref(0)
const focusVerse = computed(() =>
  focus.value && focus.value.page === page.value ? focus.value : null)

/**
 * Adres çubuğu TEK yerden yazılır.
 *
 * Önce iki izleyici vardı (biri sayfa/sekme, biri vurgu) ve ikisi de
 * `route.query`yi yayıyordu: aynı turda ikisi birden tetiklendiğinde
 * her biri DİĞERİNDEN ÖNCEKİ anlık görüntüyü yayıyor ve sonra yazan
 * öbürünün anahtarını düşürüyordu. Ölçüldü: Kehf'e gidince adres
 * `?s=1&a=18:1` kalıyordu — sayfa 293 olmuşken.
 */
watch([page, tab, reading, focusVerse], ([p, t, h, f]) => {
  router.replace({
    query: {
      ...route.query,
      s: String(p),
      b: t === 'oku' ? undefined : t,
      h: h ?? undefined,
      a: f ? `${f.surah}:${f.verse}` : undefined,
      // Kesit süzgeci yalnızca kendi sekmesinde anlamlı.
      sure: t === 'kiraatler' ? route.query.sure : undefined,
      kari: t === 'kiraatler' ? route.query.kari : undefined,
    },
  })
})

// Sayfa içinden gelen bağlantı (`?b=kiraatler&sure=18`, sure başındaki
// "N kesit") bileşeni yeniden kurmaz; sekme açılışta okunduğu için
// adres değişiyor ama ekran okumada kalıyordu.
watch(() => route.query.b, (b) => {
  const t = TABS.find((x) => x.id === b)?.id ?? 'oku'
  if (t !== tab.value) tab.value = t
})

function openSavedVerse(verse) {
  tab.value = 'oku'
  goTo(pageOfVerse(verse.surah, verse.verse), verse)
}

function goTo(p, verse) {
  page.value = p
  focus.value = verse ? { ...verse, page: p } : null
  if (verse) jump.value += 1
}

/** Hızlı erişim kısayolu: sure / ayet / cüz hedefini sayfaya çevirir. */
function goShortcut(sc) {
  if (sc.juz) return goTo(pageOfJuz(sc.juz), null)
  if (sc.verse) return goTo(pageOfVerse(sc.surah, sc.verse), { surah: sc.surah, verse: sc.verse })
  goTo(pageOfSurah(sc.surah), { surah: sc.surah, verse: 1 })
}
</script>

<template>
  <div class="quran-page" :class="{ immersive }" :style="{ '--quran-ar': fontFamily }">
    <header v-if="!immersive" class="head">
      <h1 class="page-title">kur'an</h1>
      <nav class="tabs">
        <button
          v-for="t in TABS"
          :key="t.id"
          class="tab"
          :class="{ on: tab === t.id }"
          :aria-current="tab === t.id ? 'page' : undefined"
          @click="tab = t.id"
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
            <path :d="t.icon" />
          </svg>
          <span class="tab-full">{{ t.label }}</span><span class="tab-short">{{ t.short }}</span>
        </button>
      </nav>
    </header>

    <template v-if="tab === 'oku' || readingHatim">
      <button v-if="readingHatim && !immersive" class="back" @click="closeReader">‹ Hatimlerime dön</button>

      <MushafView
        :page="page"
        :reader="settings"
        @update:reader="updateReader"
        @edit-hatim="editHatim = true"
        :hatim-name="readingHatim?.niyet ?? ''"
        :focus-verse="focusVerse"
        :read="read"
        :jump="jump"
        @update:page="page = $event"
        @toggle-read="toggle"
        @info="infoSurah = $event"
        @settings="readingSettings = true"
        @pick="picker = true"
        :listening="player.barOpen.value"
        @listen="toggleBar"
        @ayah="onAyahTap"
        :immersive="immersive"
        @update:immersive="immersive = $event"
      >
        <template #jump><GoTo v-if="!immersive" @go="goTo" /></template>

        <template #bar>
        <ListenBar
          v-if="player.barOpen.value"
          :page="page"
          :start="focusVerse"
          :reader="settings"
          @update:reader="updateReader"
          :hatim-id="reading"
          @play="startPlayback"
          @pick-reciter="reciterPick = true"
          @expand="playerOpen = true"
        />
        </template>
      </MushafView>
    </template>

    <HatimPanel v-else-if="tab === 'hatim'" @read="openHatim" />
    <ClipGrid v-else-if="tab === 'kiraatler'" />
    <SavedVerses v-else @open="openSavedVerse" />

    <ReciterSheet
      :open="reciterPick"
      :value="settings.quranReciter"
      @close="reciterPick = false"
      @select="selectReciter"
    />

    <SurahInfoSheet
      :open="infoSurah !== null"
      :surah="infoSurah"
      @close="infoSurah = null"
    />

    <ReadingSettings
      :open="readingSettings"
      :reader="settings"
      :arabic-hidden="settings.quranArabicHidden && mealPicked.length > 0"
      @close="readingSettings = false"
      @update:reader="updateReader"
      @update:arabic-hidden="setArabicHidden"
      @toggle-meal="toggleMeal"
      @clear-meals="clearMeals"
    />

    <PlayerSheet
      :open="playerOpen"
      :reader="settings"
      @close="playerOpen = false"
      @pick-reciter="playerOpen = false; reciterPick = true"
    />

    <BottomSheet :open="editHatim && !!readingHatim" label="Hatmi düzenle" @close="editHatim = false" @keydown.esc.stop="editHatim = false">
      <template #head>Hatmi düzenle</template>
      <div v-if="editHatim && readingHatim" class="hatim-edit">
        <HatimForm :hatim="readingHatim" @submit="saveHatim" @cancel="editHatim = false" />
      </div>
    </BottomSheet>

    <!-- Hızlı erişim kısayolları seçicinin İÇİNDE: ⋯ kutusunda hat ve
         yazı boyu ayarlarının yanında alakasız duruyorlardı. Oysa
         "Yasin'e git" ile "42. sayfaya git" aynı iştir. Hatim
         okuyucusunda gizli: orada sıralı okunuyor, sıçramak akışı
         bozar. -->
    <PickerSheet
      :open="picker"
      :page="page"
      :shortcuts="readingHatim ? [] : QURAN_SHORTCUTS"
      @close="picker = false"
      @go="goTo"
      @shortcut="goShortcut"
    />
  </div>
</template>

<style scoped>
.quran-page { padding-bottom: 2rem; }
.hatim-edit { padding: 0.45rem 0.8rem 0.85rem; }

/* Tam ekran okuma: sayfa kabuğun dışına çıkar ve ekranı kaplar.
   Gezinme çubuğunun üstünü örter — App.vue'ya dokunmadan, çünkü bu
   bir ROTA özelliği değil, sayfanın geçici bir kipi.

   Zemin mat kurulur: `--surface` bazı paletlerde saydam ve altındaki
   gezinme çubuğu sayfanın içinden görünüyor. */
.quran-page.immersive {
  position: fixed;
  inset: 0;
  z-index: 50;
  /* Güvenli alan ÜSTTE de gerekli: ana ekrana eklenmiş uygulamada
     `inset: 0` durum çubuğunun/çentiğin altına giriyor ve sayfanın
     tepesindeki denetim şeridi örtülüyor. */
  padding:
    calc(0.4rem + env(safe-area-inset-top))
    calc(0.6rem + env(safe-area-inset-right))
    calc(0.4rem + env(safe-area-inset-bottom))
    calc(0.6rem + env(safe-area-inset-left));
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background-color: var(--bg);
  background-image: linear-gradient(var(--surface), var(--surface));
}

.quran-page.immersive :deep(.mushaf) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

/* Meal açıksa sayfanın altında kalır ve kaydırılır; kapalıyken
   kaydırılacak bir şey olmaz. */
.quran-page.immersive :deep(.sheet) {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

/* Hayalet başlık bu sayfada daha küçük: okuma sayfası zaten başlık,
   sekme, konum, araç şeridi ve dinleme şeridi taşıyor; 4em'lik "kur'an"
   mushafı ekranın yarısına itiyordu. Global `.page-title` değişmez —
   öbür sayfalarda o ölçü kompozisyonun kendisi. */
.head .page-title { font-size: 2.4em; margin: 0; }

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 0.75rem;
}

.tabs { display: inline-flex; flex-wrap: wrap; gap: 0.4rem; }

.tab {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font: inherit;
  font-size: 0.75rem;
  padding: 0.35rem 0.75rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
}

.tab-short { display: none; }

/* Mobil: başlık görünmez (alt gezinme zaten "Kur'an" diyor, ekran okuyucu
   için durur) ve dört sekme kaymadan tek satırda, bitişik bir şerit. */
@media (max-width: 899px) {
  .head { margin-bottom: 0.5rem; }
  .head .page-title { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .tabs { display: flex; flex-wrap: nowrap; gap: 0; width: 100%; border: 1px solid var(--border); border-radius: 8px; padding: 2px; }
  .tab { flex: 1 1 auto; justify-content: center; min-height: 2.1rem; padding: 0 0.3rem; border: 0; font-size: clamp(0.62rem, 3.1vw, 0.78rem); white-space: nowrap; }
  .tab svg, .tab-full { display: none; }
  .tab-short { display: inline; }
}

.tab.on {
  background: var(--text);
  border-color: var(--text);
  color: var(--bg);
}

.back {
  font: inherit;
  font-size: 0.75rem;
  padding: 0.35rem 0.7rem;
  margin-bottom: 0.6rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
}

.back:hover { color: var(--text); border-color: var(--text); }

</style>
