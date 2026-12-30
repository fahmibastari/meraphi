'use client'
import { useRef, useState } from 'react'

function saveSvg(name, xml) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }))
  link.href = url
  link.download = name + '.svg'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

const stops = [
  [
    49,
    78,
    0,
    'Ferry pier',
    'Dermaga',
    'The yellow ferry leaves every hour from 08.00 to 16.00.',
    'Kapal kuning berangkat tiap jam mulai pukul 08.00 sampai 16.00.',
  ],
  [
    13,
    46,
    25,
    'West light',
    'Mercusuar',
    'Count the sails from the old keeper’s balcony.',
    'Hitung layar perahu dari balkon penjaga menara.',
  ],
  [
    46,
    28,
    45,
    'Twin falls',
    'Air terjun',
    'Walk under the spray and cool off on the bamboo bridge.',
    'Nikmati percikan air yang sejuk dari jembatan bambu.',
  ],
  [
    78,
    39,
    35,
    'Canopy walk',
    'Rumah pohon',
    'Follow the rope bridge to spot hornbills above the trees.',
    'Lewati jembatan tali untuk melihat rangkong di atas pohon.',
  ],
]
const paths = {
  '01': 'M49 78 Q32 79 24 63 L13 46',
  '02': 'M49 78 Q18 63 42 46 L46 28',
  '03': 'M49 78 Q78 70 78 39',
  12: 'M13 46 Q32 52 46 28',
  13: 'M13 46 Q43 42 59 52 T78 39',
  23: 'M46 28 Q67 21 78 39',
}
export function Island({ live, id }) {
  const n = +id
  const [picked, setPicked] = useState([])
  const [focus, setFocus] = useState(1)
  const target = stops[focus],
    route = [0, ...picked]
  const minutes = picked.reduce((sum, k) => sum + stops[k][2], 0)
  const name = (i) => stops[i][3 + n]
  const Heading = live ? 'h1' : 'strong',
    Pin = live ? 'button' : 'span'
  function ticket() {
    const entries = route
      .map(
        (k, i) =>
          '<text x="40" y="' + (200 + 56 * i) + '">' + (i ? '0' + i : '⚑') + '   ' + name(k) + '</text>',
      )
      .join('')
    saveSvg(
      'Pulau-Pipit',
      '<svg xmlns="http://www.w3.org/2000/svg" width="460" height="540" viewBox="0 0 460 540"><rect width="460" height="540" fill="#fff1c7"/><g fill="#103f37" font-family="monospace" font-size="23"><text x="40" y="55">PIPIT   /   ' +
        minutes +
        ' MIN</text><text font-family="Georgia" font-size="54" font-weight="bold" x="40" y="122">Pulau Pipit</text><path d="M40 144H420 M40 411H420" stroke="#103f37" stroke-dasharray="6 5"/>' +
        entries +
        '<text x="40" y="458">' +
        (id ? 'TIKET KENANGAN' : 'SOUVENIR TICKET') +
        '</text><text x="40" y="498" font-size="16">DEMO    /    MERAPHI</text></g></svg>',
    )
  }
  return (
    <div className="pp-atlas">
      <div className="pp-chart">
        <img
          alt={
            live
              ? id
                ? 'Pulau tropis dengan empat tujuan wisata'
                : 'Tropical island with four attractions'
              : ''
          }
          loading={live ? 'eager' : 'lazy'}
          src="/images/concepts/pipit.webp"
          width="1536"
          height="1024"
        />
        <svg className="pp-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {picked.map((p, i) => (
            <path
              key={p}
              d={paths[[route[i], p].sort().join('')]}
              fill="none"
              stroke="#712615"
              strokeWidth="0.66"
              strokeDasharray="1.3 0.7"
            />
          ))}
        </svg>
        {stops.map(([x, y], i) => (
          <Pin
            key={i}
            style={{ left: x + '%', top: y + '%' }}
            className="pp-pin"
            aria-label={name(i)}
            aria-pressed={live ? focus === i : undefined}
            data-here={focus === i}
            data-in={route.includes(i)}
            onClick={live ? () => setFocus(i) : undefined}
          >
            {i ? '0' + i : '⚑'}
          </Pin>
        ))}
        <span className="pp-guide">{id ? 'Pilih titik di peta' : 'Pick a stop on the map'} ↗</span>
      </div>
      <div className="pp-ticket">
        <div className="pp-top">
          <span>✳ {id ? 'Taman wisata' : 'Island park'}</span>
          <span>№ 0047</span>
        </div>
        <Heading>
          Pulau <br />
          Pipit<span>✹</span>
        </Heading>
        <div className="pp-info" aria-live="polite">
          <div className="pp-line">
            <b>
              {focus ? '0' + focus : '⚑'} / {name(focus)}
            </b>
            <span>{focus ? target[2] + ' min' : '08–16'}</span>
          </div>
          <p>{target[5 + n]}</p>
          {live ? (
            <button
              className="pp-add"
              onClick={() => {
                if (!focus) {
                  setFocus(1)
                  return
                }
                setPicked(picked.includes(focus) ? picked.filter((i) => i !== focus) : [...picked, focus])
              }}
            >
              {!focus
                ? id
                  ? 'Pilih tujuan →'
                  : 'Pick a stop →'
                : picked.includes(focus)
                  ? id
                    ? '− Hapus dari rute'
                    : '− Remove stop'
                  : id
                    ? '+ Tambah ke rute'
                    : '+ Add to route'}
            </button>
          ) : (
            <span className="pp-add">{id ? '+ Tambah ke rute' : '+ Add to route'}</span>
          )}
        </div>
        <div className="pp-stub">
          <div className="pp-top">
            <span>{id ? 'Rute saya' : 'My route'}</span>
            <output>{minutes} min</output>
          </div>
          <div className="pp-stamps">
            {[0, 1, 2].map((i) => (
              <span key={i} data-set={!!picked[i]}>
                {picked[i] ? '0' + picked[i] : '·'}
              </span>
            ))}
            {live && picked.length > 0 ? (
              <button onClick={ticket}>{id ? 'Tiket' : 'Ticket'} ↓</button>
            ) : (
              <i />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

const roll = [
  ['After the last wave', 'Selepas ombak'],
  ['Southbound', 'Ke selatan'],
  ['The break', 'Ombak pecah'],
  ['Two boards', 'Dua papan'],
  ['Last light', 'Sisa cahaya'],
  ['Paddle out', 'Mendayung'],
]
export function LightTable({ live, id }) {
  const [frame, select] = useState(null),
    [marks, mark] = useState([]),
    [negative, invert] = useState(false),
    [big, zoom] = useState(false),
    [size, resize] = useState(0),
    [receipt, show] = useState(false)
  const Heading = live ? 'h1' : 'strong',
    Tile = live ? 'button' : 'span'
  const total = (marks.length * (size ? 18000 : 6000)).toString().replace(/(\d)(?=(\d{3})+$)/g, '$1.')
  const left = useRef(null)
  function move(i) {
    select(i)
    invert(false)
    zoom(false)
    show(false)
    left.current?.scrollIntoView({ block: 'nearest' })
    if (frame === null || i === null)
      requestAnimationFrame(() => {
        const panel = left.current?.parentElement
        const next =
          i === null ? panel?.querySelectorAll('.kr-cell')[frame] : panel?.querySelector('.kr-enlarge')
        next?.focus({ preventScroll: true })
      })
  }
  const label = (i) => roll[i][+id]
  function photo(i) {
    return (
      <img
        loading={live ? 'eager' : 'lazy'}
        src={'/images/concepts/kamar' + i + '.webp'}
        width="506"
        height="506"
        alt={live ? label(i) : ''}
      />
    )
  }
  return (
    <div
      className="kr-lab"
      onKeyDown={(event) => {
        if (frame === null || event.altKey || event.metaKey || event.ctrlKey) return
        if (event.key === 'Escape') move(null)
        if (event.key === 'ArrowLeft') move((frame + 5) % 6)
        if (event.key === 'ArrowRight') move((frame + 1) % 6)
      }}
    >
      <div className="kr-head" ref={left}>
        <Heading>
          KAMAR<em>36</em>
        </Heading>
        <span>
          KRUI / 35 MM
          <br />
          ROLL 01 · 400 ISO
        </span>
        {live ? (
          <button
            className="kr-order"
            onClick={() => {
              select(null)
              show(!receipt)
            }}
          >
            {receipt ? (id ? 'Kembali' : 'Back') : (id ? 'Cetak' : 'Print') + ' [' + marks.length + ']'} ↗
          </button>
        ) : (
          <span className="kr-order">{id ? 'Cetak' : 'Print'} [0] ↗</span>
        )}
      </div>
      {receipt ? (
        <div className="kr-bill">
          <div>
            <b>{id ? 'Daftar cetak' : 'Print list'}</b>
            <p>
              {marks.length
                ? marks.map((i) => '0' + (i + 1) + 'A').join(' / ')
                : id
                  ? 'Buka bingkai dan tandai dulu foto yang ingin dicetak.'
                  : 'Open a frame and mark your photos for print.'}
            </p>
            {marks.length > 0 && (
              <>
                <div>
                  {['4R', '8R'].map((v, i) => (
                    <button key={v} aria-pressed={i === size} onClick={() => resize(i)}>
                      {v}
                    </button>
                  ))}
                </div>
                <output>
                  {marks.length} × {size ? 'Rp18.000' : 'Rp6.000'} = Rp{total}
                </output>
                <button
                  onClick={() => {
                    mark([])
                    show(false)
                  }}
                >
                  {id ? 'Kosongkan' : 'Clear prints'}
                </button>
              </>
            )}
            <button onClick={() => show(false)}>{id ? 'Lihat rol' : 'View roll'} ↗</button>
          </div>
        </div>
      ) : frame === null ? (
        <div className="kr-contact">
          {roll.map((r, i) => (
            <Tile
              className="kr-cell"
              key={i}
              onClick={live ? () => move(i) : undefined}
              data-print={marks.includes(i)}
            >
              {photo(i)}
              <span>
                ▶ 0{i + 1}A <i>{marks.includes(i) ? '✓' : '+'}</i>
              </span>
            </Tile>
          ))}
        </div>
      ) : (
        <div className="kr-develop">
          <button
            className="kr-enlarge"
            aria-label={id ? 'Perbesar foto' : 'Enlarge photo'}
            aria-pressed={big}
            data-negative={negative}
            onClick={() => zoom(!big)}
          >
            {photo(frame)}
          </button>
          <div>
            <button className="kr-back" onClick={() => move(null)}>
              ← {id ? 'Semua bingkai' : 'All frames'}
            </button>
            <p>
              0{frame + 1}A &nbsp; / &nbsp; {label(frame)}
            </p>
            <div className="kr-tools">
              <button onClick={() => move((frame + 5) % 6)} aria-label={id ? 'Sebelumnya' : 'Previous'}>
                ←
              </button>
              <button onClick={() => move((frame + 1) % 6)} aria-label={id ? 'Berikutnya' : 'Next'}>
                →
              </button>
              <button aria-pressed={negative} onClick={() => invert(!negative)}>
                {id ? 'Negatif' : 'Negative'}
              </button>
            </div>
            <button
              className="kr-mark"
              aria-pressed={marks.includes(frame)}
              onClick={() =>
                mark(marks.includes(frame) ? marks.filter((i) => i !== frame) : [...marks, frame])
              }
            >
              {marks.includes(frame)
                ? id
                  ? '✓ Ditandai'
                  : '✓ Marked'
                : id
                  ? '+ Tandai untuk dicetak'
                  : '+ Mark for print'}
            </button>
          </div>
        </div>
      )}
      <div className="kr-tail">
        <span>▐▏▌▌▏▐ &nbsp; K36</span>
        <span>{id ? 'Lab foto analog' : 'Analog film lab'} · Lampung</span>
      </div>
    </div>
  )
}

// Original five-column alphabet. Each integer represents one horizontal scanline.
const glyphs = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [15, 16, 16, 16, 16, 16, 15],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 14],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [31, 4, 4, 4, 4, 4, 31],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 25, 21, 19, 19, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14],
  1: [4, 12, 4, 4, 4, 4, 14],
  2: [14, 17, 1, 6, 8, 16, 31],
  3: [30, 1, 1, 14, 1, 1, 30],
  4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 16, 30, 1, 1, 30],
  6: [14, 16, 16, 30, 17, 17, 14],
  7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 1, 14],
  '!': [4, 4, 4, 4, 4, 0, 4],
  '.': [0, 0, 0, 0, 0, 0, 4],
  '-': [0, 0, 0, 31, 0, 0, 0],
}
function dotPath(letter, style) {
  let d = ''
  glyphs[letter]?.forEach((bits, y) => {
    for (let x = 0; x < 5; x++)
      if (bits & (16 >> x)) {
        d +=
          'M' +
          (x * 10 + 5) +
          ' ' +
          (y * 10 + 5) +
          [
            'm-4.4 0a4.4 4.4 0 1 0 8.8 0a4.4 4.4 0 1 0 -8.8 0z',
            'm-4.6 -4.6h9.2v9.2h-9.2z',
            'm0 -5l5 5-5 5-5-5z',
          ][style]
      }
  })
  return d
}
export function TypeMachine({ live, id }) {
  const [word, type] = useState('PIJAR'),
    [style, shape] = useState(0),
    [motion, run] = useState(false)
  const board = useRef(null)
  const Heading = live ? 'h1' : 'strong',
    Key = live ? 'button' : 'span'
  const letters = word.trim()
  const tokens = letters || '...'
  const width = Math.max(180, tokens.length * 60)
  function save() {
    const svg = board.current.cloneNode(true)
    svg.setAttribute('width', width * 5)
    svg.setAttribute('height', 450)
    saveSvg('Pijar-' + letters, new XMLSerializer().serializeToString(svg))
  }
  return (
    <div className="pj-machine">
      <div className="pj-head">
        <Heading>✳ Pijar Type</Heading>
        <span>
          PT—01
          <br />
          {id ? 'Mesin huruf' : 'Type machine'}
        </span>
        <span className="pj-model">5 × 7 &nbsp; / &nbsp; DOT MATRIX</span>
      </div>
      <div className="pj-case">
        <svg
          ref={board}
          role="img"
          aria-label={tokens}
          data-run={motion}
          xmlns="http://www.w3.org/2000/svg"
          viewBox={'0 0 ' + width + ' 90'}
        >
          {Array.from(tokens, (c, i) => (
            <path
              key={i}
              fill="#ffda56"
              transform={'translate(' + ((width - tokens.length * 60) / 2 + 5 + i * 60) + ' 10)'}
              style={{ animationDelay: i * -0.14 + 's' }}
              d={dotPath(c, style)}
            />
          ))}
        </svg>
      </div>
      <div className="pj-controls">
        <label>
          <span>
            {id ? 'Ketik di sini' : 'Type here'} · {word.length}/10
          </span>
          {live ? (
            <input
              maxLength={10}
              value={word}
              placeholder="A–Z 0–9"
              spellCheck={false}
              onFocus={(e) => e.target.select()}
              onChange={(e) =>
                type(
                  e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9 !.\-]/g, '')
                    .slice(0, 10),
                )
              }
            />
          ) : (
            <b>{word}</b>
          )}
        </label>
        <div>
          <span>{id ? 'Modul' : 'Module'}</span>
          <div className="pj-keys">
            {['●', '■', '◆'].map((m, i) => (
              <Key
                key={m}
                aria-label={(id ? ['Bulat', 'Kotak', 'Berlian'] : ['Circle', 'Square', 'Diamond'])[i]}
                aria-pressed={style === i}
                onClick={live ? () => shape(i) : undefined}
              >
                {m}
              </Key>
            ))}
          </div>
        </div>
        <div>
          <span>{id ? 'Gerak' : 'Motion'}</span>
          <Key
            className="pj-play"
            aria-label={id ? 'Animasi huruf' : 'Animate type'}
            onClick={live ? () => run(!motion) : undefined}
            aria-pressed={motion}
          >
            {motion ? 'Ⅱ' : '▶'}
          </Key>
        </div>
        <Key className="pj-save" disabled={live && !letters} onClick={live ? save : undefined}>
          SVG ↓
        </Key>
      </div>
      <div className="pj-notes">
        <span>A–Z &nbsp; 0–9 &nbsp; ! . –</span>
        <i />
        <span>{id ? 'Studio huruf' : 'Type foundry'} &nbsp; © PIJAR</span>
      </div>
    </div>
  )
}
