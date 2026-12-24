# Sesli demo · yaklaşık 4 dakika

Aşağıdaki metin konuşma taslağıdır. Kendi ifadelerinle anlat. Kodun çalışma şeklini ekranda gösterdiğin örnek üzerinden açıkla.

## Kayıttan önce

- **Docker ile gösterim** için [8080 adresini](http://127.0.0.1:8080) iki ayrı pencerede aç. Uygulama kapalıysa Docker Desktop'ı açıp proje klasöründe `Docker-Baslat.cmd` dosyasını çalıştır. Kayıtta `docker compose ps` ile iki hizmeti gösterebilirsin. Bu yöntemde aşağıdaki 8082 kurulumunu atla. Docker'daki kayıtlar yerel 8081 kurulumundan ayrıdır.

- İlk kurulumdaki örnek veriyi kullan. 1984, ada üzerinde olmalı. Deniz'in iki aktif ödüncü bulunmalı. K002-1 ile K003-1 barkodlarını bir yere not et.
- Test için gerçek veriyi korumak istersen ayrı bir PowerShell penceresinde, depo kökünden şu komutları çalıştır. Her çalıştırmada yeni bir gösterim dosyası oluşur. Ana veritabanına dokunmaz.

```powershell
cd sunucu
$env:DATABASE_URL = "sqlite:///./demo-$(Get-Date -Format yyyyMMddHHmmss).db"
.\.venv\Scripts\python.exe -m app.tohum
.\.venv\Scripts\python.exe -m uvicorn app.yerel:app --port 8082
```

- Bu durumda iki ayrı pencerede [8082 adresini](http://127.0.0.1:8082) aç. Hazır veritabanını kullanacaksan [8081 adresini](http://127.0.0.1:8081) aç. İkinci pencere gizli pencere olabilir. Her hesap için şifre `Kampus123!`.
- Bir terminali `sunucu` klasöründe hazır tut. Gizli anahtarı, kişisel bilgileri ve erişim belirtecini kayda alma. Mikrofonu ve okunaklı ekran ölçeğini kontrol et.

## 00.00–00.30 · Ziyaretçi

**Göster** — Katalog, “Orwell” araması, Roman filtresi, 1984 detayı.

“Bu proje bir kampüs kütüphanesinin ödünç ve rezervasyon sistemini yönetiyor. Giriş yapmadan katalogda arama yapabiliyorum. Bir kitabın bilgileriyle kütüphanedeki fiziksel kopyalarını ayrı tutuyorum. Örneğin burada 1984 kitabının tek nüshası var. Barkodu K002-1 ve şu anda ödünçte. Başka bir kitapta aynı anda hem rafta hem ödünçte nüshalar olabilir.”

## 00.30–01.10 · Kayıt ve oturum

**Göster** — Kayıt ol, örneğin `demo2026` adlı yeni hesap oluştur. Hesabım'ı aç, F5 ile yenile, çıkış yap. Deniz hesabıyla tekrar giriş yap.

“Kayıt olunca sistem bana üye rolü veriyor. Şifre sunucuda bcrypt ile özetleniyor. Girişten sonra sunucunun verdiği imzalı belirteci sekmede saklıyorum. Sayfayı yenileyince profil bilgisi sunucudan tekrar geliyor. Şimdi çıkış yapıyorum ve daha önce kitap almış bir üye olan Deniz ile giriş yapıyorum. Hesabımda yalnız Deniz'in kayıtları görünüyor. Geciken kitap kırmızıyla işaretli.”

## 01.10–01.40 · Yetki kontrolü

**Göster** — Üye olarak adresin sonuna `/kutuphaneci` yaz. Ardından yeni sekmeye aynı sunucuda `/api/oduncler` yazıp gerçek 401 yanıtını göster. İstersen geliştirici araçlarının Ağ sekmesinde durum kodunu göster. Hesabım'a geri dön.

“Üye hesabı kütüphaneci paneline giremiyor. Doğrudan API adresine girdiğimde tarayıcı uygulamanın Authorization başlığını göndermiyor. Sunucu bu yüzden 401 döndürüyor. Geçerli bir üye belirteciyle görevliye ait işlemi denersem sunucu 403 veriyor. Bu farkı otomatik testlerle de doğruluyorum.”

## 01.40–02.30 · Rezervasyon ve canlı bildirim

**Göster** — Deniz ile 1984 kartında “Rezerve et” düğmesine, sonra “Sıradasın · Hesabım” bağlantısına tıkla. İlk pencereyi açık bırak. Diğer pencerede gorevli olarak giriş yap. Gecikenleri filtrele ve filtreyi kapat. K002-1 için İade al. İlk pencereye dön.

“Rafta hiç nüsha kalmadığı için Deniz bu kitaba sıra alabiliyor. Bekleyen rezervasyonu burada görüyorum. Görevli panelinde farklı kitap sayısını ve nüshaların dağılımını görüyorum. İade aldığımda raftaki nüsha sayısı bir artacak. Ada'nın aldığı kitabı iade alıyorum. Bu işlem eski kaydı silmeden iade tarihini işliyor. İlk sıradaki Deniz'e kitap ayrılıyor. Üyenin sayfasını yenilemeden bildirim geldi ve rezervasyon teslime hazır oldu.”

## 02.30–03.20 · Ödünç, 409 ve iade

**Göster** — Görevli panelinde üye 2 · deniz ile K002-1 ver. Ardından K003-1 vermeyi dene. 409 mesajını göster. Deniz'in K002-1 nüshasını iade al. Deniz penceresini yenileyip geçmişi göster.

“Görevli barkodu ve üye numarasını kullanarak bu kitabı Deniz'e 14 günlüğüne veriyor. Deniz'in artık üç aktif ödüncü var. Dördüncü bir kitap vermeye çalıştığımda sunucu 409 döndürüyor. Sınırı arayüzden bağımsız olarak veritabanı işlemi içinde denetliyorum. Aynı nüshanın iki kez verilmesini de kısmi benzersiz indeks engelliyor. Şimdi kitabı geri alıyorum. Önceki işlem, üyenin geçmişinde iade tarihiyle birlikte kalıyor.”

## 03.20–04.00 · Testler ve kapanış

**Göster** — Terminalde `.\.venv\Scripts\python.exe -m pytest -q` çalıştır. Sonuçları göster. Vakit kalırsa `app/modeller.py` içindeki `tek_aktif_odunc` satırını aç.

“Testler, örnek katalogdan bağımsız geçici bir veritabanı kullanıyor. Yetkisiz erişimi, başkasının rezervasyonunu iptal etme girişimini, çifte ödüncü, süre uzatmayı ve bildirim sırasını kontrol ediyorum. Burada 26 testin geçtiğini görüyoruz. Kısmi indeks yalnız aktif ödünçleri kapsadığı için eski iade kayıtları korunurken aynı kitap yeniden ödünç verilebiliyor.”

## Sözlü savunma için üç soru

- **Neden rezervasyon kitap üzerinden?** Üye eseri istiyor. Aynı eserin hangi barkodlu kopyası dönerse dönsün sıra ilerleyebiliyor.
- **İki görevli aynı anda işlem yaparsa?** SQLite yazma işlemi başında BEGIN IMMEDIATE ile yazıcıları sıraya alıyor. Aktif nüsha için benzersiz indeks ikinci bir güvence. Çakışma 409 olarak dönüyor.
- **Neden iki pencere?** Üye ve görevli farklı oturumlarda çalışıyor. WebSocket üzerinden yalnız ilgili üyenin açık oturumlarına mesaj gidiyor.

Teslimden önce videonun sesini dinle, sürenin 3–5 dakika olduğunu doğrula ve bağlantıyı hocanın teslim formuna ekle.
