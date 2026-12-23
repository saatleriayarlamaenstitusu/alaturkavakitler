<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import BottomSheet from '@/components/ui/BottomSheet.vue'
import { useSettingsStore } from '@/stores/settings'
import { getFont } from '@/data/shareFonts'
import { authorById } from '@/data/kuranMeta'
import { showsArabic } from '@/data/hatimReader'
import { mealFontById } from '@/data/mealFonts'
import { fetchVerse, eastern } from '@/utils/kuran'
import { verseTajweed } from '@/utils/qpc'
import { ensureFont } from '@/composables/useShareFonts'
import { hasTimings } from '@/utils/recitation'
import {
  playing, loading, error, reciter, reciterId, surahName,
  curSurah, curVerse, position, duration, repeat,
  toggle, step, seekTo, stop, setRepeat,
} from '@/stores/recitation'
import { infoOf } from '@/data/surahInfo'

/**
 * Oynatıcı ekranı.
 *
 * Şerit (`ListenBar`) okurken bakılan yerdir: tek satır, yalnızca
 * dur/kalk ve kârî. Ama bir de "yalnızca dinleniyor" hâli var —
 * sesi bir yere sarmak, okunan ayeti ve mealini görmek, ayet ayet
 * ilerlemek. Bunlar şeride sığmıyor ve sığdırılsa şerit mushafın
 * üstünde bir denetim paneline dönüyordu.
 *
 * Alt sayfa olarak açılıyor, yani okunan sayfanın üstüne biniyor ve
 * kapanınca mushaf olduğu gibi kalıyor. Kabuk ortak (`BottomSheet`) —
 * dördüncü müşterisi bu.
 *
 * Ayet metni `fetchVerse` ile gelir ve o katman önbellekli: aynı ayet
 * ikinci kez istendiğinde ağa çıkılmaz, yani ayet ayet ilerlemek her
 * adımda bir istek demek değil.
 */
const props = defineProps({
  open: { type: Boolean, default: false },
  reader: { type: Object, default: null },
})
const emit = defineEmits(['close', 'pick-reciter'])

const globalSettings = useSettingsStore()
const settings = computed(() => props.reader ?? globalSettings)
const showArabic = computed(() => showsArabic(settings.value))
const arFamily = computed(() => getFont(settings.value.quranFont).family)
const trFamily = computed(() => mealFontById(settings.value.quranMealFont).family)
const follows = computed(() => hasTimings(reciterId.value))

const verse = ref(null)
const verseErr = ref('')
const tajweed = ref('')

/**
 * Okunan ayetin Arapça yazı tipi.
 *
 * Okuma sayfasındaki yazı tipi seçimi BURAYA da uygulanıyor: font
 * yalnızca sayfada yüklüyse (ensureFont) popup'ta da aynı hat basılır.
 */
onMounted(() => ensureFont(settings.value.quranFont))
watch(() => settings.value.quranFont, (id) => ensureFont(id))

/**
 * Okunan ayetin TECVİTLİ metni.
 *
 * Akan metinde de aynı şey yapılıyor (MushafView `loadTajweed`): tecvit
 * açıksa metin quran.com'un işaretlemesiyle gelir, kapalıysa düz metin
 * basılır. İki metin AYNI kaynaktan değil (biri bizim vekilimiz, öteki
 * quran.com) ama akan görünümde de bu ikili var — burada da aynı
 * davranış, aynı yazı.
 */
async function loadTajweed(s, v, isCurrent) {
  if (!showArabic.value || !settings.value.quranTajweed) { tajweed.value = ''; return }
  try {
    const html = await verseTajweed(s, v)
    if (isCurrent()) tajweed.value = html
  } catch {
    // Tecvit gelmezse düz metin basılır; dinlemeyi engellemek için bir
    // sebep yok.
    if (isCurrent()) tajweed.value = ''
  }
}

/**
 * Okunan ayetin metni ve mealleri.
 *
 * Yalnızca sayfa AÇIKKEN istenir: kapalıyken her ayet değişiminde
 * istek atmak, görünmeyen bir şey için ağ trafiği demek.
 */
watch(
  [() => props.open, follows, curSurah, curVerse, () => settings.value.quranMeals, () => settings.value.quranTajweed, showArabic],
  async (_current, _previous, onCleanup) => {
    if (!props.open || !curSurah.value) return
    // Hangi ayetin okunduğu bilinmiyorsa ayet basılmaz: hep 1. ayet duruyordu.
    if (!follows.value) { verse.value = null; verseErr.value = ''; return }
    const want = { s: curSurah.value, v: curVerse.value || 1 }
    let current = true
    onCleanup(() => { current = false })
    loadTajweed(want.s, want.v, () => current)
    try {
      verseErr.value = ''
      const got = await fetchVerse(want.s, want.v, settings.value.quranMeals)
      // Aynı ayetin meal listesi de istek sürerken değişebilir.
      if (current)
        verse.value = { ...got, no: want.v }
    } catch (e) {
      if (current) verseErr.value = e.message ?? 'Ayet alınamadı'
    }
  },
  { immediate: true, deep: true },
)

const meals = computed(() => {
  if (!verse.value) return []
  return settings.value.quranMeals
    .map((id) => ({ id, name: authorById(id)?.name ?? '', text: verse.value.trs?.[id] ?? '' }))
    .filter((m) => m.text)
})

const clock = (sec) => {
  if (!Number.isFinite(sec) || sec < 0) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

const left = computed(() => (duration.value ? duration.value - position.value : 0))
const onSeek = (e) => seekTo(Number(e.target.value))

// ── Tekrar: kapalı / okunan ayet / aralık. Aralık okunan ayetten başlar.
const verseCount = computed(() => infoOf(curSurah.value)?.verses ?? 1)
const repeatMode = computed(() => (!repeat.value ? 'off' : repeat.value.from === repeat.value.to ? 'verse' : 'range'))
function pickRepeat(mode) {
  const v = curVerse.value || 1
  if (mode === 'off') setRepeat(null)
  else if (mode === 'verse') setRepeat({ from: v, to: v })
  else setRepeat({ from: v, to: Math.min(v + 2, verseCount.value) })
}
function editRange(key, e) {
  const n = Math.min(verseCount.value, Math.max(1, Math.round(Number(e.target.value)) || 1))
  const r = { ...repeat.value, [key]: n }
  setRepeat(r)
  // Okunan ayet yeni aralığın dışında kaldıysa aralığın başına geç.
  if (curVerse.value < repeat.value.from || curVerse.value > repeat.value.to) {
    step(repeat.value.from - (curVerse.value || 1))
  }
}
</script>

<template>
  <BottomSheet :open="open" label="Oynatıcı" @close="emit('close')">
    <template #head>
      <span class="title">Dinle</span>
      <button class="who" @click="emit('pick-reciter')">
        {{ reciter?.name ?? 'Kârî seç' }}
        <span v-if="reciter?.style" class="who-style">· {{ reciter.style }}</span>
        <span class="caret">▾</span>
      </button>
    </template>

    <div class="body">
      <p class="where">
        <span class="where-main">{{ curSurah }}. {{ surahName }}</span>
        <span v-if="curVerse" class="where-sub">{{ curVerse }}. ayet</span>
      </p>

      <p v-if="!follows" class="note">Bu kârîde ayet takibi yok: ses çalar ama okunan ayet işaretlenmez.</p>
      <p v-else-if="error" class="note note--warn">{{ error }}</p>

      <!-- Okunan ayet ve karşılığı. Dinlerken mushafa bakmıyorsan
           okunanın ne olduğu da burada yazmalı. -->
      <section v-if="verse" class="verse">
        <p
          v-if="showArabic"
          class="ar"
          dir="rtl"
          lang="ar"
          :style="{ fontFamily: arFamily, '--quran-scale': settings.quranFontSize / 100 }"
        >
          <span v-if="tajweed" class="ar-text" v-html="tajweed" />
          <template v-else>{{ verse.ar }}</template>
          <span class="ar-no">{{ eastern(verse.no) }}</span>
        </p>
        <p
          v-for="m in meals"
          :key="m.id"
          class="tr"
          :style="{ fontFamily: trFamily }"
        >
          <span v-if="meals.length > 1" class="tr-who">{{ m.name }}</span>
          {{ m.text }}
        </p>
      </section>
      <p v-else-if="verseErr" class="note note--warn">{{ verseErr }}</p>
    </div>

    <!-- Denetimler panelin DİBİNE yapışık: ayet metni değiştikçe uzunluğu
         değişiyor ve denetimler metnin altındayken/üstündeyken her ayette
         yer değiştiriyordu. Metin üstte kayar, denetim yerinde kalır. -->
    <div class="dock">
      <!-- Sürgü: sesin neresinde olduğunu göstermek kadar oraya
           gitmeyi de sağlıyor. Sarılınca okunan ayet yeniden çözülür
           (bkz. stores/recitation `seekTo`) — ses bir yeri okurken
           mushafın başka bir yeri göstermesi en çok şaşırtan şeydi. -->
      <div class="seek">
        <input
          class="range"
          type="range"
          min="0"
          :max="duration || 0"
          step="1"
          :value="Math.min(position, duration || 0)"
          :disabled="!duration"
          aria-label="Kıraati sar"
          @input="onSeek"
        />
        <div class="times">
          <span>{{ clock(position) }}</span>
          <span>−{{ clock(left) }}</span>
        </div>
      </div>

      <!-- Denetimler ORTADA: solda duruyorlardı ve sayfanın sağ yarısı
           boş kalıyordu. -->
      <div class="controls">
        <button class="ctl" :disabled="!follows || (curVerse || 1) <= 1" aria-label="Önceki ayet" @click="step(-1)">⏮</button>
        <button class="ctl ctl--main" :disabled="loading" :aria-label="playing ? 'Duraklat' : 'Devam et'" @click="toggle()">
          {{ playing ? '❙❙' : '▶' }}
        </button>
        <button class="ctl" :disabled="!follows" aria-label="Sonraki ayet" @click="step(1)">⏭</button>
      </div>

      <div v-if="follows" class="repeat" role="group" aria-label="Tekrar">
        <span class="rep-label">Tekrar</span>
        <button
          v-for="[id, label] in [['off', 'Kapalı'], ['verse', 'Ayet'], ['range', 'Aralık']]" :key="id"
          type="button" class="rep" :class="{ on: repeatMode === id }" :aria-pressed="repeatMode === id"
          @click="pickRepeat(id)"
        >{{ label }}</button>
        <span v-if="repeatMode === 'range'" class="rep-range">
          <input type="number" min="1" :max="verseCount" :value="repeat.from" aria-label="İlk ayet" @change="editRange('from', $event)" />
          –
          <input type="number" min="1" :max="verseCount" :value="repeat.to" aria-label="Son ayet" @change="editRange('to', $event)" />
        </span>
        <span v-else-if="repeatMode === 'verse'" class="rep-range">{{ repeat.from }}. ayet</span>
      </div>
      <button class="quit" @click="stop(); emit('close')">Kıraati durdur</button>
    </div>
  </BottomSheet>
</template>

<style scoped>
.title {
  font-size: 0.62rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.who {
  margin-left: 0.6rem;
  font: inherit;
  font-size: 0.8rem;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--text);
  cursor: pointer;
}

.who-style, .caret { font-size: 0.62rem; color: var(--text-muted); }

.body { padding: 0.25rem 0.9rem 1rem; display: flex; flex-direction: column; gap: 0.9rem; min-height: 32dvh; }
/* Masaüstünde panel ortada durur, boyu değişince denetim de oynar:
   panel hep en büyük boyunda (70dvh) durur, uzun ayet kendi içinde kayar.
   42dvh ile Bakara 282 paneli büyütüp denetimi 81px kaydırıyordu (ölçüldü). */
@media (min-width: 900px) { .body { min-height: 70dvh; } }
/* Mat zemin: kayan ayet metni altından görünmesin. */
.dock {
  position: sticky;
  bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  padding: 0.75rem 0.9rem calc(0.9rem + env(safe-area-inset-bottom));
  border-top: 1px solid var(--border);
  background-color: var(--bg);
  background-image: linear-gradient(var(--surface), var(--surface));
}
.repeat { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.35rem; font-size: 0.75rem; }
.rep-label { color: var(--text-muted); margin-right: 0.2rem; }
.rep {
  padding: 0.3rem 0.65rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: var(--text);
  font: inherit;
  cursor: pointer;
}
.rep.on { border-color: var(--accent-ui); color: var(--accent-ui); }
.rep-range { display: inline-flex; align-items: center; gap: 0.25rem; margin-left: 0.3rem; color: var(--text-muted); }
.rep-range input {
  width: 3.2rem;
  padding: 0.25rem 0.3rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  font: inherit;
  text-align: center;
}

.where { display: flex; align-items: baseline; gap: 0.5rem; margin: 0; }

.where-main { font-size: 1.15rem; letter-spacing: -0.01em; }

.where-sub {
  font-size: 0.62rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.seek { display: flex; flex-direction: column; gap: 0.2rem; }

/* Sürgü kendi çizimiyle: yerel görünüm paletlerde okunmuyor (koyu
   zeminde koyu ray). Ray `--border`, tutamak aksan rengi. */
.range {
  width: 100%;
  height: 1.1rem;
  appearance: none;
  background: transparent;
  cursor: pointer;
}

.range::-webkit-slider-runnable-track {
  height: 3px;
  border-radius: 999px;
  background: var(--border);
}

.range::-moz-range-track { height: 3px; border-radius: 999px; background: var(--border); }

.range::-webkit-slider-thumb {
  appearance: none;
  width: 0.85rem;
  height: 0.85rem;
  margin-top: -0.3rem;
  border-radius: 50%;
  background: var(--accent-ui);
  border: none;
}

.range::-moz-range-thumb {
  width: 0.85rem;
  height: 0.85rem;
  border: none;
  border-radius: 50%;
  background: var(--accent-ui);
}

.range:disabled { opacity: 0.4; cursor: default; }

.times {
  display: flex;
  justify-content: space-between;
  font-size: 0.6rem;
  letter-spacing: 0.08em;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.controls { display: flex; align-items: center; justify-content: center; gap: 0.9rem; }

.quit {
  align-self: center;
  font: inherit;
  font-size: 0.65rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  padding: 0.3rem 0.6rem;
  border: none;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
}

.quit:hover { color: var(--primary); }

.ctl {
  flex: 0 0 auto;
  width: 2.4rem;
  height: 2.4rem;
  font: inherit;
  font-size: 0.85rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: var(--text);
  cursor: pointer;
}

.ctl:disabled { opacity: 0.3; cursor: default; }
.ctl--main { width: 3rem; height: 3rem; border-color: var(--accent-ui); }

.note { margin: 0; font-size: 0.7rem; line-height: 1.5; color: var(--text-muted); }
.note--warn { color: var(--primary); }

.verse {
  padding-top: 0.9rem;
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
}

/* Yazı boyutu okuma sayfasındaki AYNI ayardan geliyor: akan metinde
   `--quran-scale` 1.6rem tabanını ölçekliyor, burada 1.5rem tabanı
   ölçekleniyor. Ölçek yüzde (70–180), punto değil. */
.ar {
  margin: 0;
  font-size: calc(1.5rem * var(--quran-scale, 1));
  line-height: 2.2;
  text-align: right;
  color: var(--text);
}

.ar-no {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.5em;
  height: 1.5em;
  font-size: 0.5em;
  vertical-align: 0.5em;
  color: var(--accent-ui);
  border: 1px solid color-mix(in srgb, var(--accent-ui) 45%, transparent);
  border-radius: 50%;
}

.tr { margin: 0; font-size: 0.88rem; line-height: 1.65; color: var(--text); }

.tr-who {
  display: block;
  font-family: var(--font1);
  font-size: 0.55rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
  margin-bottom: 0.15rem;
}
</style>
