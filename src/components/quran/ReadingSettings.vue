<script setup>
import { computed, ref, watch } from 'vue'
import { AUTHORS, DEFAULT_AUTHOR } from '@/data/kuranMeta'
import { MEAL_FONTS } from '@/data/mealFonts'
import { QURAN_FONTS } from '@/data/quranFonts'
import { getFont } from '@/data/shareFonts'
import { ensureFont } from '@/composables/useShareFonts'
import { MUSHAF_SCRIPTS, scriptById } from '@/utils/qpc'
import BottomSheet from '@/components/ui/BottomSheet.vue'

/**
 * Okuma ayarları — Arapça ve meal, iki sekmede AYNI kalıpla: üstte
 * göster/gizle, altında yazı tipi, sonra o metne özgü olanlar.
 *
 * Önce dağınıktı: Arapça yazı tipi ⋯ kutusunda, meal yazı tipi meal
 * listesinin içinde, "Arapça kapalı" da yine meal listesindeydi.
 *
 * Mushaf görünümü basılı sayfanın kendi fontuyla çizilir: orada yazı
 * tipi ve boyut çalışmaz, yerlerine hat (baskı) seçimi gelir; renkli
 * tecvit de orada ayrı bir hattır (1441H).
 */
const props = defineProps({
  open: { type: Boolean, default: false },
  /** Etkin okuyucu profili: serbest okuma ya da hatim. */
  reader: { type: Object, required: true },
  arabicHidden: Boolean,
})
const emit = defineEmits(['close', 'update:reader', 'update:arabic-hidden', 'toggle-meal', 'clear-meals'])

const tab = ref('arapca')
const TABS = [{ id: 'arapca', label: 'Arapça' }, { id: 'meal', label: 'Meal' }]
const flowing = computed(() => ['esnek', 'ayet'].includes(props.reader.quranView))
const set = (key, value) => emit('update:reader', key, value)
const family = (id) => getFont(id).family

// Örnekler kendi yazılarıyla görünsün diye aileler panel açılınca iner.
watch(() => props.open && tab.value === 'arapca' && flowing.value, (show) => {
  if (show) for (const f of QURAN_FONTS) ensureFont(f.id)
})
watch(() => props.open && tab.value === 'meal', (show) => {
  if (show) for (const f of MEAL_FONTS) if (f.font) ensureFont(f.font)
})

const meals = computed(() => props.reader.quranMeals)
const LANGS = { tr: 'Türkçe', en: 'İngilizce' }
const groups = Object.entries(LANGS).map(([lang, label]) => ({ label, list: AUTHORS.filter((a) => a.lang === lang) }))

// Meal kapatılıp açılınca son seçim geri gelir, varsayılana dönülmez.
let lastMeals = []
function toggleMeals() {
  if (meals.value.length) {
    lastMeals = [...meals.value]
    emit('clear-meals')
  } else {
    set('quranMeals', lastMeals.length ? lastMeals : [DEFAULT_AUTHOR])
  }
}
</script>

<template>
  <BottomSheet :open="open" label="Okuma ayarları" @close="emit('close')" @keydown.esc="emit('close')">
    <template #head>
      <div class="tabs" role="group" aria-label="Ayarlanan metin">
        <button v-for="t in TABS" :key="t.id" type="button" :class="{ on: tab === t.id }" :aria-pressed="tab === t.id" @click="tab = t.id">{{ t.label }}</button>
      </div>
    </template>

    <div v-if="tab === 'arapca'" class="body">
      <template v-if="flowing">
        <p class="sample" dir="rtl" lang="ar" :style="{ fontFamily: family(reader.quranFont), fontSize: `${1.6 * reader.quranFontSize / 100}rem` }">
          بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
        </p>

        <button type="button" class="line" role="switch" :aria-checked="!arabicHidden" @click="emit('update:arabic-hidden', !arabicHidden)">
          Göster<span class="switch" aria-hidden="true" />
        </button>
        <label class="line">
          Boyut
          <input
            class="size" type="range" min="70" max="180" step="10" :value="reader.quranFontSize"
            :aria-valuetext="`%${reader.quranFontSize}`" @input="set('quranFontSize', Number($event.target.value))"
          />
          <span class="val">%{{ reader.quranFontSize }}</span>
        </label>
        <button type="button" class="line" role="switch" :aria-checked="reader.quranTajweed" @click="set('quranTajweed', !reader.quranTajweed)">
          Renkli tecvit<span class="switch" aria-hidden="true" />
        </button>

        <p class="group">Yazı tipi</p>
        <div class="tiles two">
          <button v-for="f in QURAN_FONTS" :key="f.id" type="button" class="tile" :class="{ on: reader.quranFont === f.id }" :aria-pressed="reader.quranFont === f.id" @click="set('quranFont', f.id)">
            <span class="tile-ar" dir="rtl" lang="ar" :style="{ fontFamily: family(f.id) }">ٱلرَّحْمَٰنِ</span>
            <span>{{ f.label }}</span>
          </button>
        </div>
      </template>

      <template v-else>
        <p class="group">Hat</p>
        <div class="tiles two">
          <button v-for="s in MUSHAF_SCRIPTS" :key="s.id" type="button" class="tile" :class="{ on: scriptById(reader.quranScript).id === s.id }" :aria-pressed="scriptById(reader.quranScript).id === s.id" @click="set('quranScript', s.id)">
            <span class="tile-main">{{ s.label }}</span><span class="note">{{ s.note }}</span>
          </button>
        </div>
        <p class="note pad">Yazı tipi ve boyut Esnek ve Ayet ayet görünümlerinde değiştirilir.</p>
      </template>
    </div>

    <div v-else class="body">
      <button type="button" class="line" role="switch" :aria-checked="meals.length > 0" @click="toggleMeals">
        Göster<span class="switch" aria-hidden="true" />
      </button>

      <p class="group">Yazı tipi</p>
      <div class="tiles">
        <button v-for="f in MEAL_FONTS" :key="f.id" type="button" class="tile" :class="{ on: reader.quranMealFont === f.id }" :aria-pressed="reader.quranMealFont === f.id" :style="{ fontFamily: f.family }" @click="set('quranMealFont', f.id)">
          <span class="tile-main">{{ f.label }}</span>
        </button>
      </div>

      <!-- Çoklu seçim: satıra dokunmak meali açar/kapatır, panel açık kalır. -->
      <template v-for="g in groups" :key="g.label">
        <p class="group">{{ g.label }}</p>
        <button v-for="a in g.list" :key="a.id" type="button" class="line" role="checkbox" :aria-checked="meals.includes(a.id)" @click="emit('toggle-meal', a.id)">
          {{ a.name }}<span class="tick" aria-hidden="true">{{ meals.includes(a.id) ? '✓' : '' }}</span>
        </button>
      </template>
    </div>
  </BottomSheet>
</template>

<style scoped>
.tabs { display: flex; gap: 2px; padding: 2px; border: 1px solid var(--border); border-radius: 8px; }
.tabs button {
  flex: 1;
  min-height: 2rem;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text-muted);
  font: inherit;
  font-size: 0.82rem;
  cursor: pointer;
}
.tabs .on { background: var(--text); color: var(--bg); }

/* Sekme değişince panel boy değiştirip zıplamasın. */
.body { min-height: min(25rem, 60dvh); padding: 0 0.8rem 0.8rem; }

.sample {
  display: grid;
  place-items: center;
  height: 5.2rem; /* en büyük boyutta da aynı: denetimler yerinde durur */
  margin: 0;
  overflow: hidden;
  line-height: 1.6;
  white-space: nowrap;
}

.line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.8rem;
  width: 100%;
  min-height: 2.75rem;
  padding: 0;
  border: 0;
  border-top: 1px solid var(--border);
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 0.88rem;
  text-align: start;
  cursor: pointer;
}
.group + .line { border-top: 0; }

.switch { position: relative; flex: none; width: 2.4rem; height: 1.4rem; border-radius: 999px; background: color-mix(in srgb, var(--text) 25%, transparent); transition: background 0.15s; }
.switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: calc(1.4rem - 4px); height: calc(1.4rem - 4px); border-radius: 50%; background: var(--bg); transition: transform 0.15s; }
[aria-checked="true"] > .switch { background: var(--accent-ui); }
[aria-checked="true"] > .switch::after { transform: translateX(1rem); }

.size { flex: 1; min-width: 0; accent-color: var(--accent-ui); }
.val { min-width: 2.8rem; text-align: end; font-size: 0.75rem; font-variant-numeric: tabular-nums; color: var(--text-muted); }
.tick { color: var(--accent-ui); }

.group { margin: 0.9rem 0 0.4rem; font-size: 0.75rem; color: var(--text-muted); }
.tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.4rem; }
.tiles.two { grid-template-columns: 1fr 1fr; }
.tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.1rem;
  min-height: 2.75rem;
  padding: 0.4rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: transparent;
  color: var(--text);
  font-family: var(--font1);
  font-size: 0.72rem;
  cursor: pointer;
}
.tile.on { border-color: var(--accent-ui); background: color-mix(in srgb, var(--accent-ui) 12%, transparent); }
.tile-ar { font-size: 1.4rem; line-height: 1.7; }
.tile-main { font-size: 0.9rem; }
.note { font-size: 0.7rem; line-height: 1.4; color: var(--text-muted); }
.pad { margin: 0.8rem 0 0; }
.line:focus-visible, .tile:focus-visible, .tabs button:focus-visible { outline: 2px solid var(--accent-ui); outline-offset: -2px; }
</style>
