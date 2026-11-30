<script setup>
// Açılır süzgeç: düğmede seçili değer + kesit sayısı, listede her seçeneğin
// sayısı. Yerel `select` sayıyı hizalı gösteremiyor ve temaya uymuyor.
import { computed, ref, useId } from 'vue'

const props = defineProps({
  label: { type: String, required: true }, // "Okuyan", "Sure"
  options: { type: Array, required: true }, // [{ value, label, count }]
  modelValue: { type: [String, Number], default: '' },
  total: { type: Number, default: 0 }, // "Tümü" satırının sayısı
})
const emit = defineEmits(['update:modelValue'])

const open = ref(false)
const listId = useId()
const current = computed(() => props.options.find((o) => o.value === props.modelValue))

function pick(value) {
  emit('update:modelValue', value)
  open.value = false
}
</script>

<template>
  <div v-click-outside="() => (open = false)" class="fs" @keydown.esc="open = false">
    <button
      type="button" class="fs-btn" :class="{ on: current }"
      :aria-expanded="open" :aria-controls="listId" aria-haspopup="listbox"
      @click="open = !open"
    >
      <span class="fs-label">{{ label }}</span>
      <span class="fs-value">{{ current?.label ?? 'Tümü' }}</span>
      <span class="fs-count">{{ current?.count ?? total }}</span>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
    </button>
    <ul v-if="open" :id="listId" class="fs-list" role="listbox" :aria-label="label">
      <li role="option" :aria-selected="!current">
        <button type="button" @click="pick('')"><span>Tümü</span><span class="fs-count">{{ total }}</span></button>
      </li>
      <li v-for="o in options" :key="o.value" role="option" :aria-selected="o.value === modelValue">
        <button type="button" :disabled="!o.count" @click="pick(o.value)">
          <span>{{ o.label }}</span><span class="fs-count">{{ o.count }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.fs { position: relative; min-width: 0; }
.fs-btn {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  width: 100%;
  padding: 0.45rem 0.7rem;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 0.8rem;
  cursor: pointer;
  text-align: start;
}
.fs-btn.on { border-color: var(--accent-ui); }
.fs-btn svg { flex: none; color: var(--text-muted); }
.fs-label { flex: none; color: var(--text-muted); font-size: 0.7rem; }
.fs-value { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
.fs-count {
  flex: none;
  min-width: 1.3rem;
  padding: 0 0.3rem;
  border-radius: 999px;
  background: var(--surface);
  color: var(--text-muted);
  font-size: 0.7rem;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.fs-list {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 20;
  min-width: 100%;
  max-height: 18rem;
  overflow: auto;
  margin: 0;
  padding: 0.25rem;
  list-style: none;
  border: 1px solid var(--border);
  border-radius: 10px;
  /* Mat zemin: `canli` paletinde --surface yarı saydam. */
  background-color: var(--bg);
  background-image: linear-gradient(var(--surface), var(--surface));
  box-shadow: 0 6px 20px rgb(0 0 0 / 0.18);
}
.fs-list button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.8rem;
  width: 100%;
  padding: 0.5rem 0.55rem;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 0.82rem;
  text-align: start;
  white-space: nowrap;
  cursor: pointer;
}
.fs-list button:hover:not(:disabled) { background: var(--surface); }
.fs-list button:disabled { opacity: 0.45; cursor: default; }
.fs-list [aria-selected="true"] button { color: var(--accent-ui); font-weight: 600; }
</style>
