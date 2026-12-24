import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BrowserRouter,
  Link,
  NavLink,
  Navigate,
  Outlet,
  Routes,
  Route,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router'
import { api, Durum, Saglayici, useOturum, type Profil } from './api'
import { Katalog, Detay } from './Katalog'
import { Hesabim, Yonetim } from './Yonetim'
import { Simge } from './Simge'
import './stil.css'

function Korumali({ rol }: { rol: Profil['rol'] }) {
  const { kisi, kontrol } = useOturum()
  if (kontrol) return <Durum />
  if (!kisi) return <Navigate to="/giris" replace />
  return kisi.rol === rol ? <Outlet /> : <Durum hata="Bu sayfayı görüntüleme yetkin yok (403)." />
}

function Giris({ kayit = false }: { kayit?: boolean }) {
  const [ad, setAd] = useState('')
  const [sifre, setSifre] = useState('')
  const [p] = useSearchParams()
  const { gir, yap, mesgul } = useOturum()
  const git = useNavigate()
  return (
    <section className="panel dar">
      <h1>{kayit ? 'Kayıt ol' : 'Giriş yap'}</h1>
      <p>{kayit ? 'Ücretsiz kütüphane hesabını oluştur.' : 'Kütüphane hesabına giriş yap.'}</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          const ok = await yap(
            async () => {
              if (kayit) await api('/auth/kayit', 'POST', { kullaniciAdi: ad, sifre })
              await gir(ad, sifre)
            },
            kayit ? 'Hesabın oluşturuldu.' : 'Giriş başarılı.',
          )
          if (ok) git(p.get('kitap') ? '/kitaplar/' + Number(p.get('kitap')) : '/', { replace: true })
        }}
      >
        <label>
          Kullanıcı adı
          <input
            autoComplete="username"
            required
            minLength={3}
            maxLength={32}
            value={ad}
            onChange={(e) => setAd(e.target.value)}
          />
        </label>
        <label>
          Şifre
          <input
            type="password"
            required
            minLength={8}
            maxLength={72}
            autoComplete={kayit ? 'new-password' : 'current-password'}
            value={sifre}
            onChange={(e) => setSifre(e.target.value)}
          />
        </label>
        {kayit && (
          <small>En az 3 karakterli boşluksuz kullanıcı adı ve en az 8 karakterli şifre seç.</small>
        )}
        <button disabled={mesgul}>{kayit ? 'Kayıt ol' : 'Giriş yap'}</button>
      </form>
      <Link to={(kayit ? '/giris' : '/kayit') + location.search}>
        {kayit ? 'Hesabın var mı? Giriş yap' : 'Hesabın yok mu? Kayıt ol'}
      </Link>
    </section>
  )
}

function Rehber() {
  return (
    <article className="panel rehber">
      <h1>Kütüphane rehberi</h1>
      <h2>Kitabı nasıl bulurum?</h2>
      <p>
        Katalogda kitap adına, yazara veya ISBN numarasına göre ara. Kitaba tıklayarak her nüshanın
        barkodunu ve rafta olup olmadığını görebilirsin.
      </p>
      <h2>Kaç kitap alabilirim?</h2>
      <p>
        Hesabım sayfasındaki üye numaranı görevliye söyle. Aynı anda en fazla 3 kitabı 14 günlüğüne ödünç
        alabilirsin. Sırada bekleyen yoksa süreyi bir kez 7 gün uzatabilirsin.
      </p>
      <h2>Kitap rafta yoksa?</h2>
      <p>
        Üye girişi yapıp kitap sayfasından “Rezerve et” düğmesine bas. Kitap sana ayrıldığında açık
        sekmene bildirim gelir. Hesabım sayfasından sıranı takip edebilir veya rezervasyonu iptal
        edebilirsin.
      </p>
      <Link to="/">Kataloğa dön →</Link>
    </article>
  )
}

function Uygulama() {
  const { kisi, cik } = useOturum()
  const { pathname } = useLocation()
  const git = useNavigate()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <>
      <header>
        <div className="alan bar">
          <Link to="/" className="marka">
            <svg width="39" height="40" viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">
              <path d="M2 10v22q10-2 17 3V13Q12 8 2 10M38 10v22q-10-2-17 3V13q7-5 17-3" />
              <path d="M7 6q7-1 13 4 6-5 13-4" stroke="currentColor" strokeWidth="2.6" fill="none" />
              <path d="M26 9l6-2v14l-3-2-3 3Z" fill="#efb758" />
            </svg>
            Kampüs Kütüphanesi
          </Link>
          <nav>
            <NavLink to="/" end>
              Katalog
            </NavLink>
            <NavLink to="/rehber">Nasıl çalışır?</NavLink>
            {kisi?.rol === 'kutuphaneci' && <NavLink to="/kutuphaneci">Kütüphaneci paneli</NavLink>}
          </nav>
          <div className="eylem">
            {kisi ? (
              <>
                {kisi.rol === 'uye' ? (
                  <Link to="/hesabim">
                    <Simge ad="insan" />
                    Hesabım
                  </Link>
                ) : (
                  <span>{kisi.kullaniciAdi}</span>
                )}
                <button
                  aria-label="Çıkış yap"
                  title="Çıkış yap"
                  className="acik"
                  onClick={() => {
                    cik()
                    git('/')
                  }}
                >
                  <Simge ad="cik" />
                </button>
              </>
            ) : (
              <>
                <Link to="/giris">
                  <Simge ad="insan" />
                  Giriş yap
                </Link>
                <Link className="dugme" to="/kayit">
                  Kayıt ol
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="alan">
        <Routes>
          <Route path="/" element={<Katalog />} />
          <Route path="/kitaplar/:id" element={<Detay />} />
          <Route path="/giris" element={<Giris key="giris" />} />
          <Route path="/kayit" element={<Giris kayit key="kayit" />} />
          <Route path="/rehber" element={<Rehber />} />
          <Route element={<Korumali rol="uye" />}>
            <Route path="/hesabim" element={<Hesabim />} />
          </Route>
          <Route element={<Korumali rol="kutuphaneci" />}>
            <Route path="/kutuphaneci" element={<Yonetim />} />
          </Route>
          <Route
            path="*"
            element={
              <div className="bos">
                Sayfa bulunamadı. <Link to="/">Kataloğa dön</Link>
              </div>
            }
          />
        </Routes>
      </main>
      <footer className="alan">
        Kampüs Kütüphanesi <Link to="/rehber">Ödünç ve rezervasyon kuralları</Link>
      </footer>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <Saglayici>
      <Uygulama />
    </Saglayici>
  </BrowserRouter>,
)
