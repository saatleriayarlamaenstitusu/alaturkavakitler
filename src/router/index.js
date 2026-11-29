import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/', component: () => import('@/pages/HomePage.vue') },
  { path: '/saat', component: () => import('@/pages/ClockPage.vue') },
  { path: '/vakitler', component: () => import('@/pages/PrayerTimesPage.vue') },
  { path: '/takvim', component: () => import('@/pages/CalendarPage.vue') },
  { path: '/kuran', component: () => import('@/pages/QuranPage.vue') },
  { path: '/gorsel-olustur', component: () => import('@/pages/ShareCreatorPage.vue') },
  // Takvim oluşturucu designtools'a taşındı. Sunucu tarafı `_redirects`te;
  // bu satır uygulama içinden gelinen (SPA) geçiş için.
  { path: '/takvim-olustur', beforeEnter: () => { window.location.replace('https://designtools.abdullahog.uk/calendargenerator/'); return false } },
  { path: '/ayarlar', component: () => import('@/pages/SettingsPage.vue') },
  { path: '/hakkinda', component: () => import('@/pages/AboutPage.vue') },
  { path: '/saatuzerine', component: () => import('@/pages/BlogPage.vue'), props: { page: 'saatuzerine' } },
  { path: '/yenilikler', component: () => import('@/pages/BlogPage.vue'), props: { page: 'yenilikler' } },
  { path: '/detay/:page/:id', component: () => import('@/pages/BlogDetailPage.vue') },
  // Seçme kıraatler Kur'an bölümünün sekmesidir; kesit sayfası da onun altında.
  { path: '/kuran/kiraat/:id', component: () => import('@/pages/KiraatDetailPage.vue') },
  { path: '/kiraatler', redirect: (to) => ({ path: '/kuran', query: { b: 'kiraatler', sure: to.query.sure } }) },
  { path: '/kiraatler/:id', redirect: (to) => `/kuran/kiraat/${to.params.id}` },
  { path: '/amentu', component: () => import('@/pages/AmentuPage.vue') },
  // Site ve eklenti AYRI politikalar; ikincisinin adresi Chrome Web
  // Store'a verilen bağlantıdır (bkz. src/data/privacy.js).
  { path: '/gizlilik', component: () => import('@/pages/PrivacyPage.vue'), props: { which: 'site' } },
  { path: '/gizlilik/yeni-sekme', component: () => import('@/pages/PrivacyPage.vue'), props: { which: 'eklenti' } },
  // Yerel içerik paneli: yalnızca geliştirmede. `import.meta.env.DEV`
  // derlemede `false` olduğu için sayfa üretim paketine hiç girmez.
  ...(import.meta.env.DEV ? [{ path: '/admin', component: () => import('@/pages/AdminPage.vue') }] : []),
  { path: '/:pathMatch(.*)*', component: () => import('@/pages/NotFoundPage.vue') },
]

export default createRouter({
  history: createWebHistory(),
  routes,
})
