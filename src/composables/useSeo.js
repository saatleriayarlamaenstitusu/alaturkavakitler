import { watchEffect, unref, onUnmounted } from 'vue'

const SITE_NAME = 'Alaturka Vakitler'
const SITE_URL = 'https://alaturkavakitler.com'

function upsertMeta(attr, key, content) {
  if (!content) return
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

// Her `useSeo` çağrısı kendi bloklarını bir sahip kimliğiyle işaretler ve
// yalnızca onları siler. Uygulama içi geçişte yeni sayfanın bloğu, eski
// sayfanın `onUnmounted`ından ÖNCE yazılıyor; eskisi her şeyi silerse yeni
// sayfa yapısal verisiz kalıyordu (ölçüldü: liste → detay geçişinde yalnızca
// statik graf kalıyordu).
// Yeni sayfa yazarken önceki sayfanın kalıntısını da temizler, böylece
// sırayla gelen iki sayfanın blokları üst üste binmez.
let seq = 0

function clearJsonLd(owner) {
  const sel = owner ? `script[data-seo-jsonld="${owner}"]` : 'script[data-seo-jsonld]'
  document.head.querySelectorAll(sel).forEach((el) => el.remove())
}

function applyJsonLd(blocks, owner) {
  clearJsonLd()
  for (const block of blocks) {
    if (!block) continue
    const el = document.createElement('script')
    el.type = 'application/ld+json'
    el.setAttribute('data-seo-jsonld', owner)
    el.textContent = JSON.stringify(block)
    document.head.appendChild(el)
  }
}

/**
 * Sayfa bazlı SEO. Değerler ref/computed veya düz değer olabilir.
 * @param {Object} opts { title, description, path }
 *   title: markanın önüne gelir; boşsa yalnız marka adı. Ana sayfada suffix eklenmez (isHome).
 */
export function useSeo(opts = {}) {
  const owner = String(++seq)
  const stop = watchEffect(() => {
    const title = unref(opts.title)
    const description = unref(opts.description)
    const path = unref(opts.path) ?? window.location.pathname
    const isHome = unref(opts.isHome) ?? false

    const fullTitle = !title ? SITE_NAME : isHome ? title : `${title} | ${SITE_NAME}`
    const url = SITE_URL + path

    document.title = fullTitle
    upsertMeta('name', 'description', description)
    upsertMeta('property', 'og:title', fullTitle)
    upsertMeta('property', 'og:description', description)
    upsertMeta('property', 'og:url', url)
    upsertMeta('name', 'twitter:title', fullTitle)
    upsertMeta('name', 'twitter:description', description)
    upsertCanonical(url)

    // JSON-LD yapısal veri (tek obje veya dizi)
    const jsonLd = unref(opts.jsonLd)
    if (jsonLd) {
      applyJsonLd(Array.isArray(jsonLd) ? jsonLd : [jsonLd], owner)
    } else {
      clearJsonLd(owner)
    }
  })

  onUnmounted(() => {
    stop()
    clearJsonLd(owner)
  })
}

export const SEO_SITE = {
  name: SITE_NAME,
  url: SITE_URL,
  // `index.html`teki statik @graph'ta tanımlı düğümler. Sayfa bazlı veri
  // kurumu/siteyi yeniden tarif etmez, bu kimliklere BAĞLANIR — aynı varlık
  // iki kez tarif edilirse arama motorları onları ayrı varlıklar sayabilir.
  orgId: `${SITE_URL}/#kurulus`,
  siteId: `${SITE_URL}/#site`,
}

/**
 * Kırıntı yolu (BreadcrumbList). Ana sayfa her zaman ilk basamaktır.
 * @param {Array<{name: string, path: string}>} trail ana sayfadan SONRAKİ basamaklar
 */
export function seoBreadcrumb(trail) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Ana Sayfa', path: '/' }, ...trail].map((step, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: step.name,
      item: SITE_URL + step.path,
    })),
  }
}
