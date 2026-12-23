<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { playing as recitationPlaying, pause as pauseRecitation } from '@/stores/recitation'

/**
 * Yazı seslendirmesi: bölümler art arda çalar, listeden de seçilir.
 * `parts`: [{ title, src, duration }] — süre içerikten gelir ki dosya
 * indirilmeden (preload yok) yazsın.
 */
const props = defineProps({
  parts: { type: Array, required: true },
  title: { type: String, required: true },
  artist: { type: String, default: '' },
  note: { type: String, default: '' },
})

const audio = ref(null)
const index = ref(0)
const playing = ref(false)
const failed = ref(false)
const current = ref(0)
const part = computed(() => props.parts[index.value])

function play() {
  failed.value = false
  // Bölüm hızlı değişirse yarım kalan play() AbortError verir: hata değil.
  audio.value?.play().catch((e) => { if (e.name !== 'AbortError') failed.value = true })
}

function toggle() {
  if (playing.value) audio.value.pause()
  else play()
}

async function select(i) {
  if (i === index.value) return toggle()
  index.value = i
  current.value = 0
  await nextTick()
  play()
}

function onEnded() {
  if (index.value < props.parts.length - 1) select(index.value + 1)
}

function seek(event) {
  current.value = Number(event.target.value)
  audio.value.currentTime = current.value
}

function onPlay() {
  playing.value = true
  if (recitationPlaying.value) pauseRecitation()
  if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return
  navigator.mediaSession.metadata = new MediaMetadata({ title: part.value.title, artist: props.artist, album: props.title })
  navigator.mediaSession.setActionHandler('play', play)
  navigator.mediaSession.setActionHandler('pause', () => audio.value?.pause())
}

onBeforeUnmount(() => {
  audio.value?.pause()
  if (!('mediaSession' in navigator) || !navigator.mediaSession.metadata) return
  if (navigator.mediaSession.metadata.album !== props.title) return
  navigator.mediaSession.metadata = null
  navigator.mediaSession.setActionHandler('play', null)
  navigator.mediaSession.setActionHandler('pause', null)
})

const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
</script>

<template>
  <section class="player" :aria-label="`${title} seslendirmesi`">
    <audio
      ref="audio" :src="part.src" preload="none"
      @play="onPlay" @pause="playing = false" @ended="onEnded" @error="failed = true"
      @timeupdate="current = audio?.currentTime ?? 0"
    />
    <div class="now">
      <button type="button" class="play" :aria-label="playing ? 'Duraklat' : 'Dinle'" @click="toggle">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
          <path :d="playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 3l14 9-14 9z'" />
        </svg>
      </button>
      <div class="body">
        <span class="name">{{ part.title }}</span>
        <input
          class="bar" type="range" min="0" :max="part.duration" step="1" :value="current"
          aria-label="Konum" :aria-valuetext="`${clock(current)} / ${clock(part.duration)}`" @input="seek"
        />
        <span class="times"><span>{{ clock(current) }}</span><span>{{ clock(part.duration) }}</span></span>
      </div>
    </div>

    <ol v-if="parts.length > 1" class="parts">
      <li v-for="(p, i) in parts" :key="p.src">
        <button type="button" class="part" :class="{ on: i === index }" :aria-current="i === index || undefined" @click="select(i)">
          <span class="no">{{ i + 1 }}</span><span class="t">{{ p.title }}</span><span class="no">{{ clock(p.duration) }}</span>
        </button>
      </li>
    </ol>
    <p v-if="failed" class="note" role="alert">Ses yüklenemedi, tekrar deneyin.</p>
    <p v-if="note" class="note">{{ note }}</p>
  </section>
</template>

<style scoped>
.player {
  margin: 1.5rem 0;
  padding: 0.75rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--text);
}
.now { display: flex; align-items: center; gap: 0.75rem; }
.play {
  flex: none;
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border: 1px solid var(--border);
  border-radius: 50%;
  background: transparent;
  color: var(--text);
  cursor: pointer;
}
.play:hover { border-color: var(--text); }
.body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.15rem; }
.name { font-size: 0.85rem; font-weight: 600; }
.bar { width: 100%; margin: 0; accent-color: var(--accent-ui); cursor: pointer; }
.times { display: flex; justify-content: space-between; }
.times, .no { font-size: 0.68rem; font-variant-numeric: tabular-nums; color: var(--text-muted); }
.parts { list-style: none; margin: 0.6rem 0 0; padding: 0.35rem 0 0; border-top: 1px solid var(--border); }
.part {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  width: 100%;
  padding: 0.55rem 0.25rem;
  border: 0;
  background: none;
  font: inherit;
  font-size: 0.8rem;
  text-align: start;
  color: var(--text-muted);
  cursor: pointer;
}
.part:hover, .part.on { color: var(--text); }
.part.on { font-weight: 600; }
.t { flex: 1; }
.note { margin: 0.4rem 0 0; font-size: 0.68rem; line-height: 1.45; color: var(--text-muted); }
.play:focus-visible, .part:focus-visible { outline: 2px solid var(--accent-ui); outline-offset: 1px; }
</style>
