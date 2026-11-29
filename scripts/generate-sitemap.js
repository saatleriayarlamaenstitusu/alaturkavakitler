// Build öncesi public/sitemap.xml üretir.
// Statik rotalar + src/content/*.json içindeki blog detay sayfaları dahil edilir.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { clipVideoObject } from '../src/utils/kiraat.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const SITE = 'https://alaturkavakitler.com'

// Statik rotalar (öncelik + değişim sıklığı). Ayarlar gibi özel sayfalar hariç.
const STATIC_ROUTES = [
  { path: '/', changefreq: 'hourly', priority: '1.0' },
  { path: '/saat', changefreq: 'daily', priority: '0.8' },
  { path: '/vakitler', changefreq: 'daily', priority: '0.8' },
  { path: '/takvim', changefreq: 'daily', priority: '0.7' },
  { path: '/gorsel-olustur', changefreq: 'monthly', priority: '0.6' },
  { path: '/hakkinda', changefreq: 'monthly', priority: '0.5' },
  { path: '/saatuzerine', changefreq: 'weekly', priority: '0.6' },
  { path: '/yenilikler', changefreq: 'weekly', priority: '0.6' },
  { path: '/amentu', changefreq: 'monthly', priority: '0.5' },
]

// İçerik koleksiyonları → /detay/<page>/<id>
const CONTENT_PAGES = ['saatuzerine', 'yenilikler']

function loadContentUrls() {
  const urls = []
  for (const page of CONTENT_PAGES) {
    try {
      const raw = readFileSync(join(ROOT, 'src/content', `${page}.json`), 'utf-8')
      const items = JSON.parse(raw)
      for (const item of items) {
        if (item?.id) {
          urls.push({
            path: `/detay/${page}/${item.id}`,
            changefreq: 'yearly',
            priority: '0.4',
            lastmod: item.date || undefined,
          })
        }
      }
    } catch {
      // koleksiyon dosyası yoksa atla
    }
  }
  return urls
}

// Seçme kıraatler Kur'an bölümünün altında: /kuran/kiraat/<id>
function loadClipUrls() {
  try {
    const items = JSON.parse(readFileSync(join(ROOT, 'src/content/kiraatler.json'), 'utf-8'))
    return items.filter((c) => c?.id).map((c) => ({
      path: `/kuran/kiraat/${c.id}`, changefreq: 'yearly', priority: '0.5', lastmod: c.date || undefined,
      video: c.video && c.poster ? clipVideoObject(c, SITE) : undefined,
    }))
  } catch {
    return []
  }
}

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const seconds = (iso) => { const m = iso?.match(/PT(\d+)M(\d+)S/); return m ? Number(m[1]) * 60 + Number(m[2]) : 0 }

// Google video site haritası uzantısı; değerler sayfadaki VideoObject'in aynısı.
function videoTag(v) {
  const dur = seconds(v.duration)
  return `
    <video:video>
      <video:thumbnail_loc>${esc(v.thumbnailUrl[0])}</video:thumbnail_loc>
      <video:title>${esc(v.name)}</video:title>
      <video:description>${esc(v.description)}</video:description>
      <video:content_loc>${esc(v.contentUrl)}</video:content_loc>${dur ? `
      <video:duration>${dur}</video:duration>` : ''}${v.uploadDate ? `
      <video:publication_date>${v.uploadDate}</video:publication_date>` : ''}
      <video:family_friendly>yes</video:family_friendly>
    </video:video>`
}

const today = new Date().toISOString().slice(0, 10)
const routes = [...STATIC_ROUTES, ...loadContentUrls(), ...loadClipUrls()]

const body = routes
  .map((r) => {
    const lastmod = r.lastmod || today
    return `  <url>
    <loc>${SITE}${r.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>${r.video ? videoTag(r.video) : ''}
  </url>`
  })
  .join('\n')

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${body}
</urlset>
`

writeFileSync(join(ROOT, 'public/sitemap.xml'), xml)
console.log(`sitemap.xml üretildi — ${routes.length} URL`)
