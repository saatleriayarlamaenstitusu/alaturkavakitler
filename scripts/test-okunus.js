// Okunuştan arama sınaması: her sorgunun beklenen ayeti ilk 3 sonuçta olmalı.
//   node scripts/test-okunus.js
import { readFileSync } from 'node:fs'
import { buildIndex, search } from '../src/utils/okunusSearch.js'

const data = JSON.parse(readFileSync(new URL('../src/data/okunus.json', import.meta.url), 'utf-8'))
const t0 = performance.now()
const index = buildIndex(data)
console.log(`dizin: ${index.length} ayet, ${Math.round(performance.now() - t0)} ms`)

const CASES = [
  ['errahmanirrahim', '1:3'],
  ['errahmanirrahim', '1:1'],
  ['bismillahirrahmanirrahim', '1:1'],
  ['yev middin', '1:4'],
  ['yevmiddin', '1:4'],
  ['maliki yevmiddin', '1:4'],
  ['kulhuvallahuehad', '112:1'],
  ['kul hüvallahü ehad', '112:1'],
  ['allahu la ilahe illa huvel hayyul kayyum', '2:255'],
  ['allahu la ilahe hayyul kayyum', '2:255'], // araya kelime atlanmış
  ['allahulailaheillahuvelhayyulkayyum', '2:255'], // boşluksuz, 31'den uzun
  ['inna atayna', '108:1'],
  ['innaa tayna kel kevser', '108:1'],
  ['amenerrasulu', '2:285'],
  ['iyyakenabudu', '1:5'],
  ['ihdinassiratal mustakim', '1:6'],
  ['elhamdulillahirabbilalemin', '1:2'],
  ['kul euzu birabbinnas', '114:1'],
  ['kuleuzubirabbilfelak', '113:1'],
  ['tebbet yeda ebi lehebin', '111:1'],
  ['ya eyyuhel kafirun', '109:1'],
  ['fe biey yi alai rabbikuma tukezziban', '55:13'],
  ['vel asr', '103:1'],
  ['elemnesrahleke sadrek', '94:1'],
  ['iza caenasrullahi velfeth', '110:1'],
]

let fail = 0
let worst = 0
for (const [q, want] of CASES) {
  const t = performance.now()
  const hits = search(index, q)
  worst = Math.max(worst, performance.now() - t)
  const keys = hits.map((h) => `${h.surah}:${h.verse}`)
  const rank = keys.indexOf(want)
  const ok = rank >= 0 && rank < 3
  if (!ok) fail++
  console.log(`${ok ? '✓' : '✗'} ${q.padEnd(42)} → ${want} ${ok ? `(${rank + 1}.)` : `bulunamadı: ${keys.slice(0, 4).join(' ')}`}`)
}
console.log(`en yavaş sorgu: ${worst.toFixed(1)} ms`)
if (fail) { console.error(`${fail} sorgu başarısız`); process.exit(1) }
console.log(`${CASES.length}/${CASES.length} geçti`)
