'use client'
import { useEffect, useRef, useState } from 'react'

const art = (slug) => '/images/concepts/' + slug + '.webp'
const pair = (n) => String(n).padStart(2, '0')
const bound = (v, a, b) => Math.max(a, Math.min(b, v))
const floors = [
  [
    'G',
    '24 H',
    'Lobby',
    'Lobi',
    'Leave your bags with us. Check in from 14.00.',
    'Titipkan kopermu di sini. Check-in mulai 14.00.',
  ],
  [
    '05',
    '2 PAX',
    'Suite',
    'Suite',
    'King bed, walnut panelling and a view of the city.',
    'Ranjang king, panel kayu dan pemandangan kota.',
  ],
  [
    '08',
    '18–22',
    'Dining',
    'Restoran',
    'Four courses at dusk. Last seating at 20.30.',
    'Empat sajian saat senja. Tamu terakhir pukul 20.30.',
  ],
  [
    '09',
    '06–20',
    'Rooftop',
    'Kolam atap',
    'Swim above the city. Towels are by the pool.',
    'Berenang di atas kota. Handuk tersedia di tepi kolam.',
  ],
]
export function Lift({ live, id }) {
  const [floor, land] = useState(0),
    [to, travel] = useState(null)
  const heading = floors[floor],
    n = +id,
    H = live ? 'h1' : 'strong',
    B = live ? 'button' : 'span'
  useEffect(() => {
    if (to === null) return
    const arrive = setTimeout(() => land(to), 440)
    const done = setTimeout(() => travel(null), 1100)
    return () => {
      clearTimeout(arrive)
      clearTimeout(done)
    }
  }, [to])
  function ride(i) {
    if (i === floor || to !== null) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) land(i)
    else travel(i)
  }
  return (
    <div className="exp lift">
      <div className="lift-hall" data-moving={to !== null}>
        {floors.map(
          (r, i) =>
            (live || i === 0) && (
              <img
                key={i}
                src={art('hall' + i)}
                alt=""
                loading={live ? 'eager' : 'lazy'}
                style={{ opacity: i === floor ? 1 : 0 }}
              />
            ),
        )}
        <div className="lift-logo">
          <H>
            LANTAI <i>09</i>
          </H>
          <span>BOUTIQUE HOTEL</span>
        </div>
        <div className="lift-copy" aria-live="polite">
          <span>
            {heading[2 + n]} <i>✦</i> {heading[1]}
          </span>
          <b>{heading[4 + n]}</b>
        </div>
        <div className="door left" />
        <div className="door right" />
      </div>
      <div className="lift-side">
        <div className="lift-counter">
          {to === null ? '◆' : to > floor ? '▲' : '▼'} {heading[0]}
        </div>
        <small>{id ? 'Pilih lantai' : 'Pick a floor'}</small>
        {[3, 2, 1, 0].map((i) => (
          <B key={i} aria-pressed={(to ?? floor) === i} onClick={live ? () => ride(i) : undefined}>
            <b>{floors[i][0]}</b>
            <span>{floors[i][2 + n]}</span>
          </B>
        ))}
      </div>
    </div>
  )
}

const repairs = [
  ['Mend tears', 'Sambung robekan'],
  ['Lift shadows', 'Pulihkan kontras'],
  ['Restore colour', 'Kembalikan warna'],
]
function Worn() {
  return (
    <svg className="cz-worn" viewBox="0 0 600 400" preserveAspectRatio="none" aria-hidden="true">
      <path
        fill="#eddcba"
        d="M0 110L23 94 32 96 46 80 61 77 68 65 85 59 89 45 96 46 148 0H0ZM600 350L572 378 552 381 533 400H600Z"
      />
      <g fill="none" stroke="#fff1ce" strokeWidth="2">
        <path d="M182 -5l-28 58 5 7 -10 12 -5 42 -24 20 3 14 -9 11 -5 28 -34 54 6 6 -11 4 -13 58 -36 93M0 243l28 -9 11 6 48 -7 10 7 80 -14 20 4 10 -7 105 -24 4 -6 30 7 7 -8L601 175" />
        <path
          strokeWidth=".9"
          d="M123 135L82 141 65 163 0 183M191 400L149 266 152 258 123 195 120 140M0 397L102 308 123 282 233 214 250 173 408 0"
        />
      </g>
      {Array.from({ length: 80 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 73) % 599}
          cy={(i * i * 9) % 397}
          r={0.6 + (i % 5) * 0.32}
          opacity=".53"
          fill="#ffeecd"
        />
      ))}
    </svg>
  )
}
export function Archive({ live, id }) {
  const [steps, set] = useState([!live, !live, !live]),
    [split, slide] = useState(48)
  const H = live ? 'h1' : 'strong',
    B = live ? 'button' : 'span'
  const count = steps.filter(Boolean).length
  return (
    <div className="exp cz" data-torn={!steps[0]} data-faded={!steps[1]} data-sepia={!steps[2]}>
      <div className="cz-head">
        <H>
          CTRL<span>+</span>Z
        </H>
        <span>
          {id ? 'Studio restorasi foto' : 'Photo restoration studio'}
          <br />
          NO. 014 &nbsp; / &nbsp; 1964
        </span>
      </div>
      <div className="cz-desk">
        <div className="cz-frame">
          <div className="cz-photo" style={{ '--split': split + '%' }}>
            <img
              style={{
                filter:
                  'saturate(' +
                  (steps[2] ? 1 : 0) +
                  ') contrast(' +
                  (steps[1] ? 1 : 0.6) +
                  ') sepia(' +
                  (steps[2] ? 0 : 0.5) +
                  ')',
              }}
              alt={live ? (id ? 'Dua sahabat di depan bus biru muda' : 'Two friends by a turquoise bus') : ''}
              src={art('archive')}
              loading={live ? 'eager' : 'lazy'}
            />
            {!steps[0] && <Worn />}
            <div className="cz-before">
              <img src={art('archive')} alt="" loading={live ? 'eager' : 'lazy'} />
              <Worn />
            </div>
            <i aria-hidden="true">
              <span>↔</span>
            </i>
            {live && (
              <input
                type="range"
                min="0"
                max="100"
                value={split}
                aria-label={id ? 'Geser batas foto lama' : 'Reveal original print'}
                onChange={(e) => slide(+e.target.value)}
              />
            )}
          </div>
          <div className="cz-label">
            <span>{id ? 'Asli' : 'Original'}</span>
            <span>{count ? (id ? 'Hasil' : 'Restored') : id ? 'Belum diperbaiki' : 'Unrestored'}</span>
          </div>
        </div>
        <div className="cz-list">
          <div className="cz-count">
            {id ? 'Perbaikan' : 'Repairs'} <output>0{count}/03</output>
          </div>
          {repairs.map((r, i) => (
            <B
              key={i}
              aria-pressed={steps[i]}
              onClick={
                live
                  ? () => {
                      set(steps.map((v, j) => (j === i ? !v : v)))
                      if (split > 80) slide(40)
                    }
                  : undefined
              }
            >
              <i>{steps[i] ? '✓' : ''}</i>
              {r[+id]}
            </B>
          ))}
          <B
            className="cz-reset"
            onClick={
              live
                ? () => {
                    set([!count, !count, !count])
                    slide(48)
                  }
                : undefined
            }
          >
            {count ? (id ? '↶ Kembali ke awal' : '↶ Start over') : id ? 'Pulihkan semua →' : 'Restore all →'}
          </B>
          <span>
            {count
              ? id
                ? 'Geser garis pada foto untuk membandingkan.'
                : 'Drag the line across the print to compare.'
              : id
                ? 'Pilih tahap perbaikan di atas.'
                : 'Select a repair step above.'}
          </span>
        </div>
      </div>
    </div>
  )
}

// A looping noise source shaped by filters and a slow amplitude envelope. No streams or microphone.
function soundDesk() {
  const ctx = new AudioContext()
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const noise = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    amp = ctx.createGain()
  const pulse = ctx.createOscillator(),
    depth = ctx.createGain()
  noise.buffer = buffer
  noise.loop = true
  filter.type = 'bandpass'
  amp.gain.value = 0
  noise.connect(filter).connect(amp).connect(ctx.destination)
  pulse.connect(depth).connect(amp.gain)
  noise.start()
  pulse.start()
  return {
    ctx,
    tune(i) {
      const [frequency, rate, level] = [
        [450, 0.18, 0.18],
        [3100, 5, 0.065],
        [1080, 1.15, 0.13],
        [5400, 13, 0.028],
      ][i < 0 ? 3 : i]
      const t = ctx.currentTime
      filter.frequency.setTargetAtTime(frequency, t, 0.05)
      pulse.frequency.setTargetAtTime(rate, t, 0.04)
      depth.gain.setTargetAtTime(level * 0.73, t, 0.05)
      amp.gain.setTargetAtTime(level, t, 0.05)
    },
  }
}
const frequencies = [
  [90, 'Foley', 'Foley', 'Shoreline · location effects for film', 'Ombak · efek lingkungan untuk film'],
  [
    98,
    'Radio spots',
    'Iklan radio',
    'Rain · sound design for a 30-second spot',
    'Hujan · tata suara untuk iklan 30 detik',
  ],
  [
    106,
    'Podcasts',
    'Podcast',
    'Steam train · opening effects for a series',
    'Kereta uap · efek pembuka serial audio',
  ],
]
export function Receiver({ live, id }) {
  const [mhz, tune] = useState(98),
    [on, power] = useState(false),
    [error, fail] = useState(false)
  const desk = useRef(null),
    drag = useRef(null)
  const n = +id,
    H = live ? 'h1' : 'strong',
    B = live ? 'button' : 'span'
  const idx = frequencies.findIndex(([f]) => Math.abs(f - mhz) <= 1)
  const station = frequencies[idx]
  useEffect(
    () => () => {
      desk.current?.ctx.close()
      desk.current = null
    },
    [],
  )
  useEffect(() => {
    if (on) desk.current?.tune(idx)
  }, [idx, on])
  async function audio() {
    try {
      if (on) {
        await desk.current.ctx.suspend()
        power(false)
        return
      }
      desk.current ??= soundDesk()
      await desk.current.ctx.resume()
      power(true)
      fail(false)
    } catch {
      fail(true)
      power(false)
    }
  }
  function turn(e) {
    if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return
    const box = e.currentTarget.getBoundingClientRect()
    const a =
      (Math.atan2(e.clientX - box.left - box.width / 2, box.top + box.height / 2 - e.clientY) * 180) / Math.PI
    const delta = ((a - drag.current.a + 540) % 360) - 180
    drag.current = { a, v: bound(drag.current.v + delta / 14, 88, 108) }
    tune(Math.round(drag.current.v))
  }
  return (
    <div className="exp fm" style={{ '--dial': (mhz - 98) * 14 + 'deg', '--needle': (mhz - 88) * 5 + '%' }}>
      <div className="fm-head">
        <H>
          Sinyal<span> FM</span>
        </H>
        <span>
          {id ? 'Studio produksi suara' : 'Sound production studio'}
          <br />
          BANDUNG · ID
        </span>
      </div>
      <div className="fm-unit" data-on={on}>
        <div className="fm-grille">
          <div>((( S )))</div>
        </div>
        <div className="fm-screen">
          <div className="fm-lcd">
            <output>{mhz}.0</output>
            <span>
              FM
              <br />
              MHz
            </span>
            <div className="fm-bars" aria-hidden="true">
              {Array.from({ length: 16 }, (_, i) => (
                <i
                  key={i}
                  style={{ height: 15 + (((i * 17 + mhz) * 11) % 80) + '%', animationDelay: i * -0.14 + 's' }}
                />
              ))}
            </div>
          </div>
          <div className="fm-track">
            <i />
            {[88, 92, 96, 100, 104, 108].map((f) => (
              <span key={f}>{f}</span>
            ))}
            {live && (
              <input
                aria-label={id ? 'Frekuensi radio' : 'Radio frequency'}
                type="range"
                min="88"
                max="108"
                value={mhz}
                onChange={(e) => tune(Number(e.target.value))}
              />
            )}
          </div>
        </div>
        <div className="fm-panel">
          <div
            className="fm-knob"
            aria-hidden="true"
            onPointerDown={
              live
                ? (e) => {
                    e.currentTarget.setPointerCapture(e.pointerId)
                    const r = e.currentTarget.getBoundingClientRect()
                    drag.current = {
                      v: mhz,
                      a:
                        (Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) *
                          180) /
                        Math.PI,
                    }
                  }
                : undefined
            }
            onPointerMove={live ? turn : undefined}
            onLostPointerCapture={() => (drag.current = null)}
          >
            <i />
          </div>
          <B className="fm-power" onClick={live ? audio : undefined} aria-pressed={on}>
            {on ? (id ? '■ Matikan' : '■ Mute') : id ? '▶ Dengar' : '▶ Listen'}
          </B>
        </div>
        <div className="fm-presets">
          {frequencies.map((r, i) => (
            <B key={r[0]} aria-pressed={idx === i} onClick={live ? () => tune(r[0]) : undefined}>
              <b>{r[0]}.0</b>
              {r[n + 1]}
            </B>
          ))}
        </div>
      </div>
      <div className="fm-copy" aria-live="polite">
        <b>{station ? station[n + 1] : id ? 'Cari sinyal' : 'Scanning'}</b>
        <span>
          {error
            ? id
              ? 'Audio tidak tersedia'
              : 'Audio unavailable'
            : station
              ? station[n + 3]
              : id
                ? 'Putar kenop atau pilih salah satu kanal.'
                : 'Turn the dial or choose a station.'}
        </span>
      </div>
    </div>
  )
}
const rubbish = [
  [
    0,
    11,
    37,
    -21,
    'Apple core',
    'Sisa apel',
    <g key="apple">
      <path d="M47 29Q46 10 64 6M19 29Q48 7 77 29Q49 40 72 76L23 77Q45 50 19 29" fill="#fff3bf" />
      <path
        fill="#ff5437"
        d="M12 33Q11 8 49 20Q81 6 84 32L70 38L60 32L39 36L28 30ZM14 72L28 62L46 71L63 61L82 73Q79 96 46 86Q11 95 14 72Z"
      />
      <path d="M45 18Q50 2 76 8Q66 24 45 18Z" fill="#6ace4b" />
    </g>,
  ],
  [
    1,
    28,
    68,
    14,
    'Can',
    'Kaleng',
    <g key="can">
      <path d="M25 13H75L83 26V78L74 89H25L16 77V26Z" fill="#ff692c" />
      <path d="M23 12H76V20H23ZM23 81H76V89H23Z" fill="#eee" />
      <path d="M53 26L30 57H46L43 72L67 43H50Z" fill="yellow" />
    </g>,
  ],
  [
    2,
    42,
    36,
    -12,
    'Newspaper',
    'Koran',
    <g key="paper" fill="#fffdf0">
      <path d="M12 13H81V85H12Z" />
      <path fill="#73b5ff" d="M19 40H47V64H19Z" />
      <path d="M21 26H72M55 42H72M55 53H72M55 63H72M20 74H72" />
    </g>,
  ],
  [
    0,
    60,
    68,
    8,
    'Leaf',
    'Daun',
    <g key="leaf">
      <path d="M14 81Q-3 5 87 10Q92 91 14 81Z" fill="#acee32" />
      <path d="M7 93L69 29M48 52V31M35 65L60 64" />
    </g>,
  ],
  [
    2,
    74,
    33,
    16,
    'Box',
    'Kardus',
    <g key="box">
      <path d="M9 27L51 9L92 26V75L52 93L9 77Z" fill="#ffa560" />
      <path d="M9 27L51 45L92 26M51 45V92M29 19L72 36V55" fill="none" />
    </g>,
  ],
  [
    1,
    89,
    65,
    -18,
    'Foil tray',
    'Wadah foil',
    <g key="tray" fill="#b6d1fc">
      <rect x="5" y="15" width="90" height="72" rx="16" />
      <rect x="15" y="25" width="70" height="51" rx="10" />
      <path d="M33 36V65M50 36V65M67 36V65" />
    </g>,
  ],
]
const bins = [
  ['Compost', 'Organik'],
  ['Metal', 'Logam'],
  ['Paper', 'Kertas'],
]
function Lawn({ score }) {
  return (
    <svg
      viewBox="0 0 900 320"
      preserveAspectRatio="xMidYMin slice"
      className="si-lawn"
      aria-hidden="true"
      style={{ filter: 'saturate(' + (0.42 + 0.12 * score) + ')' }}
    >
      <path d="M0 120Q130 40 280 158Q450 40 670 141Q802 57 900 99V320H0" fill="#78c3a5" />
      <path d="M0 210Q350 70 900 200V320H0" fill="#62c765" />
      <path d="M0 236Q320 306 540 200T900 206V320H0" fill="#ade43f" />
      {[60, 181, 760, 850].map((x, i) => (
        <g
          key={x}
          transform={'translate(' + x + ' ' + (i % 2 ? 42 : 0) + ')'}
          stroke="#12503f"
          strokeWidth="4"
        >
          <path d="M0 198V84" strokeWidth="13" />
          <path
            d="M-17 141C-98 142 -46 58 -26 32Q0 -7 24 28C57 66 78 134 22 141Z"
            fill={i % 2 ? '#12a969' : '#37d57d'}
          />
        </g>
      ))}
      {Array.from({ length: score * 4 }, (_, j) => (
        <g key={j} transform={'translate(' + (20 + ((j * 163) % 864)) + ' ' + (204 + ((j * 23) % 108)) + ')'}>
          <path stroke="#205437" strokeWidth="4" d="M0 0v20" />
          <path
            d="M0 -10Q14 -19 10 -5Q28 3 9 8Q2 24 -5 8Q-22 5 -10 -6Q-11 -20 0 -10"
            fill={j % 2 ? '#fff' : '#fe877e'}
          />
          <circle r="5" fill="#ffd32b" />
        </g>
      ))}
    </svg>
  )
}
export function Park({ id, live }) {
  const [removed, sort] = useState([]),
    [selected, pick] = useState(null),
    [wrong, miss] = useState(false),
    [info, toggle] = useState(false)
  const H = live ? 'h1' : 'strong',
    B = live ? 'button' : 'span',
    n = +id,
    score = removed.length
  function choose(i) {
    pick(i)
    miss(false)
  }
  function drop(bin, item = selected) {
    if (item === null || !rubbish[item] || removed.includes(item)) return
    if (rubbish[item][0] !== bin) {
      pick(item)
      miss(true)
      return
    }
    sort([...removed, item])
    choose(null)
  }
  return (
    <div className="exp si">
      <div className="si-head">
        <H>
          Sisa<span>✿</span>
        </H>
        <B
          className="si-pickup"
          onClick={live ? () => toggle(!info) : undefined}
          aria-expanded={live ? info : undefined}
        >
          {info ? (id ? 'Tutup ×' : 'Close ×') : id ? 'Jadwal jemput ↗' : 'Collection ↗'}
        </B>
        <output>{score} / 6</output>
      </div>
      <div className="si-scene">
        <Lawn score={score} />
        <div className="si-sun">◡</div>
        {rubbish.map(([bin, x, y, r, ...item], i) =>
          removed.includes(i) ? null : (
            <B
              key={i}
              aria-label={item[n]}
              className="si-piece"
              aria-pressed={selected === i}
              style={{ left: x + '%', top: y + '%', rotate: r + 'deg' }}
              onClick={live ? () => choose(i) : undefined}
              draggable={live}
              onDragStart={
                live
                  ? (e) => {
                      choose(i)
                      e.dataTransfer.setData('text/plain', String(i))
                    }
                  : undefined
              }
            >
              <svg
                viewBox="0 0 100 100"
                stroke="#123d32"
                strokeWidth="4"
                strokeLinejoin="round"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {item[2]}
              </svg>
            </B>
          ),
        )}
        {score === 6 && (
          <div className="si-finish">
            {id ? 'Taman bersih!' : 'All clear!'}
            <button onClick={() => sort([])}>{id ? 'Main lagi' : 'Play again'} ↻</button>
          </div>
        )}
      </div>
      <div className="si-notice" role="status">
        {score === 6
          ? id
            ? 'Enam benda sudah dipilah.'
            : 'All six items sorted.'
          : selected === null
            ? id
              ? 'Ketuk benda lalu pilih tempatnya.'
              : 'Pick an object, then choose its bin.'
            : rubbish[selected][4 + n] +
              ' · ' +
              (wrong ? (id ? 'Coba lagi' : 'Try again') : id ? 'Masuk ke mana?' : 'Which bin?')}
      </div>
      <div className="si-bins">
        {bins.map((bin, i) => (
          <B
            key={i}
            onClick={live ? () => drop(i) : undefined}
            onDragOver={live ? (e) => e.preventDefault() : undefined}
            onDrop={
              live
                ? (e) => {
                    e.preventDefault()
                    const k = e.dataTransfer.getData('text/plain')
                    if (/^[0-5]$/.test(k)) drop(i, +k)
                  }
                : undefined
            }
          >
            {bin[n]} <i>{removed.filter((j) => rubbish[j][0] === i).length}</i>
          </B>
        ))}
      </div>
      {info && (
        <div className="si-info">
          <b>{id ? 'Jemput keliling' : 'Neighbourhood pickup'}</b>
          <span>{id ? 'Senin dan Kamis · 07.00–09.00' : 'Mon & Thu · 07.00–09.00'}</span>
          <p>
            {id
              ? 'Tim Sisa menerima tiga kelompok di bawah ini. Pisahkan sisa makanan dari kertas kering dan logam bersih sebelum kami datang.'
              : 'Sisa collects these three groups. Keep food scraps separate from dry paper and clean metals before pickup.'}
          </p>
        </div>
      )}
    </div>
  )
}

const reels = [
  ['Velo', 'Night ride', 'Gowes malam', 'Campaign direction', 'Arahan kampanye'],
  ['Zest', 'Fresh squeeze', 'Peras segar', 'Product photography', 'Fotografi produk'],
  ['Stereo', 'Off beat', 'Beda irama', 'Fashion editorial', 'Editorial mode'],
]
export function Tape({ live, id }) {
  const [reel, load] = useState(2),
    [tick, seek] = useState(0),
    [playing, play] = useState(false)
  const n = +id,
    H = live ? 'h1' : 'strong',
    B = live ? 'button' : 'span',
    frame = Math.min(2, Math.floor(tick / 30))
  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => seek((t) => Math.min(90, t + 1)), 100)
    return () => clearInterval(timer)
  }, [playing])
  useEffect(() => {
    if (tick >= 90) play(false)
  }, [tick])
  function skip(t) {
    play(false)
    seek(bound(t, 0, 90))
  }
  return (
    <div className="exp rw">
      <div className="rw-top">
        <H>◀◀ REWIND</H>
        <span>STUDIO &nbsp; / &nbsp; MINI DV</span>
      </div>
      <div className="rw-deck">
        <div className="rw-monitor">
          <div className="rw-display" data-reel={reel} data-playing={playing}>
            <img
              src={art('dv' + (reel * 3 + frame))}
              alt={live ? reels[reel][n + 1] : ''}
              loading={live ? 'eager' : 'lazy'}
            />
            <div className="rw-overlay">
              <span>{playing ? '▶ PLAY' : 'Ⅱ PAUSE'} &nbsp; SP</span>
              <span>
                00:00:{pair(Math.floor(tick / 10))}:{pair((tick % 10) * 2)}
              </span>
            </div>
            <div className="rw-super" key={reel + '-' + frame}>
              {reels[reel][0]}
              <i>✳</i>
            </div>
            <div className="rw-caption">
              {reels[reel][n + 1]} · {reels[reel][3 + n]}
            </div>
          </div>
          <div className="rw-play">
            <B
              onClick={live ? () => skip(tick - 30) : undefined}
              aria-label={id ? 'Mundur tiga detik' : 'Back three seconds'}
            >
              ◀◀
            </B>
            <B
              onClick={
                live
                  ? () => {
                      if (tick === 90) seek(0)
                      play(!playing)
                    }
                  : undefined
              }
              aria-label={playing ? (id ? 'Jeda' : 'Pause') : id ? 'Putar' : 'Play'}
            >
              {playing ? 'Ⅱ' : '▶'}
            </B>
            <B
              onClick={live ? () => skip(tick + 30) : undefined}
              aria-label={id ? 'Maju tiga detik' : 'Forward three seconds'}
            >
              ▶▶
            </B>
            {live ? (
              <input
                aria-label={id ? 'Posisi rekaman' : 'Tape position'}
                type="range"
                min={0}
                max={90}
                value={tick}
                onChange={(e) => skip(+e.target.value)}
              />
            ) : (
              <i />
            )}
          </div>
        </div>
        <div className="rw-stack">
          <small>{id ? 'Pilih kaset' : 'Load a tape'} ↓</small>
          {reels.map((r, i) => (
            <B
              key={i}
              aria-pressed={i === reel}
              onClick={
                live
                  ? () => {
                      skip(0)
                      load(i)
                    }
                  : undefined
              }
            >
              <b>
                0{i + 1} / {r[0]}
              </b>
              <i />
            </B>
          ))}
        </div>
      </div>
    </div>
  )
}
