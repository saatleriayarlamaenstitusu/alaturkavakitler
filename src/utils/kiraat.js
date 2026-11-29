import { infoOf } from '@/data/surahInfo'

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
