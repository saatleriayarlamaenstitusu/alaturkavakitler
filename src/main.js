import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import { clickOutside } from './directives/clickOutside'
import { initAnalytics, trackPageView } from './analytics'
import { registerSW } from 'virtual:pwa-register'
import './assets/css/base.css'
import './assets/css/typography.css'
// Tecvit renkleri global: akan metin ve oynatıcı popup'ı aynı kuralları
// paylaşıyor (bkz. assets/css/tajweed.css).
import './assets/css/tajweed.css'
// Masaüstü düzeni — yalnızca 900px üstünde konuşur, mobile dokunmaz.
import './assets/css/desktop.css'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.directive('click-outside', clickOutside)

initAnalytics()
router.afterEach((to) => {
  trackPageView(to.fullPath)
})

app.mount('#app')

// Ana ekrandaki uygulama arka plandan dönünce gezinme olmuyor, tarayıcı da
// SW'yi yalnızca gezinmede yokluyor: yayın birkaç soğuk açılış sonra
// geliyordu. Öne gelişte yoklanır; `autoUpdate` yeni SW devralınca sayfayı
// kendisi yeniler.
registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {})
    })
  },
})
