<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { playing as recitationPlaying, pause as pauseRecitation } from '@/stores/recitation'

/**
 * Dikey (9:16) video oynatıcı — Âmentü sayfasındaki ses oynatıcısının
 * diliyle: yuvarlak oynat düğmesi, başlık + kârî, sağda kaynak, ince
 * ilerleme çizgisi ve altında süreler. Tarayıcının kendi denetimleri
 * kullanılmaz; videoya dokunmak oynatır/duraklatır.
 *
 * Tam ekranda şerit videonun altına biner. iPhone'da sarmalayıcı tam ekrana
 * alınamıyor (yalnızca video elemanı), orada sistemin oynatıcısı açılır.
 *
 * Kur'an sayfasında başlatılmış bir kıraat varsa video başlayınca o
 * durdurulur; iki ses üst üste binmesin.
 */
const props = defineProps({
  src: { type: String, required: true },
  poster: { type: String, default: '' },
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  link: { type: Object, default: null }, // { href, label }
  autoplay: { type: Boolean, default: false },
})
// Reel gibi geçiş: yukarı kaydırma sonraki, aşağı önceki kesit.
const emit = defineEmits(['next', 'prev'])

const wrap = ref(null)
const video = ref(null)
const track = ref(null)
const playing = ref(false)
const waiting = ref(false)
const muted = ref(false)
const current = ref(0)
const total = ref(0)
const full = ref(false)
const progress = computed(() => (total.value ? (current.value / total.value) * 100 : 0))

function toggle() {
  const v = video.value
  if (v.paused) v.play()
  else v.pause()
}

function onPlay() {
  playing.value = true
  if (recitationPlaying.value) pauseRecitation()
  setMediaSession()
}

// Bildirim alanı / kilit ekranı: yazılmazsa en son kıraatin künyesi kalıyordu.
function setMediaSession() {
  if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return
  const s = navigator.mediaSession
  s.metadata = new MediaMetadata({
    title: props.title,
    artist: props.subtitle,
    album: 'Seçme Kıraatler · Alaturka Vakitler',
    artwork: props.poster ? [{ src: props.poster, sizes: '720x1280', type: 'image/jpeg' }] : [],
  })
  const on = (name, fn) => { try { s.setActionHandler(name, fn) } catch { /* desteklenmiyor */ } }
  on('play', () => video.value?.play())
  on('pause', () => video.value?.pause())
  on('nexttrack', () => emit('next'))
  on('previoustrack', () => emit('prev'))
  on('seekto', (d) => { if (d.seekTime != null && video.value) video.value.currentTime = d.seekTime })
}

// ── Kaydırarak geçiş: dokunmatikte dikey çekiş, farede tekerlek ──
let touch = null
function tStart(e) { touch = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } }
function tEnd(e) {
  if (!touch) return
  const dx = e.changedTouches[0].clientX - touch.x
  const dy = e.changedTouches[0].clientY - touch.y
  const quick = Date.now() - touch.t < 800
  touch = null
  if (quick && Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx) * 1.5) emit(dy < 0 ? 'next' : 'prev')
}
let wheelLock = 0
function onWheel(e) {
  if (Math.abs(e.deltaY) < 30 || Date.now() < wheelLock) return
  wheelLock = Date.now() + 700 // bir tekerlek darbesi tek kesit
  emit(e.deltaY > 0 ? 'next' : 'prev')
}

// Sesli kendiliğinden oynatma ancak bir dokunuştan sonra izinlidir (listeden
// gelince var, adres doğrudan açılınca yok); reddedilirse sessiz başlar.
onMounted(() => {
  if (!props.autoplay) return
  const v = video.value
  v.play().catch(() => {
    v.muted = muted.value = true
    v.play().catch(() => {})
  })
})

// ── Sarma: tıklama da sürükleme de ──
let dragging = false
function seekTo(e) {
  const r = track.value.getBoundingClientRect()
  const k = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
  if (total.value) video.value.currentTime = k * total.value
  current.value = k * total.value
}
function down(e) {
  dragging = true
  track.value.setPointerCapture(e.pointerId)
  seekTo(e)
}
const move = (e) => dragging && seekTo(e)
const up = () => { dragging = false }

// Klavye: boşluk oynatır, oklar 5 saniye sarar.
function key(e) {
  const v = video.value
  if (e.key === ' ' || e.key === 'k') { e.preventDefault(); toggle() }
  else if (e.key === 'ArrowRight') { e.preventDefault(); v.currentTime = Math.min(total.value, v.currentTime + 5) }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); v.currentTime = Math.max(0, v.currentTime - 5) }
  else if (e.key === 'ArrowDown') { e.preventDefault(); emit('next') }
  else if (e.key === 'ArrowUp') { e.preventDefault(); emit('prev') }
  else if (e.key === 'm') muted.value = !muted.value
  else if (e.key === 'f') fullscreen()
}

function fullscreen() {
  if (document.fullscreenElement) return document.exitFullscreen()
  if (wrap.value.requestFullscreen) return wrap.value.requestFullscreen()
  video.value.webkitEnterFullscreen?.()
}
const onFs = () => { full.value = document.fullscreenElement === wrap.value }
document.addEventListener('fullscreenchange', onFs)
onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', onFs)
  video.value?.pause()
})

const time = (s) => {
  const t = Math.floor(s || 0)
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}
</script>

<template>
  <div ref="wrap" class="vp" :class="{ playing, full }" tabindex="0" @keydown="key">
    <div
      class="screen" @click="toggle"
      @touchstart.passive="tStart" @touchend="tEnd" @wheel.prevent="onWheel"
    >
      <video
        ref="video" :src="src" :poster="poster" :muted="muted" playsinline preload="metadata"
        @play="onPlay" @pause="playing = false" @ended="playing = false"
        @waiting="waiting = true" @playing="waiting = false" @canplay="waiting = false"
        @loadedmetadata="total = $event.target.duration"
        @timeupdate="!dragging && (current = $event.target.currentTime)"
      />
      <span v-if="!playing" class="big" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><polygon points="7,4 20,12 7,20" /></svg>
      </span>
      <span v-else-if="waiting" class="spin" aria-hidden="true" />
    </div>

    <div class="bar">
      <button type="button" class="play-btn" :aria-label="playing ? 'Duraklat' : 'Oynat'" @click="toggle">
        <svg v-if="!playing" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,3 20,12 6,21" /></svg>
        <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
      </button>

      <div class="body">
        <div class="row">
          <span class="info">
            <span class="title">{{ title }}</span>
            <span v-if="subtitle" class="sub">{{ subtitle }}</span>
          </span>
          <a v-if="link" :href="link.href" target="_blank" rel="noopener" class="source">{{ link.label }} ↗</a>
        </div>
        <div
          ref="track" class="track" role="slider" aria-label="Konum"
          :aria-valuemin="0" :aria-valuemax="Math.round(total)" :aria-valuenow="Math.round(current)"
          :aria-valuetext="`${time(current)} / ${time(total)}`"
          @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up"
        >
          <div class="fill" :style="{ width: `${progress}%` }" />
          <div class="thumb" :style="{ left: `${progress}%` }" />
        </div>
        <div class="times">
          <span>{{ time(current) }}</span>
          <span>{{ time(total) }}</span>
        </div>
      </div>

      <button type="button" class="icon" :aria-label="muted ? 'Sesi aç' : 'Sesi kapat'" :aria-pressed="muted" @click="muted = !muted">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none" />
          <path v-if="!muted" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
          <path v-else d="M16 9.5l5 5M21 9.5l-5 5" />
        </svg>
      </button>
      <button type="button" class="icon" :aria-label="full ? 'Tam ekrandan çık' : 'Tam ekran'" @click="fullscreen">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <path v-if="!full" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          <path v-else d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
        </svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.vp {
  --vh: min(70svh, calc((100vw - 2.5rem) * 16 / 9));
  width: calc(var(--vh) * 9 / 16);
  max-width: 100%;
  margin-inline: auto;
  outline: none;
}
.vp:focus-visible { box-shadow: 0 0 0 2px var(--accent-ui); border-radius: 14px; }

.screen {
  position: relative;
  aspect-ratio: 9 / 16;
  border-radius: 14px;
  overflow: hidden;
  background: #000;
  cursor: pointer;
  touch-action: pinch-zoom; /* dikey çekiş sayfayı değil kesiti kaydırır */
}
.screen video {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.big {
  position: absolute;
  inset: 50% auto auto 50%;
  transform: translate(-50%, -50%);
  width: 4.2rem;
  height: 4.2rem;
  display: grid;
  place-items: center;
  padding-left: 0.2rem;
  border-radius: 50%;
  background: rgb(0 0 0 / 0.42);
  backdrop-filter: blur(6px);
  color: #fff;
  pointer-events: none;
}
.spin {
  position: absolute;
  inset: 50% auto auto 50%;
  width: 2.2rem;
  height: 2.2rem;
  margin: -1.1rem 0 0 -1.1rem;
  border: 2px solid rgb(255 255 255 / 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  pointer-events: none;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* Şerit: Âmentü oynatıcısının kalıbı. */
.bar {
  display: flex;
  align-items: center;
  gap: 0.65em;
  margin-top: 0.6rem;
  padding: 0.6em 0.7em;
  background: color-mix(in srgb, var(--text) 4%, transparent);
  border: 1px solid var(--border);
  border-radius: 0.5em;
  transition: background 0.2s;
}
.vp.playing .bar { background: color-mix(in srgb, var(--text) 7%, transparent); }

.play-btn,
.icon {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text);
  background: transparent;
  cursor: pointer;
}
.play-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid var(--border);
  transition: background 0.15s, border-color 0.15s;
}
.play-btn:hover { background: color-mix(in srgb, var(--text) 10%, transparent); border-color: var(--text); }
.icon {
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: 6px;
  opacity: 0.6;
}
.icon:hover { opacity: 1; }

.body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.25em; }
.row { display: flex; align-items: baseline; justify-content: space-between; gap: 0.6em; min-width: 0; }
.info { display: flex; align-items: baseline; gap: 0.45em; min-width: 0; overflow: hidden; }
.title { font-size: 0.85em; font-weight: 600; color: var(--text); white-space: nowrap; }
.sub { font-size: 0.7em; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.source {
  flex-shrink: 0;
  font-size: 0.62em;
  letter-spacing: 0.04em;
  color: inherit;
  text-decoration: none;
  opacity: 0.45;
  white-space: nowrap;
}
.source:hover { opacity: 0.85; }

/* Dokunma alanı çizgiden geniş: 3 px'lik çizgiyi parmakla yakalamak zor. */
.track {
  position: relative;
  height: 3px;
  margin: 6px 0;
  background: color-mix(in srgb, var(--text) 12%, transparent);
  border-radius: 2px;
  cursor: pointer;
  touch-action: none;
  transition: height 0.15s;
}
.track::before { content: ''; position: absolute; inset: -8px 0; }
.track:hover { height: 5px; }
.fill { height: 100%; background: var(--accent-ui); border-radius: 2px; }
.thumb {
  position: absolute;
  top: 50%;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--accent-ui);
  transform: translate(-50%, -50%);
  opacity: 0;
  transition: opacity 0.15s;
}
.track:hover .thumb,
.track:active .thumb { opacity: 1; }
.times {
  display: flex;
  justify-content: space-between;
  font-size: 0.6em;
  opacity: 0.4;
  letter-spacing: 0.02em;
  font-variant-numeric: tabular-nums;
}

/* ── Tam ekran: video ekranı kaplar, şerit altına biner ── */
.vp.full {
  width: 100vw;
  height: 100vh;
  max-width: none;
  background: #000;
  position: relative;
}
.vp.full .screen { height: 100%; aspect-ratio: auto; border-radius: 0; }
.vp.full .bar {
  position: absolute;
  left: 50%;
  bottom: max(1rem, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  width: min(32rem, calc(100% - 2rem));
  margin: 0;
  background: rgb(0 0 0 / 0.55);
  backdrop-filter: blur(10px);
  border-color: rgb(255 255 255 / 0.15);
  color: #fff;
  --text: #fff;
  --text-muted: rgb(255 255 255 / 0.65);
  --border: rgb(255 255 255 / 0.25);
}
</style>
