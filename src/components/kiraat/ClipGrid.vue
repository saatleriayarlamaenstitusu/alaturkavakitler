<script setup>
// Seçme kıraatlerin listesi — Kur'an sayfasının "Seçme Kıraatler" sekmesi.
// Okuyana ve sureye göre süzülür; sure başlığındaki
// "N kesit" bağlantısı doğrudan süzülmüş listeyi açar.
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getList } from '@/content'
import { surahName, rangeLabel, durationLabel, clipLink } from '@/utils/kiraat'
import FilterSelect from '@/components/kiraat/FilterSelect.vue'

const route = useRoute()
const router = useRouter()
const all = getList('kiraatler')

// Süzgeçler adreste durur (`?sure=87&kari=…`). Her seçeneğin sayısı ÖBÜR
// süzgeç uygulanmış hâldedir: "bu sureden bu okuyanla kaç kesit".
const surah = computed(() => Number(route.query.sure) || '')
const reciter = computed(() => route.query.kari || '')
const bySurah = (list) => (surah.value ? list.filter((c) => c.surah === surah.value) : list)
const byReciter = (list) => (reciter.value ? list.filter((c) => c.reciter === reciter.value) : list)
const items = computed(() => byReciter(bySurah(all)))

function options(key, label, pool) {
  const seen = new Map()
  for (const c of all) if (!seen.has(c[key])) seen.set(c[key], label(c))
  return [...seen].map(([value, text]) => ({ value, label: text, count: pool.filter((c) => c[key] === value).length }))
}
const surahOptions = computed(() => options('surah', surahName, byReciter(all)).sort((a, b) => a.value - b.value))
const reciterOptions = computed(() => options('reciter', (c) => c.reciter, bySurah(all))
  .sort((a, b) => a.label.localeCompare(b.label, 'tr')))

const set = (key, v) => router.replace({ query: { ...route.query, [key]: v || undefined } })
</script>

<template>
  <div class="clips">
    <p class="intro">Seçilmiş kıraatlerden kısa kesitler.</p>

    <div v-if="all.length > 1" class="filters">
      <FilterSelect
        label="Okuyan" :options="reciterOptions" :model-value="reciter" :total="bySurah(all).length"
        @update:model-value="set('kari', $event)"
      />
      <FilterSelect
        label="Sure" :options="surahOptions" :model-value="surah" :total="byReciter(all).length"
        @update:model-value="set('sure', $event)"
      />
    </div>

    <ul class="grid">
      <li v-for="c in items" :key="c.id">
        <RouterLink :to="clipLink(c)" class="card">
          <span class="poster">
            <img :src="c.poster" alt="" loading="lazy" />
            <span class="play" aria-hidden="true">▶</span>
            <span v-if="c.duration" class="dur">{{ durationLabel(c.duration) }}</span>
          </span>
          <span class="name">{{ surahName(c) }} <span class="range">{{ rangeLabel(c) }}</span></span>
          <span class="meta">{{ c.reciter }}<template v-if="c.makam"> · {{ c.makam }}</template></span>
        </RouterLink>
      </li>
    </ul>
    <p v-if="!items.length" class="empty">Bu süzgeçle kesit yok.</p>
  </div>
</template>

<style scoped>
.intro { margin: 0 0 1rem; color: var(--text-muted); font-size: 0.9rem; line-height: 1.5; }

.filters { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.5rem; margin-bottom: 1rem; }
@media (min-width: 900px) { .filters { grid-template-columns: repeat(2, minmax(0, 16rem)); } }

.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.card { display: flex; flex-direction: column; gap: 0.3rem; color: var(--text); text-decoration: none; }
.poster {
  position: relative;
  aspect-ratio: 9 / 16;
  border-radius: 12px;
  overflow: hidden;
  background: #000;
}
.poster img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.3s; }
.card:hover .poster img { transform: scale(1.03); }
.play {
  position: absolute;
  inset: 50% auto auto 50%;
  transform: translate(-50%, -50%);
  width: 2.8rem;
  height: 2.8rem;
  display: grid;
  place-items: center;
  padding-left: 0.15rem;
  border-radius: 50%;
  background: rgb(0 0 0 / 0.45);
  color: #fff;
  font-size: 0.9rem;
}
.dur {
  position: absolute;
  right: 0.45rem;
  bottom: 0.45rem;
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
  background: rgb(0 0 0 / 0.6);
  color: #fff;
  font-size: 0.7rem;
  font-variant-numeric: tabular-nums;
}
.name { font-size: 0.9rem; font-weight: 600; }
.range { font-weight: 400; color: var(--text-muted); }
.meta { font-size: 0.75rem; color: var(--text-muted); }
.empty { color: var(--text-muted); }

@media (min-width: 900px) {
  .grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1.5rem 1rem; }
}
</style>
