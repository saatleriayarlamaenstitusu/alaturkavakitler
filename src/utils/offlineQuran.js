/**
 * Mushafı cihaza indirme — çevrimdışı okuma ve yavaş hatta hızlı çevirme.
 *
 * İki parça:
 *   fontlar  sayfa başına bir woff2. SW'nin `mushaf-fonts` önbelleğine
 *            sayfanın İSTEYECEĞİ adresle (ayna önce) yazılır; SW CacheFirst
 *            olduğu için sayfa ağa hiç çıkmaz.
 *   metin    sure başına tek kayıt `{ surah, ar, tx, trs: { mütercim: [] } }`.
 *            Vekilin yanıt adresine göre değil sureye göre tutulur: sayfa
 *            meal kombinasyonuna göre farklı adres istiyor, adres önbelleği
 *            başka bir meal seçilince çevrimdışı tutmazdı.
 * Dizim zaten SW'nin ön önbelleğinde (30 cüz parçası).
 */
import { SURAHS } from '@/data/kuranMeta'

const TEXT_CACHE = 'kuran-offline'
const FONT_CACHE = 'mushaf-fonts' // vite.config.js'teki runtimeCaching adı
const STATE_KEY = 'kuranOffline'
const CHUNK = 60 // vekilin MAX_RANGE'i
const PAGES = 604

const textKey = (surah) => `/__offline/kuran/${surah}`

export function offlineState() {
  try { return JSON.parse(localStorage.getItem(STATE_KEY) || 'null') } catch { return null }
}

const surahMemo = new Map()
async function readSurah(surah) {
  if (surahMemo.has(surah)) return surahMemo.get(surah)
  let data = null
  try {
    const res = await (await caches.open(TEXT_CACHE)).match(textKey(surah))
    data = res ? await res.json() : null
  } catch { /* Cache API yok */ }
  surahMemo.set(surah, data)
  return data
}

/** İndirilmiş metinden aralık; istenen meallerden biri eksikse null. */
export async function offlineRange(surah, from, to, authors) {
  if (!offlineState() || typeof caches === 'undefined') return null
  const d = await readSurah(surah)
  if (!d || authors.some((a) => !d.trs[a])) return null
  const cut = (arr) => arr.slice(from - 1, to)
  return {
    surah: d.surah, from, to, ar: cut(d.ar), tx: cut(d.tx),
    trs: Object.fromEntries(authors.map((a) => [a, cut(d.trs[a])])),
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function getJson(url, signal) {
  for (let i = 0; ; i++) {
    const res = await fetch(url, { signal })
    if (res.ok) return res.json()
    // Vekil Açık Kuran'ın sınırına takılırsa bekleme süresini söylüyor.
    if ((res.status === 429 || res.status >= 500) && i < 4) {
      const body = await res.json().catch(() => ({}))
      await sleep((body.error?.retryAfter || 5) * 1000)
      continue
    }
    throw new Error(`Metin alınamadı (HTTP ${res.status})`)
  }
}

async function pool(items, n, fn, signal) {
  let i = 0
  const worker = async () => {
    while (i < items.length) {
      if (signal.aborted) throw new DOMException('İptal', 'AbortError')
      await fn(items[i++])
    }
  }
  await Promise.all(Array.from({ length: n }, worker))
}

/**
 * @param {{ scripts: string[], authors: number[], signal: AbortSignal,
 *           onProgress: (done:number, total:number) => void }} o
 */
export async function downloadQuran({ scripts, authors, signal, onProgress }) {
  const { fontUrls, nameFontUrls } = await import('@/utils/qpc')
  navigator.storage?.persist?.().catch(() => {}) // tarayıcı yer açarken silmesin

  const fonts = [nameFontUrls()]
  for (const s of scripts) for (let p = 1; p <= PAGES; p++) fonts.push(fontUrls(s, p))
  const total = fonts.length + SURAHS.length
  let done = 0
  const tick = () => onProgress(++done, total)

  const fontCache = await caches.open(FONT_CACHE)
  // Sayfa adresleri sırayla dener (ayna, sonra yayıncı); SW önbelleği
  // adrese göre eşler, bu yüzden hangisi CEVAP verdiyse o adresle yazılır.
  await pool(fonts, 6, async (urls) => {
    for (const url of urls) if (await fontCache.match(url)) return tick()
    let err
    for (const url of urls) {
      try {
        const res = await fetch(url, { mode: 'cors', signal })
        if (res.ok) { await fontCache.put(url, res); return tick() }
        err = new Error(`Yazı tipi alınamadı (HTTP ${res.status})`)
      } catch (e) { if (e.name === 'AbortError') throw e; err = e }
    }
    throw err
  }, signal)

  const textCache = await caches.open(TEXT_CACHE)
  const q = authors.join(',')
  await pool(SURAHS, 3, async ({ id, verses }) => {
    const old = await readSurah(id)
    const missing = authors.filter((a) => !old?.trs[a])
    if (old && !missing.length) return tick()
    const d = old ? { ...old, trs: { ...old.trs } } : { surah: null, ar: [], tx: [], trs: {} }
    for (const a of missing) d.trs[a] = []
    for (let from = 1; from <= verses; from += CHUNK) {
      const to = Math.min(verses, from + CHUNK - 1)
      const b = await getJson(`/api/kuran/range/${id}/${from}/${to}?authors=${old ? missing.join(',') : q}`, signal)
      if (!old) { d.surah = b.surah; d.ar.push(...b.ar); d.tx.push(...b.tx) }
      for (const a of missing) d.trs[a].push(...(b.translations?.[a] ?? []))
    }
    await textCache.put(textKey(id), new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json' } }))
    surahMemo.set(id, d)
    tick()
  }, signal)

  const prev = offlineState()
  const state = {
    scripts: [...new Set([...(prev?.scripts ?? []), ...scripts])],
    authors: [...new Set([...(prev?.authors ?? []), ...authors])],
    at: new Date().toISOString(),
  }
  localStorage.setItem(STATE_KEY, JSON.stringify(state))
  return state
}

/** İndirileni sil. Fontlar SW önbelleğinden de gider; okunan sayfa yeniden iner. */
export async function removeOfflineQuran() {
  localStorage.removeItem(STATE_KEY)
  surahMemo.clear()
  await Promise.all([caches.delete(TEXT_CACHE), caches.delete(FONT_CACHE)])
}

/** Cihazdaki kullanım (yaklaşık, bütün site için). */
export async function storageUsage() {
  try { return (await navigator.storage.estimate()).usage ?? null } catch { return null }
}
