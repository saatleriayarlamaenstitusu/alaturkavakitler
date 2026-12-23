<script setup>
import { computed } from 'vue'
import { infoOf } from '@/data/surahInfo'
import BottomSheet from '@/components/ui/BottomSheet.vue'
import { pageOfSurah, juzOfPage } from '@/utils/mushaf'
import { clipsOfSurah } from '@/content'
import { rangeLabel } from '@/utils/kiraat'

/**
 * Sure künyesi.
 *
 * Burada UYDURMA METİN YOK ve bu bilinçli: quran.com'un sure tanıtım
 * metni yalnızca İngilizce (dil parametresi yok sayılıyor, ölçüldü),
 * Türkçesini kendimiz yazmak 114 surede doğruluğu denetlenemeyen bir
 * metin yığını demek. Onun yerine doğrulanabilir künye veriliyor ve
 * asıl yazı için TDV İslam Ansiklopedisi'ne bağlanılıyor — maddenin
 * kendisi zaten Türkçe ve kaynaklı.
 */
const props = defineProps({
  open: { type: Boolean, default: false },
  surah: { type: Number, default: null },
})
const emit = defineEmits(['close'])

const info = computed(() => (props.surah ? infoOf(props.surah) : null))
const page = computed(() => (props.surah ? pageOfSurah(props.surah) : null))
const clips = computed(() => (props.surah ? clipsOfSurah(props.surah) : []))

// İki tonlu dolgu, gezinme ikonlarıyla aynı dil (NavIcon): soluk gövde + ayrıntı.
const ICONS = {
  mekke: ['M4 5h16v15H4z', 'M4 8.2h16v2.2H4zM13.4 13.2h3.4V20h-3.4z'],
  medine: ['M4 12h16v8H4z', 'M12 3c3.6 2.2 5.4 4.6 5.4 7.4H6.6C6.6 7.6 8.4 5.2 12 3zM10.4 15.4a1.6 1.6 0 0 1 3.2 0V20h-3.2z'],
  ayet: ['M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z', 'M7.8 8.8h8.4v1.8H7.8zM7.8 13.4h8.4v1.8H7.8z'],
  sira: ['M4 14h4v6H4zM10 9h4v11h-4z', 'M16 4h4v16h-4z'],
  sayfa: ['M5 3h14v18H5z', 'M8 7h8v1.7H8zM8 11.2h8v1.7H8zM8 15.4h5v1.7H8z'],
  cuz: ['M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z', 'M12 3a9 9 0 0 1 9 9h-9z'],
  besmele: ['M5.4 5.4h13.2v13.2H5.4zM12 2.6l9.4 9.4-9.4 9.4L2.6 12z', 'M12 8.6a3.4 3.4 0 1 1 0 6.8 3.4 3.4 0 0 1 0-6.8z'],
  yazi: ['M4 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z', 'M4 4a2 2 0 0 1 2-2h2.4v20H6a2 2 0 0 1-2-2zM11 6.6h6v1.6h-6zM11 11h6v1.6h-6z'],
  video: ['M5 5a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 19 5v14a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 19z', 'M9.8 8.2v7.6l6-3.8z'],
}

// Etiketler kendini anlatır: ayrı bir başlık sütunu tabloya dönüyordu.
const tags = computed(() => {
  const i = info.value
  if (!i) return []
  return [
    i.place === 'Mekke' ? ['mekke', 'Mekke’de indi'] : ['medine', 'Medine’de indi'],
    ['ayet', `${i.verses} ayet`],
    ['sira', `${i.order}. inen sure`],
    ['sayfa', `Sayfa ${page.value}`],
    ['cuz', `${juzOfPage(page.value)}. cüz`],
    // "Yok" iki surede iki ayrı şeydir: Fâtiha'da besmele surenin BİRİNCİ
    // AYETİDİR (o yüzden ayrıca basılmaz), Tevbe'de gerçekten yoktur.
    ['besmele', i.id === 1 ? 'Besmele birinci ayet' : i.bismillah ? 'Besmeleyle başlar' : 'Besmelesiz'],
  ]
})
</script>

<template>
  <BottomSheet :open="open" label="Sure hakkında" @close="emit('close')">
    <template #head>
      <span v-if="info" class="head">
        <span class="head-no">{{ info.id }}.</span>
        <span class="head-name">{{ info.name }}</span>
        <span class="head-ar" lang="ar" dir="rtl">{{ info.arabic }}</span>
      </span>
    </template>

    <div v-if="info" class="body">
      <p class="meaning">{{ info.meaning }}</p>

      <ul class="tags">
        <li v-for="[icon, text] in tags" :key="icon" class="tag">
          <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path class="back" :d="ICONS[icon][0]" /><path :d="ICONS[icon][1]" /></svg>
          {{ text }}
        </li>
      </ul>

      <a v-if="info.tdv" class="link" :href="info.tdv" target="_blank" rel="noopener">
        <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path class="back" :d="ICONS.yazi[0]" /><path :d="ICONS.yazi[1]" /></svg>
        <span class="link-text">
          <span>TDV İslam Ansiklopedisi’nde oku</span>
          <span class="link-sub">{{ info.name }} sûresi maddesi</span>
        </span>
        <span class="go" aria-hidden="true">↗</span>
      </a>

      <RouterLink v-if="clips.length" class="link" :to="`/kuran?b=kiraatler&sure=${surah}`" @click="emit('close')">
        <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path class="back" :d="ICONS.video[0]" /><path :d="ICONS.video[1]" /></svg>
        <span class="link-text">
          <span>Bu sureden kıraat kesitleri</span>
          <span class="link-sub">{{ clips.map((c) => `${rangeLabel(c)}. ayetler · ${c.reciter}`).join(' — ') }}</span>
        </span>
        <span class="go" aria-hidden="true">›</span>
      </RouterLink>
    </div>
  </BottomSheet>
</template>

<style scoped>
/* Sure bandıyla aynı ölçü: soluk numara, öne çıkan ad. */
.head { display: flex; align-items: baseline; gap: 0.3rem; font-size: 1.2rem; }
.head-no { color: var(--text-muted); }
.head-name { font-weight: 600; }
.head-ar { margin-left: 0.35rem; font-size: 1.05rem; color: var(--text-muted); }

.body { padding: 0.5rem 0.8rem 1rem; }
.meaning { margin: 0 0 0.8rem; font-size: 0.95rem; font-style: italic; color: var(--text-muted); }

.tags { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0; padding: 0; list-style: none; }
.tag {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.1rem;
  padding: 0 0.7rem 0 0.55rem;
  border-radius: 8px;
  background: color-mix(in srgb, var(--text) 7%, transparent);
  font-size: 0.82rem;
}
.ico { flex: none; width: 1.1rem; height: 1.1rem; fill: color-mix(in srgb, var(--accent-ui) 45%, var(--text)); } /* koyu modda yatsı rengi zeminde kayboluyordu */
.back { opacity: 0.35; }

.link {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  margin-top: 1rem;
  padding: 0.65rem 0.75rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  text-decoration: none;
  color: var(--text);
}
.link + .link { margin-top: 0.5rem; }
.link:hover { border-color: var(--accent-ui); }
.link .ico { width: 1.4rem; height: 1.4rem; }
.link-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.1rem; font-size: 0.85rem; }
.link-sub { font-size: 0.72rem; color: var(--text-muted); }
.go { color: var(--text-muted); }
</style>
