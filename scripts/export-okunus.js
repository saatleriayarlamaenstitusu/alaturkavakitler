// Türkçe okunuş dizini: src/data/okunus.json — okunuştan ayet araması için.
//
// Kaynak Açık Kuran'ın `transcription` alanı, ama ona DOĞRUDAN gitmiyoruz:
// sitenin kendi vekilinden (/api/kuran/surah) alınıyor. Vekil metni KV'de
// saklıyor, yani istekler Açık Kuran'ın dakikada 60 / günde 10.000'lik
// ortak bütçesini çoğunlukla hiç harcamıyor ve anahtar gerekmiyor.
// Yine de nazik: istekler arası bekleme, 429/5xx'te geri çekilme, ham
// yanıtlar diske yazılır ve yeniden çalıştırınca kaldığı yerden sürer.
//
//   node scripts/export-okunus.js
//
// Çıktı: [[sure 1'in ayetleri], [sure 2'nin ayetleri], …] — dizinin sırası
// sure numarasıdır. Her surenin ayet sayısı SURAH_INFO ile denetlenir.

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { SURAH_INFO } from '../src/data/surahInfo.js'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const BASE = process.env.KURAN_PROXY ?? 'https://alaturkavakitler.com/api/kuran'
const RAW = join(ROOT, '.mirror/okunus-raw') // gitignore'daki .mirror altında
const OUT = join(ROOT, 'src/data/okunus.json')
const GAP = 1500 // ms — dakikada en çok 40 istek, Açık Kuran sınırının altında

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function fetchSurah(n) {
  const cached = join(RAW, `${n}.json`)
  try {
    return { data: JSON.parse(await readFile(cached, 'utf-8')), fromDisk: true }
  } catch { /* yok, ağdan */ }

  for (let attempt = 1; attempt <= 6; attempt++) {
    const res = await fetch(`${BASE}/surah/${n}?author=11`).catch((e) => ({ ok: false, status: 0, err: e }))
    if (res.ok) {
      const data = await res.json()
      await writeFile(cached, JSON.stringify(data))
      return { data, fromDisk: false }
    }
    const retryAfter = Number(res.headers?.get?.('retry-after')) || 0
    const wait = Math.max(retryAfter * 1000, 2000 * 2 ** attempt) // 4, 8, 16 … sn
    console.warn(`  ${n}: HTTP ${res.status || res.err?.code} — ${Math.round(wait / 1000)} sn bekleniyor (deneme ${attempt})`)
    await sleep(wait)
  }
  throw new Error(`Sure ${n} alınamadı`)
}

await mkdir(RAW, { recursive: true })
const all = []
for (const info of SURAH_INFO) {
  const { data, fromDisk } = await fetchSurah(info.id)
  const tx = data.tx ?? []
  if (tx.length !== info.verses) throw new Error(`Sure ${info.id}: ${tx.length} okunuş, ${info.verses} ayet bekleniyordu`)
  const empty = tx.findIndex((t) => !t?.trim())
  if (empty >= 0) throw new Error(`Sure ${info.id}: ${empty + 1}. ayetin okunuşu boş`)
  all.push(tx.map((t) => t.trim()))
  if (!fromDisk) {
    process.stdout.write(`${info.id} `)
    await sleep(GAP)
  }
}

const total = all.reduce((n, s) => n + s.length, 0)
if (total !== 6236) throw new Error(`Toplam ${total} ayet, 6236 bekleniyordu`)
await writeFile(OUT, `${JSON.stringify(all)}\n`)
console.log(`\nokunus.json yazıldı — 114 sure, ${total} ayet`)
