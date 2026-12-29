'use client'
import { useEffect, useRef } from 'react'
import { scrub, clamp, ease, mix } from '../lib/scrub'
import { collection, moods } from './collection'
import { Hero } from './showcase'

// Catalog opening: the camera flies through the websites themselves. One website per visual style stops
// in front of the visitor, then the five settle into a row that opens each style in the gallery below.
// The first frame, the heights and the still version live in cinema.css.

// Screens of scroll per scene. The track height in cinema.css is 100svh * (6 * LENGTH + 1).
const LENGTH = 0.85
// Distance between two scenes, where 1 is the distance at which a website fills its resting size.
const STEP = 1.5
const LEADS = ['timur', 'sela', 'nadi', 'takar', 'ciprat']
// Resting place [across, down] from the centre, in shares of the stage.
const REST = {
  landscape: [[0.215, 0.01], [-0.215, -0.01], [0.215, 0.02], [-0.215, 0], [0.215, 0]],
  portrait: [[0, -0.15], [0, 0.17], [0, -0.15], [0, 0.17], [0, -0.15]],
}
// Websites that only pass by. at: position along the flight, x/y as above, open: seen on the first screen.
const PASSING = [
  { id: 'laju', at: 0.36, x: 0.4, y: -0.19, tall: [0.3, 0.1], open: true },
  { id: 'nara', at: 0.56, x: 0.76, y: 0.3, tall: [0.6, 0.5], open: true },
  { id: 'sumi', at: 0.48, x: 0.05, y: 0.62, tall: [-0.42, 0.5], open: true },
  { id: 'sesaat', at: 0.64, x: 0.3, y: 0.31, tall: [0.12, 0.76], open: true },
  { id: 'pilar', at: 1.88, x: -0.66, y: -0.5, tall: [0.6, -0.5] },
  { id: 'raut', at: 2.9, x: 0.62, y: 0.6, tall: [-0.7, 0.4] },
  { id: 'misi', at: 3.88, x: -0.6, y: 0.62, tall: [0.7, 0.5] },
  { id: 'lintas', at: 4.88, x: 0.66, y: -0.56, tall: [-0.6, -0.55] },
]
const COLOURS = ['#f4efe6', '#11110f', '#e8dfd0', '#f4efe6', '#7a2e25', '#e8dfd0', '#f4efe6'].map((hex) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
)

const text = {
  cinematic: ['One large picture, then a story that moves.', 'Satu gambar besar, lalu cerita yang bergerak.'],
  soft: ['Calm and warm, so the place can speak.', 'Tenang dan hangat, supaya tempatnya yang berbicara.'],
  editorial: ['Type and white space, paced like a magazine.', 'Huruf dan jeda, seperti membuka majalah.'],
  bold: ['Straight to the point, in colours you remember.', 'Langsung ke intinya, dengan warna yang diingat.'],
  playful: ['Play first, sign up later.', 'Main dulu, daftar belakangan.'],
}

function Website({ code, id }) {
  const item = collection.find((c) => c.id === code)
  return item.sector === 'swim' ? (
    <img src={'/images/work/trigon-' + code + '.webp'} width="830" height="519" alt="" loading="lazy" />
  ) : (
    <Hero code={code} id={id} />
  )
}

export function Flight({ id, title, intro, hrefs }) {
  const n = +id
  const root = useRef(null)
  useEffect(() => {
    const track = root.current,
      stage = track.firstElementChild,
      windows = [...stage.querySelectorAll('.flight-window')],
      scenes = [...stage.querySelectorAll('[data-scene]')],
      slots = [...stage.querySelectorAll('.flight-pick i')]
    let W, H, portrait, places, widths
    return scrub({
      stage,
      measure() {
        track.classList.add('is-live')
        W = stage.clientWidth
        H = stage.clientHeight
        portrait = W < H
        // A window out of sight has no size, so all of them are shown for the moment of measuring.
        widths = windows.map((el) => {
          el.style.display = 'block'
          return el.offsetWidth
        })
        const box = stage.getBoundingClientRect()
        places = slots.map((el) => {
          const r = el.getBoundingClientRect()
          return { x: r.left - box.left + r.width / 2 - W / 2, y: r.top - box.top + r.height / 2 - H / 2, k: r.width }
        })
      },
      goal: () => Math.min(6, Math.max(0, -track.getBoundingClientRect().top / H / LENGTH)),
      draw(s) {
        // Slow into every scene, quick between them.
        const from = Math.min(5, Math.floor(s)),
          at = from + ease(clamp((s - from - 0.2) / 0.62)),
          landing = ease(clamp(at - 5))
        windows.forEach((el, i) => {
          const lead = i < 5,
            p = PASSING[i - 5],
            [x, y] = lead ? REST[portrait ? 'portrait' : 'landscape'][i] : portrait ? p.tall : [p.x, p.y],
            depth = 1 + ((lead ? i + 1 : p.at) - at) * STEP,
            width = widths[i],
            // Past the visitor a website swings out to its own side, so it never fogs up the next one.
            swing = Math.max(0, 1 - depth) * 1.2
          let seen = clamp((depth - 0.3) / 0.12) * (p?.open ? 1 : clamp((2.25 - depth) / 0.45)),
            scale = 1 / Math.max(depth, 0.2),
            cx = x * W * scale + (portrait ? 0 : Math.sign(x) * swing * W),
            cy = y * H * scale + (portrait ? Math.sign(y) * swing * H : 0)
          if (lead && landing) {
            // Everything that flew past comes back from its own side and takes its place in the row.
            const to = places[i],
              last = i === 4,
              side = (i % 2 ? -1 : 1) * W * (portrait ? 0.9 : 0.75)
            cx = mix(last ? cx : side, to.x, landing)
            cy = mix(last ? cy : to.y - H * 0.12, to.y, landing)
            scale = mix(last ? scale : (to.k / width) * 1.7, to.k / width, landing)
            seen = last ? 1 : clamp(landing * 2.5)
          } else if (!lead) seen *= 1 - landing
          el.style.display = seen > 0.004 ? 'block' : 'none'
          if (seen <= 0.004) return
          el.style.opacity = seen.toFixed(3)
          el.style.zIndex = Math.round(100 - depth * 20)
          el.style.pointerEvents = lead && Math.abs(at - i - 1) < 0.12 ? 'auto' : 'none'
          el.style.transform = `translate3d(${(cx + W / 2).toFixed(2)}px,${(cy + H / 2).toFixed(2)}px,0) translate(-50%,-50%) scale(${scale.toFixed(4)})`
        })
        scenes.forEach((el, i) => {
          const off = at - i,
            show = i === 6 ? ease(clamp((at - 5.45) / 0.5)) : ease(clamp((0.42 - Math.abs(off)) / 0.3))
          el.style.setProperty('--in', show.toFixed(3))
          el.style.setProperty('--rise', (off > 0 ? -(1 - show) : 1 - show).toFixed(3))
          el.style.setProperty('--near', Math.max(0, off).toFixed(3))
          el.style.visibility = show > 0.01 ? 'visible' : 'hidden'
        })
        const c = Math.min(5, Math.floor(at)),
          f = clamp((at - c - 0.25) / 0.5)
        stage.style.backgroundColor = `rgb(${COLOURS[c].map((v, k) => Math.round(mix(v, COLOURS[c + 1][k], f))).join(',')})`
      },
      clear() {
        track.classList.remove('is-live')
        for (const el of [stage, ...windows, ...scenes]) el.removeAttribute('style')
      },
    })
  }, [])
  return (
    <section className="flight wide" ref={root} aria-label={title}>
      <div className="flight-stage">
        <div className="flight-opening" data-scene="">
          <h1>
            {title}
            <span>.</span>
          </h1>
          <div>
            <p>{intro}</p>
            <a className="inline-link flight-skip" href="#list">
              {id ? 'Langsung ke semua konsep' : 'Skip to all concepts'}
              <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
        <div className="flight-sky">
          {[...LEADS, ...PASSING.map((p) => p.id)].map((code, i) => (
            <a
              key={code}
              className={'flight-window' + (i < 5 ? ' is-lead' : PASSING[i - 5].open ? ' is-near' : '')}
              href={hrefs[code]}
              tabIndex={-1}
              aria-hidden="true"
              draggable="false"
              data-morph=""
              {...(/^https/.test(hrefs[code]) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              <Website code={code} id={id} />
            </a>
          ))}
        </div>
        {LEADS.map((code, i) => {
          const mood = Object.keys(moods)[i],
            item = collection.find((c) => c.id === code)
          return (
            <div key={mood} className={'flight-scene scene-' + (i + 1)} data-scene="">
              <h2>
                <span>{moods[mood][n]}</span>
              </h2>
              <p>{text[mood][n]}</p>
              <a className="inline-link" href={hrefs[code]}>
                {(id ? 'Buka ' : 'Open ') + item.name}
                <span aria-hidden="true">→</span>
              </a>
            </div>
          )
        })}
        <div className="flight-end" data-scene="">
          <h2>{id ? 'MANA YANG PALING KAMU?' : 'WHICH ONE IS YOU?'}</h2>
          <nav className="flight-pick" aria-label={id ? 'Pilih gaya visual' : 'Choose a visual style'}>
            {Object.entries(moods).map(([mood, m]) => (
              <a key={mood} href={'#' + mood}>
                <i aria-hidden="true" />
                <b>{m[n]}</b>
                <span>
                  {m[2].length} {id ? 'konsep' : 'concepts'}
                </span>
              </a>
            ))}
          </nav>
        </div>
      </div>
    </section>
  )
}
