<script setup>
import { computed } from 'vue'
import { DateTime } from 'luxon'
import { useRoute } from 'vue-router'
import { getItem } from '@/content'
import AudioPlayer from '@/components/ui/AudioPlayer.vue'
import { useSeo, seoBreadcrumb, SEO_SITE } from '@/composables/useSeo'

const route = useRoute()
const item = computed(() => getItem(route.params.page, route.params.id))
const paragraphs = computed(() => (item.value?.body || '').split('\n\n').filter(Boolean))

/**
 * Paragrafı güvenli şekilde HTML'e çevir.
 *
 * Desteklenen tek işaretleme: `**kalın**` ve `[metin](adres)`. Tam bir
 * Markdown çözümleyicisi yok — içerik repoda, elle yazılıyor ve
 * ihtiyaç bu ikisinden ibaret.
 *
 * Metin ÖNCE kaçırılıyor, sonra bu iki kalıp HTML'e çevriliyor; sıra
 * tersine dönerse yazının içindeki bir `<` etiket gibi işlenir.
 *
 * Adres yalnızca `http(s)` olabilir: kalıbın içine `javascript:` yazıp
 * tıklanabilir hâle getirmenin önü kapalı. Uygulama içi bağlantı
 * desteklenmiyor — düz bir `<a href="/...">` sayfayı baştan
 * yükletirdi, oraya yönlendirici lazım.
 */
function renderParagraph(text) {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
  return escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener">$1</a>')
}

// Yeniliklerde yazar yerine tarih gösterilir.
const dateLabel = computed(() =>
  item.value?.date ? DateTime.fromISO(item.value.date).setLocale('tr').toFormat('d LLLL yyyy') : ''
)

const pageLabel = computed(() =>
  route.params.page === 'yenilikler' ? 'Yenilikler' : 'Saat Üzerine'
)
const description = computed(() => {
  const first = (item.value?.body || '').split('\n\n')[0] || ''
  const base = first.length > 155 ? first.slice(0, 155).trimEnd() + '…' : first
  return base || 'Alaturka saat ve zaman üzerine.'
})
const url = computed(() => `${SEO_SITE.url}/detay/${route.params.page}/${route.params.id}`)

const jsonLd = computed(() => {
  if (!item.value) return null
  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: item.value.title,
    description: description.value,
    mainEntityOfPage: url.value,
    inLanguage: 'tr-TR',
    // Kurum `index.html`teki @graph'ta tarif edilmiştir; burada yalnızca
    // ona bağlanılır, yeniden tarif edilmez.
    publisher: { '@id': SEO_SITE.orgId },
    isPartOf: { '@id': SEO_SITE.siteId },
  }
  if (item.value.author) article.author = { '@type': 'Person', name: item.value.author }
  if (item.value.date) article.datePublished = item.value.date
  if (item.value.cover) article.image = item.value.cover

  const breadcrumb = seoBreadcrumb([
    { name: pageLabel.value, path: `/${route.params.page}` },
    { name: item.value.title, path: `/detay/${route.params.page}/${route.params.id}` },
  ])
  return [article, breadcrumb]
})

useSeo({
  title: computed(() => item.value?.title || 'Yazı'),
  description,
  path: computed(() => `/detay/${route.params.page}/${route.params.id}`),
  jsonLd,
})
</script>

<template>
  <div class="blog-detail-page">
    <template v-if="item">
      <RouterLink :to="`/${route.params.page}`" class="back-link">‹ geri</RouterLink>

      <h1 class="detail-title">{{ item.title }}</h1>
      <div class="detail-meta">
        <span v-if="item.author" class="detail-author">{{ item.author }}</span>
        <span v-else-if="dateLabel" class="detail-author">{{ dateLabel }}</span>
        <span v-if="item.source" class="detail-source">{{ item.source }}</span>
      </div>

      <img v-if="item.cover" :src="item.cover" :alt="item.title" class="detail-cover" />

      <AudioPlayer
        v-if="item.audio" :key="item.id" :parts="item.audio.parts" :note="item.audio.note"
        :title="item.title" :artist="item.author"
      />

      <div class="detail-body">
        <p v-for="(p, i) in paragraphs" :key="i" v-html="renderParagraph(p)"></p>
      </div>
    </template>

    <p v-else class="placeholder">İçerik bulunamadı.</p>
  </div>
</template>

<style scoped>

.back-link {
  display: inline-block;
  margin: 1rem 0 1.5rem;
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-muted);
  text-decoration: none;
}

.detail-title {
  font-family: var(--font2);
  font-size: 2rem;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.02em;
  color: var(--text);
}

.detail-meta {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-top: 0.75rem;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid var(--border);
}

.detail-author {
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text);
}

.detail-source {
  font-size: 0.7rem;
  line-height: 1.4;
  color: var(--text-muted);
}

.detail-cover {
  width: 100%;
  height: auto;
  border-radius: var(--radius);
  margin: 1.5rem 0;
  display: block;
}

.detail-body {
  margin-top: 1.5rem;
}

.detail-body p {
  font-size: 1rem;
  line-height: 1.7;
  color: var(--text);
  margin-bottom: 1.1rem;
}

.detail-body :deep(a) {
  color: var(--accent-ui);
  text-decoration: none;
  border-bottom: 1px solid color-mix(in srgb, var(--accent-ui) 45%, transparent);
}

.detail-body :deep(a:hover) { border-bottom-color: var(--accent-ui); }

.detail-body :deep(strong) {
  font-weight: 700;
}
</style>
