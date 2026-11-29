<script setup>
import { computed, nextTick, onBeforeUnmount, ref, useId } from 'vue'
import { useRouter } from 'vue-router'
import { authorById, surahById } from '@/data/kuranMeta'
import { useSavedVersesStore } from '@/stores/savedVerses'
import { verseRef } from '@/utils/kuran'

const props = defineProps({ ayah: { type: Object, required: true } })
const panelId = useId()
const trigger = ref(null)
const panel = ref(null)
const open = ref(false)
const native = typeof HTMLElement.prototype.showPopover === 'function'
const router = useRouter()
const saved = useSavedVersesStore()
const firstOption = ref(null)
const manualText = ref('')
const done = ref('') // kısa onay: 'copy' | 'share'
let doneTimer

const title = computed(() => {
  const { name, surah, verse } = props.ayah
  return verseRef(name || surahById(surah)?.name || '', surah, verse)
})
const isSaved = computed(() => saved.has(props.ayah.surah, props.ayah.verse))
// Açık meallerin metni, birden çoksa mütercim adıyla.
const meals = computed(() => Object.entries(props.ayah.trs ?? {})
  .filter(([, translation]) => translation)
  .map(([id, translation]) => [translation, authorById(id)?.name].filter(Boolean).join(' — ')))
const mealText = computed(() => [...meals.value, title.value].join('\n\n'))
const bothText = computed(() => [props.ayah.ar, ...meals.value, title.value].join('\n\n'))

// Aynı konum hesabı yerel popover ve eski tarayıcı yolu için kullanılır.
function position() {
  const rect = trigger.value.getBoundingClientRect()
  const { offsetHeight: height, offsetWidth: width } = panel.value
  const edge = 8
  const gap = 4
  const below = rect.bottom + gap
  const top = below + height + edge <= window.innerHeight ? below : rect.top - gap - height
  panel.value.style.top = `${Math.max(edge, top)}px`
  panel.value.style.left = `${Math.max(edge, Math.min(rect.left, window.innerWidth - width - edge))}px`
}

function dismissOutside(event) {
  if (!panel.value?.contains(event.target) && !trigger.value?.contains(event.target)) close()
}

function onScroll(event) {
  if (!panel.value?.contains(event.target)) close()
}

function close(restoreFocus = false) {
  open.value = false
  window.removeEventListener('resize', position)
  window.removeEventListener('scroll', onScroll, true)
  document.removeEventListener('pointerdown', dismissOutside)
  if (restoreFocus) trigger.value?.focus({ preventScroll: true })
}
onBeforeUnmount(() => { close(); clearTimeout(doneTimer) })

async function openPanel() {
  open.value = true
  await nextTick()
  if (!panel.value) return
  if (native) panel.value.showPopover({ source: trigger.value })
  position()
  window.addEventListener('resize', position)
  window.addEventListener('scroll', onScroll, true)
  if (!native) document.addEventListener('pointerdown', dismissOutside)
  firstOption.value?.focus({ preventScroll: true })
}

function onToggle(event) {
  if (event.newState === 'closed' && event.target === panel.value) close()
}

function flash(kind) {
  done.value = kind
  clearTimeout(doneTimer)
  doneTimer = setTimeout(() => { done.value = '' }, 1500)
}

// Pano yazılamazsa metin panelde seçilebilir hâlde gösterilir.
async function copy(value, kind = 'copy') {
  try {
    await navigator.clipboard.writeText(value)
    close(true)
    flash(kind)
  } catch {
    manualText.value = value
    if (!open.value) await openPanel()
    else { await nextTick(); position() }
  }
}

// Meal açık değilse seçenek yok: doğrudan Arapça kopyalanır.
async function onCopy() {
  if (open.value) return close(true)
  manualText.value = ''
  if (!meals.value.length) return copy(props.ayah.ar)
  await openPanel()
}

async function share() {
  const { surah, verse } = props.ayah
  const { href } = router.resolve({ path: '/kuran', query: { a: `${surah}:${verse}` } })
  const url = new URL(href, window.location.origin).href
  const data = { title: title.value, text: bothText.value, url }
  if (navigator.share && (navigator.canShare?.(data) ?? true)) {
    try {
      await navigator.share(data)
      return
    } catch (error) {
      if (error.name === 'AbortError') return
    }
  }
  manualText.value = ''
  await copy(`${data.text}\n\n${url}`, 'share')
}
</script>

<template>
  <div class="verse-tools">
    <button
      ref="trigger"
      type="button"
      class="verse-btn"
      :aria-label="`${title} kopyala`"
      :title="done === 'copy' ? 'Kopyalandı' : 'Kopyala'"
      :aria-expanded="meals.length ? open : undefined"
      :aria-controls="open ? panelId : undefined"
      @click="onCopy"
    >
      <svg v-if="done === 'copy'" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      <svg v-else viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h1" /></svg>
    </button>
    <button
      type="button"
      class="verse-btn"
      :aria-label="`${title} paylaş`"
      :title="done === 'share' ? 'Bağlantı kopyalandı' : 'Paylaş'"
      @click="share"
    >
      <svg v-if="done === 'share'" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M6 10H4v11h16V10h-2" /></svg>
    </button>
    <button
      type="button"
      class="verse-btn"
      :class="{ saved: isSaved }"
      :aria-label="isSaved ? `${title} kayıtlardan çıkar` : `${title} kaydet`"
      :aria-pressed="isSaved"
      :title="isSaved ? 'Kayıtlardan çıkar' : 'Kaydet'"
      @click="saved.toggle(ayah)"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16l-6-4-6 4z" /></svg>
    </button>
    <span class="sr-only" role="status">{{ done === 'copy' ? 'Kopyalandı' : done === 'share' ? 'Ayet ve bağlantısı kopyalandı' : '' }}</span>
    <Teleport to="body" :disabled="native">
      <div
        v-if="open"
        :id="panelId"
        ref="panel"
        class="actions"
        :popover="native ? 'auto' : undefined"
        role="group"
        :aria-label="`${title} kopyala`"
        @toggle="onToggle"
        @keydown.esc.stop.prevent="close(true)"
      >
        <template v-if="meals.length">
          <button ref="firstOption" type="button" @click="copy(ayah.ar)">Yalnızca Arapça</button>
          <button type="button" @click="copy(mealText)">Yalnızca meal</button>
          <button type="button" @click="copy(bothText)">Arapça ve meal</button>
        </template>
        <template v-if="manualText">
          <p class="feedback">Panoya kopyalanamadı. Metni seçip kopyalayabilirsiniz.</p>
          <textarea :value="manualText" readonly aria-label="Kopyalanacak metin" rows="4" />
        </template>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.verse-tools { display: flex; align-items: center; justify-content: end; gap: 0.1rem; }
.verse-btn {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
}
.verse-btn:hover, .verse-btn:focus-visible, .verse-btn[aria-expanded="true"] { background: var(--surface); color: var(--text); }
.verse-btn svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.verse-btn.saved { color: var(--accent-ui); }
.verse-btn.saved svg { fill: currentColor; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.actions {
  position: fixed;
  inset: auto;
  z-index: 75;
  width: min(11.5rem, calc(100vw - 16px));
  max-height: calc(100dvh - 16px);
  overflow: auto;
  box-sizing: border-box;
  padding: 0.25rem;
  margin: 0;
  border: 1px solid var(--border);
  border-radius: 9px;
  background-color: var(--bg);
  background-image: linear-gradient(var(--surface), var(--surface));
  color: var(--text);
  box-shadow: 0 6px 20px rgb(0 0 0 / 0.18);
}
.actions button {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  width: 100%;
  min-height: 2.25rem;
  padding: 0.4rem 0.5rem;
  text-align: start;
  font: inherit;
  font-size: 0.8rem;
  color: inherit;
  background: transparent;
  border: 0;
  border-radius: 5px;
  cursor: pointer;
}
.actions button:hover, .actions button:focus-visible { background: var(--surface); }
.feedback { margin: 0.35rem 0.5rem; color: var(--text-muted); font-size: 0.72rem; }
textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 0.35rem;
  font: inherit;
  font-size: 0.8rem;
  color: var(--text);
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 5px;
}
</style>
