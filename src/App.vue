<script setup>
import { computed, watch, onMounted, onUnmounted, ref, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { useHatimStore } from '@/stores/hatim'
import { useSettingsStore } from '@/stores/settings'
import { useVakitNotifications } from '@/composables/useVakitNotifications'
import { useWakeLock } from '@/composables/useWakeLock'
import TopNav from '@/components/nav/TopNav.vue'
import BottomNav from '@/components/nav/BottomNav.vue'
import MiniPlayer from '@/components/quran/MiniPlayer.vue'
import * as player from '@/stores/recitation'

const appStore = useAppStore()
const settings = useSettingsStore()
const router = useRouter()
const route = useRoute()

// Kaydırma pencerede değil `.app-content`te, router'ın `scrollBehavior`ı ona
// ulaşmıyor: liste aşağıdayken açılan sayfa da aşağıdan başlıyordu. Yeni
// sayfa tepeden açılır; geri/ileri ile dönülen sayfa bırakıldığı yerden.
const content = ref(null)
const scrollMemory = new Map()
router.beforeEach((to, from) => {
  // Anahtar adres: geri tuşunda `history.state` buraya gelmeden değişmiş oluyor.
  if (to.path !== from.path && content.value) scrollMemory.set(from.fullPath, content.value.scrollTop)
})
router.afterEach(async (to, from) => {
  if (to.path === from.path) return
  await nextTick()
  if (!content.value) return
  const back = history.state?.forward != null // vue-router: yeni girişte `forward` boş
  content.value.scrollTop = back ? (scrollMemory.get(to.fullPath) ?? 0) : 0
})

// Görsel oluşturucu kendi tam ekran kabuğuyla gelir.
const chromeless = computed(() => ['/gorsel-olustur', '/admin'].includes(route.path))

// Masaüstünde iki kolona bölünen sayfalar daha geniş bir kabuk ister.
// İşaret burada veriliyor çünkü yalnızca içerik değil, üst ve alt çubuk da
// aynı ölçüye hizalanmalı — CSS tek başına rotayı bilemez.
const WIDE_ROUTES = ['/', '/saat', '/vakitler', '/takvim']
const wide = computed(() => WIDE_ROUTES.includes(route.path))

// Vakit hatırlatmaları kabukta yaşar: hangi sayfada olunduğundan
// bağımsız çalışması gerekiyor.
useVakitNotifications()

// Kârî de kabukta bağlanıyor: oynatıcı uygulama düzeyinde yaşıyor ve
// kârî artık Kur'an sayfasının dışından da (mini oynatıcının açtığı
// seçiciden) değiştirilebiliyor.
watch(() => settings.quranReciter, (id) => player.setReciter(id), { immediate: true })

// Takip açıkken ve kıraat sürerken ekran kararmasın: ayet kendiliğinden
// kayıyor, ekrana bakılıyor ama dokunulmuyor.
const hatim = useHatimStore()
useWakeLock(computed(() => {
  if (!player.playing.value) return false
  const reader = hatim.list.find((h) => h.id === player.playbackHatimId.value)?.reader
  return reader?.quranAutoScroll ?? settings.quranAutoScroll
}))

let systemMediaQuery = null

function applyTheme(mode) {
  const resolved = mode === 'auto'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : mode
  document.documentElement.dataset.theme = resolved
}

function applyPalette(style) {
  document.documentElement.dataset.palette = style || 'klasik'
}

onMounted(async () => {
  appStore.init()
  applyTheme(settings.darkMode)
  applyPalette(settings.colorStyle)

  await router.isReady()

  if (route.path === '/' && settings.firstPage !== '/') {
    router.replace(settings.firstPage)
  }

  systemMediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  systemMediaQuery.addEventListener('change', () => {
    if (settings.darkMode === 'auto') applyTheme('auto')
  })
})

onUnmounted(() => {
  systemMediaQuery?.removeEventListener('change', () => {})
})

watch(() => settings.darkMode, applyTheme)
watch(() => settings.colorStyle, applyPalette)
</script>

<template>
  <div class="app" :class="{ wide }">
    <div class="hat-watermark" aria-hidden="true"></div>
    <!-- Üst çubuk ve içerik tek sütun; masaüstünde gezinme bu sütunun
         SOLUNA geçer (bkz. assets/css/desktop.css). Sarmalayıcı bunun
         içindir: mobilde kolonun kendisidir, masaüstünde ana sütun. -->
    <div class="app-main">
      <TopNav v-if="!chromeless" />
      <div ref="content" class="app-content">
        <router-view />
      </div>
    </div>
    <!-- Kıraat Kur'an sayfasından çıkınca da sürer; mini oynatıcı
         onun uygulama düzeyindeki kumandası (bkz. MiniPlayer.vue). -->
    <MiniPlayer v-if="!chromeless" />
    <BottomNav v-if="!chromeless" />
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  position: relative;
}

.hat-watermark {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 55%;
  background-image: url('/Icons/topbgtext.svg');
  background-size: 90%;
  background-repeat: no-repeat;
  background-position: center 20%;
  filter: var(--watermark-filter);
  opacity: var(--watermark-opacity);
  pointer-events: none;
  z-index: -1;
}

.app-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  /* Kaydırma `.app-content`in işi; sarmalayıcı taşmayı kendi içinde
     tutmazsa flex zinciri çöküyor. */
  min-height: 0;
  min-width: 0;
}

.app-content {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  position: relative;
  z-index: 1;
  padding:0 1.25rem;
}

/* ── Masaüstü: kabuk satıra döner ──
   Solda gezinme rayı, sağda üst çubuk + içerik. Kural burada duruyor
   çünkü `.app` bu bileşenin scoped seçicisine sahip; `desktop.css`ten
   yazılsa özgüllük yarışını kaybeder. Rayın kendi biçimi
   `components/nav/BottomNav.vue`te.
   Blok dosyanın SONUNDA duruyor: `.app-content`in `padding` kısaltması
   yukarıda ve aynı özgüllükte, önce gelseydi kaynak sırası kazanırdı. */
@media (min-width: 900px) {
  .app {
    flex-direction: row;
  }

  /* Üst çubuk masaüstünde yok (parçaları raya taşındı); içerik o boşluğu
     kazanır ama sayfanın tepesine yapışmasın diye bir pay bırakılır. */
  .app-content {
    padding-top: 2.5rem;
  }
}
</style>
