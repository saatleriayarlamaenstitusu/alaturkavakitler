<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { DateTime } from 'luxon'
import { getItem, getList } from '@/content'
import { infoOf } from '@/data/surahInfo'
import { useSeo, seoBreadcrumb, SEO_SITE } from '@/composables/useSeo'
import VerticalPlayer from '@/components/kiraat/VerticalPlayer.vue'
import { clipTitle, surahName, rangeLabel, durationLabel, readLink, clipLink, CLIPS_TAB } from '@/utils/kiraat'

const route = useRoute()
const clip = computed(() => getItem('kiraatler', route.params.id))
const info = computed(() => (clip.value ? infoOf(clip.value.surah) : null))
const title = computed(() => (clip.value ? clipTitle(clip.value) : 'Kesit bulunamadı'))

const others = computed(() => getList('kiraatler').filter((c) => c.id !== clip.value?.id))
const sameSurah = computed(() => others.value.filter((c) => c.surah === clip.value?.surah))
const rest = computed(() => others.value.filter((c) => c.surah !== clip.value?.surah))

const date = computed(() =>
  clip.value?.date ? DateTime.fromISO(clip.value.date).setLocale('tr').toFormat('d LLLL yyyy') : '')

const links = computed(() => {
  const c = clip.value
  if (!c) return []
  return [
    c.source && { href: c.source, label: 'Kıraatin tamamı', sub: 'Kaynağa git' },
    c.youtube && { href: c.youtube, label: 'YouTube', sub: 'Kanalda izle' },
    c.instagram && { href: c.instagram, label: 'Instagram', sub: 'Gönderiyi aç' },
  ].filter(Boolean)
})

// Şeridin sağındaki kaynak: kıraatin tamamı varsa o, yoksa YouTube.
const playerLink = computed(() => {
  const c = clip.value
  if (c?.source) return { href: c.source, label: 'Tamamı' }
  if (c?.youtube) return { href: c.youtube, label: 'YouTube' }
  return null
})

const description = computed(() => {
  const c = clip.value
  if (!c) return ''
  return `${clipTitle(c)} — ${c.reciter}${c.makam ? `, ${c.makam} makamı` : ''}. Arapça metin ile Türkçe ve İngilizce meal ekranda.`
})

useSeo({
  title,
  description,
  path: computed(() => `/kuran/kiraat/${route.params.id}`),
  jsonLd: computed(() => {
    const c = clip.value
    if (!c) return []
    return [
      seoBreadcrumb([{ name: "Kur'an", path: '/kuran' }, { name: clipTitle(c), path: clipLink(c) }]),
      {
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        name: clipTitle(c),
        description: description.value,
        thumbnailUrl: c.poster,
        contentUrl: c.video,
        uploadDate: c.date,
        ...(c.duration && { duration: `PT${Math.floor(c.duration / 60)}M${Math.round(c.duration % 60)}S` }),
        inLanguage: 'ar',
        publisher: { '@id': SEO_SITE.orgId },
      },
    ]
  }),
})
</script>

<template>
  <div class="kiraat-detail">
    <RouterLink :to="CLIPS_TAB" class="back">← Seçme kıraatler</RouterLink>

    <template v-if="clip">
      <VerticalPlayer
        :key="clip.id" :src="clip.video" :poster="clip.poster"
        :title="`${surahName(clip)} ${rangeLabel(clip)}`"
        :subtitle="[clip.reciter, clip.makam].filter(Boolean).join(' · ')"
        :link="playerLink"
        autoplay
      />

      <header class="head">
        <h1>{{ surahName(clip) }} <span class="range">{{ rangeLabel(clip) }}</span></h1>
        <p v-if="info" class="ar" lang="ar">{{ info.arabic }}</p>
        <dl class="facts">
          <div><dt>Kârî</dt><dd>{{ clip.reciter }}</dd></div>
          <div v-if="clip.makam"><dt>Makam</dt><dd>{{ clip.makam }}</dd></div>
          <div v-if="clip.translations"><dt>Meal</dt><dd>{{ clip.translations }}</dd></div>
          <div v-if="clip.duration"><dt>Süre</dt><dd>{{ durationLabel(clip.duration) }}</dd></div>
          <div v-if="date"><dt>Tarih</dt><dd>{{ date }}</dd></div>
        </dl>
        <p v-if="clip.note" class="note">{{ clip.note }}</p>
      </header>

      <div class="actions">
        <RouterLink :to="readLink(clip)" class="action main">
          <span>Ayetleri oku</span><small>{{ surahName(clip) }} {{ rangeLabel(clip) }} · Kur'an</small>
        </RouterLink>
        <a v-for="l in links" :key="l.href" :href="l.href" class="action" target="_blank" rel="noopener">
          <span>{{ l.label }} ↗</span><small>{{ l.sub }}</small>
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

.head { max-width: 32rem; margin: 1rem auto 0; }
.head h1 { margin: 0; font-size: 1.35rem; font-weight: 600; }
.range { font-weight: 400; color: var(--text-muted); }
.ar { margin: 0.1rem 0 0; font-size: 1.2rem; color: var(--text-muted); }
.facts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
  gap: 0.6rem 1rem;
  margin: 0.9rem 0 0;
}
.facts dt { font-size: 0.6rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--text-muted); }
.facts dd { margin: 0.1rem 0 0; font-size: 0.88rem; }
.note { margin: 0.9rem 0 0; line-height: 1.6; font-size: 0.9rem; }

.actions { display: grid; gap: 0.5rem; max-width: 32rem; margin: 1.1rem auto 0; }
.action {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  padding: 0.7rem 0.9rem;
  border: 1px solid var(--border);
  border-radius: 10px;
  color: var(--text);
  text-decoration: none;
}
.action:hover { border-color: var(--accent-ui); }
.action.main { border-left: 3px solid var(--accent-ui); }
.action small { color: var(--text-muted); font-size: 0.72rem; }

.more { max-width: 32rem; margin: 1.6rem auto 0; }
.more h2 { margin: 0 0 0.6rem; font-size: 0.7rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--text-muted); }
.row { display: flex; gap: 0.75rem; align-items: center; padding: 0.4rem 0; color: var(--text); text-decoration: none; }
.row img { width: 3.2rem; aspect-ratio: 9 / 16; object-fit: cover; border-radius: 6px; background: #000; }
.row span { display: flex; flex-direction: column; gap: 0.15rem; font-size: 0.88rem; }
.row small { color: var(--text-muted); font-size: 0.75rem; }
.missing { color: var(--text-muted); }
</style>
