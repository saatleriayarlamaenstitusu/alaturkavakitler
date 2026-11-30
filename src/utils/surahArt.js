/**
 * Bildirim alanı / kilit ekranı kapağı: surenin hat ile yazılmış adı.
 *
 * Kapak tuvalde çizilir (sure adı fontu zaten mushaf başlıklarında
 * kullanılıyor, 114 ayrı görsel tutmaya gerek yok) ve data URI olarak
 * verilir. Font gelmezse null döner; çağıran uygulama simgesinde kalır.
 */
import { ensureNameFont, nameFamily, suraNameGlyph } from '@/utils/qpc'

const SIZE = 512
const cache = new Map()

/** Önbellekte varsa hemen: ayet değiştikçe künye yeniden yazılıyor, arada
 *  uygulama simgesine dönüp yanıp sönmesin. */
export const cachedArtwork = (surah) => cache.get(surah) ?? null

export async function surahArtwork(surah, label) {
  if (cache.has(surah)) return cache.get(surah)
  try {
    await ensureNameFont()
    const c = document.createElement('canvas')
    c.width = c.height = SIZE
    const g = c.getContext('2d')

    // Zemin: markanın kırmızısından koyuya.
    const bg = g.createRadialGradient(SIZE / 2, SIZE * 0.38, 0, SIZE / 2, SIZE * 0.38, SIZE * 0.8)
    bg.addColorStop(0, '#7a0a26')
    bg.addColorStop(1, '#14070b')
    g.fillStyle = bg
    g.fillRect(0, 0, SIZE, SIZE)

    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `${SIZE * 0.34}px ${nameFamily()}`
    g.fillText(suraNameGlyph(surah), SIZE / 2, SIZE * 0.42)

    g.font = `600 ${SIZE * 0.07}px Inter, system-ui, sans-serif`
    g.fillText(label, SIZE / 2, SIZE * 0.74)
    g.globalAlpha = 0.55
    g.font = `${SIZE * 0.042}px Inter, system-ui, sans-serif`
    g.fillText('ALATURKA VAKİTLER', SIZE / 2, SIZE * 0.88)

    const url = c.toDataURL('image/jpeg', 0.85) // PNG ~350 kB, her ayet değişiminde yeniden yazılıyor
    cache.set(surah, url)
    return url
  } catch {
    return null
  }
}
