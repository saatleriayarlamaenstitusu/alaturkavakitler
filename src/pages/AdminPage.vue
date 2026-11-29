<script setup>
// Yerel içerik paneli — yalnızca geliştirmede (`npm run dev` → /admin).
// Seçme kıraatler, yenilikler ve saat üzerine yazıları `src/content/*.json`
// dosyalarına doğrudan yazılır; commit elle atılır. Uç noktalar:
// scripts/admin-plugin.js.
//
// İçerik modülü (`@/content`) burada İÇE AKTARILMAZ, uç noktadan okunur:
// dosya yazılınca Vite onu içe aktaran sayfaları yeniler ve panel, düzenleme
// ortasında baştan yüklenirdi.
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { SURAH_INFO } from '@/data/surahInfo'
import { clipTitle } from '@/utils/kiraat'

const TABS = {
  kiraatler: { label: 'Seçme Kıraatler', path: '/kuran?b=kiraatler' },
  yenilikler: { label: 'Yenilikler', path: '/yenilikler' },
  saatuzerine: { label: 'Saat Üzerine', path: '/saatuzerine' },
}

// Yazı koleksiyonlarının alanları. Kıraatin formu ayrı (video, sure, ayet).
const FIELDS = {
  yenilikler: [
    { key: 'title', label: 'Başlık' },
    { key: 'date', label: 'Tarih', type: 'date' },
    { key: 'body', label: 'Metin', type: 'textarea', hint: 'Paragraflar arasında boş satır. **kalın** ve [bağlantı](https://…) çalışır.' },
  ],
  saatuzerine: [
    { key: 'title', label: 'Başlık' },
    { key: 'author', label: 'Yazar' },
    { key: 'source', label: 'Kaynak' },
    { key: 'cover', label: 'Kapak görseli (adres)', type: 'url' },
    { key: 'date', label: 'Tarih', type: 'date' },
    { key: 'body', label: 'Metin', type: 'textarea', hint: 'Paragraflar arasında boş satır.' },
  ],
}

const today = () => new Date().toISOString().slice(0, 10)
const BLANK = {
  kiraatler: () => ({
    id: '', surah: 1, from: 1, to: 7, reciter: '', makam: '', translations: 'Elmalılı · Pickthall',
    date: today(), video: '', poster: '', duration: 0, source: '', instagram: '', youtube: '', note: '',
  }),
  yenilikler: () => ({ id: '', title: '', date: today(), body: '' }),
  saatuzerine: () => ({ id: '', title: '', author: '', source: '', cover: '', date: today(), body: '' }),
}

// Türkçe harfleri sadeleştirip adres parçası kurar.
const TR = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }
const slug = (s) => s.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, (c) => TR[c])
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

const tab = ref('kiraatler')
const data = reactive({ kiraatler: [], yenilikler: [], saatuzerine: [] })
const saved = reactive({ kiraatler: '', yenilikler: '', saatuzerine: '' }) // son kaydedilen hâl
const selected = ref(-1)
const query = ref('')
const status = ref('')
const error = ref('')

const items = computed(() => data[tab.value])
const item = computed(() => items.value[selected.value] ?? null)
const dirty = computed(() => JSON.stringify(data[tab.value]) !== saved[tab.value])
const anyDirty = computed(() => Object.keys(TABS).some((k) => JSON.stringify(data[k]) !== saved[k]))

const titleOf = (it) => (tab.value === 'kiraatler' ? clipTitle(it) : it.title) || '(başlıksız)'
const subOf = (it) => (tab.value === 'kiraatler' ? `${it.reciter || '—'}${it.makam ? ` · ${it.makam}` : ''}` : it.date)

const filtered = computed(() => {
  const q = query.value.trim().toLocaleLowerCase('tr')
  return items.value
    .map((it, i) => ({ it, i }))
    .filter(({ it }) => !q || `${titleOf(it)} ${subOf(it)} ${it.id}`.toLocaleLowerCase('tr').includes(q))
})

async function api(path, opts) {
  const r = await fetch(`/__admin${path}`, opts)
  const body = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(body.error || `HTTP ${r.status}`)
  return body
}

async function load(name) {
  data[name] = await api(`/content/${name}`)
  saved[name] = JSON.stringify(data[name])
}

onMounted(async () => {
  try {
    await Promise.all(Object.keys(TABS).map(load))
  } catch (e) {
    error.value = `İçerik okunamadı: ${e.message}. Panel yalnızca "npm run dev" ile çalışır.`
  }
  window.addEventListener('beforeunload', guard)
})
onBeforeUnmount(() => window.removeEventListener('beforeunload', guard))
function guard(e) {
  if (anyDirty.value) e.preventDefault()
}

watch(tab, () => { selected.value = -1; query.value = '' })

function flash(msg) {
  status.value = msg
  setTimeout(() => { if (status.value === msg) status.value = '' }, 2500)
}

async function save() {
  error.value = ''
  try {
    const r = await api(`/content/${tab.value}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(items.value),
    })
    saved[tab.value] = JSON.stringify(items.value)
    flash(`Kaydedildi — ${r.count} kayıt`)
  } catch (e) {
    error.value = e.message
  }
}

function add() {
  // En yeni en üstte: listeler sayfada da böyle sıralı.
  items.value.unshift(BLANK[tab.value]())
  selected.value = 0
}

// İki dokunuşla silinir.
const armed = ref(false)
function remove() {
  if (!armed.value) {
    armed.value = true
    setTimeout(() => { armed.value = false }, 3000)
    return
  }
  armed.value = false
  items.value.splice(selected.value, 1)
  selected.value = -1
}

function move(d) {
  const i = selected.value
  const j = i + d
  if (j < 0 || j >= items.value.length) return
  const arr = items.value
  ;[arr[i], arr[j]] = [arr[j], arr[i]]
  selected.value = j
}

// ── Kimlik önerisi ──
function suggestId() {
  const it = item.value
  if (tab.value === 'kiraatler') {
    const s = SURAH_INFO.find((x) => x.id === it.surah)
    it.id = slug(`${s?.name ?? it.surah} ${it.from} ${it.to} ${it.reciter}`)
  } else {
    it.id = slug(it.title)
  }
}
const idTaken = computed(() =>
  item.value && items.value.some((x, i) => i !== selected.value && x.id === item.value.id))

// ── Kıraat: sure, ayet, video ──
const surahInfo = computed(() => SURAH_INFO.find((s) => s.id === item.value?.surah))
const reciters = computed(() => [...new Set(data.kiraatler.map((c) => c.reciter).filter(Boolean))])
const makams = computed(() => [...new Set(['Nihavend', 'Acem', 'Hicaz', 'Saba', 'Rast', 'Uşşak', 'Segâh', 'Hüseynî', 'Beyati', 'Kürdî', ...data.kiraatler.map((c) => c.makam)].filter(Boolean))])

watch(() => item.value?.surah, () => {
  const it = item.value
  if (!it || tab.value !== 'kiraatler' || !surahInfo.value) return
  const n = surahInfo.value.verses
  it.from = Math.min(Math.max(1, it.from), n)
  it.to = Math.min(Math.max(it.from, it.to), n)
})

const uploadPct = ref(-1)
const localBust = ref(0) // yerel önizlemenin önbelleğini kırmak için

function sendVideo(file) {
  const it = item.value
  if (!it.id || idTaken.value) {
    error.value = 'Önce geçerli ve tekil bir kimlik verin — dosya o adla kaydediliyor.'
    return
  }
  error.value = ''
  uploadPct.value = 0
  const xhr = new XMLHttpRequest()
  xhr.open('POST', `/__admin/video?id=${encodeURIComponent(it.id)}`)
  xhr.upload.onprogress = (e) => { if (e.lengthComputable) uploadPct.value = Math.round((e.loaded / e.total) * 100) }
  xhr.onload = () => {
    uploadPct.value = -1
    const body = JSON.parse(xhr.responseText || '{}')
    if (xhr.status !== 200) { error.value = body.error || `HTTP ${xhr.status}`; return }
    Object.assign(it, { video: body.video, poster: body.poster, duration: body.duration })
    localBust.value = Date.now()
    flash(`Video hazır — ${(body.size / 1048576).toFixed(1)} MB, ${body.duration} sn. CDN'e yüklemeyi ve kaydetmeyi unutmayın.`)
  }
  xhr.onerror = () => { uploadPct.value = -1; error.value = 'Video gönderilemedi' }
  xhr.send(file)
}
function onVideo(e) {
  const f = e.target.files?.[0]
  e.target.value = ''
  if (f) sendVideo(f)
}

// Önizleme önce yereldeki kopyadan (CDN'e yüklenmeden de görünsün).
const localVideo = computed(() => item.value?.id ? `/__admin/media/${item.value.id}.mp4?v=${localBust.value}` : '')
const localPoster = computed(() => item.value?.id ? `/__admin/media/${item.value.id}.jpg?v=${localBust.value}` : '')
const previewVideo = ref(null)
// Yerelde kopya yoksa (başka makinede eklenmiş kayıt) CDN'deki oynatılır.
const useRemote = ref(false)
watch(localVideo, () => { useRemote.value = false })
const previewSrc = computed(() => (useRemote.value ? item.value?.video : localVideo.value))
function onPreviewError() {
  if (!useRemote.value && item.value?.video) useRemote.value = true
}

async function setPoster() {
  try {
    await api(`/poster?id=${item.value.id}&t=${previewVideo.value.currentTime.toFixed(2)}`, { method: 'POST' })
    localBust.value = Date.now()
    flash('Kapak bu kareden alındı. CDN\'e yeniden yükleyin.')
  } catch (e) {
    error.value = e.message
  }
}

// ── CDN ──
const cdn = reactive({ running: false, code: null, log: [] })
let poll = 0
async function refreshUpload() {
  Object.assign(cdn, await api('/upload'))
  clearTimeout(poll)
  if (cdn.running) poll = setTimeout(refreshUpload, 1500)
}
async function startUpload() {
  error.value = ''
  try {
    await api('/upload', { method: 'POST' })
    refreshUpload()
  } catch (e) {
    error.value = e.message
  }
}
onBeforeUnmount(() => clearTimeout(poll))
</script>

<template>
  <!-- `creator`: masaüstü kabuğunun genişlik sınırından muaf (desktop.css) -->
  <div class="admin creator">
    <header class="top">
      <h1>İçerik paneli <small>yerel · yalnızca geliştirmede</small></h1>
      <nav class="tabs">
        <button
          v-for="(t, k) in TABS" :key="k" type="button"
          :class="{ on: tab === k, dirty: JSON.stringify(data[k]) !== saved[k] }" @click="tab = k"
        >{{ t.label }} <span class="count">{{ data[k].length }}</span></button>
      </nav>
      <span class="status" aria-live="polite">{{ status }}</span>
      <a class="ghost" :href="TABS[tab].path" target="_blank">Sayfayı aç ↗</a>
      <button type="button" class="primary" :disabled="!dirty" @click="save">
        {{ dirty ? 'Kaydet' : 'Kaydedildi' }}
      </button>
    </header>

    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <div class="body">
      <aside class="list">
        <div class="list-head">
          <input v-model="query" type="search" placeholder="Ara…" aria-label="Ara" />
          <button type="button" class="primary" @click="add">+ Yeni</button>
        </div>
        <ul>
          <li v-for="{ it, i } in filtered" :key="i">
            <button type="button" :class="{ on: selected === i }" @click="selected = i">
              <img v-if="tab === 'kiraatler' && it.poster" :src="it.poster" alt="" />
              <span>
                <b>{{ titleOf(it) }}</b>
                <small>{{ subOf(it) }}</small>
              </span>
            </button>
          </li>
        </ul>
      </aside>

      <main v-if="item" class="editor">
        <div class="bar">
          <button type="button" class="ghost" title="Yukarı" @click="move(-1)">↑</button>
          <button type="button" class="ghost" title="Aşağı" @click="move(1)">↓</button>
          <a v-if="item.id" class="ghost" :href="tab === 'kiraatler' ? `/kuran/kiraat/${item.id}` : `/detay/${tab}/${item.id}`" target="_blank">Önizle ↗</a>
          <span class="spacer" />
          <button type="button" class="danger" @click="remove">{{ armed ? 'Emin misiniz?' : 'Sil' }}</button>
        </div>

        <label class="field">
          <span>Kimlik (adres)</span>
          <span class="inline">
            <input v-model.trim="item.id" :class="{ bad: idTaken }" placeholder="ornek-kimlik" />
            <button type="button" class="ghost" @click="suggestId">Öner</button>
          </span>
          <small v-if="idTaken" class="bad-text">Bu kimlik başka bir kayıtta var.</small>
          <small v-else>Küçük harf, rakam ve tire. Yayınlandıktan sonra değiştirmeyin — bağlantılar kırılır.</small>
        </label>

        <!-- ── Seçme kıraat ── -->
        <template v-if="tab === 'kiraatler'">
          <div class="cols">
            <label class="field">
              <span>Sure</span>
              <select v-model.number="item.surah">
                <option v-for="s in SURAH_INFO" :key="s.id" :value="s.id">{{ s.id }}. {{ s.name }} ({{ s.verses }})</option>
              </select>
            </label>
            <label class="field narrow">
              <span>İlk ayet</span>
              <input v-model.number="item.from" type="number" min="1" :max="surahInfo?.verses" />
            </label>
            <label class="field narrow">
              <span>Son ayet</span>
              <input v-model.number="item.to" type="number" :min="item.from" :max="surahInfo?.verses" />
            </label>
          </div>
          <p class="preview-title">{{ clipTitle(item) }}</p>

          <div class="cols">
            <label class="field">
              <span>Kârî</span>
              <input v-model="item.reciter" list="reciters" />
            </label>
            <label class="field">
              <span>Makam</span>
              <input v-model="item.makam" list="makams" />
            </label>
          </div>
          <datalist id="reciters"><option v-for="r in reciters" :key="r" :value="r" /></datalist>
          <datalist id="makams"><option v-for="m in makams" :key="m" :value="m" /></datalist>

          <div class="cols">
            <label class="field">
              <span>Videodaki mealler</span>
              <input v-model="item.translations" />
            </label>
            <label class="field narrow">
              <span>Tarih</span>
              <input v-model="item.date" type="date" />
            </label>
          </div>

          <fieldset class="video">
            <legend>Video</legend>
            <div class="video-row">
              <div class="player">
                <video
                  v-if="item.id" ref="previewVideo" :key="previewSrc" :src="previewSrc"
                  controls playsinline preload="metadata" @error="onPreviewError"
                />
              </div>
              <div class="video-side">
                <label class="drop">
                  <b>{{ uploadPct >= 0 ? `Gönderiliyor %${uploadPct}…` : item.video ? 'Videoyu değiştir' : 'Dikey video seçin' }}</b>
                  <small>Yeniden kodlanmaz; yalnızca başa "faststart" eklenir, kapak karesi ve süre çıkarılır. <code>.mirror/video/kiraat/</code></small>
                  <input type="file" accept="video/mp4,video/*" hidden @change="onVideo" />
                </label>
                <button v-if="item.id && !useRemote" type="button" class="ghost" @click="setPoster">Oynatıcıdaki kareyi kapak yap</button>
                <img v-if="item.id" class="poster-thumb" :src="localPoster" alt="" @error="$event.target.src = item.poster" />
                <small>Süre: {{ item.duration || '—' }} sn</small>
                <div class="cdn">
                  <button type="button" class="ghost" :disabled="cdn.running" @click="startUpload">
                    {{ cdn.running ? 'CDN\'e yükleniyor…' : 'CDN\'e yükle' }}
                  </button>
                  <small>1 MB/s sınırlı; yalnızca yeni ve değişen dosyalar gider.</small>
                  <pre v-if="cdn.log.length">{{ cdn.log.join('\n') }}<template v-if="cdn.code !== null">
→ bitti (çıkış {{ cdn.code }})</template></pre>
                </div>
              </div>
            </div>
            <label class="field"><span>Video adresi</span><input v-model="item.video" type="url" /></label>
            <label class="field"><span>Kapak adresi</span><input v-model="item.poster" type="url" /></label>
          </fieldset>

          <label class="field"><span>Kıraatin tamamı / kaynak</span><input v-model="item.source" type="url" placeholder="https://…" /></label>
          <div class="cols">
            <label class="field"><span>YouTube</span><input v-model="item.youtube" type="url" placeholder="https://youtube.com/shorts/…" /></label>
            <label class="field"><span>Instagram</span><input v-model="item.instagram" type="url" placeholder="https://instagram.com/reel/…" /></label>
          </div>
          <label class="field"><span>Not (isteğe bağlı)</span><textarea v-model="item.note" rows="3" /></label>
        </template>

        <!-- ── Yazılar ── -->
        <template v-else>
          <label v-for="f in FIELDS[tab]" :key="f.key" class="field">
            <span>{{ f.label }}</span>
            <textarea v-if="f.type === 'textarea'" v-model="item[f.key]" rows="14" />
            <input v-else v-model="item[f.key]" :type="f.type || 'text'" />
            <small v-if="f.hint">{{ f.hint }}</small>
          </label>
          <img v-if="tab === 'saatuzerine' && item.cover" class="cover" :src="item.cover" alt="" />
        </template>
      </main>

      <main v-else class="editor empty">
        <p>Soldan bir kayıt seçin ya da <b>+ Yeni</b> ile ekleyin. Değişiklikler <b>Kaydet</b>'e basınca <code>src/content/{{ tab }}.json</code> dosyasına yazılır; commit'i siz atarsınız.</p>
      </main>
    </div>
  </div>
</template>

<style scoped>
.admin {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  flex-direction: column;
  background: #f4f3ef;
  color: #1c1b19;
  font: 14px/1.45 system-ui, -apple-system, 'Segoe UI', sans-serif;
  color-scheme: light;
}
.admin * { box-sizing: border-box; }
button, input, select, textarea { font: inherit; color: inherit; }
input, select, textarea {
  width: 100%;
  min-height: 34px;
  padding: 6px 9px;
  border: 1px solid #d9d5cc;
  border-radius: 8px;
  background: #fff;
}
textarea { resize: vertical; line-height: 1.55; }
input.bad { border-color: #c2412d; }
button, .ghost, .primary, .danger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 12px;
  border: 1px solid #d9d5cc;
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
  text-decoration: none;
  color: inherit;
  white-space: nowrap;
}
.primary { background: #1c1b19; border-color: #1c1b19; color: #fff; }
.primary:disabled { background: #fff; color: #8a867d; border-color: #d9d5cc; cursor: default; }
.danger { color: #b3382a; }
button:disabled { opacity: 0.6; cursor: default; }

.top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  padding: 10px 16px;
  border-bottom: 1px solid #e2ded5;
  background: #fff;
}
.top h1 { margin: 0; font-size: 15px; display: flex; align-items: baseline; gap: 8px; }
.top h1 small { font-weight: 400; font-size: 12px; color: #8a867d; }
.tabs { display: flex; gap: 2px; padding: 2px; border-radius: 9px; background: #f0eee9; }
.tabs button { border: 0; background: none; color: #6b675f; min-height: 30px; }
.tabs button.on { background: #fff; color: #1c1b19; box-shadow: 0 1px 2px #0002; }
.tabs button.dirty::after { content: '•'; color: #c2412d; }
.count { font-size: 11px; color: #8a867d; }
.status { flex: 1; font-size: 12px; color: #2f7a4b; }
.error { margin: 0; padding: 8px 16px; background: #fbe9e6; color: #9b2c1f; font-size: 13px; }

.body { flex: 1; min-height: 0; display: flex; }
.list {
  flex: 0 0 300px;
  display: flex;
  flex-direction: column;
  border-right: 1px solid #e2ded5;
  background: #fbfaf7;
  min-height: 0;
}
.list-head { display: flex; gap: 6px; padding: 10px; border-bottom: 1px solid #e2ded5; }
.list ul { flex: 1; overflow-y: auto; margin: 0; padding: 6px; list-style: none; }
.list li button {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border: 1px solid transparent;
  background: none;
  text-align: left;
  white-space: normal;
  min-height: 0;
}
.list li button.on { background: #fff; border-color: #1c1b19; }
.list img { width: 30px; aspect-ratio: 9 / 16; object-fit: cover; border-radius: 4px; background: #000; flex: none; }
.list li span { display: flex; flex-direction: column; min-width: 0; }
.list b { font-weight: 600; font-size: 13px; overflow: hidden; text-overflow: ellipsis; }
.list small { color: #8a867d; font-size: 12px; }

.editor { flex: 1; min-width: 0; overflow-y: auto; padding: 16px 24px 48px; max-width: 980px; }
.editor.empty { display: grid; place-items: center; color: #6b675f; text-align: center; }
.editor.empty p { max-width: 30rem; }
.bar { display: flex; gap: 6px; margin-bottom: 14px; }
.spacer { flex: 1; }
.field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 12px; min-width: 0; }
.field > span:first-child { font-size: 12px; color: #6b675f; }
.field small { color: #8a867d; font-size: 12px; }
.bad-text { color: #b3382a !important; }
.inline { display: flex; gap: 6px; }
.cols { display: flex; gap: 12px; flex-wrap: wrap; }
.cols .field { flex: 1 1 200px; }
.cols .field.narrow { flex: 0 1 120px; }
.preview-title { margin: -4px 0 14px; font-weight: 600; }

.video { margin: 6px 0 16px; padding: 12px 14px; border: 1px solid #e2ded5; border-radius: 10px; background: #fff; }
.video legend { padding: 0 6px; font-size: 12px; color: #6b675f; }
.video-row { display: flex; gap: 16px; flex-wrap: wrap; margin-bottom: 12px; }
.player { flex: 0 0 auto; }
.player video { display: block; height: 380px; aspect-ratio: 9 / 16; border-radius: 10px; background: #000; }
.video-side { flex: 1 1 240px; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; min-width: 0; }
.drop {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px;
  border: 1.5px dashed #c9c4b9;
  border-radius: 10px;
  background: #f8f7f3;
  cursor: pointer;
}
.poster-thumb { width: 80px; aspect-ratio: 9 / 16; object-fit: cover; border-radius: 6px; background: #000; }
.cdn { display: flex; flex-direction: column; gap: 4px; width: 100%; margin-top: 6px; }
.cdn pre {
  margin: 0;
  max-height: 140px;
  overflow: auto;
  padding: 8px;
  border-radius: 6px;
  background: #1c1b19;
  color: #d8d4ca;
  font-size: 11px;
  white-space: pre-wrap;
}
.cover { max-width: 320px; border-radius: 8px; }
code { font-size: 12px; background: #eceae4; padding: 1px 5px; border-radius: 4px; }

@media (max-width: 760px) {
  .body { flex-direction: column; }
  .list { flex: 0 0 34vh; border-right: 0; border-bottom: 1px solid #e2ded5; }
  .editor { padding: 14px; }
  .player video { height: 300px; }
}
</style>
