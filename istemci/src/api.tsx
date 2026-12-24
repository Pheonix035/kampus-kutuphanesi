import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type Profil = { id: number; kullaniciAdi: string; rol: 'uye' | 'kutuphaneci' }
export type Nusha = { id: number; barkod: string; durum: 'rafta' | 'oduncte' | 'kayip' }
export type Kitap = {
  id: number
  baslik: string
  yazar: string
  isbn: string
  yayinYili: number
  kategori: string
  nushalar: Nusha[]
  rafta: number
}
export type Liste = { kitaplar: Kitap[]; toplam: number; kategoriler: string[] }
export type Odunc = {
  id: number
  baslik: string
  durum: string
  alisTarihi: string
  sonIadeTarihi: string
  iadeTarihi: string | null
  uzatildi: boolean
  nusha: Nusha
  kullanici: Profil
}
export type Rez = { id: number; kitapId: number; baslik: string; durum: string; olusturmaZamani: string }

export async function api<T>(
  yol: string,
  method = 'GET',
  veri?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const headers = new Headers()
  const token = sessionStorage.getItem('token')
  if (token && !yol.startsWith('/auth/token')) headers.set('Authorization', 'Bearer ' + token)
  const form = veri instanceof URLSearchParams
  if (veri && !form) headers.set('Content-Type', 'application/json')
  const res = await fetch('/api' + yol, {
    method,
    headers,
    signal,
    body: form ? veri : JSON.stringify(veri),
  })
  if (res.status === 204) return undefined as T
  const json = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && token && yol != '/auth/token')
      window.dispatchEvent(new Event('oturum-bitti'))
    throw Error((json?.detail || 'Sunucuya ulaşılamadı.') + ' (' + res.status + ')')
  }
  return json
}

type Oturum = {
  kisi: Profil | null
  kontrol: boolean
  surum: number
  gir: (ad: string, sifre: string) => Promise<void>
  cik: () => void
  yap: (is: () => Promise<unknown>, mesaj: string) => Promise<boolean>
  mesgul: boolean
}
const Baglam = createContext<Oturum | null>(null)
export const useOturum = () => useContext(Baglam)!

export function Saglayici({ children }: { children: ReactNode }) {
  const [kisi, setKisi] = useState<Profil | null>(null)
  const [kontrol, setKontrol] = useState(!!sessionStorage.getItem('token'))
  const [mesgul, setMesgul] = useState(false)
  const [surum, yenile] = useState(0)
  const [not, bildir] = useState({ metin: '', hata: false })
  function cik() {
    sessionStorage.removeItem('token')
    setKisi(null)
    yenile((n) => n + 1)
  }
  useEffect(() => {
    const bitir = () => {
      cik()
      bildir({ metin: 'Oturumunuz sona erdi.', hata: true })
    }
    window.addEventListener('oturum-bitti', bitir)
    if (sessionStorage.getItem('token'))
      api<Profil>('/auth/ben')
        .then(setKisi)
        .catch(() => cik())
        .finally(() => setKontrol(false))
    return () => window.removeEventListener('oturum-bitti', bitir)
  }, [])
  useEffect(() => {
    if (!not.metin) return
    const t = setTimeout(() => bildir({ metin: '', hata: false }), 5000)
    return () => clearTimeout(t)
  }, [not])
  useEffect(() => {
    if (kisi?.rol !== 'uye') return
    const ws = new WebSocket(
      (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/bildirimler',
    )
    ws.onopen = () => ws.send(sessionStorage.getItem('token') || '')
    ws.onmessage = (e) => {
      const veri = JSON.parse(e.data)
      if (veri.tur === 'hazir') {
        bildir({ metin: veri.baslik + ' hazır. Kütüphaneden teslim alabilirsiniz.', hata: false })
        yenile((n) => n + 1)
      }
    }
    return () => ws.close()
  }, [kisi])
  async function gir(ad: string, sifre: string) {
    const yanit = await api<{ access_token: string }>(
      '/auth/token',
      'POST',
      new URLSearchParams({ username: ad, password: sifre }),
    )
    sessionStorage.setItem('token', yanit.access_token)
    setKisi(await api<Profil>('/auth/ben'))
  }
  async function yap(is: () => Promise<unknown>, mesaj: string) {
    if (mesgul) return false
    setMesgul(true)
    try {
      await is()
      bildir({ metin: mesaj, hata: false })
      yenile((n) => n + 1)
      return true
    } catch (e) {
      bildir({ metin: e instanceof Error ? e.message : 'İşlem başarısız.', hata: true })
      return false
    } finally {
      setMesgul(false)
    }
  }
  return (
    <Baglam.Provider value={{ kisi, kontrol, surum, gir, cik, yap, mesgul }}>
      {children}
      {not.metin && (
        <button
          role="alert"
          className={'toast ' + (not.hata ? 'bad' : '')}
          onClick={() => bildir({ metin: '', hata: false })}
        >
          {not.metin}　×
        </button>
      )}
    </Baglam.Provider>
  )
}

export function useYukle<T>(yol: string) {
  const { surum } = useOturum()
  const [sonuc, ata] = useState<{ yol: string; veri?: T; hata?: string }>({ yol: '' })
  useEffect(() => {
    if (!yol) return
    const iptal = new AbortController()
    api<T>(yol, 'GET', undefined, iptal.signal)
      .then((veri) => ata({ yol, veri }))
      .catch((e) => {
        if (!iptal.signal.aborted) ata({ yol, hata: e.message })
      })
    return () => iptal.abort()
  }, [yol, surum])
  return sonuc.yol === yol ? sonuc : { veri: undefined, hata: undefined }
}

export const tarih = (t: string) =>
  new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })
export const gecikti = (o: Odunc) => o.durum === 'aktif' && Date.parse(o.sonIadeTarihi) < Date.now()

export function Durum({ hata }: { hata?: string }) {
  return (
    <div className="bos" role="status">
      {hata || 'Yükleniyor…'}
    </div>
  )
}
