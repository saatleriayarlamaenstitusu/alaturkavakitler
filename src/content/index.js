import saatuzerine from './saatuzerine.json'
import yenilikler from './yenilikler.json'
import kiraatler from './kiraatler.json'

// Sayfa adı → içerik listesi. Yeni koleksiyonlar buraya eklenir.
// Yenilikler listesi en yeniden eskiye sıralıdır.
const content = {
  saatuzerine,
  yenilikler,
  kiraatler,
}

export function getList(page) {
  return content[page] ?? []
}

export function getItem(page, id) {
  return (content[page] ?? []).find((item) => item.id === id) ?? null
}

// Seçme kıraatler — bir surenin kesitleri. Sure başlığı ve künyesi bu
// listeye bakıp "bu sureden kesitler" bağlantısını gösterir.
export function clipsOfSurah(surah) {
  return content.kiraatler.filter((c) => c.surah === Number(surah))
}
