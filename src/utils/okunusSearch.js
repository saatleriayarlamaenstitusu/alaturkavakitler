/**
 * Okunuştan ayet araması — "errahmanirrahim", "yev middin", "kulhuvallahuehad".
 *
 * Kaynak: `src/data/okunus.json` (Açık Kuran'ın Türkçe okunuşu, sure
 * sırasıyla). Saf modül: tarayıcıya da Node'a da bağlı değil, sınaması
 * `scripts/test-okunus.js`te.
 *
 * İki katman var, ikisi de kullanıcının yazdığına ve dizine AYNI biçimde
 * uygulanır:
 *   düz biçim   küçük harf, şapka/Türkçe harf düzleşir, harf dışı her şey
 *               (boşluk, kesme, tire) atılır, çift harf teke iner:
 *               "Er rahmanir rahîm" → "erahmanirahim"
 *   iskelet     düz biçimden ünlüler de atılır: "rhmnrhm". Okunuş
 *               yazımlarının farkı çoğunlukla ünlüde (el/er/ir, huvallahu/
 *               hüvellahü), iskelet bunları aynı sayar.
 *
 * Eşleşme hatalı alt dizgi aramasıdır (bitap, Wu-Manber): uzunluğa göre
 * 0–3 harf atlama/fazlalık/yanlış sayılmaz. Birden çok kelime yazılıp
 * bütünü tutmazsa kelimeler ayette SIRAYLA ama aralıklı aranır — araya
 * kelime atlayarak yazana ("allahu la ilahe hayyul kayyum").
 *
 * Sıra (küçük önce): düz biçimde tam < düz biçimde hatalı < kelime kelime
 * < iskelette tam < iskelette hatalı; aynı katmanda hata sayısı, sonra
 * ayet başında eşleşme, sonra kısa ayet.
 */

const FOLD = { ı: 'i', ş: 's', ğ: 'g', ü: 'u', ö: 'o', ç: 'c', â: 'a', î: 'i', û: 'u', w: 'v', q: 'k' }
const VOWEL = /[aeiou]/

// Harf dönüşümü önbellekli (metinde 58 ayrı harf var): harf başına
// `toLocaleLowerCase` + `normalize` dizini 1,5 sn'de kuruyordu (ölçüldü).
const charCache = new Map()
function foldChar(ch) {
  let c = charCache.get(ch)
  if (c !== undefined) return c
  c = ch.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  c = FOLD[c] ?? c
  if (c.length !== 1 || c < 'a' || c > 'z') c = ''
  charCache.set(ch, c)
  return c
}

/** Düz biçim + her harfin özgün metindeki yeri (vurgulamak için). */
export function normalize(text) {
  let out = ''
  let last = ''
  const map = []
  for (let i = 0; i < text.length; i++) {
    const c = foldChar(text[i])
    if (!c || c === last) continue // harf dışı ya da çift harf
    last = c
    out += c
    map.push(i)
  }
  return { text: out, map }
}

/** İskelet: düz biçimin ünsüzleri, çiftler yine teke iner. */
export function skeleton(norm) {
  let out = ''
  let last = ''
  const map = []
  for (let i = 0; i < norm.text.length; i++) {
    const c = norm.text[i]
    if (VOWEL.test(c) || c === last) continue
    last = c
    out += c
    map.push(norm.map[i])
  }
  return { text: out, map }
}

/** Kaç hataya izin verilir — kısa sorguda hata her şeyi eşleştirir. */
const budget = (len) => (len < 5 ? 0 : len < 9 ? 1 : len < 14 ? 2 : 3)
const skelBudget = (len) => (len < 6 ? 0 : len < 10 ? 1 : 2)

/**
 * Hatalı alt dizgi araması (bitap). Desen en çok 31 harf.
 * Dönüş: { errors, end } (en az hatalı, en erken bitiş) ya da null.
 */
export function bitap(text, pat, k) {
  const m = pat.length
  if (!m || m > 31) return null
  const B = {}
  for (let i = 0; i < m; i++) B[pat[i]] = (B[pat[i]] ?? 0) | (1 << i)
  const hit = 1 << (m - 1)
  const R = Array.from({ length: k + 1 }, (_, d) => (1 << d) - 1)
  let best = null
  for (let j = 0; j < text.length; j++) {
    const b = B[text[j]] ?? 0
    let oldPrev = R[0]
    R[0] = ((R[0] << 1) | 1) & b
    for (let d = 1; d <= k; d++) {
      const old = R[d]
      R[d] = (((old << 1) | 1) & b) | ((oldPrev << 1) | 1) | ((R[d - 1] << 1) | 1) | oldPrev
      oldPrev = old
    }
    for (let d = 0; d <= k; d++) {
      if (R[d] & hit) {
        if (!best || d < best.errors) best = { errors: d, end: j }
        break
      }
    }
    if (best?.errors === 0) break
  }
  return best
}

/** Tam ya da hatalı eşleşme; tam olanı `includes` ile ucuzca dener. */
function find(text, pat, k, from = 0) {
  const at = text.indexOf(pat, from)
  if (at >= 0) return { errors: 0, start: at, end: at + pat.length - 1 }
  if (!k) return null
  const r = bitap(from ? text.slice(from) : text, pat, k)
  return r && { errors: r.errors, start: Math.max(from, r.end + from - pat.length + 1), end: r.end + from }
}

/** Dizini kur: [[sure 1 ayetleri], …] → düz ayet listesi. */
export function buildIndex(surahs) {
  const index = []
  surahs.forEach((verses, si) => {
    verses.forEach((tx, vi) => {
      const norm = normalize(tx)
      index.push({ surah: si + 1, verse: vi + 1, tx, norm, skel: skeleton(norm) })
    })
  })
  return index
}

/**
 * Ara. `limit` kadar sonuç: { surah, verse, tx, mark: [başlangıç, bitiş] }
 * — `mark` özgün metindeki eşleşen kısım (bitiş dahil değil).
 */
export function search(index, query, limit = 8) {
  const q = normalize(query)
  if (q.text.length < 4) return []
  const qs = skeleton(q)
  const words = query.split(/\s+/).map((w) => normalize(w).text).filter((w) => w.length >= 2)
  const k = budget(q.text.length)
  const ks = skelBudget(qs.text.length)
  const out = []

  for (const e of index) {
    let tier = null
    let m = null
    let map = e.norm.map

    // 1) Bütünü düz biçimde (31 harften uzunsa ilk 31'i + kelime kelime).
    if (q.text.length <= 31) m = find(e.norm.text, q.text, k)
    if (m) tier = m.errors ? 1 : 0

    // 2) Kelime kelime, sırayla, aralıklı.
    if (!m && words.length >= 2) {
      let from = 0
      let errors = 0
      let start = -1
      for (const w of words) {
        const r = find(e.norm.text, w, budget(w.length), from)
        if (!r) { start = -1; break }
        if (start < 0) start = r.start
        errors += r.errors
        from = r.end + 1
      }
      if (start >= 0) { m = { errors, start, end: from - 1 }; tier = 2 }
    }

    // 3) İskelet.
    if (!m && qs.text.length >= 4 && qs.text.length <= 31) {
      m = find(e.skel.text, qs.text, ks)
      if (m) { tier = m.errors ? 4 : 3; map = e.skel.map }
    }

    if (!m) continue
    const score = tier * 10 + m.errors + (m.start === 0 ? 0 : 0.5) + e.tx.length / 10000
    out.push({ surah: e.surah, verse: e.verse, tx: e.tx, score, mark: [map[m.start], map[m.end] + 1] })
  }

  out.sort((a, b) => a.score - b.score || a.surah - b.surah || a.verse - b.verse)
  return out.slice(0, limit)
}
