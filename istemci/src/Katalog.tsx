import { useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { Durum, useOturum, useYukle, type Kitap, type Liste, type Rez, api } from './api'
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

function useRezervasyonlar() {
  const { kisi } = useOturum()
  const { veri } = useYukle<Rez[]>(kisi?.rol === 'uye' ? '/rezervasyonlar/benim' : '')
  return veri?.filter((r) => r.durum === 'bekliyor' || r.durum === 'hazir')
}

function Rezervasyon({ k, kayit, detay = false }: { k: Kitap; kayit?: Rez; detay?: boolean }) {
  const { kisi, kontrol, yap, mesgul } = useOturum()
  if (kontrol || kisi?.rol === 'kutuphaneci') return null
  if (kayit)
    return (
      <Link className="rez-link" to="/hesabim">
        {kayit.durum === 'hazir' ? 'Teslime hazır' : 'Sıradasın'} · Hesabım →
      </Link>
    )
  if (k.rafta > 0)
    return detay ? (
      <div>
        <button disabled>Rezerve et</button>
        <p>Rafta nüsha olduğu için rezervasyon kapalı. Kitabı görevliden ödünç alabilirsin.</p>
      </div>
    ) : null
  if (!kisi)
    return (
      <Link className="dugme" to={'/giris?kitap=' + k.id}>
        Rezervasyon için giriş yap
      </Link>
    )
  return (
    <button
      disabled={mesgul}
      onClick={() =>
        yap(
          () => api('/rezervasyonlar', 'POST', { kitapId: k.id }),
          k.baslik + ' için rezervasyon oluşturuldu.',
        )
      }
    >
      Rezerve et
    </button>
  )
}

export function Katalog() {
  const { kisi } = useOturum()
  const kayitlar = useRezervasyonlar()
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
        {kisi?.rol === 'uye' && (
          <p className="rez-bilgi">
            Raftaki kitapları görevliden ödünç alabilirsin. Rafta nüsha kalmadığında “Rezerve et” ile
            sıraya girebilirsin.
          </p>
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
              <article key={k.id} className="kart" aria-label={k.baslik}>
                <div className="sergi">
                  <Kapak kitap={k} />
                </div>
                <div className="bilgi">
                  <h3>
                    <Link to={'/kitaplar/' + k.id} state={{ geri: '/?' + p.toString() }}>
                      {k.baslik}
                    </Link>
                  </h3>
                  <p>{k.yazar}</p>
                  <Etiket k={k} />
                  <Rezervasyon k={k} kayit={kayitlar?.find((r) => r.kitapId === k.id)} />
                </div>
              </article>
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
  const { kisi } = useOturum()
  const kayitlar = useRezervasyonlar()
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
          <Rezervasyon k={k} detay kayit={kayitlar?.find((r) => r.kitapId === k.id)} />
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
