import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  api,
  Durum,
  gecikti,
  tarih,
  useOturum,
  useYukle,
  type Kitap,
  type Odunc,
  type Rez,
  type Nusha,
  type Profil,
} from './api'

export function Hesabim() {
  const { kisi, yap, mesgul } = useOturum()
  const odunc = useYukle<Odunc[]>('/oduncler/benim')
  const rez = useYukle<Rez[]>('/rezervasyonlar/benim')
  const durum: Record<string, string> = {
    hazir: 'Teslime hazır',
    bekliyor: 'Sırada',
    iptal: 'İptal edildi',
    tamamlandi: 'Teslim alındı',
  }
  return (
    <>
      <h1>Hesabım</h1>
      <p>
        {kisi?.kullaniciAdi}　·　Üye no. {kisi?.id}
      </p>
      <div className="ikili">
        <section className="panel">
          <h2>Ödünçlerim</h2>
          {!odunc.veri ? (
            <Durum hata={odunc.hata} />
          ) : !odunc.veri.length ? (
            <p>Henüz kitap ödünç almadın.</p>
          ) : (
            odunc.veri.map((o) => (
              <div key={o.id} className="satir">
                <div>
                  <strong>{o.baslik}</strong>
                  <p>
                    {o.nusha.barkod} · Alış {tarih(o.alisTarihi)}
                  </p>
                  {o.iadeTarihi ? (
                    <p>İade edildi · {tarih(o.iadeTarihi)}</p>
                  ) : (
                    <p className={gecikti(o) ? 'uyari' : ''}>
                      {gecikti(o) ? 'Gecikti · ' : ''}Son iade {tarih(o.sonIadeTarihi)}
                    </p>
                  )}
                </div>
                {!o.iadeTarihi && !o.uzatildi && (
                  <button
                    className="acik"
                    disabled={mesgul}
                    onClick={() =>
                      yap(() => api('/oduncler/' + o.id + '/uzat', 'POST'), 'Süre 7 gün uzatıldı.')
                    }
                  >
                    7 gün uzat
                  </button>
                )}
              </div>
            ))
          )}
        </section>
        <section className="panel">
          <h2>Rezervasyonlarım</h2>
          {!rez.veri ? (
            <Durum hata={rez.hata} />
          ) : !rez.veri.length ? (
            <p>Rezervasyonun yok.</p>
          ) : (
            rez.veri.map((r) => (
              <div key={r.id} className="satir">
                <div>
                  <Link to={'/kitaplar/' + r.kitapId}>{r.baslik}</Link>
                  <p>
                    {tarih(r.olusturmaZamani)} · {durum[r.durum]}
                  </p>
                </div>
                {['bekliyor', 'hazir'].includes(r.durum) && (
                  <button
                    className="acik"
                    disabled={mesgul}
                    onClick={() => {
                      if (confirm('Rezervasyon iptal edilsin mi?'))
                        yap(() => api('/rezervasyonlar/' + r.id, 'DELETE'), 'Rezervasyon iptal edildi.')
                    }}
                  >
                    İptal et
                  </button>
                )}
              </div>
            ))
          )}
        </section>
      </div>
    </>
  )
}

export function KitapFormu({ kitap: k }: { kitap?: Kitap }) {
  const { yap, mesgul } = useOturum()
  const git = useNavigate()
  const yol = k ? '/kitaplar/' + k.id : '/kitaplar'
  return (
    <section className="panel">
      <h2>{k ? 'Kitabı düzenle' : 'Kitap ekle'}</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          const form = e.currentTarget
          const veri = Object.fromEntries(new FormData(form))
          if (
            (await yap(async () => {
              const sonuc = await api<Kitap>(yol, k ? 'PUT' : 'POST', {
                ...veri,
                yayinYili: Number(veri.yayinYili),
              })
              if (!k) git('/kitaplar/' + sonuc.id)
            }, 'Kitap kaydedildi.')) &&
            !k
          )
            form.reset()
        }}
      >
        <label>
          Kitap adı
          <input name="baslik" defaultValue={k?.baslik} required maxLength={150} />
        </label>
        <label>
          Yazar
          <input name="yazar" defaultValue={k?.yazar} required maxLength={150} />
        </label>
        <label>
          ISBN
          <input
            name="isbn"
            pattern="([0-9]{13}|[0-9]{9}[0-9X])"
            title="10 veya 13 haneli ISBN"
            defaultValue={k?.isbn}
            required
          />
        </label>
        <label>
          Yayın yılı
          <input
            type="number"
            min={1}
            max={2100}
            name="yayinYili"
            defaultValue={k?.yayinYili}
            required
          />
        </label>
        <label>
          Kategori
          <input name="kategori" maxLength={50} defaultValue={k?.kategori} required />
        </label>
        {!k && (
          <label>
            İlk nüshanın barkodu
            <input name="barkod" maxLength={40} required />
          </label>
        )}
        <button disabled={mesgul}>Kaydet</button>
        {k && (
          <button
            type="button"
            className="acik uyari"
            disabled={mesgul}
            onClick={async () => {
              if (
                confirm('Kitap ve tüm nüshaları silinsin mi?') &&
                (await yap(() => api(yol, 'DELETE'), 'Kitap silindi.'))
              )
                git('/')
            }}
          >
            Kitabı sil
          </button>
        )}
      </form>
    </section>
  )
}

function TekNusha({ n }: { n: Nusha }) {
  const { yap, mesgul } = useOturum()
  const yol = '/nushalar/' + n.id
  return (
    <form
      className="satir"
      onSubmit={(e) => {
        e.preventDefault()
        const veri = Object.fromEntries(new FormData(e.currentTarget))
        yap(() => api(yol, 'PUT', veri), 'Nüsha güncellendi.')
      }}
    >
      <label>
        Barkod
        <input name="barkod" defaultValue={n.barkod} maxLength={40} required />
      </label>
      <label>
        Durum
        <select name="durum" defaultValue={n.durum}>
          {n.durum === 'oduncte' ? (
            <option value="oduncte">Ödünçte</option>
          ) : (
            <>
              <option value="rafta">Rafta</option>
              <option value="kayip">Kayıp</option>
            </>
          )}
        </select>
      </label>
      <button className="acik" disabled={mesgul}>
        Güncelle
      </button>
      <button
        className="acik uyari"
        type="button"
        disabled={mesgul}
        onClick={() => {
          if (confirm('Nüsha silinsin mi?')) yap(() => api(yol, 'DELETE'), 'Nüsha silindi.')
        }}
      >
        Sil
      </button>
    </form>
  )
}

export function NushaFormu({ kitap: k }: { kitap: Kitap }) {
  const { yap, mesgul } = useOturum()
  const [kod, setKod] = useState('')
  return (
    <section className="panel">
      <h2>Nüsha yönetimi</h2>
      {k.nushalar.map((n) => (
        <TekNusha key={n.id + n.barkod + n.durum} n={n} />
      ))}
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (
            await yap(
              () => api('/kitaplar/' + k.id + '/nushalar', 'POST', { barkod: kod }),
              'Nüsha eklendi.',
            )
          )
            setKod('')
        }}
      >
        <label>
          Yeni barkod
          <input required maxLength={40} value={kod} onChange={(e) => setKod(e.target.value)} />
        </label>
        <button disabled={mesgul}>Nüsha ekle</button>
      </form>
    </section>
  )
}

type Envanter = {
  kitapSayisi: number
  nushaSayisi: number
  rafta: number
  oduncte: number
  kayip: number
}

function EnvanterOzeti() {
  const { veri, hata } = useYukle<Envanter>('/envanter')
  if (!veri) return <p role="status">{hata || 'Kitaplar sayılıyor…'}</p>
  return (
    <dl className="envanter" aria-label="Koleksiyon özeti" aria-live="polite">
      <div>
        <dt>Farklı kitap</dt>
        <dd>{veri.kitapSayisi}</dd>
      </div>
      <div>
        <dt>Toplam nüsha</dt>
        <dd>{veri.nushaSayisi}</dd>
      </div>
      <div>
        <dt>Rafta</dt>
        <dd>{veri.rafta}</dd>
      </div>
      <div>
        <dt>Ödünçte</dt>
        <dd>{veri.oduncte}</dd>
      </div>
      <div>
        <dt>Kayıp</dt>
        <dd>{veri.kayip}</dd>
      </div>
    </dl>
  )
}

export function Yonetim() {
  const { yap, mesgul } = useOturum()
  const [kod, setKod] = useState('')
  const [uye, setUye] = useState('')
  const [gec, setGec] = useState(false)
  const { veri, hata } = useYukle<Odunc[]>('/oduncler?gecikmis=' + gec)
  const uyeler = useYukle<Profil[]>('/uyeler')
  return (
    <>
      <h1>Kütüphaneci paneli</h1>
      <p>
        Bir kitabı veya nüshayı düzenlemek için <Link to="/">katalogdan kitabı seç.</Link>
      </p>
      <EnvanterOzeti />
      <div className="ikili">
        <div>
          <section className="panel">
            <h2>Ödünç ver</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                if (
                  await yap(async () => {
                    const n = await api<Nusha>('/nushalar?barkod=' + encodeURIComponent(kod.trim()))
                    await api('/oduncler', 'POST', { nushaId: n.id, kullaniciId: Number(uye) })
                  }, 'Kitap 14 günlüğüne ödünç verildi.')
                )
                  setKod('')
              }}
            >
              <label>
                Üye numarası
                <select required value={uye} onChange={(e) => setUye(e.target.value)}>
                  <option value="">Üye seç</option>
                  {uyeler.veri?.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.id} · {u.kullaniciAdi}
                    </option>
                  ))}
                </select>
              </label>
              {uyeler.hata && <p role="alert">{uyeler.hata}</p>}
              <label>
                Nüsha barkodu
                <input
                  required
                  maxLength={40}
                  value={kod}
                  onChange={(e) => setKod(e.target.value)}
                  placeholder="Ör. K003-1"
                />
              </label>
              <button disabled={mesgul}>Ödünç ver</button>
            </form>
          </section>
          <KitapFormu />
        </div>
        <section className="panel">
          <h2>Aktif ödünçler</h2>
          <label className="tik">
            <input type="checkbox" checked={gec} onChange={(e) => setGec(e.target.checked)} />
            Yalnız gecikenler
          </label>
          {!veri ? (
            <Durum hata={hata} />
          ) : !veri.length ? (
            <p>Bu listede ödünç yok.</p>
          ) : (
            veri.map((o) => (
              <form
                className="satir"
                key={o.id}
                onSubmit={(e) => {
                  e.preventDefault()
                  if (confirm(o.nusha.barkod + ' barkodlu nüsha teslim alındı mı?'))
                    yap(() => api('/oduncler/' + o.id + '/iade', 'POST'), 'İade kaydedildi.')
                }}
              >
                <div>
                  <strong>{o.baslik}</strong>
                  <p>
                    {o.nusha.barkod} · {o.kullanici.kullaniciAdi} (#{o.kullanici.id})
                  </p>
                  <p className={gecikti(o) ? 'uyari' : ''}>
                    {gecikti(o) ? 'Gecikti · ' : ''}Son iade {tarih(o.sonIadeTarihi)}
                  </p>
                </div>
                <button className="acik" disabled={mesgul}>
                  İade al
                </button>
              </form>
            ))
          )}
        </section>
      </div>
    </>
  )
}
