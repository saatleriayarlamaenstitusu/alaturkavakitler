<script setup>
import { computed, ref } from 'vue'
import { infoOf } from '@/data/surahInfo'
import { suraNameGlyph, ensureNameFont } from '@/utils/qpc'
import { clipsOfSurah } from '@/content'

/**
 * Sure başlığı — iki görünümün ortak bloğu.
 *
 * Mushafta sayfanın kendi süslemesi (tek glif) vardır ama o süsleme
 * Arapçadır: hangi sure olduğunu okuyabilen okur. Altına Türkçe ad,
 * anlamı ve künyesi konuyor — blok zeminli, çünkü sure başı sayfanın
 * içinde bir DURAK, akan metnin bir parçası değil.
 *
 * `variant`:
 *  - `mushaf` — süsleme glifi üstte, künye altında küçük
 *  - `flow`   — esnek görünümde süsleme yok, Türkçe ad başlıktır
 */
const props = defineProps({
  surah: { type: Number, required: true },
  name: { type: String, default: '' },
  variant: { type: String, default: 'flow' },
  /** Sure adı fontu yüklendiyse ailesi; yoksa glif basılmaz. */
  nameFont: { type: String, default: '' },
})
const emit = defineEmits(['info', 'play'])

// Arapça ad her görünümde sure adı fontuyla (QPC): mushaf sayfası fontu
// zaten yüklüyor, esnek görünüm burada ister. Gelene kadar düz metin.
const loaded = ref('')
ensureNameFont().then((f) => { loaded.value = f }).catch(() => {})
const glyphFont = computed(() => props.nameFont || loaded.value)

const info = computed(() => infoOf(props.surah))
const title = computed(() => info.value?.name ?? props.name)
// Seçme kıraatlerde bu sureden kesit varsa künyenin sonunda bir geçiş.
const clips = computed(() => clipsOfSurah(props.surah).length)
</script>

<template>
  <!-- Solda (alt alta, sola yaslı) ad, anlam ve künye; sağda Arapça ad.
       Bilgi ayrı bir "i" değil: adın kendisi künyeyi açar (yanında ›).
       Dinle ve kesitler künye satırının sonunda, yazılı küçük düğmeler. -->
  <div class="sh" :class="variant">
    <div class="sh-text">
      <button type="button" class="sh-name" :aria-label="`${title} sûresi hakkında`" @click="emit('info', surah)">
        {{ title }}<span class="sh-more" aria-hidden="true">›</span>
      </button>
      <span v-if="info" class="sh-meaning">{{ info.meaning }}</span>
      <span class="sh-meta">
        <template v-if="info">{{ info.place }} · {{ info.verses }} ayet</template>
        <button type="button" class="sh-chip" :aria-label="`${title} sûresini başından dinle`" @click="emit('play', surah)">
          <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6,3 21,12 6,21" /></svg>
          Dinle
        </button>
        <RouterLink
          v-if="clips" class="sh-chip" :to="`/kuran?b=kiraatler&sure=${surah}`"
          :aria-label="`Bu sureden ${clips} kıraat kesiti`"
        >{{ clips }} kesit</RouterLink>
      </span>
    </div>

    <span
      v-if="glyphFont"
      class="sh-ar sh-glyph"
      :style="{ fontFamily: glyphFont }"
      :aria-label="title"
    >{{ suraNameGlyph(surah) }}</span>
    <span v-else-if="info?.arabic" class="sh-ar" dir="rtl" lang="ar">{{ info.arabic }}</span>
  </div>
</template>

<style scoped>
/* Zemin mat kurulur: `--surface` bazı paletlerde saydam ve altındaki
   sayfa gradyanı bloğun içinden görünüyor. */
.sh {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  direction: ltr; /* mushaf sayfası rtl: sol/sağ burada sabit */
  text-align: start;
  background-color: var(--bg);
  background-image: linear-gradient(var(--surface), var(--surface));
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.5rem 0.75rem;
  font-family: var(--font1);
}

.sh.mushaf { margin: 0.1em 0; }
.sh.flow { margin-bottom: 1rem; }

.sh-text {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.15rem;
  min-width: 0;
}

.sh-name {
  display: inline-flex;
  align-items: baseline;
  gap: 0.3rem;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text);
  cursor: pointer;
}
.sh.flow .sh-name { font-size: 0.95rem; }
.sh-more { color: var(--text-muted); font-weight: 400; letter-spacing: 0; transition: transform 0.15s; }
.sh-name:hover .sh-more { color: var(--accent-ui); transform: translateX(2px); }

.sh-meaning {
  font-size: 0.72rem;
  color: var(--text-muted);
  font-style: italic;
}

.sh-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.6rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
}

/* Dinle ve kesitler aynı kalıpta: yazılı küçük hap. */
.sh-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  height: 1.2rem;
  padding: 0 0.45rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: var(--text-muted);
  font: inherit;
  font-size: 0.58rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  text-decoration: none;
  cursor: pointer;
}
.sh-chip:hover { border-color: var(--accent-ui); color: var(--text); }
.sh-chip svg { color: var(--accent-ui); }

.sh-ar {
  flex: none;
  font-family: var(--quran-ar, serif); /* okuyucunun seçtiği Arapça yazı */
  font-size: 2rem;
  line-height: 1.2;
  color: var(--text);
}
/* Mushafta glif sayfa fontunun boyunu izler (satıra oturur). */
.sh.mushaf .sh-glyph { font-size: 1em; line-height: 1.3; }
.sh.flow .sh-glyph { font-size: 2.2rem; line-height: 1.2; }
</style>
