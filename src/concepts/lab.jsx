'use client'
import { useState, useEffect, useRef } from 'react'
import { scrub, clamp, ease } from '../lib/scrub'

export const labCovers = {
  kala: [
    'K A L A',
    'PLANETARIUM   /   01',
    ['Day turns', 'Siang jadi'],
    ['night.', 'malam.'],
    ['Move the moon', 'Geser Bulan'],
    ['The dome', 'Kubah'],
    ['Two worlds align.', 'Dua benda langit segaris.'],
    ['Move the moon to find the ring of light.', 'Temukan cincin cahaya di balik Bulan.'],
  ],
  tindih: [
    'Tindih',
    'RISO   /   02',
    ['Two inks.', 'Dua tinta.'],
    ['One print.', 'Satu cetak.'],
    ['Make a poster', 'Buat poster'],
    ['Studio', 'Studio'],
    ['Just off centre.', 'Geser sedikit.'],
    ['See a third colour where the inks meet.', 'Dua tinta bertemu, warna ketiga muncul.'],
  ],
  palung: [
    '◌ PALUNG',
    'MARINE LAB   /   03',
    ['Into the', 'Selam'],
    ['blue.', 'malam.'],
    ['Start the survey', 'Mulai survei'],
    ['About us', 'Tentang'],
    ['Follow the light.', 'Ikuti cahaya.'],
    ['Three creatures are hiding on the reef.', 'Tiga satwa bersembunyi di terumbu.'],
  ],
  lumut: [
    'Lumut Kaca',
    'TERRARIUM   /   04',
    ['A tiny', 'Hutan'],
    ['forest.', 'mungil.'],
    ['Build a garden', 'Rakit kebun'],
    ['Workshop', 'Kelas'],
    ['Layer by layer.', 'Selapis demi selapis.'],
    ['Start with stones. Finish with a canopy.', 'Mulai dari batu, akhiri dengan dedaunan.'],
  ],
}
function Photo({ name, alt = '', eager = false }) {
  return (
    <img
      width="760"
      height="504"
      alt={alt}
      src={'/images/concepts/' + name + '.webp'}
      loading={eager ? 'eager' : 'lazy'}
    />
  )
}
function Orbit() {
  return (
    <svg className="k-orbit" viewBox="0 0 320 320" aria-hidden="true">
      {Array.from({ length: 96 }, (_, i) => (
        <path
          key={i}
          d={'M160 ' + (i % 4 === 0 ? 4 : 11) + ' V' + (20 + ((i * 17) % 9))}
          transform={'rotate(' + i * 3.75 + ' 160 160)'}
          stroke="currentColor"
          opacity={i % 4 === 0 ? 1 : 0.55}
        />
      ))}
      <circle r="130" cx="160" cy="160" fill="none" stroke="currentColor" strokeWidth=".5" />
    </svg>
  )
}
function Poster({ inks, offset, pattern }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 396"
      width="900"
      height="1188"
      aria-hidden="true"
    >
      <rect width="300" height="396" fill="#fff2d7" />
      <g fill={inks[1]} transform={'translate(' + offset + ' 0)'} className="ink-plate">
        {pattern === 0 ? (
          <circle cx="156" cy="156" r="105" />
        ) : (
          Array.from({ length: 16 }, (_, i) => (
            <ellipse
              key={i}
              cx="150"
              cy="105"
              rx="25"
              ry="86"
              transform={'rotate(' + i * 22.5 + ' 150 176)'}
            />
          ))
        )}
      </g>
      <g fill={inks[0]} style={{ mixBlendMode: 'multiply' }}>
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            transform={'translate(0 ' + i * 10 + ')'}
            d={
              pattern === 0
                ? 'M16 180 Q70 80 146 170 T284 163V170Q225 267 146 177T16 187Z'
                : 'M24 160L150 218L276 160V166L150 224L24 166Z'
            }
          />
        ))}
        <text x="14" y="33" fontFamily="monospace" fontSize="13" letterSpacing="2">
          TINDIH PRESS / 0{pattern + 1}
        </text>
        <text x="15" y="378" fontFamily="Arial,sans-serif" fontWeight="900" fontSize="39" letterSpacing="-2">
          {pattern ? 'MEKAR ✳' : 'OMBAK 〰'}
        </text>
        <path stroke={inks[0]} d="M268 362h18m-9 -9v18 M268 25h18m-9 -9v18" />
      </g>
    </svg>
  )
}
const pairs = [
  ['#1939c7', '#ff427c'],
  ['#063e33', '#ff762e'],
  ['#472594', '#72c9d5'],
]
export function LabCover({ code, id, live }) {
  const [brand, kicker, one, two, cta, link, chapter, caption] = labCovers[code],
    n = +id
  const root = useRef(null),
    H = live ? 'h1' : 'strong',
    A = live ? 'a' : 'span'
  useEffect(() => {
    if (!live) return
    const el = root.current,
      stage = el.firstElementChild
    let range
    return scrub({
      stage,
      measure() {
        range = el.offsetHeight - stage.offsetHeight
      },
      goal: () => (range > 1 ? clamp((58 - el.getBoundingClientRect().top) / range) : 0),
      draw(s) {
        stage.style.setProperty('--phase', ease(clamp((s - 0.12) / 0.72)).toFixed(4))
      },
      clear() {
        stage.style.removeProperty('--phase')
      },
    })
  }, [live])
  return (
    <div ref={root} className={'lab-cover lab-' + code}>
      <div className="lab-frame">
        <div className="lab-scenery">
          {code === 'tindih' ? (
            <>
              <div className="ink-proof">
                <Poster inks={pairs[0]} offset={0} pattern={0} />
              </div>
              <div className="ink-star">✳</div>
            </>
          ) : (
            <Photo name={code} eager={live || code === 'kala'} />
          )}
        </div>
        {code === 'kala' && <Orbit />}
        {code === 'palung' && (
          <div aria-hidden="true" className="depth-scale">
            <span>00</span>
            <span>05</span>
            <span>10 M</span>
          </div>
        )}
        {code === 'lumut' && (
          <span className="glass-tag" aria-hidden="true">
            FIG. 01
          </span>
        )}
        <div className="lab-mast">
          <b>{brand}</b>
          <A href={live ? '#story' : undefined}>{link[n]} ↗</A>
        </div>
        <div className="lab-title">
          <small>{kicker}</small>
          <div className="lab-fade">
            <H>
              {one[n]} <em>{two[n]}</em>
            </H>
            {live && (
              <div className="lab-second" aria-hidden="true">
                <b>{chapter[n]}</b>
                <span>{caption[n]}</span>
              </div>
            )}
          </div>
          <A href={live ? '#try' : undefined}>
            {cta[n]} <i>↓</i>
          </A>
        </div>
      </div>
    </div>
  )
}
function Choices({ options, choose, active, label }) {
  return (
    <div role="group" aria-label={label} className="sector-picks">
      {options.map((t, i) => (
        <button key={t} type="button" aria-pressed={active === i} onClick={() => choose(i)}>
          {t}
        </button>
      ))}
    </div>
  )
}
export function Planetarium({ id }) {
  const [pos, move] = useState(-44),
    [show, choose] = useState(0)
  const phase =
    Math.abs(pos) <= 1
      ? id
        ? 'Totalitas'
        : 'Totality'
      : Math.abs(pos) > 94
        ? id
          ? 'Terpisah'
          : 'Apart'
        : id
          ? 'Gerhana sebagian'
          : 'Partial eclipse'
  return (
    <>
      <section id="try" className="eclipse">
        <div className="star-machine" style={{ '--x': pos + '%' }}>
          <Orbit />
          <div className="sun-disc" />
          <div className="moon-disc" />
        </div>
        <div>
          <small>KALA / 01</small>
          <h2>{id ? 'Cari gerhana.' : 'Find the eclipse.'}</h2>
          <p>
            {id
              ? 'Geser Bulan sampai piringan Matahari tertutup. Perhatikan cahaya di tepinya.'
              : 'Move the moon until it covers the sun. Watch the light around its edge.'}
          </p>
          <label>
            {id ? 'Posisi Bulan' : 'Moon position'}
            <input type="range" min="-100" max="100" value={pos} onChange={(e) => move(+e.target.value)} />
          </label>
          <output aria-live="polite">
            {phase} · {pos > 0 ? '+' : ''}
            {pos}
          </output>
        </div>
      </section>
      <section id="story">
        <div>
          <small>KALA / 02</small>
          <h2>{id ? 'Di bawah kubah.' : 'Under the dome.'}</h2>
          <p>
            {id
              ? 'Pilih pertunjukan untuk melihat jam tayang hari Sabtu.'
              : 'Choose a show to see Saturday screening times.'}
          </p>
          <Choices
            options={id ? ['Gerhana', 'Bima Sakti'] : ['Eclipse', 'Milky Way']}
            choose={choose}
            active={show}
            label={id ? 'Pertunjukan' : 'Show'}
          />
          <p className="show-times" aria-live="polite">
            {show ? '15.30 / 19.00 · 45 min' : '10.00 / 13.00 · 30 min'}
          </p>
        </div>
        <Photo
          name="dome"
          alt={id ? 'Proyeksi langit di dalam planetarium' : 'Star projection inside the planetarium'}
        />
      </section>
    </>
  )
}
export function Press({ id }) {
  const [color, select] = useState(0),
    [offset, shift] = useState(8),
    [pattern, choose] = useState(0)
  const paper = useRef(null)
  function download() {
    const data = new XMLSerializer().serializeToString(paper.current.querySelector('svg'))
    const url = URL.createObjectURL(new Blob([data], { type: 'image/svg+xml;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'Tindih-' + (pattern ? 'Mekar' : 'Ombak') + '.svg'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }
  return (
    <>
      <section id="try" className="riso-editor">
        <div>
          <small>RISO / 01</small>
          <h2>{id ? 'Main cetak.' : 'Inky fingers.'}</h2>
          <Choices
            label={id ? 'Motif' : 'Motif'}
            options={['Ombak', 'Mekar']}
            active={pattern}
            choose={choose}
          />
          <div className="ink-swatches" role="group" aria-label={id ? 'Tinta' : 'Ink'}>
            {pairs.map(([a, b], i) => (
              <button
                type="button"
                key={a}
                style={{ '--a': a, '--b': b }}
                aria-label={
                  (id
                    ? ['Biru dan merah muda', 'Hijau dan jingga', 'Ungu dan biru muda']
                    : ['Blue and pink', 'Green and orange', 'Purple and cyan'])[i]
                }
                aria-pressed={color === i}
                onClick={() => select(i)}
              >
                <i />
              </button>
            ))}
          </div>
          <label>
            {id ? 'Geser pelat kedua' : 'Shift plate two'}
            <input type="range" min="-25" max="25" value={offset} onChange={(e) => shift(+e.target.value)} />
          </label>
          <output>
            {pattern ? 'Mekar' : 'Ombak'} / 0{color + 1} / {offset > 0 ? '+' : ''}
            {offset}
          </output>
          <button className="lab-action" onClick={download} type="button">
            {id ? 'Unduh poster' : 'Download poster'} · SVG ↓
          </button>
        </div>
        <figure ref={paper}>
          <Poster inks={pairs[color]} offset={offset} pattern={pattern} />
        </figure>
      </section>
      <section id="story">
        <Photo
          name="tindih"
          alt={id ? 'Poster dua warna keluar dari mesin riso' : 'Two-colour poster coming out of a risograph'}
        />
        <div>
          <small>TINDIH / 02</small>
          <h2>{id ? 'Dua putaran.' : 'Two passes.'}</h2>
          <p>
            {id
              ? 'Di studio Bandung kami, satu warna dicetak setiap putaran. Bawa sketsamu ke lokakarya Sabtu dan pulang dengan sepuluh cetakan yang sedikit berbeda.'
              : 'At our Bandung studio we print one colour per pass. Bring a sketch to our Saturday workshop and take home ten slightly different prints.'}
          </p>
          <Photo name="inks" alt={id ? 'Rol dan tinta cetak' : 'Ink and roller'} />
        </div>
      </section>
    </>
  )
}
const wildlife = [
  [
    19,
    30,
    'Penyu',
    'Turtle',
    'M21 20Q5 2 2 15L19 26Q3 45 23 32C31 42 45 40 50 31Q70 43 53 24Q73 19 57 15L47 19Q39 6 21 20Z',
  ],
  [75, 39, 'Pari', 'Ray', 'M1 6Q25 13 34 3Q48 13 68 4L44 27L38 29L54 50L34 31L24 28Z'],
  [48, 76, 'Bintang laut', 'Sea star', 'M34 1L40 18L61 19L44 29L50 47L34 36L15 48L22 29L6 18L27 18Z'],
]
export function Reef({ id }) {
  const [found, set] = useState([])
  const map = useRef(null)
  function beam(x, y) {
    map.current.style.setProperty('--x', x + '%')
    map.current.style.setProperty('--y', y + '%')
  }
  function mark(i) {
    beam(...wildlife[i])
    set((old) => (old.includes(i) ? old : [...old, i]))
  }
  function explore(e) {
    const r = map.current.getBoundingClientRect(),
      x = ((e.clientX - r.left) * 100) / r.width,
      y = ((e.clientY - r.top) * 100) / r.height
    beam(x, y)
    wildlife.forEach(([u, v], i) => {
      if (Math.hypot(x - u, y - v) < 10) mark(i)
    })
  }
  return (
    <>
      <section id="try" className="survey">
        <div>
          <small>PALUNG / 01</small>
          <h2>{id ? 'Senter siap?' : 'Torch ready?'}</h2>
          <p>
            {id
              ? 'Sapu terumbu dengan kursor atau ketuk tiga titik yang berpendar. Setiap temuan masuk ke jurnalmu.'
              : 'Sweep the reef with your cursor or tap the three glimmers. Each discovery goes in your log.'}
          </p>
          <output aria-live="polite">
            {found.length} / 3 ·{' '}
            {found.length === 3
              ? id
                ? 'Survei selesai'
                : 'Survey complete'
              : id
                ? 'Jurnal malam'
                : 'Night log'}
          </output>
          <ul>
            {wildlife.map((w, i) => (
              <li key={i}>{found.includes(i) ? '✓ ' + w[id ? 2 : 3] : '0' + (i + 1) + '   · · ·'}</li>
            ))}
          </ul>
          <button
            className="lab-action"
            type="button"
            onClick={() => {
              set([])
              beam(50, 50)
            }}
          >
            {id ? 'Ulangi survei' : 'Reset survey'} ↺
          </button>
        </div>
        <div
          className="reef-map"
          ref={map}
          onPointerMove={(e) => {
            if (e.pointerType === 'mouse') explore(e)
          }}
          onPointerDown={explore}
        >
          <Photo name="reef" />
          {wildlife.map(([x, y], i) => (
            <button
              type="button"
              key={i}
              onFocus={() => beam(x, y)}
              onClick={() => mark(i)}
              style={{ left: x + '%', top: y + '%' }}
              aria-label={(id ? 'Periksa titik ' : 'Inspect point ') + (i + 1)}
              aria-pressed={found.includes(i)}
            >
              <svg viewBox="0 0 70 52" aria-hidden="true">
                <path fill="currentColor" d={wildlife[i][4]} />
              </svg>
            </button>
          ))}
        </div>
      </section>
      <section id="story">
        <Photo
          name="reef"
          alt={id ? 'Penyelam mencatat kondisi terumbu' : 'Diver taking notes by a coral reef'}
        />
        <div>
          <small>PALUNG / 02</small>
          <h2>{id ? 'Dari laut ke jurnal.' : 'From reef to record.'}</h2>
          <p>
            {id
              ? 'Di kelas pesisir Palung Lab, peserta belajar mengenali siluet satwa, membuat sketsa dan membandingkan catatan dengan pemandu. Simulasi tadi memakai ilustrasi.'
              : 'In the Palung Lab coastal class, visitors learn to identify silhouettes, sketch them and compare notes with a guide. The exercise above uses illustrations.'}
          </p>
        </div>
      </section>
    </>
  )
}
function Garden({ stone, plant, moss }) {
  const rock = stone ? '#433731' : '#c09260'
  return (
    <svg className="garden-jar" viewBox="0 0 320 320" aria-hidden="true">
      <path
        d="M100 52H220V82C308 123 307 230 230 277H90C13 230 12 123 100 82Z"
        fill="#e1e6b6"
        stroke="#384d33"
        strokeWidth="3"
      />
      <path d="M68 252Q160 224 252 252L228 275H92Z" fill="#473827" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <ellipse
          key={i}
          cx={84 + i * 30}
          cy={242 - (i % 2) * 7}
          rx={19}
          ry={14 + stone * 5}
          fill={rock}
          stroke="#473827"
        />
      ))}
      <path
        d="M52 214Q65 195 98 201T177 195T268 217L256 238Q206 220 140 238T60 232Z"
        fill={moss ? '#376747' : '#93ad39'}
      />
      <path
        d="M118 213Q130 120 205 100M146 202Q173 134 226 147M134 198Q120 160 77 153"
        stroke="#294c30"
        strokeWidth="4"
        fill="none"
      />
      {[
        [85, 150, -38],
        [104, 154, 45],
        [122, 137, -12],
        [152, 128, 75],
        [163, 97, 3],
        [193, 106, 55],
        [177, 149, 12],
        [198, 151, 68],
        [140, 165, 35],
        [107, 175, -47],
        [159, 181, 62],
        [202, 175, 42],
        [79, 181, -12],
        [218, 134, 62],
      ].map(([x, y, r], i) => (
        <g key={i} transform={'translate(' + x + ' ' + y + ') rotate(' + r + ')'}>
          <ellipse
            cy="0"
            rx={plant ? 14 : 8}
            ry={plant ? 22 : 24}
            fill={plant ? (i % 2 ? '#993e25' : '#ee7046') : i % 2 ? '#174936' : '#578329'}
          />
          <path d="M0 19V-12" stroke="#f7e7a5" />
        </g>
      ))}
      <path
        d="M91 103Q41 150 61 199"
        fill="none"
        stroke="white"
        strokeWidth="8"
        opacity=".7"
        strokeLinecap="round"
      />
      <rect x="89" y="31" width="142" height="33" rx="5" fill="#98623d" />
      <path d="M88 65H232" stroke="#384d33" strokeWidth="6" />
    </svg>
  )
}
export function Terrarium({ id }) {
  const [stone, a] = useState(0),
    [plant, b] = useState(0),
    [moss, c] = useState(0)
  return (
    <>
      <section id="try" className="garden-lab">
        <Garden stone={stone} plant={plant} moss={moss} />
        <div>
          <small>LUMUT KACA / 01</small>
          <h2>{id ? 'Isi toplesmu.' : 'Fill your jar.'}</h2>
          {[
            [id ? 'Batu' : 'Stones', id ? ['Pasir', 'Lava'] : ['Sandstone', 'Lava'], stone, a],
            [id ? 'Lumut' : 'Moss', id ? ['Limau', 'Zamrud'] : ['Lime', 'Emerald'], moss, c],
            [id ? 'Tanaman' : 'Plant', id ? ['Paku', 'Fitonia'] : ['Fern', 'Fittonia'], plant, b],
          ].map(([label, opts, val, set]) => (
            <div className="garden-row" key={label}>
              <span>{label}</span>
              <Choices label={label} options={opts} choose={set} active={val} />
            </div>
          ))}
          <output aria-live="polite">
            Kit · Rp{(185000 + 15000 * stone + 25000 * plant + 10000 * moss).toLocaleString('id-ID')}
          </output>
        </div>
      </section>
      <section id="story">
        <div>
          <small>LUMUT KACA / 02</small>
          <h2>{id ? 'Satu jam di meja kebun.' : 'An hour at the potting table.'}</h2>
          <p>
            {id
              ? 'Di studio Bogor, mulai dengan toples kosong, susun batu dan lumut, lalu tanam dengan pinset. Harga kit contoh mencakup bahan, kelas dan toples.'
              : 'At our Bogor studio, start with an empty jar. Layer stones and moss, then plant with tweezers. Sample kit prices include the class, materials and glass.'}
          </p>
        </div>
        <Photo
          name="artisan"
          alt={id ? 'Merakit kebun dalam toples kaca' : 'Making a miniature glass garden'}
        />
      </section>
    </>
  )
}
