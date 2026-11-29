<script setup>
import { RouterLink } from 'vue-router'
import { useSeo, seoBreadcrumb } from '@/composables/useSeo'

useSeo({
  title: 'Hakkında',
  description:
    'Alaturka Vakitler uygulaması, alaturka saat kavramı ve projenin amacı hakkında.',
  path: '/hakkinda',
  jsonLd: seoBreadcrumb([{ name: 'Hakkında', path: '/hakkinda' }]),
})
</script>

<template>
  <div class="about-page">
    <section class="about-intro">
      <RouterLink to="/amentu" class="logo-link" aria-label="Alaturka Vakitler — Amentü">
        <svg
          id="makili"
          viewBox="0 0 42.031242 27.0625"
          fill="currentColor"
          aria-hidden="true"
        >
          <g transform="translate(93.00976,-550.77147)">
            <path
              fill-rule="evenodd"
              d="m -93.009766,550.77148 h 3.113282 v 10.59571 h -3.113282 v -7.60352 h 2.996094 v -2.87305 h -2.996094 z m 5.988282,0 h 0.11914 V 561.25 h 5.986328 v 0.11719 h -6.105468 z m 2.99414,0 h 3.111328 v 7.60352 h -3.111328 v -4.61133 h 2.994141 v -2.87305 h -2.994141 z m 5.986328,0 h 0.119141 v 2.99219 h 2.992187 v 0.1211 h -2.992187 V 561.25 h 2.875 v -4.49219 h 0.117187 v 4.60938 h -3.111328 z m 2.994141,0 h 3.113281 v 0.11914 h -3.113281 z m 5.986328,0 h 0.121094 v 10.59571 h -3.113281 v -7.60352 h 0.11914 V 561.25 h 2.873047 z m 2.994141,0 h 3.113281 v 4.60938 h -0.119141 v -4.49024 h -2.875 v 13.47071 h -0.11914 z m 5.986328,0 h 0.121094 v 2.99219 h 2.873046 v -2.99219 h 0.119141 v 3.11329 h -2.992187 v 2.87304 h 2.992187 v 4.60938 h -0.119141 v -4.49024 h -2.873046 v 4.49024 h -0.121094 z m 5.988281,0 h 3.113281 v 10.59571 h -3.113281 v -7.60352 h 2.992188 v -2.87305 h -2.992188 z m -38.798828,3.11329 V 561.25 h 2.876953 v -7.36523 z m 8.980469,0 v 4.36914 h 2.876953 v -4.36914 z m 29.9375,0 V 561.25 h 2.873047 v -7.36523 z m -9.09961,4.36914 h 0.119141 v 16.46679 h 5.986328 v 0.11719 h -6.105469 z m -29.9375,5.99023 h 3.113282 v 10.47656 h 2.875 v -10.47656 h 0.11914 v 10.59375 h -3.111328 v -10.47656 h -2.996094 z m 8.982422,0 h 3.111328 v 10.59375 h -3.111328 v -7.60156 h 2.994141 v -2.875 h -2.994141 z m 5.986328,0 h 0.119141 v 2.99219 h 2.875 v -2.99219 h 0.117187 v 3.11133 h -2.992187 v 2.875 h 2.992187 v 4.60742 h -0.117187 v -4.49023 h -2.875 v 4.49023 h -0.119141 z m 5.988282,0 h 0.11914 v 0.11719 h -0.11914 z m 2.992187,0 h 0.121094 v 2.99219 h 2.992187 v 0.11914 h -2.992187 v 7.36523 h 2.873047 v -4.49023 h 0.11914 v 4.60742 h -3.113281 z m 8.980469,0 h 3.113281 v 4.60742 h -2.992187 v 2.875 h 2.992187 v 0.11914 h -3.113281 z m 5.988281,0 h 3.113281 v 0.11719 h -2.99414 v 10.47656 h -0.119141 z m -5.867187,0.11719 v 4.37305 h 2.873046 v -4.37305 z m -33.050782,2.875 h 0.119141 v 10.47851 h 41.791016 v -10.47851 h 0.121093 v 10.59765 h -42.03125 z m 20.957032,0 h 0.11914 v 7.60156 h -0.11914 z m -11.857422,0.11914 v 7.36523 h 2.876953 v -7.36523 z"
            />
          </g>
        </svg>
      </RouterLink>

      <RouterLink to="/amentu" class="beyit-link">
        <span class="beyit">bilmezdim neden bazı saatler <br>alaturka vakitlere ayarlı</span>
      </RouterLink>
    </section>

    <div class="about-details">

        <div class="credits-item">
          <b>Katkıda Bulun · Sorun Bildir · Takip Et</b>
          <span class="name">Alaturka Vakitler</span>
          <div class="links">
            <a href="https://github.com/saatleriayarlamaenstitusu/alaturkavakitler" title="GitHub" target="_blank" rel="noopener">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>
            </a>
            <a href="mailto:info@alaturkavakitler.com" title="E-posta" target="_blank" rel="noopener">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M.05 3.555A2 2 0 0 1 2 2h12a2 2 0 0 1 1.95 1.555L8 8.414.05 3.555ZM0 4.697v7.104l5.803-3.558L0 4.697ZM6.761 8.83l-6.57 4.027A2 2 0 0 0 2 14h12a2 2 0 0 0 1.808-1.144l-6.57-4.027L8 9.586l-1.239-.757Zm3.436-.586L16 11.801V4.697l-5.803 3.546Z"/></svg>
            </a>
            <a href="https://twitter.com/alaturkasaat" title="Twitter" target="_blank" rel="noopener">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M5.026 15c6.038 0 9.341-5.003 9.341-9.334 0-.14 0-.282-.006-.422A6.685 6.685 0 0 0 16 3.542a6.658 6.658 0 0 1-1.889.518 3.301 3.301 0 0 0 1.447-1.817 6.533 6.533 0 0 1-2.087.793A3.286 3.286 0 0 0 7.875 6.03a9.325 9.325 0 0 1-6.767-3.429 3.289 3.289 0 0 0 1.018 4.382A3.323 3.323 0 0 1 .64 6.575v.045a3.288 3.288 0 0 0 2.632 3.218 3.203 3.203 0 0 1-.865.115 3.23 3.23 0 0 1-.614-.057 3.283 3.283 0 0 0 3.067 2.277A6.588 6.588 0 0 1 .78 13.58a6.32 6.32 0 0 1-.78-.045A9.344 9.344 0 0 0 5.026 15z"/></svg>
            </a>
            <a href="https://instagram.com/alaturkavakitler" title="Instagram" target="_blank" rel="noopener">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 0C5.829 0 5.556.01 4.703.048 3.85.088 3.269.222 2.76.42a3.917 3.917 0 0 0-1.417.923A3.927 3.927 0 0 0 .42 2.76C.222 3.268.087 3.85.048 4.7.01 5.555 0 5.827 0 8.001c0 2.172.01 2.444.048 3.297.04.852.174 1.433.372 1.942.205.526.478.972.923 1.417.444.445.89.719 1.416.923.51.198 1.09.333 1.942.372C5.555 15.99 5.827 16 8 16s2.444-.01 3.298-.048c.851-.04 1.434-.174 1.943-.372a3.916 3.916 0 0 0 1.416-.923c.445-.445.718-.891.923-1.417.197-.509.332-1.09.372-1.942C15.99 10.445 16 10.173 16 8s-.01-2.445-.048-3.299c-.04-.851-.175-1.433-.372-1.941a3.926 3.926 0 0 0-.923-1.417A3.911 3.911 0 0 0 13.24.42c-.51-.198-1.092-.333-1.943-.372C10.443.01 10.172 0 7.998 0h.003zm-.717 1.442h.718c2.136 0 2.389.007 3.232.046.78.035 1.204.166 1.486.275.373.145.64.319.92.599.28.28.453.546.598.92.11.281.24.705.275 1.485.039.843.047 1.096.047 3.231s-.008 2.389-.047 3.232c-.035.78-.166 1.203-.275 1.485a2.47 2.47 0 0 1-.599.919c-.28.28-.546.453-.92.598-.28.11-.704.24-1.485.276-.843.038-1.096.047-3.232.047s-2.39-.009-3.233-.047c-.78-.036-1.203-.166-1.485-.276a2.478 2.478 0 0 1-.92-.598 2.48 2.48 0 0 1-.6-.92c-.109-.281-.24-.705-.275-1.485-.038-.843-.046-1.096-.046-3.233 0-2.136.008-2.388.046-3.231.036-.78.166-1.204.276-1.486.145-.373.319-.64.599-.92.28-.28.546-.453.92-.598.282-.11.705-.24 1.485-.276.738-.034 1.024-.044 2.515-.045v.002zm4.988 1.328a.96.96 0 1 0 0 1.92.96.96 0 0 0 0-1.92zm-4.27 1.122a4.109 4.109 0 1 0 0 8.217 4.109 4.109 0 0 0 0-8.217zm0 1.441a2.667 2.667 0 1 1 0 5.334 2.667 2.667 0 0 1 0-5.334z"/></svg>
            </a>
            <a href="https://youtube.com/@alaturka-vakitler" title="YouTube" target="_blank" rel="noopener">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8.051 1.999h.089c.822.003 4.987.033 6.11.335a2.01 2.01 0 0 1 1.415 1.42c.101.38.172.883.22 1.402l.1.104.022.26.008.104c.065.914.073 1.77.074 1.957v.075c-.001.194-.01 1.108-.082 2.06l-.008.105-.009.104c-.05.572-.124 1.14-.235 1.558a2.007 2.007 0 0 1-1.415 1.42c-1.16.312-5.569.334-6.18.335h-.142c-.309 0-1.587-.006-2.927-.052l-.17-.006-.087-.004-.171-.007-.171-.007c-1.11-.049-2.167-.128-2.654-.26a2.007 2.007 0 0 1-1.415-1.419c-.111-.417-.185-.986-.235-1.558L.09 9.82l-.008-.104A31.4 31.4 0 0 1 0 7.68v-.123c.002-.215.01-.958.064-1.778l.007-.103.003-.052.008-.104.022-.26.01-.104c.048-.519.119-1.023.22-1.402a2.007 2.007 0 0 1 1.415-1.42c.487-.13 1.544-.21 2.654-.26l.17-.007.172-.006.086-.003.171-.007A99.788 99.788 0 0 1 7.858 2h.193zM6.4 5.209v4.818l4.157-2.408L6.4 5.209z"/></svg>
            </a>
          </div>
        </div>

        <!-- Sitenin dışında üç bağımsız uygulama var: Chrome eklentisi,
             Linux masaüstü uygulaması ve takvim oluşturucu. Ziyaretçinin bunlara tek
             bölümden ulaşabilmesi için "Diğer Uygulamalar" altında toplandı. -->
        <div class="credits-item">
          <b>Diğer Uygulamalar</b>
          <div class="other-apps">
            <div class="app-entry">
              <span class="app-title">Yeni Sekme Eklentisi</span>
              <p class="app-desc">
                Namaz vakitleri, hicri takvim ve günün ayeti tarayıcınızın her yeni sekmesinde elinizin altında.
              </p>
              <a
                class="store-btn"
                href="https://chromewebstore.google.com/detail/hknlkhdhepllicappjmgcliepnlljdcf/"
                target="_blank"
                rel="noopener"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                  <path d="M10.5 2a2.5 2.5 0 0 0-2.5 2.5V6H5.5A1.5 1.5 0 0 0 4 7.5V10h1.75a2.75 2.75 0 1 1 0 5.5H4V18a2 2 0 0 0 2 2h2.5v-1.75a2.75 2.75 0 1 1 5.5 0V20H18a2 2 0 0 0 2-2v-2.5h-1.75a2.75 2.75 0 1 1 0-5.5H20V7.5A1.5 1.5 0 0 0 18.5 6H16V4.5A2.5 2.5 0 0 0 13.5 2h-3z" />
                </svg>
                Chrome Web Store’dan kur
              </a>
              <span class="store-note"><strong>Chromium tabanlı tarayıcılarda çalışır.</strong> (Google Chrome, Microsoft Edge, Brave, Opera, Vivaldi, Chromium, Yandex Browser...)</span>
            </div>

            <div class="app-entry">
              <span class="app-title">Linux Masaüstü Uygulaması</span>
              <p class="app-desc">
                Tarayıcı açmadan alaturka saat ve namaz vakitleri masaüstünüzde. GTK4 ile yazıldı, sisteminizin temasına uyar (.deb ve Flatpak).
              </p>
              <a
                class="store-btn"
                href="https://github.com/saatleriayarlamaenstitusu/alaturka-desktop"
                target="_blank"
                rel="noopener"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z"/>
                </svg>
                GitHub’da incele ve kur
              </a>
              <span class="store-note"><strong>Linux (GNOME / GTK4) için yerel uygulama.</strong></span>
            </div>
            <div class="app-entry">
              <span class="app-title">Takvim Oluşturucu</span>
              <p class="app-desc">
                Fotoğraflarınızla hicri ya da miladi yıllık masa veya duvar takvimi tasarlayın; PDF ya da görsel olarak indirip bastırın.
              </p>
              <a
                class="store-btn"
                href="https://designtools.abdullahog.uk/calendargenerator/"
                target="_blank"
                rel="noopener"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" />
                </svg>
                Takvimini tasarla
              </a>
            </div>
          </div>
        </div>

        <div class="credits-item">
          <b>Veri Kaynakları</b>
          <ul class="sources">
            <li>
              <span class="src-what">Namaz vakitleri</span>
              <span class="src-who">Diyanet İşleri Başkanlığı</span>
            </li>
            <li>
              <span class="src-what">Hicri takvim</span>
              <span class="src-who">Diyanet'in ay başlangıçları tablosu</span>
            </li>
            <li>
              <span class="src-what">Kuran metni, okunuş ve mealler</span>
              <span class="src-who">
                <a href="https://acikkuran.com" target="_blank" rel="noopener">Açık Kuran</a>
                —
                <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.tr" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>
              </span>
            </li>
            <li>
              <span class="src-what">Mütercimler</span>
              <!-- TDV İslâm Ansiklopedisi maddeleri; her adres tek tek açılıp
                   başlığıyla doğrulandı (yanlış adres "Arama" sayfası döndürüyor). -->
              <span class="src-who">
                <a href="https://islamansiklopedisi.org.tr/diyanet-isleri-baskanligi" target="_blank" rel="noopener">Diyanet İşleri Başkanlığı</a>,
                <a href="https://islamansiklopedisi.org.tr/elmalili-muhammed-hamdi" target="_blank" rel="noopener">Elmalılı Hamdi Yazır</a>,
                <a href="https://islamansiklopedisi.org.tr/cantay-hasan-basri" target="_blank" rel="noopener">Hasan Basri Çantay</a>,
                <a href="https://islamansiklopedisi.org.tr/ibn-kesir-ebul-fida" target="_blank" rel="noopener">İbn Kesîr</a>,
                <a href="https://islamansiklopedisi.org.tr/muhammed-esed-leopold-weiss" target="_blank" rel="noopener">Muhammed Esed</a>,
                <a href="https://islamansiklopedisi.org.tr/abdullah-yusuf-ali" target="_blank" rel="noopener">Abdullah Yûsuf Ali</a>,
                <a href="https://islamansiklopedisi.org.tr/arberry-arthur-john" target="_blank" rel="noopener">Arthur John Arberry</a>,
                <a href="https://islamansiklopedisi.org.tr/pickthall-marmaduke-william" target="_blank" rel="noopener">Marmaduke Pickthall</a>
              </span>
            </li>
            <li>
              <span class="src-what">Mushaf sayfa düzeni</span>
              <span class="src-who">
                <a href="https://qul.tarteel.ai" target="_blank" rel="noopener">Quranic Universal Library</a>
                ve
                <a href="https://quran.com" target="_blank" rel="noopener">Quran.com</a>
              </span>
            </li>
            <li>
              <span class="src-what">Mushaf yazı tipleri</span>
              <span class="src-who">
                Kral Fahd Mushaf Basım Kompleksi (KFGQPC) · Diyanet İşleri Başkanlığı
                <a href="https://kuran.diyanet.gov.tr" target="_blank" rel="noopener">Kur'an-ı Kerim</a>
              </span>
            </li>
          </ul>
          <p class="src-note">
            Mushafın satır düzeni ve sayfa yazı tipleri yayıncılarının
            sunucularından okunur; bu uygulama onların bir kopyasını dağıtmaz.
          </p>
        </div>

        <div class="credits-item">
          <b>Tasarım &amp; Uygulama</b>
          <span class="name">Abdullah Öğük</span>
          <div class="links">
            <a href="https://abdullahog.uk/" title="Web" target="_blank" rel="noopener">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8zm7.5-6.923c-.67.204-1.335.82-1.887 1.855A7.97 7.97 0 0 0 5.145 4H7.5V1.077zM4.09 4a9.267 9.267 0 0 1 .64-1.539 6.7 6.7 0 0 1 .597-.933A7.025 7.025 0 0 0 2.255 4H4.09zm-.582 3.5c.03-.877.138-1.718.312-2.5H1.674a6.958 6.958 0 0 0-.656 2.5h2.49zM4.847 5a12.5 12.5 0 0 0-.338 2.5H7.5V5H4.847zM8.5 5v2.5h2.99a12.495 12.495 0 0 0-.337-2.5H8.5zM4.51 8.5a12.5 12.5 0 0 0 .337 2.5H7.5V8.5H4.51zm3.99 0V11h2.653c.187-.765.306-1.608.338-2.5H8.5zM5.145 12c.138.386.295.744.468 1.068.552 1.035 1.218 1.65 1.887 1.855V12H5.145zm.182 2.472a6.696 6.696 0 0 1-.597-.933A9.268 9.268 0 0 1 4.09 12H2.255a7.024 7.024 0 0 0 3.072 2.472zM3.82 11a13.652 13.652 0 0 1-.312-2.5h-2.49c.062.89.291 1.733.656 2.5H3.82zm6.853 3.472A7.024 7.024 0 0 0 13.745 12H11.91a9.27 9.27 0 0 1-.64 1.539 6.688 6.688 0 0 1-.597.933zM8.5 12v2.923c.67-.204 1.335-.82 1.887-1.855.173-.324.33-.682.468-1.068H8.5zm3.68-1h2.146c.365-.767.594-1.61.656-2.5h-2.49a13.65 13.65 0 0 1-.312 2.5zm2.802-3.5a6.959 6.959 0 0 0-.656-2.5H12.18c.174.782.282 1.623.312 2.5h2.49zM11.27 2.461c.247.464.462.98.64 1.539h1.835a7.024 7.024 0 0 0-3.072-2.472c.218.284.418.598.597.933zM10.855 4a7.966 7.966 0 0 0-.468-1.068C9.835 1.897 9.17 1.282 8.5 1.077V4h2.355z"/></svg>
            </a>
            <a href="https://github.com/abdullahoguk" title="GitHub" target="_blank" rel="noopener">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>
            </a>
            <a href="https://www.instagram.com/abdullah.oguk" title="Instagram" target="_blank" rel="noopener">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 0C5.829 0 5.556.01 4.703.048 3.85.088 3.269.222 2.76.42a3.917 3.917 0 0 0-1.417.923A3.927 3.927 0 0 0 .42 2.76C.222 3.268.087 3.85.048 4.7.01 5.555 0 5.827 0 8.001c0 2.172.01 2.444.048 3.297.04.852.174 1.433.372 1.942.205.526.478.972.923 1.417.444.445.89.719 1.416.923.51.198 1.09.333 1.942.372C5.555 15.99 5.827 16 8 16s2.444-.01 3.298-.048c.851-.04 1.434-.174 1.943-.372a3.916 3.916 0 0 0 1.416-.923c.445-.445.718-.891.923-1.417.197-.509.332-1.09.372-1.942C15.99 10.445 16 10.173 16 8s-.01-2.445-.048-3.299c-.04-.851-.175-1.433-.372-1.941a3.926 3.926 0 0 0-.923-1.417A3.911 3.911 0 0 0 13.24.42c-.51-.198-1.092-.333-1.943-.372C10.443.01 10.172 0 7.998 0h.003zm-.717 1.442h.718c2.136 0 2.389.007 3.232.046.78.035 1.204.166 1.486.275.373.145.64.319.92.599.28.28.453.546.598.92.11.281.24.705.275 1.485.039.843.047 1.096.047 3.231s-.008 2.389-.047 3.232c-.035.78-.166 1.203-.275 1.485a2.47 2.47 0 0 1-.599.919c-.28.28-.546.453-.92.598-.28.11-.704.24-1.485.276-.843.038-1.096.047-3.232.047s-2.39-.009-3.233-.047c-.78-.036-1.203-.166-1.485-.276a2.478 2.478 0 0 1-.92-.598 2.48 2.48 0 0 1-.6-.92c-.109-.281-.24-.705-.275-1.485-.038-.843-.046-1.096-.046-3.233 0-2.136.008-2.388.046-3.231.036-.78.166-1.204.276-1.486.145-.373.319-.64.599-.92.28-.28.546-.453.92-.598.282-.11.705-.24 1.485-.276.738-.034 1.024-.044 2.515-.045v.002zm4.988 1.328a.96.96 0 1 0 0 1.92.96.96 0 0 0 0-1.92zm-4.27 1.122a4.109 4.109 0 1 0 0 8.217 4.109 4.109 0 0 0 0-8.217zm0 1.441a2.667 2.667 0 1 1 0 5.334 2.667 2.667 0 0 1 0-5.334z"/></svg>
            </a>
          </div>
        </div>

      </div>

    <section class="about-footer">
      <!-- Gizlilik bağlantısı burada: gezinme menüsünde her gün
           bakılacak bir sayfa değil, ama aranınca bulunabilir bir
           yerde durmalı. -->
      <nav class="about-legal">
        <RouterLink to="/gizlilik">Gizlilik politikası</RouterLink>
        <span aria-hidden="true">·</span>
        <RouterLink to="/gizlilik/yeni-sekme">Yeni Sekme eklentisi</RouterLink>
      </nav>

      <a href="https://github.com/saatleriayarlamaenstitusu/" title="Saatleri Ayarlama Enstitüsü" target="_blank" rel="noopener">
        <img src="/Icons/sae.svg" alt="Saatleri Ayarlama Enstitüsü" id="sae" />
      </a>
    </section>
  </div>
</template>

<style scoped>
/* Mağaza düğmesi: satır içi bir bağlantı değil, dolgulu bir hedef.
   Hakkında sayfasının geri kalanı metin; burada bir eylem var ve
   metinden ayrışması gerekiyor. */
.other-apps {
  display: flex;
  flex-direction: column;
  gap: 1.6rem;
  margin-top: 0.8rem;
  width: 100%;
}

.app-entry {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.app-title {
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--text);
}

.app-desc {
  margin: 0.35rem 0 0.15rem;
  font-size: 0.82rem;
  line-height: 1.45;
  color: var(--text-muted);
  max-width: 48ch;
}

.store-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  margin-top: 0.5rem;
  padding: 0.55rem 0.95rem;
  border: 1px solid var(--accent-ui);
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--accent-ui);
  text-decoration: none;
  transition: background-color 0.14s, color 0.14s;
}

.store-btn:hover { background: var(--accent-ui); color: var(--bg); }

.store-note {
  display: block;
  margin-top: 0.4rem;
  font-size: 0.72rem;
  color: var(--text-muted);
}

.about-legal {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.4rem;
  margin-bottom: 1.25rem;
  font-size: 0.72rem;
  color: var(--text-muted);
}

.about-legal a { color: var(--text-muted); border-bottom: 1px solid var(--border); }
.about-legal a:hover { color: var(--text); border-color: var(--accent-ui); }

.about-page {
  padding-bottom: 4rem;
}

/* Giriş: sola yaslı logo + beyit */
.about-intro {
  padding: 3.5rem 1.25rem 3rem;
}

.logo-link,
.beyit-link {
  display: block;
}

#makili {
  width: 11em;
  height: auto;
}

.beyit {
  color: var(--text);
  font-family: var(--font2);
  font-size: 1.5rem;
  margin: 1.25em 0 0;
  display: block;
  max-width: 24ch;
  line-height: 1.4;
  font-weight: 200;
  position: relative;
}

.beyit::before {
  content: "\201C";
  position: absolute;
  top: -0.5em;
  left: -0.4em;
  color: var(--accent-ui);
  font-family: var(--font2);
  font-size: 100px;
  line-height: 0;
  opacity: 0.18;
  z-index: -1;
  font-weight: 400;
}

.about-details {
  width: 100%;
}

/* Çizgiyle ayrılmış, sola yaslı kredi blokları */
.credits-item {
  color: var(--text);
  padding: 2.25rem 1.25rem;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  border-top: 1px solid var(--border);
  font-family: var(--font2);
}

.credits-item b {
  font-weight: 600;
  font-size: 0.65rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.name {
  font-size: 0.95rem;
  line-height: 1.3;
  font-weight: 400;
  margin: 0.6rem 0 1.25rem;
}

/* Veri kaynakları: ikon değil, okunan bir liste — kaynağın adı
   bağlantının kendisidir. Atıf CC BY-NC-SA'nın şartı, süs değil. */
.sources {
  list-style: none;
  margin: 0.6rem 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.src-what {
  display: block;
  font-size: 0.6rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.src-who {
  display: block;
  font-size: 0.9rem;
  line-height: 1.35;
  margin-top: 0.15rem;
}

.src-who a {
  color: var(--text);
  text-decoration: underline;
  text-underline-offset: 0.2em;
  text-decoration-color: var(--text-muted);
}

.src-who a:hover {
  text-decoration-color: var(--text);
}

.links {
  display: flex;
  gap: 0.5em;
}

.links a {
  background: var(--accent-ui);
  padding: 6px;
  border-radius: 4px;
  display: flex;
  color: #fff;
}

.links svg {
  width: 1em;
  height: 1em;
}

.about-footer {
  padding: 3rem 1.25rem;
  border-top: 1px solid var(--border);
}

#sae {
  width: 130px;
  height: auto;
}
.src-note {
  margin: 0.6rem 0 0;
  font-size: 0.68rem;
  line-height: 1.5;
  color: var(--text-muted);
}

</style>
