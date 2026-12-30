'use client'
import { useState, useEffect, useRef } from 'react'
import { sectors, collection, moods, moodFor, additions, inSector } from './collection'
import { portfolios } from './portfolios'
import { LabCover, labCovers } from './lab'
import { Island, LightTable, TypeMachine } from './instruments'
import { Lift, Archive, Receiver, Park, Tape } from './experiences'
import { StudioHero } from './studio'
import { SectorHero } from './sectors'

function Photo({ name, alt = '', eager = false }) {
  return (
    <img
      src={'/images/concepts/' + name + '.webp'}
      width="762"
      height="506"
      loading={eager ? 'eager' : 'lazy'}
      alt={alt}
    />
  )
}

function useBookmarks() {
  const [saved, setSaved] = useState([])
  useEffect(() => {
    function read() {
      try {
        const ids = JSON.parse(localStorage.getItem('meraphi.concepts') || '[]')
        if (Array.isArray(ids))
          setSaved(collection.filter((item) => ids.includes(item.id)).map((item) => item.id))
      } catch {}
    }
    read()
    window.addEventListener('pageshow', read)
    window.addEventListener('storage', read)
    return () => {
      window.removeEventListener('pageshow', read)
      window.removeEventListener('storage', read)
    }
  }, [])
  function save(code) {
    const next = saved.includes(code) ? saved.filter((s) => s !== code) : [...saved, code]
    setSaved(next)
    try {
      localStorage.setItem('meraphi.concepts', JSON.stringify(next))
    } catch {}
  }
  return { saved, save }
}
export function DemoSave({ code, id }) {
  const { saved, save } = useBookmarks()
  const active = saved.includes(code)
  return (
    <button
      type="button"
      className="demo-save"
      aria-pressed={active}
      onClick={() => save(code)}
      aria-label={id ? 'Simpan konsep' : 'Save concept'}
    >
      <Bookmark active={active} />
      <span>{active ? (id ? 'Tersimpan' : 'Saved') : id ? 'Simpan' : 'Save'}</span>
    </button>
  )
}
export function Gallery({ id, links, contact }) {
  const { saved, save } = useBookmarks()
  const [key, setKey] = useState('all')
  const list = useRef(null)
  useEffect(() => {
    const restore = () => {
      const hash = window.location.hash.slice(1)
      const known = Object.hasOwn(sectors, hash) || Object.hasOwn(moods, hash) || hash === 'saved'
      setKey(known ? hash : 'all')
      // The opening scene comes first on the page, so a shared filter has to bring the visitor to the list.
      if (known) requestAnimationFrame(() => list.current?.scrollIntoView())
    }
    restore()
    window.addEventListener('hashchange', restore)
    return () => window.removeEventListener('hashchange', restore)
  }, [])
  function filter(value) {
    setKey(value)
    window.history.replaceState(null, '', value === 'all' ? window.location.pathname : '#' + value)
  }
  const onlySaved = key === 'saved'
  const matches = collection.filter((c) =>
    onlySaved ? saved.includes(c.id) : inSector(c,key) || moodFor(c.id) === key,
  )
  const brief = matches
    .slice(0, 4)
    .map((c) => c.name)
    .join(', ')
  return (
    <section className="catalog-list" id="list" ref={list} aria-label={id ? 'Katalog konsep website' : 'Website concept catalog'}>
      <div className="catalog-filter" role="group" aria-label={id ? 'Pilih sektor' : 'Select a sector'}>
        <label className="sector-select">
          <span>{id ? 'Sektor' : 'Sector'}</span>
          <select
            value={Object.hasOwn(sectors, key) ? key : ''}
            aria-label={id ? 'Pilih sektor' : 'Select a sector'}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="" disabled>
              {id ? 'Pilih sektor' : 'Choose sector'}
            </option>
            {Object.entries(sectors).map(([key, text]) => (
              <option key={key} value={key}>
                {key === 'all' ? (id ? 'Semua sektor' : 'All sectors') : text[+id]} (
                {collection.filter((c) => inSector(c,key)).length})
              </option>
            ))}
          </select>
        </label>
        <div className="mood-strip" role="group" aria-label={id ? 'Gaya visual' : 'Visual style'}>
          {Object.entries({ all: sectors.all, ...moods }).map(([mood, text]) => (
            <button key={mood} id={mood === 'all' ? undefined : mood} aria-pressed={key === mood} onClick={() => filter(mood)}>
              {text[+id]}
              <sup>{mood === 'all' ? collection.length : text[2].length}</sup>
            </button>
          ))}
        </div>
        <button aria-pressed={onlySaved} onClick={() => filter(onlySaved ? 'all' : 'saved')}>
          <Bookmark active={onlySaved} />
          {id ? 'Tersimpan' : 'Saved'} ({saved.length})
        </button>
      </div>
      {onlySaved && matches.length > 0 && (
        <div className="catalog-brief">
          <span>{brief}</span>
          <a
            href={contact.replace(
              'service=',
              'service=' + encodeURIComponent((id ? 'Referensi website — ' : 'Website shortlist — ') + brief),
            )}
          >
            {matches.length > 4
              ? id
                ? 'Bahas 4 pilihan pertama'
                : 'Discuss first 4'
              : id
                ? 'Bahas pilihan ini'
                : 'Discuss selection'}{' '}
            ↗
          </a>
        </div>
      )}
      <div className="catalog-grid">
        {matches.map((item) => {
          const i = collection.indexOf(item),
            { href, contact } = links[i],
            swim = item.sector === 'swim',
            active = saved.includes(item.id)
          return (
            <article className="catalog-entry" id={item.id} key={item.id}>
              <a
                className="catalog-open"
                href={href}
                {...(swim ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                <div className="catalog-window" aria-hidden="true" data-morph={swim ? undefined : ''}>
                  {swim ? (
                    <img
                      loading="lazy"
                      width="830"
                      height="519"
                      src={'/images/work/trigon-' + item.id + '.webp'}
                      alt=""
                    />
                  ) : (
                    <Hero code={item.id} id={id} />
                  )}
                </div>
                <div className="catalog-name">
                  <h2>{item.name}</h2>
                  <span>
                    {sectors[item.sector][+id]} · {moods[moodFor(item.id)][+id]}
                  </span>
                </div>
                <p>{id ? item.idText : item.en}</p>
                <span className="catalog-view">
                  {swim
                    ? id
                      ? 'Buka demo Trigon ↗'
                      : 'Open Trigon demo (ID) ↗'
                    : id
                      ? 'Coba demo →'
                      : 'Try demo →'}
                </span>
              </a>
              <div className="catalog-links">
                <a href={contact}>{id ? 'Bahas konsep' : 'Discuss concept'} ↗</a>
                <button
                  type="button"
                  aria-label={(id ? 'Simpan ' : 'Save ') + item.name}
                  aria-pressed={active}
                  onClick={() => save(item.id)}
                >
                  <Bookmark active={active} />
                </button>
              </div>
            </article>
          )
        })}
      </div>
      {!matches.length && (
        <div className="catalog-empty">
          <h2>{id ? 'Belum ada yang disimpan.' : 'Nothing saved yet.'}</h2>
          <p>
            {id
              ? 'Tekan ikon penanda di samping konsep yang kamu suka. Pilihan disimpan di browser ini.'
              : 'Use the bookmark beside a concept to save it in this browser.'}
          </p>
          <button onClick={() => filter('all')}>{id ? 'Lihat semua konsep' : 'Show all concepts'} →</button>
        </div>
      )}
      <p className="catalog-note">
        {id
          ? 'Lima proposal Trigon terbuka di tab baru. Demo lainnya memakai bisnis dan data fiktif. Favorit tersimpan di browser ini.'
          : 'The five Trigon proposals open in Indonesian in a new tab. Other demos use fictional businesses and data. Bookmarks stay in this browser.'}
      </p>
    </section>
  )
}

function Bookmark({ active }) {
  return (
    <svg
      aria-hidden="true"
      width="17"
      height="21"
      viewBox="0 0 18 22"
      fill={active ? 'currentColor' : 'none'}
    >
      <path d="M2 2h14v18l-7-5-7 5Z" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

export function Hero({ code, id, live = false }) {
  const Portfolio = portfolios[code]
  if (Portfolio) return <Portfolio id={id} live={live} />
  if (code === 'lantai') return <Lift id={id} live={live} />
  if (code === 'ctrlz') return <Archive id={id} live={live} />
  if (code === 'sinyal') return <Receiver id={id} live={live} />
  if (code === 'sisa') return <Park id={id} live={live} />
  if (code === 'rewind') return <Tape id={id} live={live} />
  if (code === 'pipit') return <Island id={id} live={live} />
  if (code === 'kamar') return <LightTable id={id} live={live} />
  if (code === 'pijar') return <TypeMachine id={id} live={live} />
  if (Object.hasOwn(labCovers,code)) return <LabCover code={code} id={id} live={live}/>
  if (additions.includes(code)) return <StudioHero code={code} id={id} live={live} />
  if (!['sela', 'lintas', 'takar'].includes(code)) return <SectorHero code={code} id={id} live={live} />
  const stay = code === 'sela',
    truck = code === 'lintas'
  const Link = live ? 'a' : 'span',
    Title = live ? 'h1' : 'strong'
  const name = stay ? 'Sela' : truck ? 'LINTAS' : 'Takar'
  const action = stay
    ? id
      ? 'Pilih kamar'
      : 'Choose a room'
    : truck
      ? id
        ? 'Cek ongkir'
        : 'Get a quote'
      : id
        ? 'Cari kopimu'
        : 'Find your coffee'
  const story = stay
    ? id
      ? 'Fasilitas'
      : 'Amenities'
    : truck
      ? id
        ? 'Jaringan'
        : 'Network'
      : id
        ? 'Kedai'
        : 'Our café'
  const dest = (target) => (live ? { href: '#' + target } : {})
  return (
    <div className={'concept-hero hero-' + code}>
      <div className="concept-photo">
        <Photo name={stay ? 'pool' : truck ? 'truck' : 'cup'} eager={live || stay || truck} />
      </div>
      <div className="sample-nav">
        <span className="concept-logo">
          {stay ? (
            <svg viewBox="0 0 46 36" aria-hidden="true" fill="none" stroke="currentColor">
              {[0, 5, 10, 15].map((n) => (
                <path key={n} d={`M${2 + n},34 V22 a${21 - n},${21 - n} 0 1 1 ${42 - n * 2},0 V34`} />
              ))}
            </svg>
          ) : truck ? (
            <i />
          ) : (
            <i>✳</i>
          )}
          {name}
          {truck && <small>KARGO</small>}
        </span>
        <Link {...dest('story')}>{story}</Link>
        <Link {...dest('try')}>{action} ↗</Link>
      </div>
      <div className="concept-headline">
        <span>
          {stay
            ? 'UBUD  ·  BALI'
            : truck
              ? id
                ? 'KARGO ANTARKOTA'
                : 'INTERCITY FREIGHT'
              : 'BANDAR LAMPUNG  /  ROASTERY'}
        </span>
        <Title>
          {stay ? (
            id ? (
              <>
                Di sela <em>rimbun.</em>
              </>
            ) : (
              <>
                Among <em>palms.</em>
              </>
            )
          ) : truck ? (
            id ? (
              <>
                MUAT.
                <br />
                KIRIM.
                <br />
                <em>TIBA.</em>
              </>
            ) : (
              <>
                LOAD.
                <br />
                MOVE.
                <br />
                <em>DELIVER.</em>
              </>
            )
          ) : id ? (
            <>
              KOPI
              <br />
              SESUAI
              <br />
              <em>SELERAMU.</em>
            </>
          ) : (
            <>
              COFFEE
              <br />
              YOUR
              <br />
              <em>WAY.</em>
            </>
          )}
        </Title>
        <Link {...dest('try')}>
          {action} <span>↓</span>
        </Link>
      </div>
      {truck && (
        <div className="manifest">
          <span>01 &nbsp; JKT</span>
          <i />
          <span>02 &nbsp; BDG</span>
          <i />
          <span>03 &nbsp; SBY</span>
        </div>
      )}
      {!stay && !truck && (
        <div className="roast-seal">
          TAKAR
          <br />✶<br />
          COFFEE
        </div>
      )}
    </div>
  )
}

const rupiah = (n) => 'Rp' + n.toLocaleString('id-ID')
function Choice({ options, selected, onPick }) {
  return (
    <div className="sample-choice">
      {options.map((label, i) => (
        <button type="button" aria-pressed={i === selected} key={label} onClick={() => onPick(i)}>
          {label}
        </button>
      ))}
    </div>
  )
}

export function Stay({ id }) {
  const [villa, pick] = useState(0)
  const [nights, setNights] = useState(2)
  const [spa, addSpa] = useState(false)
  const price = villa ? 2450000 : 1450000
  const desc = villa
    ? id
      ? 'Vila dengan kolam pribadi'
      : 'Villa with a private pool'
    : id
      ? 'Suite menghadap taman'
      : 'Garden-facing suite'
  return (
    <>
      <section id="try" className="stay-rooms">
        <Photo name={villa ? 'villa' : 'suite'} alt={desc} />
        <div>
          <small>01 &nbsp; / &nbsp; {id ? 'MENGINAP' : 'STAY'}</small>
          <h2>{id ? 'Pilih ruangmu.' : 'Room to linger.'}</h2>
          <Choice options={['Garden Suite', 'Pool Villa']} selected={villa} onPick={pick} />
          <p>
            {desc} · {villa ? 92 : 46} m²
            <br />2 {id ? 'tamu, termasuk sarapan' : 'guests, breakfast included'}
          </p>
          <label>
            {id ? 'Lama menginap' : 'Length of stay'}{' '}
            <select value={nights} onChange={(e) => setNights(+e.target.value)}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {n} {id ? 'malam' : n === 1 ? 'night' : 'nights'}
                </option>
              ))}
            </select>
          </label>
          <label className="villa-extra">
            <input type="checkbox" checked={spa} onChange={(e) => addSpa(e.target.checked)} />
            {id ? 'Spa berdua' : 'Spa for two'} · +Rp450.000
          </label>
          <output aria-live="polite">
            <small>
              {nights} × {rupiah(price)} {spa ? '+ Rp450.000' : ''}
            </small>
            {id ? 'Estimasi' : 'Estimate'} · {rupiah(price * nights + (spa ? 450000 : 0))}
          </output>
        </div>
      </section>
      <section className="sample-story" id="story">
        <div>
          <small>02 &nbsp; / &nbsp; {id ? 'FASILITAS' : 'AMENITIES'}</small>
          <h2>{id ? 'Seharian di Sela.' : 'A day at Sela.'}</h2>
          <p>
            {id
              ? 'Awali pagi dengan berenang di bawah pohon kelapa. Menjelang senja, berendam di bak batu yang menghadap taman.'
              : 'Start with a swim beneath the palms. At dusk, settle into a stone bath overlooking the garden.'}
          </p>
          <p>
            {id ? 'Kolam utama' : 'Main pool'} · 06.00 – 19.00
            <br />
            {id ? 'Spa taman' : 'Garden spa'} · 10.00 – 20.00
          </p>
        </div>
        <Photo name="spa" alt={id ? 'Bak batu di spa taman' : 'Garden spa with stone bath'} />
      </section>
    </>
  )
}
const lanes = [
  ['Jakarta → Bandung', 3200, '1–2'],
  ['Jakarta → Surabaya', 5900, '2–3'],
  ['Bandung → Surabaya', 5200, '2–3'],
]
export function Shipping({ id }) {
  const [lane, setLane] = useState(0)
  const [kg, setKg] = useState('50')
  const [fast, setFast] = useState(0)
  const [, rate, days] = lanes[lane]
  const valid = Number.isInteger(+kg) && +kg >= 1 && +kg <= 1000
  return (
    <>
      <section id="try" className="freight-quote">
        <div>
          <small>01 / {id ? 'SIMULATOR TARIF' : 'RATE SIMULATOR'}</small>
          <h2>{id ? 'CEK ONGKIR.' : 'GET A QUOTE.'}</h2>
          <Choice
            options={id ? ['Reguler', 'Prioritas'] : ['Standard', 'Priority']}
            selected={fast}
            onPick={setFast}
          />
          <div className="dispatch-fields">
            <label>
              {id ? 'Rute' : 'Route'}
              <select value={lane} onChange={(e) => setLane(+e.target.value)}>
                {lanes.map(([name], i) => (
                  <option value={i} key={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {id ? 'Berat (kg)' : 'Weight (kg)'}
              <input
                type="number"
                min="1"
                max="1000"
                step="1"
                value={kg}
                aria-invalid={!valid}
                onChange={(e) => setKg(e.target.value)}
              />
            </label>
          </div>
        </div>
        <output aria-live="polite">
          <small>{id ? 'ESTIMASI PENGIRIMAN' : 'SHIPPING ESTIMATE'}</small>
          {valid ? (
            <>
              <b>{rupiah(+kg * rate * (fast ? 1.5 : 1))}</b>
              {fast ? (lane === 0 ? '1' : '2') : days}{' '}
              {id ? 'hari kerja' : fast && lane === 0 ? 'business day' : 'business days'}
              <span className="rate-slip">
                {kg} kg × {rupiah(rate * (fast ? 1.5 : 1))}
                <br />
                {fast
                  ? id
                    ? 'Hemat dengan reguler'
                    : 'Save with standard'
                  : id
                    ? 'Tambah untuk prioritas'
                    : 'Upgrade to priority'}{' '}
                · {rupiah(+kg * rate * 0.5)}
              </span>
            </>
          ) : (
            <p>{id ? 'Masukkan berat bulat 1–1.000 kg.' : 'Enter a whole number from 1 to 1,000 kg.'}</p>
          )}
        </output>
      </section>
      <section className="sample-story" id="story">
        <div>
          <small>02 / {id ? 'JARINGAN' : 'NETWORK'}</small>
          <h2>{id ? 'DARI GUDANG KE TUJUAN.' : 'DOCK TO DOOR.'}</h2>
          <p>
            {id
              ? 'Kargo dari Jakarta dan Bandung dikumpulkan di gudang asal, ditimbang, lalu diberangkatkan dengan armada darat. Untuk pengiriman ke pelabuhan Surabaya, pilih Surabaya sebagai tujuan.'
              : 'Freight from Jakarta and Bandung is weighed at the origin warehouse before travelling by road. For port deliveries, select Surabaya as your destination.'}
          </p>
          <a href="#try">{id ? 'Bandingkan rute' : 'Compare routes'} ↑</a>
        </div>
        <Photo name="port" alt={id ? 'Kontainer di kawasan pelabuhan' : 'Containers at a freight terminal'} />
      </section>
    </>
  )
}

export function Coffee({ id }) {
  const [taste, pick] = useState(0)
  const [cups, setCups] = useState(1)
  const menu = [
    [
      'West Lampung',
      'Kakao, gula aren',
      'Cocoa, palm sugar',
      'Moka pot',
      18 * cups + ' g / ' + 150 * cups + ' ml',
    ],
    ['Kintamani', 'Jeruk, melati', 'Citrus, jasmine', 'V60', 15 * cups + ' g / ' + 240 * cups + ' ml'],
    [
      'House Blend',
      'Karamel, kacang',
      'Caramel, hazelnut',
      'Latte',
      30 * cups + ' ml espresso + ' + 150 * cups + ' ml ' + (id ? 'susu' : 'milk'),
    ],
  ]
  const [bean, bahasa, en, method, recipe] = menu[taste]
  return (
    <>
      <section id="try" className="tasting">
        <div>
          <small>01 / {id ? 'PANDUAN RASA' : 'TASTE GUIDE'}</small>
          <h2>{id ? 'SUKA YANG MANA?' : 'PICK A FLAVOUR.'}</h2>
          <Choice
            options={id ? ['Pekat', 'Segar', 'Lembut'] : ['Bold', 'Bright', 'Smooth']}
            selected={taste}
            onPick={pick}
          />
          <label className="coffee-dose">
            {id ? 'Jumlah cangkir' : 'Cups'}{' '}
            <select value={cups} onChange={(e) => setCups(+e.target.value)}>
              {[1, 2, 3, 4].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>
        <output aria-live="polite">
          <small>TAKAR &nbsp; / &nbsp; BLEND 0{taste + 1}</small>
          <b>{bean}</b>
          <p>{id ? bahasa : en}</p>
          <span>
            {method} · {recipe}
          </span>
        </output>
      </section>
      <section className="sample-story" id="story">
        <div>
          <small>02 / {id ? 'KEDAI' : 'THE CAFÉ'}</small>
          <h2>{id ? 'MAMPIR PAGI INI.' : 'DROP IN EARLY.'}</h2>
          <p>
            {id
              ? 'Duduk dekat jendela, lihat proses sangrai dari balik meja bar, atau bawa pulang biji kopi favoritmu.'
              : 'Take a window seat, watch us roast behind the counter or take your favourite beans home.'}
          </p>
          <p>
            Bandar Lampung
            <br />
            {id ? 'Setiap hari' : 'Daily'} · 07.00 – 21.00
          </p>
        </div>
        <Photo name="cafe" alt={id ? 'Bar kopi Takar' : 'Takar espresso bar'} />
      </section>
    </>
  )
}
