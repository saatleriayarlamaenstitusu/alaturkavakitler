<script setup>
// Seçme kıraatlerin listesi — Kur'an sayfasının "Seçme Kıraatler" sekmesi.
// Sureye göre süzgeç adreste durur (`?sure=87`): sure başlığındaki
// "N kesit" bağlantısı doğrudan süzülmüş listeyi açar.
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getList } from '@/content'
import { surahName, rangeLabel, durationLabel, clipLink } from '@/utils/kiraat'

const route = useRoute()
const router = useRouter()
const all = getList('kiraatler')

// Süzgeç: yalnızca kesiti olan sureler, mushaf sırasıyla.
const surahs = [...new Map(all.map((c) => [c.surah, surahName(c)])).entries()]
  .sort((a, b) => a[0] - b[0])
const surah = computed(() => Number(route.query.sure) || 0)
const items = computed(() => (surah.value ? all.filter((c) => c.surah === surah.value) : all))

const pick = (n) => router.replace({ query: { ...route.query, sure: n || undefined } })
</script>

<template>
  <div class="clips">
    <p class="intro">Sevdiğimiz kıraatlerden kısa kesitler. Arapça metin, Türkçe ve İngilizce meali videonun içinde.</p>

    <div v-if="surahs.length > 1" class="filter" role="group" aria-label="Sureye göre">
      <button type="button" :class="{ on: !surah }" :aria-pressed="!surah" @click="pick(0)">Tümü</button>
      <button
        v-for="[n, name] in surahs" :key="n" type="button"
        :class="{ on: surah === n }" :aria-pressed="surah === n" @click="pick(n)"
      >{{ name }}</button>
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
    <p v-if="!items.length" class="empty">Bu sureden henüz kesit yok.</p>
  </div>
</template>

<style scoped>
.intro { margin: 0 0 1rem; color: var(--text-muted); font-size: 0.9rem; line-height: 1.5; }

.filter { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 1rem; }
.filter button {
  padding: 0.35rem 0.8rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 0.8rem;
  cursor: pointer;
}
.filter button.on { border-color: var(--accent-ui); background: color-mix(in srgb, var(--accent-ui) 18%, transparent); }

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
