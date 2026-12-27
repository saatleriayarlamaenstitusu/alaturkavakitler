# Değişiklik günlüğü (mühendislik)

Zaman sıralı, **en yeni en üstte**. Bu dosya `CLAUDE.md`nin yerine
geçmez: orası zamansızdır ("burası neden böyle"), burası zamanlıdır
("geçen hafta ne oldu, hangi dosyalar değişti"). Yeni gelen bir ajan
ikisini de okur — önce buradan son 10 maddeyi, sonra dokunacağı alt
sistemin `CLAUDE.md` bölümünü.

`src/content/yenilikler.json` ile de karıştırma: orası **kullanıcıya**
anlatılan değişikliklerdir ve altyapı maddeleri oraya girmez.

## Şablon

Her madde dört satırdan ibarettir. Uzun anlatım buraya değil
`CLAUDE.md`ye ya da kodun içine yazılır.

```
### YYYY-AA-GG — Kısa başlık
**Ne:** bir iki cümle, kullanıcı ya da geliştirici açısından ne değişti.
**Dosyalar:** a.vue, b.js (yeni), c.md
**Neden:** sebep; bir hata düzeltildiyse ÖLÇÜM ("962px içerik, 800px kutu").
**Etkisi:** başka nereye dokunuyor, nelere dikkat edilmeli. Yoksa "—".
```

## Devam eden

Şu an uzun soluklu bir iş yok. Bir işe başlarken buraya bir satır ekle
(kim · hangi dosyalar · ne), bitince sil ve aşağıya normal bir madde yaz.

---

### 2026-12-24 — Ayar açıklamaları cümle gibi okunuyor
**Ne:** Ayarlarda açıklamalar ve alt etiketler büyük harf ve harf aralığından çıktı, 13px civarına büyüdü. Hicri Gün açıklaması düğmelerin adına uyduruldu.
**Dosyalar:** src/pages/SettingsPage.vue
**Neden:** Uzun cümleler alt başlık gibi duruyordu; "açıkken/kapalıyken" diye anlatılan seçeneğin düğmeleri "Akşam ezanı/Gece yarısı"ydı.
**Etkisi:** —

### 2026-12-24 — Tecvitli mushaf, Şüreym'de ayet takibi
**Ne:** Mushaf görünümüne üçüncü hat geldi: 1441H, renkli tecvit. Şüreym'in ayet damgası içe aktarıldı. Mushafta Fâtiha'nın çift besmelesi ve 18 surenin eksik besmelesi düzeldi. Yedek CDN'e geçince besmele de oradan çalıyor.
**Dosyalar:** src/utils/qpc.js, src/data/mushaf/v4-lines.json, src/components/quran/MushafSheet.vue, src/data/recitation/shuraim/, scripts/export-mushaf-v4-lines.js, scripts/mirror-mushaf-fonts.js, vite.config.js
**Neden:** V4 kodlarının V2 ile aynı olduğu ölçüldü (6236 ayet, fark 0).
**Etkisi:** Aynadaki Hüsarî ve murattal Abdülbasit yanlış kayıttı, doğrusu yükleniyor.

### 2026-12-24 — Fatih Seferagić eklendi, damgasız kârîler çalıyor
**Ne:** Kârî listesine Fatih Seferagić geldi (114 sure). Ayet damgası olmayan kârî sureyi baştan çalıyor; duraklatma, sürdürme, mini oynatıcı ve sonraki sureye geçiş onda da çalışıyor.
**Dosyalar:** src/data/reciters.js, src/stores/recitation.js, src/components/quran/ListenBar.vue, PlayerSheet.vue
**Neden:** Damga yoksa oynatıcı hata verip çıkıyordu; Şüreym listede durduğu hâlde hiç çalmıyordu.
**Etkisi:** `active` artık `curVerse`e değil dinlemenin başlamış olmasına bakar.

### 2026-12-24 — Sure künyesi ikonlu etiketlerle
**Ne:** Künye panelindeki iki sütunlu tablo yerine ikonlu etiketler geldi; anlam başta tek satır, bağlantılarda ikon var. Sure bandında numara soluk, ad büyük ve harf aralıksız.
**Dosyalar:** src/components/quran/SurahInfoSheet.vue, SurahHeader.vue
**Neden:** Panel tablo gibi okunuyordu. Bilgi aynı, hiçbiri çıkarılmadı.
**Etkisi:** —

### 2026-12-24 — Sure bandının zemininde büyük soluk hat
**Ne:** Sure adının hattı bandın zeminine süs olarak da eklendi; sağdaki küçük hat yerinde.
**Dosyalar:** src/components/quran/SurahHeader.vue
**Neden:** Görsel istek. Ölçüldü: bandın boyu süsle ve süssüz aynı (75px; mushafta 85px).
**Etkisi:** Süs `aria-hidden`dır ve tıklamayı geçirir. Font gelmezse çizilmez.

### 2026-12-24 — Okuma ayarları tek panelde, araç bantları kaydırınca saklanıyor
**Ne:** ⋯ kutusu ve küre düğmesi kalktı; yazı tipi, boyut, tecvit, hat ve meal dişli düğmesindeki iki sekmeli panelde. Dinle yalnızca ikon. Mobilde aşağı kaydırınca görünüm ve arama bantları gizlenir, yukarı kaydırınca döner; sure adı tepede kalır.
**Dosyalar:** src/components/quran/ReadingSettings.vue (yeni), MushafView.vue, GoTo.vue, src/pages/QuranPage.vue; silindi: MealSheet.vue, FontSheet.vue
**Neden:** Ayarlar üç yere dağılmıştı ve ⋯ açıkken metinden önce 12 düğme vardı. Ölçüldü (390px): bantlar giderken içerik boyu 3233px'te sabit, yatay taşma 0.
**Etkisi:** Masaüstünde şerit yapışmaz, tek satırdır. Dinleme şeridi bantların altında durur, onlar gidince yukarı çıkar.

### 2026-12-24 — Şule Gürbüz yazısına seslendirme oynatıcısı
**Ne:** Yazının ilk iki bölümünün seslendirmesi CDN'e yüklendi ve yazı sayfasına oynatıcı kondu. Bölümler art arda çalar, listeden de seçilir.
**Dosyalar:** src/components/ui/AudioPlayer.vue (yeni), src/pages/BlogDetailPage.vue, src/content/saatuzerine.json (`audio` alanı)
**Neden:** Videolar için üretilen ses sitede de dinlensin istendi. Ölçüldü: iki dosya da 200 dönüyor, 1. bölüm bitince 2. bölüm başlıyor, sürgü konumu değiştiriyor.
**Etkisi:** 3. ve 4. bölüm henüz seslendirilmedi (ElevenLabs kotası). Gelince dosyalar `yazi/sule-gurbuz/`e yüklenir, `audio.parts`a iki satır eklenir.

### 2026-12-24 — Kur'an sayfasının üstü mobilde sadeleşti
**Ne:** Mobilde "kur'an" başlığı görünmüyor, dört sekme kısa adlarla tek satırda. Sure numarası başlıkta çerçeveli, sure bandında adın önünde yazıyor. Ayet ayet görünümünde kopyala/paylaş/kaydet dokunmatikte hep görünür.
**Dosyalar:** src/pages/QuranPage.vue, src/components/quran/MushafView.vue, src/components/quran/SurahHeader.vue
**Neden:** Sekmeler iki satıra iniyordu, düğmeler ise ayete dokunmadan görünmüyordu ve fark edilmiyordu. Ölçüldü: 320, 360, 390 ve 537px'te sekmeler tek satır, taşma 0.
**Etkisi:** Masaüstünde (≥900px) başlık ve uzun sekme adları aynı, düğmeler yine imleçle görünür. Yeni sekme eklenirse `short` adı da verilmeli.

### 2026-12-02 — Ayarlarda "Çevrimdışı Kur'an": mushafı ve mealleri indir
**Ne:** Ayarlara yeni bir bölüm eklendi. Hat (1421H ~75 MB, 1405H ~38 MB) ve mealler ayrı ayrı seçiliyor. İndir düğmesi tahmini boyutu gösteriyor. İndirme sırasında ilerleme çubuğu ve Durdur düğmesi var. Bittiğinde neyin indirildiği yazıyor ve Sil düğmesi çıkıyor. Kur'an sayfası metni önce cihazdaki kopyadan okuyor.
**Dosyalar:** src/utils/offlineQuran.js (yeni), src/utils/kuran.js, src/utils/qpc.js (`fontUrls` ve `nameFontUrls` dışa açıldı), src/pages/SettingsPage.vue
**Neden:** Ana ekrana eklenmiş uygulamada mushaf internetsiz okunabilsin istendi. Fontlar SW'nin `mushaf-fonts` önbelleğine, sayfanın ilk isteyeceği ve cevap veren adresle yazılıyor (önce ayna). Metin sure başına bir kayıt olarak `kuran-offline` önbelleğine yazılıyor. Vekil adresine göre tutulsaydı başka bir meal seçilince çevrimdışı tutmazdı. Durdurulan ya da yarım kalan indirme yeniden başlatılınca inmiş olanları atlıyor. Sonradan eklenen meal için yalnızca o meal iniyor. Vekil 429 ya da 5xx dönerse söylediği süre kadar bekleyip yeniden deniyor. `navigator.storage.persist()` isteniyor.
**Etkisi:** Sahte ağ ve önbellekle Node'da sınandı: 605 font + 114 sure. Aralık okuma doğru çıktı. İkinci meal eklenince font istenmedi, yalnızca 167 metin isteği yapıldı; Sil önbelleği temizledi. Tarayıcıda gerçek indirme 4 saniye çalıştırılıp durduruldu. 131 font önbelleğe yazıldı, durdurma mesajı göründü. Tam indirme ve uçak modunda okuma denenmedi. Metin tam indirilmedi; geliştirme vekili Açık Kuran'a doğrudan gidiyor, ortak kotayı harcamamak için. Tecvit renkleri (quran.com) indirilmiyor.

### 2026-12-02 — Mushaf fontları ve meal metni önbellekte, sonraki sayfa önden
**Ne:** Servis çalışanına iki önbellek eklendi. `mushaf-fonts` sayfa ve sure adı fontlarını tutar (CacheFirst, 1300 kayıt, 1 yıl). `kuran-text` `/api/kuran/*` yanıtlarını tutar (StaleWhileRevalidate, 800 kayıt, 90 gün). Sayfa açılınca bir sonraki sayfanın fontu önden indiriliyor.
**Dosyalar:** vite.config.js, src/components/quran/MushafSheet.vue
**Neden:** Dizim zaten önbellekteydi: 30 cüz parçası `sw.js`in ön önbellek listesinde. Eksik olan sayfa fontuydu. CDN'deki font `Cache-Control` taşımıyor (ölçüldü), bu yüzden yavaş hatta her çevirmede yeniden isteniyor olabiliyordu. Meal de yalnızca localStorage'da tutuluyordu ve 150 ayetle sınırlıydı. Bütün mushafı baştan indirmek iki hat için ~113 MB eder; o yüzden okunan sayfa önbelleğe alınıyor.
**Etkisi:** Önizlemede `/kuran?s=50` açıldı. Önbelleğe p50.woff2, önden indirilen p51.woff2, sura_names.woff2 ve bir meal aralığı yazıldı. Bir kez açılan sayfa çevrimdışı da açılır. Hiç açılmamış sayfa çevrimdışı açılmaz. Çevrimdışı açılış ayrıca denenmedi.

### 2026-12-02 — Yayın ana ekrandaki uygulamaya hemen ulaşmıyordu
**Ne:** Servis çalışanı artık `virtual:pwa-register` ile kaydediliyor. Uygulama her öne gelişinde güncelleme var mı diye bakıyor. Yeni sürüm devraldığında sayfa kendiliğinden yenileniyor.
**Dosyalar:** src/main.js
**Neden:** Önceki `registerSW.js` yalnızca `register()` çağırıyordu: güncellemeyi denetlemiyor ve yeni SW devraldığında sayfayı yenilemiyordu. Tarayıcı SW'yi yalnızca gezinmede yokluyor. Ana ekrandan açılan uygulama arka plandan dönünce gezinme olmadığı için yeni sürüm ancak birkaç soğuk açılıştan sonra geliyordu.
**Etkisi:** Derleme ✓. `index.html`deki kayıt betiği kalktı (0). Paketteki `workbox-window` `controlling` olayında sayfayı yeniliyor. `sw.js` `skipWaiting` ve `clientsClaim` taşıyor. Telefonda denenmedi. Yayından sonra yalnızca bir kez daha soğuk açılış gerekir, eski SW yeni kodu bilmiyor.

### 2026-11-30 — Sure başı bandı yeniden düzenlendi
**Ne:** Bant iki kolon: solda alt alta ad, anlam, künye (sola yaslı); sağda Arapça ad (her görünümde QPC sure adı glifi). "i" düğmesi kalktı, ada dokunmak künyeyi açıyor (› işaretiyle). Oynat "▶ Dinle" yazılı hapa döndü, "N kesit" yanında.
**Dosyalar:** src/components/quran/SurahHeader.vue, CLAUDE.md
**Neden:** Kullanıcı isteği. Esnek ve mushaf görünümünde gözle doğrulandı (Yunus başı).
**Etkisi:** Bant önceki tek satırdan bir satır uzun; mushafta sayfa ölçeği (`fitPage`) bunu ölçerek hesaba katıyor.

### 2026-11-30 — Bildirim kapağı ayet değişince simgeye dönüyordu
**Ne:** Kıraat sürerken bildirim kapağı her ayette uygulama simgesine dönüp sonra sure adına geçiyordu; artık sabit sure adı.
**Dosyalar:** src/stores/recitation.js, src/utils/surahArt.js
**Neden:** Kullanıcı bildirdi. `syncMeta` her ayette önce simgeli künye yazıp kapağı sonradan (async) koyuyordu. Önbellekteki kapak eşzamanlı kullanılıyor; kapak aynıysa yalnızca başlık/sanatçı güncelleniyor.
**Etkisi:** Telefonda doğrulanmadı.

### 2026-11-30 — "N kesit" bağlantısı sekmeyi açmıyordu
**Ne:** Sure başındaki "N kesit" hapı (ve sure künyesindeki kart) Seçme Kıraatler sekmesini sure süzgeciyle açıyor.
**Dosyalar:** src/pages/QuranPage.vue
**Neden:** Kullanıcı bildirdi. Sekme yalnızca açılışta adresten okunuyordu; aynı sayfadaki bağlantı adresi değiştirip ekranı okumada bırakıyordu. `route.query.b` izlenip sekmeye yazılıyor. Ölçüm: Yunus başındaki "1 kesit" → sekme açık, Sure = Yunus, 1 kart.
**Etkisi:** Geri tuşu da sekmeyi doğru değiştiriyor (adres ↔ sekme iki yönlü).

### 2026-11-30 — Cuma rozeti → Kehf, bildirim kapağında sure adı
**Ne:** Ana sayfadaki Cuma rozeti ("Cuma · Kehf") Kehf sûresini açıyor. Kıraat dinlerken bildirim alanı/kilit ekranı kapağı uygulama simgesi yerine surenin hat ile yazılmış adı + "18. Kehf".
**Dosyalar:** src/components/vakit/VakitCounter.vue, src/utils/surahArt.js (yeni), src/stores/recitation.js, CLAUDE.md
**Neden:** Kullanıcı isteği. Ölçüm: `/kuran?a=18:1` Kehf künyesini açıyor; kapak 512×512 JPEG, Yâsîn için 20 kB data URI.
**Etkisi:** Kapak ilk çizimde sure adı fontunu indirir (mushafta zaten kullanılan dosya).

### 2026-11-30 — Seçme kıraatler: reel geçişi, bildirim künyesi, kaydırma, süzgeçler
**Ne:** Kesit sayfasında videoda yukarı/aşağı çekiş (farede tekerlek, ↑/↓) sonraki/önceki kesite geçer. Video oynarken bildirim alanında kesitin adı ve kapağı yazar. Aşağı kaydırılmış listeden açılan sayfa tepeden başlar, geri dönünce liste yerinde. Liste süzgeci "Okuyan" ve "Sure" açılır kutuları, seçenek sayılarıyla.
**Dosyalar:** src/components/kiraat/VerticalPlayer.vue, src/components/kiraat/FilterSelect.vue (yeni), src/components/kiraat/ClipGrid.vue, src/pages/KiraatDetailPage.vue, src/pages/QuranPage.vue, src/stores/recitation.js, src/App.vue, CLAUDE.md
**Neden:** Kullanıcı isteği. Ölçüm: tekerlek → son kesitten ilk kesite sarıyor; `mediaSession.metadata.title` = "Yunus 90–92"; liste 250px → kesit 0 → geri 250; Okuyan süzgeci 6 seçenek, seçilince Sure kutusunda yalnız Yunus aktif.
**Etkisi:** Kaydırma sıfırlama bütün sayfalar için geçerli (önceden yeni sayfa önceki sayfanın konumundan açılıyordu). Video üstünde dikey çekiş artık sayfayı kaydırmıyor.

### 2026-11-29 — Ayet işlemleri: üç düğme, kopyalama seçenekleri
**Ne:** Ayet ayet görünümünde üç nokta menüsü kalktı; ayetin yanında Kopyala, Paylaş, Kaydet düğmeleri doğrudan duruyor (mobilde ayete tek dokunuşla görünür). Kopyala meal açıksa "Yalnızca Arapça / Yalnızca meal / Arapça ve meal" seçeneklerini açar. Kayıtlı ayetler listesinde de aynı düğmeler.
**Dosyalar:** src/components/quran/VerseActions.vue, src/components/quran/MushafView.vue, CLAUDE.md
**Neden:** Kullanıcı isteği: dokun → üç nokta → seçenek iki adımlı ve uzundu. Ölçüm: tarayıcıda Fâtiha 1'de üç seçenek çıktı; "yalnızca meal" metni mütercim + künye, "ikisi" Arapça + meal; kaydet `aria-pressed=true`, dolu ikon görünür kalıyor.
Vurgulu ayetin zemini metne yapışıktı: her bloğa 0.6rem yan pay verildi (ölçüldü: metin zeminin kenarından 10px içeride).
**Etkisi:** Ayet satırının solunda 2rem'lik sütun alt alta üç düğme taşır (önce tek düğmeydi). Meal kapalıyken kopyala seçenek sormadan Arapçayı kopyalar.

### 2026-11-29 — Okunuştan ayet arama
**Ne:** Kur'an sayfasındaki gitme kutusu artık Türkçe okunuştan da ayet buluyor: boşluksuz ("kulhuvallahuehad"), farklı boşluklu ("yev middin"), harf ya da kelime atlanmış yazımlar dahil. Sonuçlar "Okunuştan" başlığı altında, eşleşen kısım vurgulu.
**Dosyalar:** src/utils/okunusSearch.js (yeni), scripts/test-okunus.js (yeni), src/components/quran/GoTo.vue, CLAUDE.md
**Neden:** Kullanıcı isteği. Ölçüm: sınama 25/25 (beklenen ayet ilk 3'te); dizin 61 ms, en yavaş sorgu 44 ms; tarayıcıda "yev middin" → Fâtiha 4 ilk sırada, "kulhuvallahuehad" + Enter → `?s=604&a=112:1`.
**Etkisi:** Okunuş verisi ayrı parça, ilk aramada iner (192 kB gzip) ve PWA önbelleğine girer — kurulum o kadar büyür. Rakamlı sorgular eskisi gibi.

### 2026-11-29 — Okunuş dizini (okunuştan arama için veri)
**Ne:** 6236 ayetin Türkçe okunuşu `src/data/okunus.json`a çekildi (sure sırasıyla dizi). Arama motoru ve arayüz henüz yok.
**Dosyalar:** scripts/export-okunus.js (yeni), src/data/okunus.json (yeni)
**Neden:** Okunuştan (boşluksuz, harf atlayarak) ayet arama. Kaynak sitenin vekili (`/api/kuran/surah`, KV önbellekli), Açık Kuran'a doğrudan gidilmedi; istekler arası 1,5 sn, 429/5xx'te geri çekilme — çalıştırmada hiç yeniden deneme olmadı. Ölçüm: 587 kB ham, 194 kB gzip; her surenin ayet sayısı SURAH_INFO ile tuttu.
**Etkisi:** Ham yanıtlar `.mirror/okunus-raw/` (gitignore) — betik yeniden çalışınca ağa çıkmaz. Dosya henüz hiçbir yerden içe aktarılmıyor, pakete girmiyor.

### 2026-11-29 — Kıraat: sonraki sureye geçiş, ayet/aralık tekrarı, sabit denetimler
**Ne:** Sure bitince kıraat sonraki sureden (besmeleyle) sürer. Oynatıcı ekranına Tekrar (Kapalı / Ayet / Aralık) eklendi. Oynatıcı denetimleri panelin dibine, Kur'an sayfasındaki dinleme şeridi kaydırırken tepeye yapışık.
**Dosyalar:** src/stores/recitation.js, src/utils/recitation.js, src/components/quran/PlayerSheet.vue, src/components/quran/ListenBar.vue, CLAUDE.md
**Neden:** Kullanıcı isteği; denetimler ayet uzunluğuyla yer değiştiriyordu. Ölçüm: Ala sonu → 88:1 ve sayfa 592; 88:2 tekrarı 10 sn tek ayette döndü; dock 2:282/2:1/2:255'te 1064px sabit; şerit 271px kaydırmada tepede (48px).
**Etkisi:** Tekrar aralığın dışına çıkınca kendiliğinden kapanır. Telefonda (alttan açılan panel) gözle denenmedi.

### 2026-11-29 — Kıraat kesiti: indir/paylaş, kompakt sayfa, video SEO; Hakkında'da mütercimler
**Ne:** Kesit sayfasına İndir ve Paylaş eklendi; künye tek satıra, eylemler tek satır düğmeye indi, süre/tarih kalktı. JSON-LD VideoObject dolduruldu (url, @id, encodingFormat, saat dilimli uploadDate, actor, keywords, sameAs) ve site haritasına `<video:video>` girdi. Liste ve duyuru metni yansız üsluba çevrildi. Hakkında > Veri Kaynakları'na sekiz mütercimin TDV İslâm Ansiklopedisi bağlantısı eklendi.
**Dosyalar:** src/pages/KiraatDetailPage.vue, src/utils/kiraat.js, scripts/generate-sitemap.js, public/sitemap.xml, src/components/kiraat/ClipGrid.vue, src/content/yenilikler.json, src/pages/AboutPage.vue, CLAUDE.md
**Neden:** Kullanıcı isteği. Ölçüldü: 350px'te beş düğme tek satır (338px); site haritası 4 video, XML geçerli; TDV adresleri başlıkla doğrulandı (yanlış adres "Arama" sayfası ve yine 200 döndürüyor, durum koduna güvenilmez).
**Etkisi:** İndir yerelde CORS yüzünden yeni sekmeye düşer, canlıda dosyayı indirir (denenmedi). Paylaş düğmesine tıklanmadı.

### 2026-11-29 — Takvim oluşturucu bağlantısı Hakkında'ya taşındı
**Ne:** Takvim sayfasındaki "Kendi takviminizi tasarlayın" kartı kaldırıldı; araç Hakkında sayfasında "Diğer Uygulamalar" altında üçüncü uygulama olarak duruyor.
**Dosyalar:** src/pages/CalendarPage.vue, src/pages/AboutPage.vue, CLAUDE.md
**Neden:** Kullanıcı isteği — araç ayrı bir uygulama (designtools), öbür ikisiyle aynı yerde dursun.
**Etkisi:** `/takvim-olustur` yönlendirmeleri yerinde.

### 2026-11-29 — Kıraat kesiti açılınca kendiliğinden oynar
**Ne:** Kesit sayfası açılınca video kendiliğinden başlar (`VerticalPlayer`in `autoplay` prop'u). Tarayıcı sesli başlatmayı reddederse sessiz başlar, ses düğmesi kapalı görünür.
**Dosyalar:** src/components/kiraat/VerticalPlayer.vue, src/pages/KiraatDetailPage.vue
**Neden:** Kullanıcı isteği. Ölçüldü: listeden tıklayınca ve adres doğrudan açılınca ikisinde de `paused: false, muted: false` (bu Chrome'da).
**Etkisi:** Oynatıcı `:key="clip.id"` ile yeniden kurulduğu için kesitten kesite geçişte de çalışır. Sesli başlatma izni tarayıcıya bağlı; iOS'ta ilk açılış sessiz olabilir.

### 2026-11-29 — Mushafta kaybolan sure başları; iki hattın ayrı dizimi; özel video oynatıcı
**Ne:** 25 sayfada (121–123, 144, 532–534, 565–599) mushaf görünümünde sure adı ve besmele satırları yoktu, yerlerinde sonraki sayfanın son iki satırı yanlış harflerle duruyordu. Dizim yeniden üretildi; 1405H artık kendi dizimiyle (`src/data/mushaf/v1/`) çiziliyor; sayfa dizini 1421H sayfalamasına geçti. Seçme kıraatlerin oynatıcısı Âmentü ses oynatıcısının dilinde özel oynatıcı oldu.
**Dosyalar:** scripts/export-mushaf-lines.js, scripts/export-mushaf-pages.js, src/data/mushaf/juz-*.json (yeniden üretildi), src/data/mushaf/v1/juz-*.json (yeni), src/data/mushafPages.js (yeniden üretildi), src/utils/qpc.js, src/components/kiraat/VerticalPlayer.vue, src/pages/KiraatDetailPage.vue, CLAUDE.md
**Neden:** Kullanıcı bildirdi (591, Tarık/A'lâ). Sebep: quran.com v4 `by_page` ayetleri 1405H'ye, kelimelerin satır/sayfa numarasını 1421H'ye göre veriyor; exporter kelimeyi kendi sayfasına göre süzmüyordu. Ölçüldü: iki hatta 604 sayfanın hepsi okuma sırasında, her hatta 114 sure başlığı; dizin ↔ 1421H dizimi uyuşmazlık 25 → 0; 591 V2'de 86:1–87:10, V1'de 86:1–87:15 (basılı baskılarla aynı). 1405H 535 sayfada satırları farklı kırıyor, bu yüzden fark dosyası değil tam dizim. Cüz başına ~94 kB ham / ~10 kB gzip, yalnızca seçili hattınki yüklenir. Oynatıcı: dokununca oynuyor, çizgi sürüklenince %75'e gidiyor, ←/→ 5 sn.
**Etkisi:** O 25 sayfada (1421H) birkaç ayet komşu sayfaya kaydı — hatimde o sayfaları okumuş görünenler aynı sayfa numarasında kalır. Tam ekran yalnızca kullanıcı jestiyle açıldığı için otomasyonla denenmedi; iPhone'da sistem oynatıcısına düşer.

### 2026-11-29 — Seçme kıraatler Kur'an sayfasının sekmesine taşındı
**Ne:** Seçme Kıraatler artık Kur'an sayfasının üstündeki dördüncü sekme (Serbest okuma · Hatimlerim · Kaydedilen Ayetler · Seçme Kıraatler); sol raydan ve üç nokta menüsünden çıkarıldı. Kesit sayfası `/kuran/kiraat/:id`; `/kiraatler` ve `/kiraatler/:id` yönlendiriliyor.
**Dosyalar:** src/components/kiraat/ClipGrid.vue (yeni, eski KiraatPage'den), src/pages/QuranPage.vue, KiraatDetailPage.vue, src/router/index.js, src/components/nav/BottomNav.vue, NavIcon.vue, src/data/secondaryNav.js, SurahHeader.vue, SurahInfoSheet.vue, AdminPage.vue, scripts/generate-sitemap.js, src/utils/kiraat.js, src/content/yenilikler.json, CLAUDE.md; silinen: src/pages/KiraatPage.vue
**Neden:** Kullanıcı isteği. Ölçüldü: `/kiraatler?sure=85` → Kur'an sayfası, sekme açık, yalnızca Burûc kesiti; kesit sayfasında alt gezinmede Kur'an aktif (önce hiçbiri aktif değildi); diğer sekmeye geçince `sure` adresten düşüyor; 390 px'te yatay taşma 0.
**Etkisi:** Sekmeler 390 px'te iki satıra sarıyor.

### 2026-11-29 — Seçme kıraatler, yerel içerik paneli, takvim designtools'a taşındı
**Ne:** (1) `/kiraatler` ve `/kiraatler/:id`: dikey video oynatıcılı kıraat kesitleri, sureye göre süzgeç, sure başlığında ve künyesinde "bu sureden kesitler" geçişi; ilk iki kesit (A'lâ 1–19 Husam al-Naffar, Burûc 1–22 Shidqi Abu Usamah) CDN'de. (2) `/admin`: yalnızca geliştirmede çalışan içerik paneli — kıraatler, yenilikler, saat üzerine; video alma, kapak seçme, CDN'e yükleme. (3) Takvim oluşturucu `~/git/designtools/source/calendargenerator`a taşındı; `/takvim-olustur` 301 ile `designtools.abdullahog.uk/calendargenerator/`a gidiyor. (4) `useSeo`: uygulama içi geçişte yeni sayfanın JSON-LD'si siliniyordu.
**Dosyalar:** src/content/kiraatler.json (yeni), src/content/index.js, src/utils/kiraat.js (yeni), src/components/kiraat/VerticalPlayer.vue (yeni), src/pages/KiraatPage.vue, KiraatDetailPage.vue, AdminPage.vue (yeni), scripts/admin-plugin.js (yeni), vite.config.js, src/router/index.js, src/App.vue, src/data/secondaryNav.js, src/components/nav/NavIcon.vue, src/components/quran/SurahHeader.vue, SurahInfoSheet.vue, scripts/generate-sitemap.js, src/composables/useSeo.js, public/_redirects, src/pages/CalendarPage.vue, src/content/yenilikler.json, package.json (jspdf çıktı), CLAUDE.md, AGENTS.md; silinen: src/takvim-olusturucu/, src/pages/CalendarMakerPage.vue
**Neden:** Kullanıcı isteği. Ölçüldü: CDN'deki dosyalar 200 ve boyutlar yerel kopyayla aynı (39184581 / 42120444 bayt); video CDN'den 1080×1920, 80.8 sn yükleniyor; panel uç noktaları LAN adresinden 403, hatalı kimlikle kayıt 400 ve dosyaya dokunmuyor; kaydet → geri al dosyayı aynı bırakıyor; `dist/`te `__admin` yok; JSON-LD liste → detay → liste geçişinde her sayfada kendi blokları duruyor.
**Etkisi:** designtools deposu henüz yayında değilse `/takvim-olustur` yönlendirmesi oraya gidip 404 alır — önce designtools'u yayınlayın. Kesitlerin YouTube/Instagram/kaynak bağlantıları boş; panelden doldurulacak.

### 2026-11-29 — Takvim oluşturucu: yazdır yalnızca 1 sayfa çıkarıyordu
**Ne:** "Yazdır / PDF" artık bütün sayfaları basıyor.
**Dosyalar:** src/takvim-olusturucu/CalendarMaker.vue
**Neden:** Site `html` ve `body`yi ekran boyuna kilitliyor (`base.css`: `height: 100%` / `100dvh` + `overflow: hidden`); baskı ilk ekranla sınırlanıyor ve 12 sayfanın yalnızca ilki çıkıyordu. Baskı stiline `height: auto; overflow: visible` eklendi. Headless Chrome'da `Page.printToPDF` ile ölçüldü: A5 yatay 12 sayfa, MediaBox 595×420 pt (210×148 mm); 1:3 dikey 12 sayfa, 281×842 pt (99×297 mm); yazılar gömülü font (vektör).
**Etkisi:** Düzeltme modülün kendi baskı stilinde; modül başka bir siteye taşındığında da geçerli.

### 2026-11-29 — Takvim oluşturucu: ikonlu arayüz
**Ne:** Panel ikonlu hâle geldi: bölüm başlıkları ikon + katlanma oku; görsel yeri, biçimi, ay başlığı, hiza ve ızgara seçenekleri dizimi çizen ikonlu düğmeler; şablonlar canlı küçük önizlemeyle seçiliyor; görsel için sürükle-bırak alanı (sayfanın üstüne de bırakılabiliyor); açma/kapama anahtarları, yıl için −/+; yazı öğelerinde göz simgesiyle göster/gizle; renkler kutucuk ızgarası; araç çubuğu ikonlu, dar ekranda yalnızca ikon.
**Dosyalar:** src/takvim-olusturucu/components/Icon.vue, Seg.vue, TemplateThumb.vue (yeni), Panel.vue, TextFields.vue, CalendarMaker.vue, editor.css
**Neden:** Kullanıcı isteği. Şablon küçük resimleri gerçek `Sheet` ile çiziliyor, ayrı bir çizim yok — şablon değişince küçük resim de doğru kalıyor. 390 px genişlikte yatay taşma 0, sayfa önizlemesi 342 px.
**Etkisi:** Panel bölüm sırası değişti: Şablon, Sayfa görseli, Takvim, Düzen, Yazılar, Renkler.

### 2026-11-29 — Takvim oluşturucu: serbest başlık (2. adım)
**Ne:** Ay başlığına "Serbest" seçeneği: ay numarası, ay adı, yıl ve diğer takvimin ayı sayfada sürüklenerek yerleşiyor; konum bütün aylarda ortak. Sayfa ortasına ve kenar payına yapışma (kılavuz çizgili, Shift ile kapalı), ok tuşlarıyla ince kaydırma, sayfadaki öğeye dokununca ayarı açılıyor. "Büyük ay adı" şablonu serbest düzene geçti.
**Dosyalar:** src/takvim-olusturucu/components/FreeLayer.vue (yeni), Sheet.vue, MonthBlock.vue, Panel.vue, CalendarMaker.vue, lib/calendar.js, lib/store.js, data/templates.js, README.md, CLAUDE.md
**Neden:** Kullanıcı isteği. Ölçüldü: serbest düzene geçince öğeler aynı yerden başlıyor (geçişten önce ve sonra konumlar birebir aynı: %3.8 / %80.6 vb.); sürüklenen ay adı sayfa ortasına %50.00'de yapışıyor.
**Etkisi:** Serbest başlık yalnızca sayfa başına 1 ay iken; çok aylı düzende "Üstte" konumuna döner. Şablonlar artık `structuredClone` ile kopyalanıyor — iç içe `free` konumları şablon sabitine yazılıyordu.

### 2026-11-29 — Takvim oluşturucu (1. adım)
**Ne:** `/takvim-olustur`: fotoğraflı yıllık masa/duvar takvimi. 8 şablon, 9 baskı ölçüsü (A6/A5/A4/A3, 1:3 yatay-dikey), sayfa başına 1/2/3/12 ay, miladi/hicri + küçük sayıyla diğer takvim, dinî ve millî günler, öğe öğe tipografi, sayfa başına görsel + künye. Çıktı: yazdır (vektör PDF), hızlı PDF (raster), PNG. Takvim sayfasından bağlantı var.
**Dosyalar:** src/takvim-olusturucu/ (yeni, bağımsız modül), src/pages/CalendarMakerPage.vue (yeni), src/pages/CalendarPage.vue, src/router/index.js, src/App.vue, package.json (jspdf), CLAUDE.md
**Neden:** Kullanıcı isteği; modül ileride ayrı bir tasarım araçları sitesine taşınacak, bu yüzden siteden hiçbir şey içe aktarmıyor. Ölçüldü: 8 şablonun hepsinde taşan hücre 0 (35/35, yıllıkta 504/504); IndexedDB'deki görsel yenilemeden sonra geri geliyor ve snapdom çıktısına giriyor; iki sayfalık PDF 102 kB; jsPDF yalnızca tıklanınca yükleniyor (128 kB gzip).
**Etkisi:** `data/fonts.js` ve tatil listesi sitedekinin kopyası. 

### 2026-11-24 — Meal menüsünde tutarlı seçim satırları
**Ne:** Arapça kapalı ve Meal kapalı satırları listedeki meallerle aynı onay işaretini, satır vurgusunu ve klavye odağını kullanıyor.
**Dosyalar:** src/components/quran/MealSheet.vue
**Neden:** Arapça kapalı bir onay kutusu, Meal kapalı ayrı bir düğme olarak görünüyordu. 360 px Chromium testinde iki yeni düğme de 358 × 34,6 px ölçüldü ve başlıkları aynı hizada başladı.
**Etkisi:** Seçim durumu klavyeyle değiştirilebilir ve `aria-pressed` üzerinden okunur.

### 2026-11-24 — Yalnızca meal veya Arapça okuma
**Ne:** Esnek ve Ayet ayet görünümlerinde Meal kapalı seçimi artık Arapça metni getiriyor. Arapça kapalı seçeneği mealleri tek başına gösteriyor ve hatme özel ayar olarak da saklanıyor.
**Dosyalar:** functions/api/kuran/[[path]].js, vite.config.js, src/pages/QuranPage.vue, SettingsPage.vue, src/components/quran/MealSheet.vue, MushafView.vue, PlayerSheet.vue, HatimForm.vue, src/data/hatimReader.js, src/stores/settings.js, src/content/yenilikler.json, CLAUDE.md
**Neden:** Boş meal listesi HTTP 400 dönüyordu. Yerel vekilde aynı önbellek yanıtını ikinci kez okumak da hata veriyordu. 360 px Chromium testinde iki görünüm, yenileme sonrası tercih ve son meal kapatılınca Arapçanın dönmesi doğrulandı.
**Etkisi:** Ayet ve aralık isteklerindeki boş meal listesi artık geçerli. Ardışık geliştirme istekleri birbirinden bağımsız yanıt alıyor.

### 2026-11-24 — Yenilikler sayfasının dili
**Ne:** Yenilikler sayfasındaki 32 metin, okurun Kur’an, hatim, namaz ve takvimle ilgili günlük kullanımına göre yeniden yazıldı. Bugünkü dört başlığa hatim tercihleri, vakit bildirimi, kaydedilen ayetlerin yedeği ve masaüstü takvimindeki resmî tatiller işlendi.
**Dosyalar:** src/content/yenilikler.json, brand/social/METIN.md
**Neden:** Sayfada hitap biçimi değişiyor ve okurun kullanmadığı teknik ayrıntılar yer kaplıyordu.
**Etkisi:** Yazı kimlikleri ve tarihleri korundu. Bundan sonraki yenilik metinleri için hitap ve kapsam kuralı üslup belgesine eklendi.

### 2026-11-24 — Hatim başına okuma tercihleri
**Ne:** Yeni hatimde Mushaf hatmi, Meal okuma veya Serbest okuma ayarları seçilebiliyor. Hatim adı ve ayarları karttan ya da okuyucudan düzenlenebiliyor. Okuma sırasında yapılan görünüm, meal, kârî, takip ve tam ekran değişiklikleri o hatme kaydediliyor.
**Dosyalar:** src/components/quran/HatimForm.vue, HatimPanel.vue, MushafView.vue, ListenBar.vue, PlayerSheet.vue, src/data/hatimReader.js, src/stores/hatim.js, settings.js, recitation.js, src/pages/QuranPage.vue, src/App.vue, src/content/yenilikler.json, CLAUDE.md, ROADMAP.md
**Neden:** Bir hatimdeki meal ve görünüm değişikliği genel ayarları etkiliyordu. 360 px Chromium testinde meal listesi [11] → [11, 14] → [14] olarak değişti ve yenilemeden sonra [14] kaldı. İki hatim birbirinin ayarını ve ilerlemesini değiştirmedi.
**Etkisi:** Eski hatimler mevcut Serbest okuma tercihleriyle bir kez tamamlanır. Hatim tercihleri, mevcut hatim yedeğinin içinde taşınır.

### 2026-11-24 — Bildirim düğmesinin satırı
**Ne:** Arka plan bildirimi düğmesi Açık/Kapalı seçeneğinin altında ayrı satıra alındı. İzin gerekiyorsa Açık seçeneğinin ne yapacağı açıklanıyor.
**Dosyalar:** src/pages/SettingsPage.vue
**Neden:** İki kontrol aynı satıra diziliyordu. Canlıda 360 ve 1280 px genişlikte yeni satır aralığı 12 px ölçüldü.
**Etkisi:** Pages dağıtımı dcb5d774.

### 2026-11-24 — Arka plan bildirimi seçeneği görünür
**Ne:** Arka plan bildirimi düğmesi Vakit Hatırlatması bölümünde baştan görünür. Ayar kapalıysa, izin eksikse veya tarayıcı hazır değilse nedeni altında gösterilir.
**Dosyalar:** src/pages/SettingsPage.vue, src/stores/vakitPush.js, CLAUDE.md
**Neden:** Düğme daha önce hatırlatma açılıp service worker hazır olunca görünüyordu. Kullanıcı ayarı açıkça bulabilmeli.
**Etkisi:** Bildirim hizmeti geçici olarak erişilemezse aynı düğmeden hazırlık yeniden başlatılır.

### 2026-11-24 — Kapalı web uygulamasında vakit hatırlatması
**Ne:** Ayarlar’dan isteğe bağlı Web Push etkinleştirilebiliyor. Şehir ve süre değişiklikleri sunucuya eşitleniyor. Test bildirimi ve aboneliği kapatma akışı eklendi.
**Dosyalar:** workers/vakit-push/, src/stores/vakitPush.js, src/composables/useVakitNotifications.js, src/pages/SettingsPage.vue, public/vakit-push-sw.js, vite.config.js, package.json, package-lock.json, src/data/privacy.js, src/content/yenilikler.json, CLAUDE.md, ROADMAP.md
**Neden:** Açık sayfa zamanlayıcısı kapalı PWA’yı uyandıramıyor. Chromium taklidinde şehir, süre, çevrimdışı değişiklik ve iptal akışları doğrulandı. SQLite senaryosunda gün değişimi, gece yarısı öncesine düşen imsak ve eşzamanlı cron çağrısında tek gönderim doğrulandı. Canlı cron İstanbul kaydının bir sonraki yoklamasını D1’e yazdı.
**Etkisi:** Cloudflare Worker ve D1 canlıda. Pages dağıtımı 856d3f35; mevcut canlı sürüme yalnızca Web Push değişiklikleri uygulandı. Fiziksel Android ve iPhone teslimat testi açık.

### 2026-11-24 — Takvimde sabit miladi tatiller
**Ne:** Türkiye’nin dinî olmayan sabit resmî tatilleri ay ızgarasında soluk mavi kareyle gösteriliyor. Seçili günün altında tatil adı, 28 Ekim’de ise başlangıç saati yazıyor.
**Dosyalar:** src/data/publicHolidays.js, src/components/calendar/HijriMonthCalendar.vue, src/content/yenilikler.json, CLAUDE.md
**Neden:** Resmî tatili dinî gün ve hatim işaretlerinden ayırmak için. 360 px Chromium testinde işaret 5 × 5 px, ızgara 320 px ve taşmasız. 23 Nisan 2023 hücresinde Ramazan Bayramı noktası ve resmî tatil karesi birlikte görüldü.
**Etkisi:** Tatil işareti miladi tarihe bağlı. Verinin kaynağı 2429 sayılı Kanun’un 1. ve 2. maddeleri.

### 2026-11-24 — Kopyalanan ayet metni
**Ne:** Ayeti kopyala, panoya yalnızca ayetin Arapça metnini yazar.
**Dosyalar:** src/components/quran/VerseActions.vue, src/content/yenilikler.json, CLAUDE.md
**Neden:** Arapça metni tek başına yapıştırabilmek için.
**Etkisi:** Okuma ve kayıt listesi aynı kopyalama düğmesini kullanır. Paylaşımda meal, künye ve bağlantı da yer alır.

### 2026-11-24 — Ayet menüsü düğmenin yanında açılıyor
**Ne:** Üç nokta ayetin üzerine gelince, dokununca veya klavyeyle odaklanınca belirir. İkonlu işlem paneli ayetin yanında açılır. Kaydedilen ayetler yer imiyle işaretlenir ve kayıt listesinde aynı menü bulunur.
**Dosyalar:** src/components/quran/MushafView.vue, src/components/quran/VerseActions.vue, src/components/quran/SavedVerses.vue, src/content/yenilikler.json, CLAUDE.md
**Neden:** Üç nokta her satırda sürekli görünüyordu. 360 px dokunmatik Chromium testinde yalnızca dokunulan satırın düğmesi göründü. Açılan panel 184 × 118 px ölçüldü.
**Etkisi:** Yerel popover ve eski tarayıcı yolu aynı konum hesabını kullanır. Kayıt listesinden kopyalama, paylaşma ve kaydı kaldırma yapılabilir.

### 2026-11-24 — Ayet işlemleri ve Kaydedilen Ayetler
**Ne:** Ayet ayet görünümünde her ayetin yanındaki üç nokta menüsü kopyalama, paylaşma ve kaydetme seçeneklerini açıyor. Kaydedilen Ayetler, Hatimlerim'den sonra gelen üçüncü sekmede açılıyor.
**Dosyalar:** src/pages/QuranPage.vue, src/components/quran/MushafView.vue, src/components/quran/VerseActions.vue, src/components/quran/SavedVerses.vue, src/stores/savedVerses.js, src/utils/backup.js, src/pages/SettingsPage.vue, src/content/yenilikler.json, CLAUDE.md, ROADMAP.md
**Neden:** Gruplu meal aynı blokta dururken tek bir ayet üzerinde işlem yapılabilmesi gerekiyor. 360 px Chromium testinde yedi ayet için yedi menü ve 2–4 aralığı için tek meal satırı görüldü. Sekme şeridi 320 px genişlikte taşmadı.
**Etkisi:** Kayıtlar tarayıcıda tutulur ve yedeğe dahil edilir. Liste yenilendiğinde ayetler için ağ isteği yapılmaz. Ayet bağlantısı serbest okumada ilgili ayeti açar.

### 2026-11-23 — Oynatıcı popup'ında font, boyut ve tecvit ayarları
**Ne:** Oynatıcı ekranında (oynatıcıda "Oynatıcıyı aç" düğmesi) gösterilen okunan ayet artık okuma sayfasındaki ayarları kullanıyor: seçilen Arapça yazı tipi, yazı boyutu (70–180%) ve tecvit işaretlemesi. Ayrıca iki tecvit kuralı (`idgham_ghunnah`, `qalaqah`) artık renkleniyor — önce hiç renklenmiyordu.
**Dosyalar:** src/components/quran/PlayerSheet.vue, src/utils/qpc.js, src/assets/css/tajweed.css (yeni), src/main.js, src/components/quran/MushafView.vue, CLAUDE.md
**Neden:** Popup'taki ayet sabit 1.5rem ve DÜZ metin basıyordu (ölçüldü: popup `.ar` = 25.6px, ölçek yok, `.tj` parçası 0); kullanıcının seçtiği font yalnızca akan metinde geçerliydi. Ölçülen yeni hâl: ölçek 1.4 → 33.6px, font "Amiri, serif", 7 renkli tecvit parçası. İkinci bulgu: API `idgham_ghunnah` ve `qalaqah` gönderiyor (by_page 255 ve by_key 2:255 ölçüldü), uygulamanın listesi `idgham_with_ghunnah`/`qalqalah` diyordu — o iki kural API'den gelmediği için hep renksiz kalıyordu; sayfa 255'te 7 `qalaqah` ve 2 `idgham_ghunnah` parçası artık renkli.
**Etkisi:** Tek ayetin tecviti `utils/qpc`de `verseTajweed` ile geliyor (`verses/by_key`; sayfa yolu `by_page` idi, oynatıcıda sayfa bilinmiyor). Tecvit renkleri global (`assets/css/tajweed.css`) oldu; MushafView'daki kopyası silindi.

### 2026-11-23 — Kur'an araç şeridinde ikon düğmeleri
**Ne:** Tam ekran düğmesinin ince yazı glifi yerine kalın bir SVG ikon geldi; meal düğmesi yalnızca ikona indi (mütercim adı ve TR/EN rozeti şeritten kalktı).
**Dosyalar:** src/pages/QuranPage.vue, CLAUDE.md
**Neden:** Tam ekran ikonu `⤢`/`⤡` yazı glifiydi, fonta göre ~1px çizgi (ölçüldü: ink 17.9 css-px²); yerine sabit 1.6px konturlu çift köşe ok kondu (ink 53.3 css-px², 3×). Meal ikonu çeviri yazısı (文/A) yerine KÜRE (Material "language", 16px): ink 47.3 → 106.0 css-px², medyan çizgi değişmedi (1.67px) ama silüet tek parça oldu; 17px'de halka kalınlıkları birbirine giriyor. Gir/çık için ayrı ikon dört adayda da 16px'te ayırt edilemedi.
**Etkisi:** Hangi mealin açık olduğu şeritte artık yazmıyor — düğmenin `title`/`aria-label` metninde (`mealTitle`) ve alttaki meal listesinde duruyor. Seçili meal varsa düğme vurgulanıyor (`aria-pressed`).

### 2026-11-23 — Hicri ay künyesi ve TDV bağlantısı
**Ne:** Takvim sayfasında seçili ay başlığının ve ay gezinti şeridinin yanındaki bilgi düğmesi, ayın etimolojisini, İslami önemini ve TDV İslâm Ansiklopedisi maddesini gösteren bir pencere açıyor.
**Dosyalar:** src/components/calendar/HijriMonthInfoSheet.vue (yeni), src/data/hijriMonthInfo.js (yeni), src/components/calendar/HijriMonthCalendar.vue, CLAUDE.md
**Neden:** Hicri ayların adları ve anlamları uygulamada hiç yoktu; on iki ayın künyesi TDV İslâm Ansiklopedisi maddelerinden toplandı.
**Etkisi:** —

### 2026-11-23 — Açık temalarda Amentü ve Makili logosu okunurluğu
**Ne:** Amentü sayfasındaki metinler ve Hakkında sayfasındaki Makili logosu açık temalara uyumlu hale getirildi.
**Dosyalar:** src/pages/AmentuPage.vue, src/pages/AboutPage.vue, public/Icons/makili.svg
**Neden:** `color: white` ve SVG içindeki `fill: #f9f1f2` nedeniyle açık temalarda metinler ve logo zemin üzerinde beyaz kalıp görünmüyordu. `var(--text)` ve `currentColor`a bağlandı (ölçüldü: açık temada `rgb(26, 26, 26)` ve Makili fill `rgb(61, 48, 128)`).
**Etkisi:** —

### 2026-11-23 — Hakkında sayfasında Diğer Uygulamalar bölümü
**Ne:** Hakkında sayfasına "Diğer Uygulamalar" bölümü eklenerek Chrome yeni sekme eklentisi ve Linux masaüstü uygulaması bağlantısı bir araya getirildi.
**Dosyalar:** src/pages/AboutPage.vue
**Neden:** Linux masaüstü uygulaması (GTK4) için bağlantı yoktu; eklenti tek başına duruyordu. İki bağımsız uygulama tek bir başlık altında toplandı.
**Etkisi:** —

### 2026-11-23 — Kur'an aramasında boşluklu sure ayet desteği
**Ne:** Gitme kutusunda iki sayının boşlukla yazılması (`3 15`, `2 255`) sure ve ayet araması olarak tanınıyor.
**Dosyalar:** src/components/quran/GoTo.vue, CLAUDE.md
**Neden:** `2:255` ve `bakara 255` destekleniyordu ancak mobil klavyede iki nokta yerine boşlukla iki sayı yazıldığında (`3 15`) sonuç listelenmiyordu (`0` sonuç -> `Ali İmran 15, sayfa 51`).
**Etkisi:** —

### 2026-11-23 — Hatim takvim şeridi çerçeve taşması ve kenar gradyanı
**Ne:** Hatim görünümündeki gün şeridinin kart çerçevesi dışına taşması engellendi, kenarlarına yumuşak geçişli gradyan maskesi eklendi.
**Dosyalar:** src/components/quran/HatimCalendar.vue, CLAUDE.md
**Neden:** `margin: 0 -1.25rem` kuralı nedeniyle şerit kart sınırlarını aşıyordu (ölçüldü: 460px kart, 474px şerit, her iki yanda 7px taşma). Çerçeve içinde tutulup (`clearanceLeft/Right: 13px`) kenarlara `mask-image` gradyanı (`1.25rem`) verildi.
**Etkisi:** —

### 2026-11-23 — Oynatıcı durdurma metni
**Ne:** Kıraat oynatıcı panelindeki ve mini oynatıcı erişilebilirlik etiketindeki "Kıraati bırak" ifadesi "Kıraati durdur" olarak güncellendi.
**Dosyalar:** src/components/quran/PlayerSheet.vue, src/components/quran/MiniPlayer.vue, CLAUDE.md
**Neden:** Kullanıcı açısından eylemin (sesi kesme/durdurma) daha net ve yaygın bir dille ifade edilmesi.
**Etkisi:** —

### 2026-11-23 — Çoklu ajan belgeleri
**Ne:** `AGENTS.md` (çalışma sözleşmesi) ve bu günlük eklendi; üç depo
aynı kural kümesine bağlandı.
**Dosyalar:** AGENTS.md (yeni), docs/DEGISIKLIKLER.md (yeni),
CLAUDE.md (başa yönlendirme)
**Neden:** `CLAUDE.md` 96 kB ve adı gereği yalnızca Claude Code
tarafından okunuyor; OpenCode/Codex gibi ajanlar `AGENTS.md` arıyor ve
hiçbir kural göremeden çalışmaya başlıyordu.
**Etkisi:** Kural değişikliği artık `AGENTS.md`ye yazılır; `CLAUDE.md`
mimari ve ölçülmüş kararlar için kalır.

### 2026-11-23 — Yenilikler metinlerinde bağlantı
**Ne:** Yenilikler ve yazı gövdelerinde `[metin](adres)` artık
bağlantıya dönüşüyor; eskiden ham Markdown olarak görünüyordu.
**Dosyalar:** src/pages/BlogDetailPage.vue
**Neden:** Gövde çözümleyicisi yalnızca `**kalın**` tanıyordu.
**Etkisi:** Yalnızca `http(s)` adresler kabul ediliyor (`javascript:`
kapalı). Uygulama içi bağlantı desteklenmiyor — düz bir `<a href="/…">`
sayfayı baştan yükletirdi, oraya yönlendirici gerekiyor.

### 2026-11-22 — Görsel oluşturucu: yatay fotoğraf ve ön tanım şeridi
**Ne:** Yatay bir fotoğraf artık yana kaydırılabiliyor. Ön tanım şeridi
kırpılmıyor.
**Dosyalar:** src/composables/useShareEditor.js,
src/components/share/ShareCanvas.vue, src/components/share/EditorPanel.vue
**Neden:** Kaydırma sınırı `width × (zoom − 1) / 2` idi, yani fotoğrafın
oranı tuvalinkiyle aynı sayılıyordu; `cover` yerleşiminde yatay bir
fotoğraf 1x'te de enden taşıyor ve o taşan kısım sıfıra kilitleniyordu.
Ön tanım bölümü `presets` sınıfını taşıyordu ve o sınıf geliştirici
bloğuna ait bir ızgara (`minmax(4.6rem, 1fr)`); bölüm ızgaraya girince
şerit dar bir hücreye sıkışıp her ön tanım alt alta diziliyordu. Ayrıca
`overflow-x: auto` dikey taşmayı da kesiyor ve düğmelerin alt kenarlığı
siliniyordu.
**Etkisi:** Fotoğrafın doğal ölçüsü `<img>` yüklenince bildiriliyor
(`setPhotoSize`); bilinmeden önce tuvalin oranı varsayılıyor.

### 2026-11-22 — Hareket ipuçları
**Ne:** Ayete iki kez dokunma ve vakte basılı tutma hareketleri ilk
gelen kullanıcıya canlandırılarak gösteriliyor; bir kez yapılınca
kapanıyor.
**Dosyalar:** src/components/ui/GestureHint.vue (yeni),
src/components/quran/MushafView.vue, src/components/vakit/VakitList.vue
**Neden:** İki hareket de ekranda hiçbir iz bırakmıyordu.
**Etkisi:** Karar `localStorage`da `hint_<id>` anahtarında. Tanıtım
kartları bu anahtarları "done" tohumluyor, yoksa ipucu arayüzün parçası
gibi görünüyor.

### 2026-11-22 — Meal satırı dolgusu
**Ne:** Okunan ayetin meal satırındaki vurgu zemini yazıya yapışmıyor.
**Dosyalar:** src/components/quran/MushafView.vue
**Neden:** Vurgu bir zemindi ve satırda dolgu yoktu.
**Etkisi:** Dolgu HER satırda var, yalnızca vurgulananda değil; yoksa
okunan ayet öbürlerinden kayıyor. Satır arası boşluk artık `gap`ten
değil dolgudan geliyor.

### 2026-11-22 — Ayet vekilinde bozuk yanıt koruması
**Ne:** `/api/kuran` beklenen gövdeyi döndürmezse okunur bir hata
veriliyor; eskiden ham `TypeError` ekranda görünüyordu.
**Dosyalar:** src/utils/kuran.js
**Neden:** Vekil olmayan bir sunucuda istek `index.html`e düşüyor,
`res.json()` patlıyor, gövde boş nesneye iniyor ve çağıran `body.ar.map`
diyor: "Cannot read properties of undefined (reading 'map')".
**Etkisi:** Vekil düşerse canlıda da aynı şey görünürdü.

### 2026-11-21/22 — Tanıtım görselleri düzeneği
**Ne:** Site, eklenti ve masaüstü için sosyal medya kareleri ve
videoları; metinler tek dosyadan okunuyor.
**Dosyalar:** brand/social/{index.html,render.mjs,metinler.txt,METIN.md,
screenshots/}, alaturka-newtab/scripts/magaza-gorseller.mjs,
alaturka-desktop/brand/tanitim.mjs (yeni)
**Neden:** Metinleri kodun içinde tutmak her düzeltmede kodu açtırıyordu.
**Etkisi:** Üç üretici de `brand/social/metinler.txt`ten besleniyor;
depolar yan yana değilse yol `METINLER` ortam değişkeniyle verilir.
Üslup kuralları `brand/social/METIN.md`de.

### 2026-11-21 — Gizlilik politikaları
**Ne:** Site ve eklenti için ayrı iki gizlilik metni, `/gizlilik` ve
`/gizlilik/yeni-sekme`.
**Dosyalar:** src/data/privacy.js (yeni), src/pages/PrivacyPage.vue
(yeni), src/router/index.js, src/pages/AboutPage.vue, public/sitemap.xml
**Neden:** Chrome Web Store eklentiyi tarif eden bir metin istiyor;
sitenin ve eklentinin veri tablosu farklı.
**Etkisi:** `useSeo` alanları **tek tek** `computed` olmalı — tamamı tek
bir `computed` nesnesine sarılınca `unref` zamanında hepsi `undefined`
kalıyor ve başlık boş çıkıyordu (ölçüldü).
