#!/usr/bin/env node
/**
 * Mushaf satır dizimini `src/data/mushaf/juz-NN.json` dosyalarına yazar.
 *
 * Neden: dizim her sayfa açılışında quran.com'dan çekiliyordu. Veri
 * DEĞİŞMEYEN bir tablo — her seferinde ağdan istemek hem tek bir
 * sağlayıcıya bağlı kalmak hem de çevrimdışı okumayı imkânsız kılmak
 * demek. Bir kez indirilip depoda durur.
 *
 * Neden cüz cüz: tek dosya ~1,5 MB eder ve ilk açılışta tamamı iner.
 * Cüz başına ~50 kB, okunan cüzünki yüklenir.
 *
 * Her kelime için iki glif kodu birden saklanır (`a` = V1, `b` = V2):
 * hat seçimi okurken değişiyor, ikinci bir indirme gerektirmemeli.
 *
 * Kullanım:  node scripts/export-mushaf-lines.js [ilkSayfa] [sonSayfa]
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { JUZ_PAGES, PAGE_COUNT } from '../src/data/mushafPages.js'
import { SURAHS } from '../src/data/kuranMeta.js'

const NAME_OF = new Map(SURAHS.map((s) => [s.id, s.name]))

// QDC ucu `mushaf` parametresini tanıyor: 1 = QCF V2 (1421H), 2 = QCF V1
// (1405H). İki baskı 25 sayfada farklı sayfalanıyor; v4 ucu ise ayetleri V1,
// kelimelerin satır/sayfa numarasını V2'ye göre veriyordu.
const API = 'https://api.qurancdn.com/api/qdc'
const OUT = new URL('../src/data/mushaf/', import.meta.url)
const LINES_PER_PAGE = 15

/** Kullanılmayan satır numarası sure adı ya da besmeledir. */
function headerLines(starts, firstLineOf, usedLines) {
  const marks = {}
  for (const surah of starts) {
    const first = firstLineOf.get(surah)
    if (!first) continue
    const free = []
    for (let n = first - 1; n >= 1 && !marks[n]; n--) {
      if (usedLines.has(n)) break
      free.unshift(n)
    }
    if (!free.length) continue
    marks[free[0]] = { kind: 'name', surah, name: NAME_OF.get(surah) ?? '' }
    if (free.length > 1) marks[free[1]] = { kind: 'basmala', surah }
  }
  return marks
}

async function fetchPage(page, mushaf, tries = 3) {
  const url = `${API}/verses/by_page/${page}?words=true&per_page=60&mushaf=${mushaf}`
    + '&word_fields=line_number,page_number,code_v1,code_v2'
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return await res.json()
    } catch (e) {
      if (i === tries) throw new Error(`sayfa ${page}: ${e.message}`)
      await new Promise((r) => setTimeout(r, 400 * i))
    }
  }
}

// `by_page/<p>` yanıtı her zaman p. sayfanın kelimelerini vermiyor: bazı
// sayfalarda bir sonraki sayfanın ilk ayetlerini de döndürüyor (591 →
// 87:11–15). O kelimelerin kendi `page_number`ı 592, `line_number`ı da
// 592'deki satırı (1–2). Süzülmeden alındığında 591'in sure adı ve besmele
// satırlarına oturup onları siliyor, başka sayfanın fontuyla çizildikleri
// için de yanlış harfler basıyordu (25 sayfa: 121–123, 144, 532–534,
// 565–599). Bu yüzden kelimeler KENDİ sayfa numaralarına göre toplanır;
// komşu sayfanın yanıtında gelen kelime de doğru sayfaya gider.
function collect(data, pool) {
  for (const v of data.verses ?? []) {
    const [surah, verse] = v.verse_key.split(':').map(Number)
    for (const w of v.words ?? []) {
      if (!w.page_number || !w.line_number) continue
      if (!pool.has(w.page_number)) pool.set(w.page_number, new Map())
      // Aynı kelime iki yanıtta da gelebilir; konumu anahtar.
      pool.get(w.page_number).set(`${surah}:${verse}:${w.position}`, { surah, verse, w })
    }
  }
}

function buildPage(page, entries) {
  const rows = new Map()
  const firstLineOf = new Map()
  const usedLines = new Set()
  // Sure bu sayfada BAŞLIYORSA 1. ayeti burada görünür; dizine bakmaya
  // gerek yok, veri zaten söylüyor.
  const starts = []
  const sorted = [...entries.values()].sort((x, y) =>
    x.surah - y.surah || x.verse - y.verse || x.w.position - y.w.position)

  for (const { surah, verse, w } of sorted) {
    if (verse === 1 && w.position === 1) starts.push(surah)
    {
      const n = w.line_number
      if (!n) continue
      usedLines.add(n)
      if (!firstLineOf.has(surah) || n < firstLineOf.get(surah)) firstLineOf.set(surah, n)
      if (!rows.has(n)) rows.set(n, [])
      rows.get(n).push({
        a: w.code_v1 ?? '',
        b: w.code_v2 ?? '',
        e: w.char_type_name === 'end' ? 1 : 0,
        s: surah,
        v: verse,
      })
    }
  }

  const marks = headerLines(starts, firstLineOf, usedLines)
  const lines = []
  for (let n = 1; n <= LINES_PER_PAGE; n++) {
    if (marks[n]) lines.push({ n, ...marks[n] })
    else if (rows.has(n)) lines.push({ n, kind: 'text', words: rows.get(n) })
  }
  return lines
}

/** Sayfanın cüzü — dosya adı için. */
function juzOf(page) {
  let juz = 1
  for (let i = 0; i < JUZ_PAGES.length; i++) if (page >= JUZ_PAGES[i]) juz = i + 1
  return juz
}

const from = Number(process.argv[2]) || 1
const to = Number(process.argv[3]) || PAGE_COUNT

mkdirSync(OUT, { recursive: true })

// Bir baskının sayfa dizimleri. Komşu sayfalar da okunur: p'nin bir
// kelimesi p−1'in ya da p+1'in yanıtında gelebilir.
async function edition(mushaf) {
  const pool = new Map()
  let done = 0
  const queue = []
  for (let p = Math.max(1, from - 1); p <= Math.min(PAGE_COUNT, to + 1); p++) queue.push(p)
  const total = queue.length
  async function worker() {
    while (queue.length) {
      collect(await fetchPage(queue.shift(), mushaf), pool)
      done++
      if (done % 100 === 0) process.stderr.write(`  mushaf ${mushaf}: ${done}/${total}\n`)
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))

  const out = new Map()
  for (let page = from; page <= to; page++) {
    const lines = buildPage(page, pool.get(page) ?? new Map())
    if (!lines.length) throw new Error(`sayfa ${page}: satır çıkmadı`)
    // Denetim: satırlar okuma sırasında olmalı.
    const keys = lines.flatMap((l) => (l.words ?? []).map((w) => w.s * 1000 + w.v))
    if (keys.some((k, i) => i && k < keys[i - 1])) throw new Error(`sayfa ${page}: satırlar sırasız`)
    out.set(page, lines)
  }
  return out
}

const CONCURRENCY = 6
const v2 = await edition(1)
const v1 = await edition(2)

const byJuz = new Map()
for (const [page, lines] of v2) {
  const juz = juzOf(page)
  if (!byJuz.has(juz)) byJuz.set(juz, {})
  // 1421H dosyalarında yalnızca V2 kodu (`b`); V1'in kendi dosyaları var.
  byJuz.get(juz)[page] = lines.map((l) => (l.words
    ? { ...l, words: l.words.map(({ b, e, s, v }) => ({ b, e, s, v })) }
    : l))
}

let bytes = 0
let pages = 0

// Bir cüz dosyasını yazar. Sayfa aralığıyla çalıştırıldığında cüzün öbür
// sayfaları korunur: önce yalnızca istenen sayfalar yazılıp dosyanın gerisi
// siliniyordu.
function writeJuz(dir, juz, map) {
  const file = new URL(`${dir}juz-${String(juz).padStart(2, '0')}.json`, OUT)
  let existing = {}
  try { existing = JSON.parse(readFileSync(file, 'utf-8')) } catch { /* yeni dosya */ }
  const merged = Object.fromEntries(Object.entries({ ...existing, ...map }).sort((x, y) => x[0] - y[0]))
  const body = JSON.stringify(merged)
  writeFileSync(file, body + '\n')
  bytes += body.length
}

for (const [juz, map] of [...byJuz].sort((x, y) => x[0] - y[0])) {
  writeJuz('', juz, map)
  pages += Object.keys(map).length
}

// 1405H (V1) AYRI dizimdir: iki baskı satırları farklı kırıyor (604 sayfanın
// 535'inde en az bir satır farklı, 25'inde sayfa sınırı da) — ortak bir
// dizime iki kodu birden koymak 1405H'yi yanlış satırlara diziyordu.
// Bu dosyalarda yalnızca V1 kodu (`a`) var; 1405H seçilince yüklenir.
mkdirSync(new URL('v1/', OUT), { recursive: true })
const v1ByJuz = new Map()
for (const [page, lines] of v1) {
  const juz = juzOf(page)
  if (!v1ByJuz.has(juz)) v1ByJuz.set(juz, {})
  v1ByJuz.get(juz)[page] = lines.map((l) => (l.words
    ? { ...l, words: l.words.map(({ a, e, s, v }) => ({ a, e, s, v })) }
    : l))
}
for (const [juz, map] of v1ByJuz) writeJuz('v1/', juz, map)

// Doğrulama: her sayfanın satırları artan sırada ve 1..15 aralığında mı.
for (const map of byJuz.values()) {
  for (const [page, lines] of Object.entries(map)) {
    let prev = 0
    for (const l of lines) {
      if (l.n <= prev || l.n < 1 || l.n > LINES_PER_PAGE)
        throw new Error(`sayfa ${page}: satır sırası bozuk (${l.n})`)
      prev = l.n
    }
  }
}

console.error(`${pages} sayfa, ${byJuz.size} dosya, ${(bytes / 1048576).toFixed(2)} MB`)
