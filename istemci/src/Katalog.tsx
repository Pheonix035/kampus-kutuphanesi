import { useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { Durum, useOturum, useYukle, type Kitap, type Liste, api } from './api'
import { Kapak, Manzara } from './Sanat'
import { Simge } from './Simge'
import { KitapFormu, NushaFormu } from './Yonetim'

function Etiket({ k }: { k: Kitap }) {
  return (
    <span className={'etiket ' + (k.rafta ? '' : 'dolu')}>
      {k.rafta ? 'Rafta' : k.nushalar.some((n) => n.durum === 'oduncte') ? 'Ödünçte' : 'Kayıp'}
    </span>
  )
}

export function Katalog() {
  const [p, degistir] = useSearchParams()
  const [liste, gorunum] = useState(false)
  const q = p.get('q') || ''
  const sayfa = Number(p.get('sayfa') || 1)
  const { veri, hata } = useYukle<Liste>('/kitaplar?' + p.toString())
  const son = Math.ceil((veri?.toplam || 0) / 10)
  function sec(alan: string, deger: string) {
    const yeni = new URLSearchParams(p)
    if (deger) yeni.set(alan, deger)
    else yeni.delete(alan)
    if (alan !== 'sayfa') yeni.delete('sayfa')
    degistir(yeni)
    if (alan === 'sayfa') document.getElementById('sonuclar')?.scrollIntoView()
  }
  return (
    <>
      <section className="hero">
        <Manzara />
        <div className="arama">
          <h1>Kitap Kataloğu</h1>
          <p>Koleksiyonu keşfet, rafları kontrol et ve kitabını ayırt.</p>
          <form
            key={q}
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              sec('q', String(new FormData(e.currentTarget).get('q')).trim())
            }}
          >
            <Simge ad="ara" size={22} />
            <input
              type="search"
              name="q"
              defaultValue={q}
              maxLength={80}
              aria-label="Kitap ara"
              placeholder="Kitap adı, yazar veya ISBN ara…"
            />
            <button>Ara</button>
          </form>
        </div>
      </section>
      <section id="sonuclar">
        <div className="araclar">
          <h2>
            {q ? 'Arama sonuçları' : 'Koleksiyon'} <small>{veri ? veri.toplam + ' kitap' : '…'}</small>
          </h2>
          <div className="filtreler">
            <label className="secim">
              <Simge ad="filtre" />
              <select
                aria-label="Kategori"
                value={p.get('kategori') || ''}
                onChange={(e) => sec('kategori', e.target.value)}
              >
                <option value="">Tüm kategoriler</option>
                {(veri?.kategoriler || (p.get('kategori') ? [p.get('kategori')!] : [])).map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              <Simge ad="ok" size={15} />
            </label>
            <label className="secim">
              <Simge ad="sirala" />
              <select
                aria-label="Sıralama"
                value={p.get('sirala') || ''}
                onChange={(e) => sec('sirala', e.target.value)}
              >
                <option value="">Varsayılan</option>
                <option value="baslik">Başlık (A–Z)</option>
                <option value="yil">Yayın yılı</option>
              </select>
              <Simge ad="ok" size={15} />
            </label>
            <div className="gorunum">
              {[false, true].map((v) => (
                <button
                  key={String(v)}
                  aria-label={v ? 'Liste görünümü' : 'Izgara görünümü'}
                  aria-pressed={liste === v}
                  onClick={() => gorunum(v)}
                >
                  <Simge ad={v ? 'liste' : 'kare'} />
                </button>
              ))}
            </div>
          </div>
        </div>
        {(q || p.get('kategori') || hata) && (
          <div className="satir">
            <span>{q && '“' + q + '”'}</span>
            <Link to="/">Filtreleri temizle ×</Link>
          </div>
        )}
        {!veri ? (
          <Durum hata={hata} />
        ) : veri.kitaplar.length === 0 ? (
          <div className="bos">
            Eşleşen kitap bulunamadı. <Link to="/">Tüm kitapları gör</Link>
          </div>
        ) : (
          <div className={'koleksiyon ' + (liste ? 'liste' : '')}>
            {veri.kitaplar.map((k) => (
              <Link
                key={k.id}
                className="kart"
                to={'/kitaplar/' + k.id}
                state={{ geri: '/?' + p.toString() }}
              >
                <div className="sergi">
                  <Kapak kitap={k} />
                </div>
                <div className="bilgi">
                  <h3>{k.baslik}</h3>
                  <p>{k.yazar}</p>
                  <Etiket k={k} />
                </div>
              </Link>
            ))}
          </div>
        )}
        {son > 1 && (
          <nav className="sayfa" aria-label="Sayfalar">
            <button
              className="acik"
              disabled={sayfa <= 1}
              onClick={() => sec('sayfa', String(sayfa - 1))}
            >
              Önceki
            </button>
            <span>
              {sayfa} / {son}
            </span>
            <button
              className="acik"
              disabled={sayfa >= son}
              onClick={() => sec('sayfa', String(sayfa + 1))}
            >
              Sonraki
            </button>
          </nav>
        )}
      </section>
    </>
  )
}

export function Detay() {
  const { id } = useParams()
  const konum = useLocation()
  const { veri: k, hata } = useYukle<Kitap>('/kitaplar/' + id)
  const { kisi, yap, mesgul } = useOturum()
  const [ayrildi, ayir] = useState(false)
  if (!k) return <Durum hata={hata} />
  return (
    <>
      <Link className="geri" to={konum.state?.geri || '/'}>
        <Simge ad="geri" />
        Kataloğa dön
      </Link>
      <section className="detay panel">
        <div className="sergi">
          <Kapak kitap={k} />
        </div>
        <div>
          <span className="ust">{k.kategori}</span>
          <h1>{k.baslik}</h1>
          <p className="yazarad">{k.yazar}</p>
          <p>
            Yayın yılı　{k.yayinYili}　 ·　 ISBN　{k.isbn}
          </p>
          <h3>
            Nüshalar · {k.rafta} / {k.nushalar.length} rafta
          </h3>
          {k.nushalar.map((n) => (
            <div className="satir" key={n.id}>
              <strong>{n.barkod}</strong>
              <span>{{ oduncte: 'Ödünçte', rafta: 'Rafta', kayip: 'Kayıp' }[n.durum]}</span>
            </div>
          ))}
          {k.rafta > 0 ? (
            <p>Ödünç almak için kütüphane görevlisine başvurabilirsin.</p>
          ) : kisi?.rol === 'kutuphaneci' ? null : !kisi ? (
            <Link className="dugme" to={'/giris?kitap=' + k.id}>
              Rezervasyon için giriş yap
            </Link>
          ) : ayrildi ? (
            <Link to="/hesabim">Rezervasyonlarımı gör →</Link>
          ) : (
            <button
              disabled={mesgul}
              onClick={async () => {
                if (
                  await yap(
                    () => api('/rezervasyonlar', 'POST', { kitapId: k.id }),
                    'Rezervasyon oluşturuldu.',
                  )
                )
                  ayir(true)
              }}
            >
              Rezerve et
            </button>
          )}
        </div>
      </section>
      {kisi?.rol === 'kutuphaneci' && (
        <div className="ikili">
          <KitapFormu kitap={k} />
          <NushaFormu kitap={k} />
        </div>
      )}
    </>
  )
}
