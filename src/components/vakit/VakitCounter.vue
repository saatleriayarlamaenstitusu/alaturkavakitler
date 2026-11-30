<script setup>
import { ref, watch, onUnmounted, computed } from 'vue'
import { useAppStore } from '@/stores/app'
import { findVakit, nextVakit, isKerahat } from '@alaturkavakitler/core'
import QiblaCompass from './QiblaCompass.vue'
import MosqueIcon from '@/components/ui/MosqueIcon.vue'

const appStore = useAppStore()
const counter = ref({ hours: 0, minutes: 0, seconds: 0 })
let intervalId = null

function pad(n) {
  return String(Math.floor(Math.abs(n))).padStart(2, '0')
}

const counterDisplay = computed(() => {
  const { hours, minutes, seconds } = counter.value
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
})

// Cuma rozeti: cuma günü imsaktan ikindiye kadar. İmsaktan önce (gece yarısı
// ile imsak arası) henüz perşembe gecesidir; ikindi girdiğinde de cuma namazı
// geçmiştir, hatırlatmanın işi biter.
const isCuma = computed(() => {
  const vakit = appStore.vakit
  if (!vakit?.imsak || !vakit?.ikindi) return false
  const now = new Date()
  if (now.getDay() !== 5) return false
  return now >= vakit.imsak.time && now < vakit.ikindi.time
})

// Cuma günü güneş vaktindeyken sayaç öğleye (cuma namazına) iniyor:
// "vaktin çıkması" ile "cumaya kalan" aynı an, etiketi buna göre söyle.
const counterLabel = computed(() =>
  isCuma.value && appStore.currentVakit === 'gunes' ? 'Cumaya kalan' : 'Vaktin çıkmasına'
)

const kerahat = computed(() => {
  if (!appStore.vakit || !appStore.currentVakit) return false
  return isKerahat(counter.value, appStore.currentVakit, appStore.vakit)
})

function tick() {
  const { vakit } = appStore
  if (!vakit) return

  const now = new Date()
  const found = findVakit(vakit, now)

  if (found !== appStore.currentVakit) {
    appStore.setCurrentVakit(found)
  }

  // Sıradaki vakti core buluyor: "şimdiki vaktin ardılı" diye adım atmak
  // yerine ileride kalan EN YAKIN vakte bakıyor. Gece yarısı ile imsak
  // arasında bugünün altı vakti de ileride olduğu için adım atan yol
  // yarının imsakına ulaşıp 27 saatlik bir sayaç gösterebiliyordu.
  const next = nextVakit(vakit, now)
  if (!next) return

  counter.value = { hours: next.hours, minutes: next.minutes, seconds: next.seconds }
}

function startInterval() {
  if (intervalId) clearInterval(intervalId)
  tick()
  intervalId = setInterval(tick, 1000)
}

watch(() => appStore.vakit, (newVakit) => {
  if (newVakit) startInterval()
}, { immediate: true })

onUnmounted(() => {
  if (intervalId) clearInterval(intervalId)
})
</script>

<template>
  <div v-if="appStore.loading" class="vakit-counter vakit-counter--loading">
    <span>Yükleniyor…</span>
  </div>

  <div v-else-if="appStore.error" class="vakit-counter vakit-counter--error">
    <span>Bağlantı hatası</span>
  </div>

  <div v-else-if="appStore.currentVakit && appStore.vakit" class="vakit-counter">
    <div class="vakit-badges">
      <span class="badge badge--current">{{ appStore.vakit[appStore.currentVakit].name }}</span>
      <span class="badge-separator"></span>
      <span class="badge">{{ appStore.vakit[appStore.vakit[appStore.currentVakit].next].name }}</span>
    </div>

    <span class="counter-label">{{ counterLabel }}</span>
    <!-- Sayaç ve kıble yan yana: ikisi de "şu an" bilgisi. -->
    <div class="counter-row">
      <div class="counter">{{ counterDisplay }}</div>
      <QiblaCompass class="qibla-slot" />
    </div>

    <div class="flags">
      <span v-if="kerahat" class="kerahat">Kerahat</span>
      <!-- Cuma günü Kehf okunur: rozet sureyi açar. -->
      <RouterLink v-if="isCuma" to="/kuran?a=18:1" class="cuma" title="Kehf sûresini aç">
        <span class="cuma-icon"><MosqueIcon /></span>
        Cuma · Kehf
      </RouterLink>
    </div>
  </div>
</template>

<style scoped>
.vakit-counter {
  color: var(--text);
}

/* Sayaç solda kalır, pusula sağ uca yaslanır; dar ekranda alta iner. */
.counter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.qibla-slot { flex-shrink: 0; }

.vakit-badges {
  display: flex;
  align-items: center;
}

.badge {
  font-size: 0.75rem;
  font-weight: 300;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 0.25rem 0.75rem;
  border-radius: 0.375rem;
  border: 1px solid var(--text-muted);
  color: var(--text-muted);
}

.badge--current {
  /* Arayüz vurgusu: `--primary` DEĞİL. `canli` paletinde `--bg: var(--primary)`
     olduğu için rozet zeminle aynı renge düşüp kayboluyordu. */
  background: var(--accent-ui);
  border-color: var(--accent-ui);
  color: #fff;
  opacity: 1;
}

.badge-separator {
  flex: 1;
  margin: 0 0.75rem;
  height: 1px;
  background: var(--text);
  opacity: 0.2;
}

.counter-label {
  display: block;
  font-size: 0.6rem;
  font-weight: 300;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--text-muted);
  margin-top: 1.25rem;
  line-height: 1;
}

.counter {
  display: block;
  font-size: 3rem;
  font-weight: 700;
  margin-top: 0.4rem;
  font-family: var(--font2);
  font-variant-numeric: tabular-nums;
}

.flags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

/* Kerahat ile aynı kalıp: beyaz işaret sol üst köşeye BİNER, rozetin
   `overflow: hidden` kenarı onu kırpar. Renk yeşil — uyarı değil, hatırlatma. */
.cuma {
  display: inline-block;
  background: #15803d;
  color: #fff;
  font-size: 0.75rem;
  padding: 0.25rem 0.5rem 0.25rem 1.75em;
  border-radius: 5px;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  position: relative;
  overflow: hidden;
  text-decoration: none;
}

.cuma-icon {
  position: absolute;
  left: -2px;
  top: -5px;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.65em;
  height: 1.65em;
  padding: 0.4em 0.34em 0.3em;
  background: #fff;
  color: #15803d;
  border-radius: 10px;
}

.kerahat {
  display: inline-block;
  background: #991b1b;
  color: #fff;
  font-size: 0.75rem;
  padding: 0.25rem 0.5rem 0.25rem 2em;
  border-radius: 5px;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  position: relative;
  overflow: hidden;
}

.kerahat::before {
  content: "!";
  position: absolute;
  left: -2px;
  top: -2px;
  font-size: 2em;
  font-weight: 900;
  line-height: 0.5;
  background: white;
  color: #991b1b;
  padding: 3px 6px;
  z-index: 3;
  border-radius: 10px;
}

/* ── Masaüstü ──
   Sayaç sayfanın ana bilgisi; geniş ekranda mobildeki 3rem ölçüsüyle
   kolonun içinde küçük kalıyor. Pusula da onunla birlikte büyür, yoksa
   sayaç büyüyünce yanında düğme gibi duruyor.
   Eşik `assets/css/desktop.css`te açıklanan 900px. */
@media (min-width: 900px) {
  .badge {
    font-size: 0.8125rem;
    padding: 0.3rem 0.9rem;
  }

  .counter-label {
    font-size: 0.7rem;
    margin-top: 1.5rem;
  }

  .counter {
    font-size: 4.25rem;
    margin-top: 0.5rem;
  }

  .vakit-counter :deep(.dial) {
    width: 4.5rem;
    height: 4.5rem;
  }

  .flags { gap: 0.5rem; }

  .kerahat,
  .cuma { font-size: 0.8125rem; }
}
</style>
