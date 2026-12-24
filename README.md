# Kampüs Kütüphanesi

IST4017 Web Programlama · Proje 1 · Ödünç ve rezervasyon sistemi

Ziyaretçiler kataloğu tarar. Üyeler rafta bulunmayan kitaplara sıra alır, kendi kayıtlarını yönetir. Kütüphaneci barkodla ödünç verir, iade alır ve envanteri düzenler.

[Proje raporu](Rapor.pdf) · [Sesli demo için çekim planı ve metin](Demo.md)

## Hazır Windows kurulumu

**Docker ile** Docker Desktop hazırken [Docker-Baslat.cmd](Docker-Baslat.cmd) dosyasına çift tıkla. Ekranda hazır mesajını gördüğünde [8080 adresini](http://127.0.0.1:8080) aç. Docker kurulumu kendi SQLite birimini kullanır. Yerel kurulumdaki hesaplar burada görünmez.

Bu bilgisayarda sunucu kapalıysa **Baslat.cmd** dosyasına çift tıkla, ardından [kütüphaneyi aç](http://127.0.0.1:8081). API belgeleri [Swagger UI](http://127.0.0.1:8081/api/docs) içinde. Başlatıcı derlenmiş arayüzü kullanır. İstemci kodunu değiştirirsen yeniden derle. Sunucuyu kendi açtığın terminalde Ctrl+C ile durdurabilirsin.

## Sıfırdan kurulum

Python 3.12, Node.js 24 LTS ve npm kullan. Aşağıdaki PowerShell komutlarına depo kökünde başla. İlk kurulumda `sunucu/.env` oluşturulur. Mevcut anahtarın üzerine yazılmaz.

```powershell
cd sunucu
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -c "from pathlib import Path; import secrets; p=Path('.env'); p.exists() or p.write_text('SECRET_KEY='+secrets.token_urlsafe(48)+'\n',encoding='utf-8')"
python -m app.tohum
python -m pytest -q
uvicorn app.main:app --reload
```

Etkinleştirme engellenirse `python` yerine `.\.venv\Scripts\python.exe`, `uvicorn` yerine `.\.venv\Scripts\python.exe -m uvicorn` kullanılabilir. macOS ve Linux için etkinleştirme komutu `source .venv/bin/activate`. Ayar şablonu [sunucu/.env.example](sunucu/.env.example) içinde. Varsayılan SQLite dosyası `sunucu/kampus.db`. Tohum komutunu ilk kayıttan önce çalıştır. Kullanıcısı olan veritabanını değiştirmez.

İkinci terminalde depo kökünden çalıştır.

```powershell
cd istemci
npm install
npx tsc --noEmit
npm run build
npm run dev
```

Geliştirme adresi [localhost:5173](http://localhost:5173), API belgeleri [127.0.0.1:8000/docs](http://127.0.0.1:8000/docs). Vite, `/api` isteklerini ve WebSocket bağlantılarını sunucuya yönlendirir. İki terminal yerine derlemeden sonra `sunucu` dizininden `python -m uvicorn app.yerel:app --port 8081` çalıştırılabilir.

## Deneme hesapları

Tüm örnek hesapların şifresi `Kampus123!`. Yalnızca yerel gösterim verisidir. Paylaşıma açık sisteme bu hesaplarla kurulum yapma.

| Kullanıcı adı | Rol | İlk durum |
|---|---|---|
| deniz | Üye #2 | İki ödünç, biri gecikmiş |
| ada | Üye #3 | 1984 dahil üç ödünç |
| cem | Üye #4 | Boş hesap |
| gorevli | Kütüphaneci #1 | Panel ve envanter yönetimi |

24 kitap ve 45 nüsha örneği bulunur. ISBN, yıl, barkod ve kullanıcı bilgileri katalog gösterimi içindir. Kapaklar kodla hazırlanmış temsili çizimlerdir.

## API özeti

Yollar doğrudan FastAPI içindir. Tek portlu kurulumda, Vite veya nginx üzerinden başlarına `/api` eklenir. OAuth2 form alanları `username`, `password`, standart belirteç yanıtı `access_token`, `token_type`. Uygulama verisi camelCase JSON biçimindedir.

| Metot ve yol | Yetki | İşlem |
|---|---|---|
| POST /auth/kayit, POST /auth/token | Herkes | Üyelik, OAuth2 formu |
| GET /auth/ben | Oturum | Güncel profil |
| GET /kitaplar, GET /kitaplar/{id} | Herkes | q, kategori, sayfa, boyut, rafta, sirala ve detay |
| POST /kitaplar, PUT veya DELETE /kitaplar/{id} | Görevli | İlk barkodla oluşturma, düzenleme ve silme |
| POST /kitaplar/{id}/nushalar, PUT veya DELETE /nushalar/{id} | Görevli | Nüsha işlemleri |
| GET /nushalar?barkod=…, GET /uyeler | Görevli | Barkoddan nüsha ve üye numaraları |
| GET /envanter | Görevli | Katalogdaki farklı kitap sayısı, toplam nüsha ve rafta, ödünçte, kayıp nüsha sayıları |
| GET /oduncler?gecikmis=true | Görevli | Gecikmişler. Parametresiz tüm aktifler |
| POST /oduncler, POST /oduncler/{id}/iade | Görevli | nushaId ve kullaniciId ile ödünç, ardından iade |
| GET /oduncler/benim, POST /oduncler/{id}/uzat | Üye | Kendi geçmişi ve süre uzatma |
| POST /rezervasyonlar, GET /rezervasyonlar/benim | Üye | kitapId ile sıraya girme ve kendi geçmişi |
| DELETE /rezervasyonlar/{id} | Sahibi | Rezervasyon iptali |
| WS /bildirimler | Geçerli JWT | İlk mesajda belirteç, hazır olduğunda bildirim |

## Ek özellikleri deneme

1. **E1** İki farklı pencerede deniz ve gorevli oturumlarını aç. Deniz ile 1984 için rezervasyon yapıp Hesabım ekranında bekle. Görevli panelinde K002-1 için iade al. Deniz'e canlı bildirim gelir. Sıradaki üyeye ayrılan son nüsha başkasına verilemez.
2. **E2** Docker Desktop açıkken ve `sunucu/.env` hazırken Windows'ta **Docker-Baslat.cmd** dosyasına çift tıkla veya depo kökünde `docker compose up --build --wait` çalıştır. [127.0.0.1:8080](http://127.0.0.1:8080) adresinde deneme hesabı oluştur. `docker compose down` ve `docker compose up --wait` sonrasında bu hesapla tekrar giriş yap. Docker verisi `kitaplar` adlı birimde saklanır. Yerel 8081 kurulumundaki kayıtlar bu birime taşınmaz. `down` komutuna `-v` ekleme, bu seçenek birimi siler.
3. **E3** `python -m pytest -q -k "hiz_siniri or sifre_gizli or arama"` komutu hız sınırını, güvenlik başlığını, hassas girdinin saklanmasını ve sorgu uzunluğunu sınar. Dakikada 12 giriş isteğinden sonrası 429 alır.
4. **E4** “Orwell” ara. Roman filtresini seç, sayfayı yenile. Süzgeçler URL'de korunur. API'de `/kitaplar?q=Orwell&sayfa=2&boyut=1` ile ikinci kaydı doğrula.
5. **E5** Deniz hesabından Kürk Mantolu Madonna için “7 gün uzat” seç. İkinci uzatma ve aktif rezervasyon varken uzatma 409 döner. `python -m pytest -q -k "uzatma or rezervasyon"` ile doğrula.

## Test ve sınırlar

- 26 pytest vakası geçiyor. Testler geçici bir SQLite dosyasında çalışıyor. FastAPI TestClient, kurulu Starlette sürümünde httpx için gelecekteki uyumluluk uyarısı veriyor.
- TypeScript ve üretim derlemesi geçti. Chrome'da kayıt, oturumun yenilemede korunması, çıkış, arama, filtreler, rezervasyon, canlı iade, ödünç limiti ve korumalı sayfa denendi.
- Docker CLI 29.10.2 ve Compose v5.8.1 ile iki imaj derlendi. Ana kurulumda 8080 üzerinden arayüz ve API doğrulandı. Aynı imajlarla kurulan ayrı test ortamında bir üye kaydedildi ve 1984 için rezervasyon yapıldı. Konteynerler kaldırılıp aynı birimle tekrar oluşturulduğunda üye giriş yaptı ve rezervasyonunu gördü. İade sonrası WebSocket bildirimi nginx üzerinden ulaştı. Sunucu imajında 26 test geçti.
- Yerel arayüz, API, Vite geliştirme ve önizleme sunucuları ile Docker'daki nginx yanıtlarında `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff` ve `Referrer-Policy: no-referrer` doğrulandı.
- Uygulama tek sunucu süreci ve düşük trafikli ders demosu için tasarlandı. Bildirim bağlantıları ve hız sınırı bellekte. Bir ters vekil arkasında giriş sınırı aynı IP'yi paylaşan istemcileri birlikte etkileyebilir. Oturum iki saat geçerli, belirteç sekmenin sessionStorage alanında kalır. Çıkış bu sekmedeki belirteci siler. Bağlantı kesilirse sayfayı yenile.
- Hazır rezervasyon iptale veya teslim almaya kadar korunur. Geçmişi olan kitap ve nüshaların silinmesi engellenir. Boşta kalan son nüsha, kitap kaydı korunurken tek başına silinemez.
- Geliştirme ve ders gösterimi için hazırlanmıştır. Canlı hizmete geçmeden önce gerçek hesap yönetimi, HTTPS, yedekleme ve ortak oturum altyapısı gerekir.
- Yapay zekâ kullanımı ve tasarım kararları raporda belirtilmiştir. Yerel Git geçmişindeki Codex kayıtları otomatik katkıları gösterir. GitHub'a gönderim, Teams işlemleri ve kişisel ses kaydı yapılmamıştır.
