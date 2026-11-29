// Göreli yol: site haritası betiği de (Node) bu dosyayı içe aktarıyor.
import { infoOf } from '../data/surahInfo.js'

// Kesitin okunan adları. `title` verilmediyse sure ve ayet aralığından kurulur.
export const surahName = (clip) => infoOf(clip.surah)?.name ?? `${clip.surah}. sure`
export const rangeLabel = (clip) => (clip.from === clip.to ? `${clip.from}` : `${clip.from}–${clip.to}`)
export const clipTitle = (clip) => clip.title || `${surahName(clip)} Suresi ${rangeLabel(clip)}`

export function durationLabel(sec) {
  if (!sec) return ''
  const s = Math.round(sec)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// Okuyucuda kesitin başladığı ayet.
export const readLink = (clip) => `/kuran?a=${clip.surah}:${clip.from}`

// Kesitin sayfası Kur'an bölümünün altında: alt gezinmede Kur'an seçili kalsın.
export const clipLink = (clip) => `/kuran/kiraat/${clip.id}`
export const CLIPS_TAB = '/kuran?b=kiraatler'

// Sayfa açıklaması ve video künyesi — sayfa da site haritası da aynısını yazsın.
export const clipDescription = (clip) =>
  `${clipTitle(clip)}, ${clip.reciter}${clip.makam ? ` · ${clip.makam} makamı` : ''}.`

const isoDuration = (s) => `PT${Math.floor(s / 60)}M${Math.round(s % 60)}S`

export function clipVideoObject(clip, site) {
  const url = `${site}${clipLink(clip)}`
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    '@id': `${url}#video`,
    name: clipTitle(clip),
    description: clipDescription(clip),
    url,
    thumbnailUrl: [clip.poster],
    contentUrl: clip.video,
    encodingFormat: 'video/mp4',
    ...(clip.date && { uploadDate: `${clip.date}T12:00:00+03:00` }),
    ...(clip.duration && { duration: isoDuration(clip.duration) }),
    inLanguage: 'ar',
    isFamilyFriendly: true,
    genre: 'Kıraat',
    keywords: [surahName(clip), 'kıraat', 'Kur\'an', clip.reciter, clip.makam].filter(Boolean).join(', '),
    actor: { '@type': 'Person', name: clip.reciter },
    ...([clip.youtube, clip.instagram].some(Boolean) && { sameAs: [clip.youtube, clip.instagram].filter(Boolean) }),
  }
}
