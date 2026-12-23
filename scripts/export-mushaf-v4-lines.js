#!/usr/bin/env node
/**
 * 1441H (QCF V4, renkli tecvit) baskısının SATIR KIRILIMLARI.
 *
 * Glif kodları ve sayfa içerikleri 1421H ile aynı (ölçüldü: 6236 ayet, 604
 * sayfa, fark 0); yalnızca 376 sayfada satır başka yerden kırılıyor. Bu
 * yüzden ikinci bir dizim (~3 MB) yazılmaz: sayfa başına satırların glif
 * sayısı yazılır (0 = sure adı), dizim `utils/qpc.js`te 1421H'den kurulur.
 *
 * Kaynak QUL (giriş ister, elle indirilir):
 *   quran-script/v4-glyphs-with-tajweed-word-by-word  → qpc-v4.json
 *   mushaf-layout/kfgqpc-v4-layout-1441h-print        → qpc-v4-tajweed-15-lines.db
 *
 *   node scripts/export-mushaf-v4-lines.js <qpc-v4.json> <dizim.db>
 */
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, writeFileSync } from 'node:fs'

const [glyphPath, dbPath] = process.argv.slice(2)
if (!glyphPath || !dbPath) {
  console.error('Kullanım: node scripts/export-mushaf-v4-lines.js <qpc-v4.json> <dizim.db>')
  process.exit(1)
}
const DATA = new URL('../src/data/mushaf/', import.meta.url)
const strip = (s) => s.replace(/\s/g, '')
const glyphs = new Map(Object.values(JSON.parse(readFileSync(glyphPath, 'utf8'))).map((w) => [w.id, strip(w.text)]))

const base = {}
for (let j = 1; j <= 30; j++)
  Object.assign(base, JSON.parse(readFileSync(new URL(`juz-${String(j).padStart(2, '0')}.json`, DATA), 'utf8')))

const rows = new DatabaseSync(dbPath, { readOnly: true }).prepare(
  "select page_number p, line_type t, first_word_id a, last_word_id b from pages where line_type != 'basmallah' order by p, line_number").all()

const out = Array.from({ length: 604 }, () => [])
const text = Array.from({ length: 604 }, () => '')
for (const r of rows) {
  let line = ''
  if (r.t === 'ayah') for (let i = Number(r.a); i <= Number(r.b); i++) line += glyphs.get(i)
  out[r.p - 1].push(line.length)
  text[r.p - 1] += line
}
for (let p = 1; p <= 604; p++) {
  const mine = base[p].filter((l) => l.kind === 'text').flatMap((l) => l.words.map((w) => strip(w.b))).join('')
  if (mine !== text[p - 1]) throw new Error(`sayfa ${p}: içerik 1421H ile aynı değil`)
  const names = base[p].filter((l) => l.kind === 'name').length
  if (names !== out[p - 1].filter((n) => !n).length) throw new Error(`sayfa ${p}: sure başı sayısı farklı`)
}
writeFileSync(new URL('v4-lines.json', DATA), JSON.stringify(out) + '\n')
console.error('604 sayfa doğrulandı → src/data/mushaf/v4-lines.json')
