<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getItem, getList } from '@/content'
import { infoOf } from '@/data/surahInfo'
import { useSeo, seoBreadcrumb, SEO_SITE } from '@/composables/useSeo'
import VerticalPlayer from '@/components/kiraat/VerticalPlayer.vue'
import {
  clipTitle, clipDescription, clipVideoObject, surahName, rangeLabel, readLink, clipLink, CLIPS_TAB,
} from '@/utils/kiraat'

const route = useRoute()
const router = useRouter()
const clip = computed(() => getItem('kiraatler', route.params.id))
const info = computed(() => (clip.value ? infoOf(clip.value.surah) : null))
const title = computed(() => (clip.value ? clipTitle(clip.value) : 'Kesit bulunamadı'))

const others = computed(() => getList('kiraatler').filter((c) => c.id !== clip.value?.id))
const sameSurah = computed(() => others.value.filter((c) => c.surah === clip.value?.surah))
const rest = computed(() => others.value.filter((c) => c.surah !== clip.value?.surah))

// Reel gibi geçiş: listenin sırasıyla, uçlarda başa/sona sarar. `replace`:
// geri tuşu kesitler arasında değil, listeye dönsün.
const dir = ref('next')
function go(step) {
  const list = getList('kiraatler')
  if (list.length < 2) return
  const i = list.findIndex((c) => c.id === clip.value?.id)
  dir.value = step > 0 ? 'next' : 'prev'
  router.replace(clipLink(list[(i + step + list.length) % list.length]))
}

const meta = computed(() => {
  const c = clip.value
  return c ? [c.reciter, c.makam && `${c.makam} makamı`, c.translations && `Meal: ${c.translations}`].filter(Boolean) : []
})

const links = computed(() => {
  const c = clip.value
  if (!c) return []
  // Kıraatin tamamı burada yok: oynatıcı şeridinin sağında zaten duruyor.
  return [
    c.youtube && { href: c.youtube, label: 'YouTube', icon: 'yt' },
    c.instagram && { href: c.instagram, label: 'Instagram', icon: 'ig' },
  ].filter(Boolean)
})

// Şeridin sağındaki kaynak: kıraatin tamamı varsa o, yoksa YouTube.
const playerLink = computed(() => {
  const c = clip.value
  if (c?.source) return { href: c.source, label: 'Tamamı' }
  if (c?.youtube) return { href: c.youtube, label: 'YouTube' }
  return null
})

// ── İndir: CDN başka bir kökende, `<a download>` orada yok sayılıp video
// yeni sekmede açılıyor. Dosya blob olarak alınır (CDN CORS izni veriyor);
// alınamazsa (ör. yerel geliştirme, izin yok) video yeni sekmede açılır.
const downloading = ref(false)
async function download() {
  const c = clip.value
  if (downloading.value) return
  downloading.value = true
  try {
    const res = await fetch(c.video)
    if (!res.ok) throw new Error(res.status)
    const url = URL.createObjectURL(await res.blob())
    const a = Object.assign(document.createElement('a'), { href: url, download: `${c.id}.mp4` })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch {
    window.open(c.video, '_blank', 'noopener')
  } finally {
    downloading.value = false
  }
}

// ── Paylaş: sistem paylaşımı, yoksa bağlantı panoya.
const copied = ref(false)
async function share() {
  const c = clip.value
  const url = `${SEO_SITE.url}${clipLink(c)}`
  if (navigator.share) {
    try { await navigator.share({ title: clipTitle(c), text: clipDescription(c), url }) } catch { /* vazgeçildi */ }
    return
  }
  try {
    await navigator.clipboard.writeText(url)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch { /* pano izni yok */ }
}

useSeo({
  title,
  description: computed(() => (clip.value ? clipDescription(clip.value) : '')),
  path: computed(() => `/kuran/kiraat/${route.params.id}`),
  jsonLd: computed(() => {
    const c = clip.value
    if (!c) return []
    return [
      seoBreadcrumb([{ name: "Kur'an", path: '/kuran' }, { name: clipTitle(c), path: clipLink(c) }]),
      { ...clipVideoObject(c, SEO_SITE.url), publisher: { '@id': SEO_SITE.orgId } },
    ]
  }),
})
</script>

<template>
  <div class="kiraat-detail">
    <RouterLink :to="CLIPS_TAB" class="back">← Seçme kıraatler</RouterLink>

    <template v-if="clip">
      <Transition :name="`reel-${dir}`" mode="out-in">
      <VerticalPlayer
        :key="clip.id" :src="clip.video" :poster="clip.poster"
        :title="`${surahName(clip)} ${rangeLabel(clip)}`"
        :subtitle="[clip.reciter, clip.makam].filter(Boolean).join(' · ')"
        :link="playerLink"
        autoplay
        @next="go(1)" @prev="go(-1)"
      />
      </Transition>

      <header class="head">
        <h1>{{ surahName(clip) }} <span class="range">{{ rangeLabel(clip) }}</span>
          <span v-if="info" class="ar" lang="ar">{{ info.arabic }}</span></h1>
        <p class="meta">{{ meta.join(' · ') }}</p>
        <p v-if="clip.note" class="note">{{ clip.note }}</p>
      </header>

      <div class="actions">
        <RouterLink :to="readLink(clip)" class="action main">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13" /></svg>
          Ayetleri oku
        </RouterLink>
        <button type="button" class="action" :disabled="downloading" @click="download">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" /></svg>
          {{ downloading ? 'İndiriliyor…' : 'İndir' }}
        </button>
        <button type="button" class="action" @click="share">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5.5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="18.5" r="2.5" /><path d="M8.2 10.8l7.6-4M8.2 13.2l7.6 4" /></svg>
          {{ copied ? 'Kopyalandı' : 'Paylaş' }}
        </button>
        <!-- Marka bağlantıları yalnızca ikon: altı düğme tek satıra sığsın. -->
        <a
          v-for="l in links" :key="l.href" :href="l.href" class="action" :class="{ icon: l.icon }"
          target="_blank" rel="noopener" :aria-label="l.label" :title="l.label"
        >
          <svg v-if="l.icon === 'yt'" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z" /></svg>
          <svg v-else-if="l.icon === 'ig'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" stroke="none" /></svg>
          <template v-else>{{ l.label }} ↗</template>
        </a>
      </div>

      <section v-if="sameSurah.length" class="more">
        <h2>Bu sureden kesitler</h2>
        <RouterLink v-for="c in sameSurah" :key="c.id" :to="clipLink(c)" class="row">
          <img :src="c.poster" alt="" loading="lazy" />
          <span><b>{{ surahName(c) }} {{ rangeLabel(c) }}</b><small>{{ c.reciter }}<template v-if="c.makam"> · {{ c.makam }}</template></small></span>
        </RouterLink>
      </section>
      <section v-if="rest.length" class="more">
        <h2>Diğer kesitler</h2>
        <RouterLink v-for="c in rest" :key="c.id" :to="clipLink(c)" class="row">
          <img :src="c.poster" alt="" loading="lazy" />
          <span><b>{{ surahName(c) }} {{ rangeLabel(c) }}</b><small>{{ c.reciter }}<template v-if="c.makam"> · {{ c.makam }}</template></small></span>
        </RouterLink>
      </section>
    </template>

    <p v-else class="missing">Bu kesit bulunamadı. <RouterLink :to="CLIPS_TAB">Bütün kesitler</RouterLink></p>
  </div>
</template>

<style scoped>
.kiraat-detail { padding: 0.5rem 0 2rem; }
.back { display: inline-block; margin-bottom: 0.75rem; color: var(--text-muted); font-size: 0.85rem; text-decoration: none; }
.back:hover { color: var(--text); }

.head { max-width: 32rem; margin: 0.9rem auto 0; }
.head h1 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.4rem; margin: 0; font-size: 1.25rem; font-weight: 600; }
.range { font-weight: 400; color: var(--text-muted); }
.ar { margin-left: auto; font-size: 1.15rem; font-weight: 400; color: var(--text-muted); }
.meta { margin: 0.2rem 0 0; font-size: 0.8rem; color: var(--text-muted); }
.note { margin: 0.7rem 0 0; line-height: 1.6; font-size: 0.9rem; }

.actions { display: flex; flex-wrap: wrap; gap: 0.35rem; max-width: 32rem; margin: 0.8rem auto 0; }
.action {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.45rem 0.6rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 0.8rem;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
}
.action:hover { border-color: var(--accent-ui); }
.action:disabled { opacity: 0.6; cursor: progress; }
.action.icon { width: 2.1rem; height: 2.1rem; padding: 0; justify-content: center; }
.action.main { border-color: var(--accent-ui); color: var(--accent-ui); }

.more { max-width: 32rem; margin: 1.6rem auto 0; }
.more h2 { margin: 0 0 0.6rem; font-size: 0.7rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--text-muted); }
.row { display: flex; gap: 0.75rem; align-items: center; padding: 0.4rem 0; color: var(--text); text-decoration: none; }
.row img { width: 3.2rem; aspect-ratio: 9 / 16; object-fit: cover; border-radius: 6px; background: #000; }
.row span { display: flex; flex-direction: column; gap: 0.15rem; font-size: 0.88rem; }
.row small { color: var(--text-muted); font-size: 0.75rem; }
.missing { color: var(--text-muted); }

/* Kesit geçişi: sonraki aşağıdan, önceki yukarıdan gelir. */
.reel-next-enter-active, .reel-next-leave-active,
.reel-prev-enter-active, .reel-prev-leave-active { transition: transform 0.18s ease, opacity 0.18s ease; }
.reel-next-enter-from, .reel-prev-leave-to { transform: translateY(12%); opacity: 0; }
.reel-next-leave-to, .reel-prev-enter-from { transform: translateY(-12%); opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .reel-next-enter-active, .reel-next-leave-active,
  .reel-prev-enter-active, .reel-prev-leave-active { transition: none; }
}
</style>
