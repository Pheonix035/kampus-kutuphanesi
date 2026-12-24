const yollar = {
  ara: 'M17 17l5 5 M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0',
  kare: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  liste: 'M3 5h2M9 5h12M3 12h2M9 12h12M3 19h2M9 19h12',
  ok: 'M6 9l6 6 6-6',
  geri: 'M20 12H4m7-7-7 7 7 7',
  insan: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a6 5 0 0 1 6-5h4a6 5 0 0 1 6 5v2',
  kitap: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  sirala: 'M6 3v18m-4-4 4 4 4-4 M18 21V3m-4 4 4-4 4 4',
  filtre:
    'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  cik: 'M9 3H3v18h6M11 12h11m-5-5 5 5-5 5',
  raf: 'M4 4v16M8 4v16M12 4v16M16 5l5 15',
}
export function Simge({ ad, size = 18 }: { ad: keyof typeof yollar; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={yollar[ad]} />
    </svg>
  )
}
