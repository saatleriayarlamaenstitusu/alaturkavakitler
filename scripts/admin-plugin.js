// Yerel içerik paneli (/admin) için geliştirme sunucusu uç noktaları.
//
// YALNIZCA `vite` (serve) sırasında vardır, derlemeye girmez. İçerik
// dosyalarını (`src/content/*.json`) doğrudan diske yazar; commit elle atılır
// — `git diff` içerik incelemesi yerine geçer.
//
// Geliştirme sunucusu ağa açık (`server.host: true`, telefonda denemek için).
// Bu uç noktalar diske yazdığı ve komut çalıştırdığı için YALNIZCA bu
// makineden gelen isteklere cevap verir.
//
//   GET  /__admin/content/:name          → koleksiyon (JSON dizi)
//   PUT  /__admin/content/:name          ← koleksiyonun tamamı
//   POST /__admin/video?id=<id>          ← ham video dosyası; .mirror'a yazılır,
//                                          faststart ile yeniden paketlenir,
//                                          kapak karesi ve süre çıkarılır
//   POST /__admin/poster?id=<id>&t=<sn>  → kapak karesini o andan yeniden al
//   GET  /__admin/media/<dosya>          → .mirror'daki video/kapak (önizleme)
//   POST /__admin/upload                 → CDN'e yükleme (scripts/upload-cdn.sh)
//   GET  /__admin/upload                 → yüklemenin durumu ve son satırları

import { readFile, writeFile, mkdir, rename, rm, stat } from 'node:fs/promises'
import { createReadStream, createWriteStream } from 'node:fs'
import { execFile, spawn } from 'node:child_process'
import { promisify } from 'node:util'
import { join } from 'node:path'

const run = promisify(execFile)

const COLLECTIONS = ['kiraatler', 'yenilikler', 'saatuzerine']
const CDN = 'https://cdn.alaturkavakitler.com'
const VIDEO_DIR = 'video/kiraat' // hem .mirror altında hem CDN'de aynı yol
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

function send(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}

async function readBody(req) {
  const chunks = []
  for await (const c of req) chunks.push(c)
  return Buffer.concat(chunks).toString('utf-8')
}

// Bir koleksiyonun yazılmadan önceki denetimi: dizi, her öğede geçerli ve
// tekil bir `id`. Panelde bir hata bütün dosyayı bozmasın.
function validate(items) {
  if (!Array.isArray(items)) return 'Dizi bekleniyordu'
  const seen = new Set()
  for (const it of items) {
    if (!it || typeof it !== 'object') return 'Öğe obje değil'
    if (!ID.test(it.id ?? '')) return `Geçersiz kimlik: "${it.id}" (küçük harf, rakam, tire)`
    if (seen.has(it.id)) return `Aynı kimlik iki kez: ${it.id}`
    seen.add(it.id)
  }
  return null
}

async function probeDuration(file) {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])
  return Math.round(parseFloat(stdout) || 0)
}

async function poster(video, out, t) {
  await run('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', video, '-frames:v', '1', '-vf', 'scale=720:-2', '-q:v', '4', out])
}

export default function adminPlugin(root) {
  const mirror = join(root, '.mirror')
  const dir = join(mirror, VIDEO_DIR)
  let upload = null // { proc, log: [], code }

  return {
    name: 'alaturka-admin',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__admin', async (req, res) => {
        if (!LOOPBACK.has(req.socket.remoteAddress)) return send(res, 403, { error: 'Yalnızca bu makineden' })
        const url = new URL(req.url, 'http://localhost')
        const path = url.pathname

        try {
          // ── İçerik ──
          const m = path.match(/^\/content\/([a-z]+)$/)
          if (m) {
            if (!COLLECTIONS.includes(m[1])) return send(res, 404, { error: 'Bilinmeyen koleksiyon' })
            const file = join(root, 'src/content', `${m[1]}.json`)
            if (req.method === 'GET') return send(res, 200, JSON.parse(await readFile(file, 'utf-8')))
            if (req.method === 'PUT') {
              const items = JSON.parse(await readBody(req))
              const err = validate(items)
              if (err) return send(res, 400, { error: err })
              // Önce geçici dosyaya, sonra yer değiştir: yarım yazılmış bir
              // JSON derlemeyi kırmasın.
              await writeFile(`${file}.tmp`, `${JSON.stringify(items, null, 2)}\n`)
              await rename(`${file}.tmp`, file)
              return send(res, 200, { ok: true, count: items.length })
            }
          }

          // ── Video ──
          if (path === '/video' && req.method === 'POST') {
            const id = url.searchParams.get('id') ?? ''
            if (!ID.test(id)) return send(res, 400, { error: 'Geçersiz kimlik' })
            await mkdir(dir, { recursive: true })
            const raw = join(dir, `${id}.upload`)
            await new Promise((resolve, reject) => {
              const out = createWriteStream(raw)
              req.pipe(out).on('finish', resolve).on('error', reject)
              req.on('error', reject)
            })
            const mp4 = join(dir, `${id}.mp4`)
            // Yeniden kodlama yok, yalnızca paket: `moov` başa alınır ki
            // tarayıcı dosyanın tamamını indirmeden oynatmaya başlasın.
            await run('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-c', 'copy', '-movflags', '+faststart', mp4])
            await rm(raw)
            const duration = await probeDuration(mp4)
            await poster(mp4, join(dir, `${id}.jpg`), Math.min(9, duration / 3))
            return send(res, 200, {
              video: `${CDN}/${VIDEO_DIR}/${id}.mp4`,
              poster: `${CDN}/${VIDEO_DIR}/${id}.jpg`,
              duration,
              size: (await stat(mp4)).size,
            })
          }

          if (path === '/poster' && req.method === 'POST') {
            const id = url.searchParams.get('id') ?? ''
            const t = Math.max(0, parseFloat(url.searchParams.get('t')) || 0)
            if (!ID.test(id)) return send(res, 400, { error: 'Geçersiz kimlik' })
            await poster(join(dir, `${id}.mp4`), join(dir, `${id}.jpg`), t)
            return send(res, 200, { ok: true })
          }

          // .mirror'daki dosyayı önizleme için sun (CDN'e yüklenmeden önce).
          const media = path.match(/^\/media\/([a-z0-9-]+\.(mp4|jpg))$/)
          if (media && req.method === 'GET') {
            const file = join(dir, media[1])
            const { size } = await stat(file).catch(() => ({ size: -1 }))
            if (size < 0) return send(res, 404, { error: 'Dosya yok' })
            res.setHeader('Content-Type', media[2] === 'mp4' ? 'video/mp4' : 'image/jpeg')
            res.setHeader('Cache-Control', 'no-store')
            const range = req.headers.range?.match(/bytes=(\d+)-(\d*)/)
            if (range) {
              const start = Number(range[1])
              const end = range[2] ? Number(range[2]) : size - 1
              res.statusCode = 206
              res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`)
              res.setHeader('Accept-Ranges', 'bytes')
              res.setHeader('Content-Length', end - start + 1)
              return createReadStream(file, { start, end }).pipe(res)
            }
            res.setHeader('Content-Length', size)
            return createReadStream(file).pipe(res)
          }

          // ── CDN'e yükleme ──
          if (path === '/upload') {
            if (req.method === 'GET') {
              return send(res, 200, {
                running: Boolean(upload && upload.code === null),
                code: upload?.code ?? null,
                log: upload?.log.slice(-12) ?? [],
              })
            }
            if (req.method === 'POST') {
              if (upload && upload.code === null) return send(res, 409, { error: 'Yükleme zaten sürüyor' })
              // Aynı hedefe iki rclone hattı tıkıyor (CLAUDE.md, Geliştirme Notları).
              const busy = await run('pgrep', ['-x', 'rclone']).then(() => true, () => false)
              if (busy) return send(res, 409, { error: 'Başka bir rclone çalışıyor' })
              const proc = spawn(join(root, 'scripts/upload-cdn.sh'), [VIDEO_DIR], {
                env: { ...process.env, SRC_ROOT: mirror },
              })
              upload = { proc, log: [], code: null }
              const push = (d) => {
                for (const line of d.toString().split(/[\r\n]+/)) {
                  if (line.trim()) upload.log.push(line.trim())
                }
                upload.log = upload.log.slice(-200)
              }
              proc.stdout.on('data', push)
              proc.stderr.on('data', push)
              proc.on('close', (code) => { upload.code = code })
              return send(res, 202, { started: true })
            }
          }

          send(res, 404, { error: 'Bilinmeyen uç nokta' })
        } catch (e) {
          send(res, 500, { error: e.message })
        }
      })
    },
  }
}
