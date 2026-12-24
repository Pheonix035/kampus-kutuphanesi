import type { Kitap } from './api'

// Tekrarlanabilir düzensiz çizgilerle, her ölçekte aynı kıyı silüeti.
function dalga(i: number) {
  return Math.sin(i * 183.78) * 0.5 + 0.5
}

export function Manzara() {
  return (
    <svg
      className="manzara"
      viewBox="0 0 780 260"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="gok" x2=".15" y2="1">
          <stop stopColor="#43827d" />
          <stop offset=".44" stopColor="#a2bfa3" />
          <stop offset=".72" stopColor="#ffe5a6" />
        </linearGradient>
        <linearGradient id="sis">
          <stop stopColor="#103e38" />
          <stop offset=".21" stopColor="#103e38" stopOpacity=".95" />
          <stop offset=".67" stopColor="#103e38" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="deniz" x2="0" y2="1">
          <stop stopColor="#99bba6" />
          <stop offset=".96" stopColor="#316e6b" />
        </linearGradient>
        <filter id="kum">
          <feTurbulence baseFrequency=".55" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <g id="cam">
          <path d="M0 0L-4 19 -2 18 -8 30 -4 29 -12 43 -7 41 -15 56 -8 54 -18 72 -2 68 -2 82 2 82 2 69 18 73 10 55 15 57 7 41 12 44 5 29 9 32 3 17 5 20Z" />
          {Array.from({ length: 39 }, (_, i) => (
            <path
              key={i}
              d={
                'M0 ' +
                (i * 1.55 + 3) +
                'l' +
                (i % 2 ? 1 : -1) * (i * 0.38 + dalga(i) * 4) +
                ' ' +
                (6 + dalga(i) * 6) +
                ' -1 -5Z'
              }
            />
          ))}
        </g>
      </defs>
      <path fill="url(#gok)" d="M0 0h780v260H0z" />
      <circle cx="514" cy="106" r="66" fill="#ffe8a8" />
      <g fill="#ffedbd" opacity=".6">
        <path d="M300 82q37-2 56-10t47 0q64-4 98 7l-84-1 20 4Zm242-31q65-7 89-4t68 6l-78-1 32 4Z" />
        <path d="M391 102l100-4-15 4 56 3zM526 124q72-9 101-6l-27 4 49 2Z" />
      </g>
      {['#82a897', '#588f83', '#316f68', '#165551'].map((fill, j) => {
        const line = Array.from({ length: 157 }, (_, i) => {
          const x = i * 5
          const y =
            174 -
            (Math.max(0, 495 - x - 34 * j) * 0.23 + Math.max(0, x - 548) * 0.32) *
              (1 + 0.2 * Math.sin(i / 5 + j * 2) + 0.08 * Math.cos(i / 1.7)) +
            j * 14 +
            dalga(i + j) * 4
          return x + ',' + y
        }).join(' ')
        return <polygon key={j} points={line + ' 780,260 0,260'} fill={fill} />
      })}
      <path d="M0 175h780v85H0z" fill="url(#deniz)" />
      {Array.from({ length: 120 }, (_, i) => (
        <rect
          key={i}
          x={i % 3 ? 250 + dalga(i) * 445 : 492 + Math.cos(i) * i * 0.42}
          y={176 + dalga(i * 5) * 84}
          width={dalga(i * 3) * 37 + 4}
          height={1 + (i % 2)}
          fill={i % 3 ? '#c2d7bb' : '#ffe2a5'}
          opacity={i % 3 ? 0.35 : 0.85}
        />
      ))}
      <g fill="none" stroke="#113f3d" strokeWidth="2.1" strokeLinecap="round">
        <path d="M407 58q9-2 14 6 1-9 12-12M377 90q6-1 10 4 1-6 7-8M448 40q6-1 9 4 1-6 8-7M551 86q6-1 9 4 1-6 8-7" />
      </g>
      <g transform="translate(629 45)">
        <path d="M-14 113l6-81H9l7 81Z" fill="#fff1c8" />
        <path d="M3 32h6l7 81H5Z" fill="#b3bba3" />
        <path d="M-10 48h21l2 19h-25Z" fill="#bc5540" />
        <path d="M-6 13H6v15H-6z" fill="#ffe594" stroke="#183f3e" strokeWidth="2" />
        <path d="M-10 14L0 6l10 8ZM-12 28h25l-4 6H-8ZM-2 80h4v8h-4zm0-42h3v5h-3z" fill="#163c39" />
        <path d="M0 1v8M-11 29v-7h22v7M0 14v13" stroke="#193d3a" fill="none" strokeWidth="1.6" />
        <path d="M-49 112V94h39v18" fill="#efdab1" />
        <path d="M-55 95l10-12h34l-1 12" fill="#a44331" />
        <path d="M-34 111V99h7v12m-15-12h4v6h-4" fill="#163c39" />
      </g>
      <path fill="#174a45" d="M511 199l40-11 14-19 34-18 37 1 42-15 102 12v63Z" />
      <path
        fill="#0c3635"
        d="M0 70L278 147l42 31 63 8 40 34 48 13 37 27H0ZM780 128l-88 12-36 21-42 3-28 27-30 6-17 13 45 7-54 23-25 20h275Z"
      />
      {Array.from({ length: 74 }, (_, i) => {
        const x = i < 42 ? i * 10 : 685 + (i - 42) * 4
        const h = (i < 42 ? 1.5 - i / 34 : 1 + (x - 685) / 100) * (0.3 + dalga(i * 4))
        return (
          <use
            key={i}
            href="#cam"
            transform={
              'translate(' +
              x +
              ',' +
              ((i < 42 ? 86 + x * 0.36 : 177 - (x - 685) * 0.26) - h * 72) +
              ') scale(' +
              h +
              ')'
            }
            fill="#0c3635"
          />
        )
      })}
      <path fill="#092e2d" d="M779 170l-100 25-92 49-60 18h253Z" />
      <path filter="url(#kum)" opacity=".21" d="M0 0h780v260H0z" style={{ mixBlendMode: 'overlay' }} />
      <path fill="url(#sis)" d="M0 0h780v260H0z" />
    </svg>
  )
}

const renkler = [
  ['#f4e3bc', '#331c1d', '#af3829'],
  ['#c83524', '#191918', '#ffe9c9'],
  ['#e59148', '#2e2030', '#fbdf9c'],
  ['#1a3040', '#f4e8ce', '#b94132'],
  ['#b9dfe6', '#163654', '#f9ce5b'],
  ['#204740', '#f4dab4', '#e8af64'],
  ['#f8f2df', '#ae251f', '#242729'],
  ['#e8ba53', '#211a19', '#994123'],
  ['#423b69', '#eee4cc', '#e68f6c'],
  ['#184d74', '#f6dfb8', '#71a4b3'],
]
export function Kapak({ kitap: k }: { kitap: Kitap }) {
  const no = k.isbn.startsWith('978000') ? Number(k.isbn.slice(6)) - 1 : k.id + 30
  const [zemin, yazi, vurgu] = renkler[Math.abs(no % 10)] || renkler[0]
  const baslik = k.baslik.toLocaleUpperCase('tr-TR')
  const boy = baslik.length > 22 ? 13 : baslik.length > 12 ? 16 : baslik.length > 6 ? 19 : 28
  return (
    <div className="kapak" aria-hidden="true" style={{ background: zemin, color: yazi }}>
      <svg viewBox="0 0 160 240" fill={yazi}>
        {no === 0 ? (
          <g>
            <circle cx="80" cy="145" r="62" fill={vurgu} />
            <path d="M36 240q-7-32 18-47l5-22q-35-19-9-62 41-45 66-6l3 22-4 6 9 16-8 3-2 16q-2 9-21 6l4 19 28 49Z" />
            <path fill={zemin} d="M108 112q9 11 5 21l8 13-9 2-3 16q-12 4-27-7l5 25-21-11q29-24 42-59Z" />
            <path d="M26 240l7-34 31-38 22 25 12-18 35 30 10 35Z" />
            <path fill="none" stroke={zemin} strokeWidth="1" d="M55 182l21 44m20-39-8 38m-39-36 15 33" />
          </g>
        ) : no === 1 ? (
          <g>
            {Array.from({ length: 18 }, (_, i) => (
              <path
                key={i}
                d={'M80 144l-7 -125h14Z'}
                transform={'rotate(' + i * 20 + ' 80 144)'}
                opacity=".18"
              />
            ))}
            <path d="M0 149Q80 49 160 149Q80 238 0 149Z" />
            <path d="M10 149Q80 72 150 149Q80 213 10 149Z" fill={vurgu} />
            <circle cx="80" cy="146" r="33" />
            <circle fill={zemin} cx="80" cy="146" r="21" />
            <circle cx="80" cy="146" r="11" />
            <circle fill={vurgu} cx="87" cy="138" r="5" />
          </g>
        ) : no === 2 ? (
          <g>
            <circle cx="97" cy="119" r="41" fill={vurgu} />
            <path fill="#ba4929" d="M0 167Q120 148 160 107v133H0Z" />
            <path fill="#85312a" d="M0 138Q53 183 160 181v59H0Z" />
            <path d="M0 220q126-32 160-67v87H0Z" />
            <path d="M93 192l4-23 4-1 5 21-5-3-1 7-3 1-1-6Z" />
            <circle cx="99" cy="167" r="2.4" />
          </g>
        ) : no === 3 ? (
          <g>
            <rect x="8" y="8" width="144" height="224" stroke={yazi} fill="none" />
            <circle cx="80" cy="148" r="53" fill={vurgu} />
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <path
                key={i}
                fill={zemin}
                transform={'translate(' + i * 22 + ' ' + (164 + Math.sin(i * 2) * 21) + ')'}
                d="M0 56V0l11-16 11 16v56Z"
              />
            ))}
            <path d="M75 200l2-30 7-1 4 31-4 1v15h-2l-2-15-1 15h-2v-15Z" />
            <circle cx="80" cy="166" r="4" />
          </g>
        ) : no === 4 ? (
          <g>
            {Array.from({ length: 25 }, (_, i) => (
              <path
                key={i}
                fill="#fff6d3"
                transform={'translate(' + dalga(i) * 160 + ' ' + (80 + dalga(i + 4) * 128) + ')'}
                d="M0-4l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"
              />
            ))}
            <circle cx="77" cy="245" r="72" fill="#77999c" stroke={yazi} />
            <path fill="#49887d" d="M55 162l10-33h11l12 33-12-4v16h-4l-2-15-3 15h-4l2-16Z" />
            <circle cx="70" cy="120" r="10" fill="#ffe4bb" />
            <path d="M60 126l-4-14 5 2 1-9 6 5 7-7 1 8 7-3-3 11-8-3Z" fill={vurgu} />
            <path stroke="#d36737" strokeWidth="4" fill="none" d="M61 130q18 3 33-7t30 4" />
          </g>
        ) : no === 7 ? (
          <g transform="translate(80 156)">
            <ellipse rx="25" ry="42" />
            <circle cy="-43" r="12" />
            <path stroke={zemin} fill="none" d="M0-35v77M-25-16h50" />
            {[-1, 1].map((x) => (
              <path
                key={x}
                transform={'scale(' + x + ' 1)'}
                stroke={yazi}
                fill="none"
                strokeWidth="3"
                d="M7-48l20-20M15-15l18-17 15-4m-30 33 25-6 12 9M17 15l19 16 12 25"
              />
            ))}
          </g>
        ) : (
          <g>
            {Array.from({ length: 22 }, (_, i) => (
              <ellipse
                key={i}
                cx="80"
                cy="158"
                rx={20 + i * 1.7}
                ry="49"
                stroke={i % 2 ? yazi : vurgu}
                fill="none"
                transform={'rotate(' + i * 11 + ' 80 158)'}
              />
            ))}
            <circle cx="80" cy="158" r="12" fill={vurgu} />
          </g>
        )}
      </svg>
      <div className="yazar" style={{ fontSize: (k.yazar.length > 20 ? 5.2 : 6.2) + 'cqw' }}>
        {k.yazar}
      </div>
      <div
        className="ad"
        style={{
          fontSize: (no === 1 ? 36 : boy * 0.62) + 'cqw',
          fontFamily: no === 1 ? 'Impact, sans-serif' : 'Georgia, serif',
        }}
      >
        {baslik}
      </div>
      <div className="damga" style={{ color: [0, 2, 3].includes(no) ? zemin : yazi }}>
        ◆
      </div>
    </div>
  )
}
