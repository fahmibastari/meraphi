'use client'
import { useState } from 'react'

const covers = {
  laju: [
    'LAJU',
    'RESTORATION   /   Nº 074',
    ['Back in', 'Kembali'],
    ['motion.', 'melaju.'],
    ['Test the dials', 'Uji panel'],
    ['Interior', 'Interior'],
  ],
  nadi: [
    'nadi',
    'EAU DE PARFUM   /   50 ML',
    ['After', 'Sehabis'],
    ['rain.', 'hujan.'],
    ['Trace the scent', 'Ikuti aroma'],
    ['Ingredients', 'Bahan'],
  ],
  timur: [
    'Timur Trips',
    '01   /   BROMO',
    ['Before', 'Sebelum'],
    ['sunrise.', 'fajar.'],
    ['Plan the morning', 'Lihat rute'],
    ['Field notes', 'Catatan'],
  ],
  sumi: [
    'SUMI',
    'ROBATA   /   JAKARTA',
    ['Over', 'Di atas'],
    ['embers.', 'bara.'],
    ['Set the table', 'Susun menu'],
    ['The grill', 'Dapur'],
  ],
  raut: [
    'raut.',
    '01   /   WALNUT',
    ['A quiet', 'Sudut'],
    ['corner.', 'teduh.'],
    ['Choose fabric', 'Pilih bahan'],
    ['Workshop', 'Bengkel'],
  ],
}
function Print({ name, alt = '', priority = false }) {
  return (
    <img
      src={'/images/concepts/' + name + '.webp'}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      width="758"
      height="502"
    />
  )
}
export function StudioHero({ code, id, live }) {
  const n = +id,
    [brand, series, first, last, action, story] = covers[code]
  const A = live ? 'a' : 'span',
    H = live ? 'h1' : 'strong'
  return (
    <div className={'atelier at-' + code}>
      <div className="at-image">
        <Print name={code} priority={live || code === 'laju' || code === 'nadi'} />
      </div>
      <div className="at-top">
        <b>
          {code === 'timur' && (
            <svg aria-hidden="true" viewBox="0 0 48 24">
              <path fill="currentColor" d="M0 24 16 0l8 12 8-12 16 24H34l-10-9-10 9Z" />
            </svg>
          )}
          {brand}
        </b>
        <A href={live ? '#story' : undefined}>{story[n]} ↘</A>
      </div>
      <div className="at-copy">
        <small>{series}</small>
        <H>
          {first[n]} <em>{last[n]}</em>
        </H>
        <A href={live ? '#try' : undefined}>
          {action[n]} <i>↓</i>
        </A>
      </div>
      {code === 'laju' && (
        <div className="at-race" aria-hidden="true">
          5 MT &nbsp; / &nbsp; 1974
        </div>
      )}
      {code === 'nadi' && (
        <div className="at-seal" aria-hidden="true">
          № 03
        </div>
      )}
      {code === 'timur' && (
        <div className="at-compass" aria-hidden="true">
          N<span>✦</span>
        </div>
      )}
      {code === 'sumi' && (
        <div className="at-kanji" aria-hidden="true">
          炭
        </div>
      )}
      {code === 'raut' && (
        <div className="at-index" aria-hidden="true">
          A—01
        </div>
      )}
    </div>
  )
}
function Picks({ label, items, value, set }) {
  return (
    <div className="sector-picks" role="group" aria-label={label}>
      {items.map((item, i) => (
        <button key={item} type="button" aria-pressed={value === i} onClick={() => set(i)}>
          {item}
        </button>
      ))}
    </div>
  )
}

export function Garage({ id }) {
  const [gear, shift] = useState(1),
    [rpm, rev] = useState(2400)
  const speed = Math.round((rpm * 1.91 * 60) / (1000 * 3.9 * [3.6, 2.1, 1.4, 1, 0.84][gear]))
  return (
    <>
      <section id="try" className="at-dash">
        <div>
          <small>LAJU / 01 &nbsp; · &nbsp; 5 MT</small>
          <h2>{id ? 'Di balik kemudi.' : 'Behind the wheel.'}</h2>
          <p>
            {id
              ? 'Pilih gigi, lalu geser putaran mesin. Panel ini menyimulasikan rasio transmisi coupé 1974 di meja uji.'
              : 'Select a gear and adjust engine speed. This bench simulation models the gearing of a 1974 coupé.'}
          </p>
          <Picks label={id ? 'Gigi' : 'Gear'} items={['1', '2', '3', '4', '5']} value={gear} set={shift} />
          <label className="at-range">
            {rpm} RPM
            <input
              aria-label="RPM"
              type="range"
              value={rpm}
              min="800"
              max="6000"
              step="100"
              onChange={(e) => rev(+e.target.value)}
            />
          </label>
        </div>
        <output aria-live="polite" className="at-dial">
          <svg viewBox="0 0 300 234" aria-hidden="true">
            {Array.from({ length: 61 }, (_, i) => (
              <g key={i} transform={'rotate(' + (i * 4 - 120) + ' 150 150)'}>
                <path
                  d={i % 10 ? 'M150 13v9' : 'M150 13v19'}
                  stroke={i >= 50 ? '#ff5636' : '#f0efdf'}
                  strokeWidth={i % 10 ? 1.5 : 4}
                />
                {!(i % 10) && (
                  <text
                    x="150"
                    y="53"
                    textAnchor="middle"
                    transform={'rotate(' + (120 - i * 4) + ' 150 46)'}
                    fill="currentColor"
                  >
                    {i / 10}
                  </text>
                )}
              </g>
            ))}
            <path
              className="at-hand"
              style={{ transform: 'rotate(' + (rpm / 25 - 120) + 'deg)' }}
              d="M148 171L149 33H151L153 171Z"
              fill="#ff5636"
            />
            <circle cx="150" cy="150" r="9" fill="#f1eadb" />
            <text x="150" y="184" fontSize="10" fill="currentColor" textAnchor="middle">
              RPM × 1000
            </text>
          </svg>
          <b>
            {speed} <i>km/h</i>
          </b>
        </output>
      </section>
      <section id="story">
        <Print
          name="wheel"
          alt={id ? 'Setir kayu di kabin kulit merah' : 'Wood steering wheel and red leather upholstery'}
        />
        <div>
          <small>02 / INTERIOR</small>
          <h2>{id ? 'Jejak tangan.' : 'Signs of use.'}</h2>
          <p>
            {id
              ? 'Pada proyek 074, kami mempertahankan gurat usia di lingkar kemudi. Jahitan jok kulit merah mengikuti pola asli, sementara instrumen analog dikalibrasi ulang.'
              : 'For project 074 we kept the worn grain on the wheel, stitched red leather to the original pattern and recalibrated the analogue instruments.'}
          </p>
        </div>
      </section>
    </>
  )
}

export function Fragrance({ id }) {
  const [phase, pick] = useState(0)
  const notes = id
    ? [
        ['Bergamot', 'Kulit jeruk yang baru dipilin. Segar dan sedikit getir.'],
        ['Melati', 'Kelopak putih yang masih basah memberi kesan lembut.'],
        ['Cendana', 'Jejak kayu yang hangat dan dekat dengan kulit.'],
      ]
    : [
        ['Bergamot', 'The bright, bittersweet snap of a freshly twisted peel.'],
        ['Jasmine', 'Dew on white petals softens the citrus.'],
        ['Sandalwood', 'Warm wood lingers close to the skin.'],
      ]
  return (
    <>
      <section id="try" className={'at-essence phase-' + phase}>
        <div>
          <small>03 / EAU DE PARFUM</small>
          <h2>{id ? 'Wangi yang berubah.' : 'A scent unfolds.'}</h2>
          <p>
            {id
              ? 'Pilih waktu setelah semprotan pertama untuk membayangkan tiap lapisan aroma.'
              : 'Pick a moment after the first spray to explore each layer of scent.'}
          </p>
          <Picks label={id ? 'Waktu' : 'Time'} items={['00:00', '00:30', '04:00']} value={phase} set={pick} />
        </div>
        <output aria-live="polite">
          <div className="at-bloom" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <i key={i} style={{ '--petal': i }} />
            ))}
          </div>
          <b>{notes[phase][0]}</b>
          <span>{notes[phase][1]}</span>
        </output>
      </section>
      <section id="story">
        <div>
          <small>NADI / Nº 03</small>
          <h2>{id ? 'Ingatan akan hujan.' : 'A memory of rain.'}</h2>
          <p>
            {id
              ? 'Sehabis Hujan berawal dari tiga hal di halaman rumah. Jeruk di tangan, melati di pagar, dan bangku kayu yang mulai kering.'
              : 'After Rain began with three things in a courtyard. A citrus fruit in hand, jasmine on the fence and a wooden bench drying in the sun.'}
          </p>
        </div>
        <Print
          name="notes"
          alt={id ? 'Jeruk, melati dan serutan kayu' : 'Citrus, jasmine and wood shavings'}
        />
      </section>
    </>
  )
}

export function Trip({ id }) {
  const [index, pick] = useState(1)
  const hours = ['03.00', '05.15', '06.30', '08.00']
  const stops = id
    ? [
        ['Titik jemput', 'Bertemu di lobi penginapan saat desa masih gelap.'],
        ['Bukit pandang', 'Menunggu garis cahaya pertama di atas kaldera.'],
        ['Lautan pasir', 'Melintasi pasir vulkanik dengan jip dan berhenti untuk memotret.'],
        ['Sarapan', 'Kembali ke desa untuk sepiring nasi hangat dan kopi.'],
      ]
    : [
        ['Pick-up', 'Meet in the lodge lobby while the village sleeps.'],
        ['Lookout', 'Watch the first light spill over the caldera.'],
        ['Sea of sand', 'Cross the volcanic plain by jeep and stop for photographs.'],
        ['Breakfast', 'Return to the village for hot rice and coffee.'],
      ]
  return (
    <>
      <section className="at-trail" id="try">
        <div>
          <small>BROMO / {id ? 'JAWA TIMUR' : 'EAST JAVA'}</small>
          <h2>{id ? 'Satu pagi. Empat titik.' : 'One morning. Four stops.'}</h2>
          <label className="at-range">
            {id ? 'Geser waktu perjalanan' : 'Move along the route'}
            <input
              type="range"
              min="0"
              max="3"
              step="1"
              value={index}
              aria-valuetext={hours[index] + ' WIB'}
              onChange={(e) => pick(+e.target.value)}
            />
          </label>
          <div className="at-times">
            {hours.map((h, i) => (
              <button type="button" key={h} onClick={() => pick(i)} aria-pressed={i === index}>
                {h}
              </button>
            ))}
          </div>
        </div>
        <output aria-live="polite" data-step={index}>
          <Print name={index < 2 ? 'timur' : 'jeep'} />
          <span>{hours[index]} WIB</span>
          <b>{stops[index][0]}</b>
          {stops[index][1]}
        </output>
      </section>
      <section id="story">
        <Print name="jeep" alt={id ? 'Jip melintasi lautan pasir' : 'A jeep on the volcanic plain'} />
        <div>
          <small>TIMUR TRIPS / 01</small>
          <h2>{id ? 'Berangkat berempat.' : 'Four on the road.'}</h2>
          <p>
            {id
              ? 'Satu jip untuk empat tamu. Pemandu menjemput di kawasan Cemoro Lawang, membawa termos kopi, lalu mengantar pulang setelah sarapan. Jadwal contoh mengikuti cuaca.'
              : 'Four guests share one jeep. Your guide meets you in Cemoro Lawang with a flask of coffee and brings you back after breakfast. Sample times depend on the weather.'}
          </p>
        </div>
      </section>
    </>
  )
}

export function Dinner({ id }) {
  const [main, choose] = useState(0),
    [tea, drink] = useState(0),
    [people, count] = useState(2)
  const dishes = ['Unagi don', 'Yakitori', 'Nasu miso'],
    drinks = ['Hojicha', 'Yuzu soda']
  const food = [148000, 98000, 76000][main],
    cup = tea ? 36000 : 22000
  const money = (n) => 'Rp' + n.toLocaleString('id-ID')
  return (
    <>
      <section id="try" className="at-supper">
        <div>
          <small>SUMI / 17.00 — 22.00</small>
          <h2>{id ? 'Meja malam ini.' : 'Tonight’s table.'}</h2>
          <p>{id ? 'Pilih satu set untuk setiap tamu.' : 'Choose the same set for each guest.'}</p>
          <Picks label={id ? 'Menu utama' : 'Main course'} items={dishes} value={main} set={choose} />
          <Picks label={id ? 'Minuman' : 'Drink'} items={drinks} value={tea} set={drink} />
          <label>
            {id ? 'Jumlah tamu' : 'Guests'}{' '}
            <select value={people} onChange={(e) => count(+e.target.value)}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>
        <output aria-live="polite">
          <small>SUMI ROBATA &nbsp; / &nbsp; 07</small>
          <span>
            {people} × {dishes[main]} <i>{money(food * people)}</i>
          </span>
          <span>
            {people} × {drinks[tea]} <i>{money(cup * people)}</i>
          </span>
          <b>
            Total <i>{money((food + cup) * people)}</i>
          </b>
          <small>{id ? 'Harga simulasi, sudah termasuk pajak' : 'Sample prices, tax included'}</small>
        </output>
      </section>
      <section id="story">
        <Print
          name="rice"
          alt={id ? 'Semangkuk unagi panggang dan acar' : 'Grilled eel rice bowl with pickles'}
        />
        <div>
          <small>01 / UNAGI DON</small>
          <h2>{id ? 'Lapis demi lapis.' : 'One brush at a time.'}</h2>
          <p>
            {id
              ? 'Di konter kami, saus tare dioleskan tipis setiap kali unagi dibalik. Nasi panas, acar lobak dan irisan mentimun menunggu di sebelah panggangan.'
              : 'At the counter we brush on a thin layer of tare each time the eel turns. Steamed rice, pickled daikon and cucumber wait beside the grill.'}
          </p>
        </div>
      </section>
    </>
  )
}

export function Chair({ id }) {
  const [fabric, select] = useState(0),
    [measure, toggle] = useState(false)
  const materials = id ? ['Bouclé krem', 'Beludru zaitun'] : ['Cream bouclé', 'Olive velvet']
  return (
    <>
      <section id="try" className="at-chair">
        <figure>
          <Print name={fabric ? 'moss' : 'linen'} alt={'A—01 / ' + materials[fabric]} />
          {measure && (
            <figcaption>
              <span>78 cm</span>
              <span>74 cm</span>
            </figcaption>
          )}
        </figure>
        <div>
          <small>RAUT / A—01</small>
          <h2>{id ? 'Kursi Lengkung.' : 'Arc chair.'}</h2>
          <Picks label={id ? 'Pelapis' : 'Upholstery'} items={materials} value={fabric} set={select} />
          <output aria-live="polite">
            <b>{materials[fabric]}</b> · {fabric ? 'Rp4.850.000' : 'Rp4.500.000'}
            {measure && (
              <span>{id ? 'Lebar 78 · Dalam 82 · Tinggi 74 cm' : 'Width 78 · Depth 82 · Height 74 cm'}</span>
            )}
          </output>
          <button className="at-size" type="button" aria-pressed={measure} onClick={() => toggle(!measure)}>
            {measure ? '−' : '+'} {id ? 'Ukuran kursi' : 'Chair dimensions'}
          </button>
        </div>
      </section>
      <section id="story">
        <div>
          <small>02 / JEPARA</small>
          <h2>{id ? 'Mengikuti serat.' : 'With the grain.'}</h2>
          <p>
            {id
              ? 'Di bengkel Jepara, perajin membulatkan setiap sudut sandaran dengan tangan. Minyak alami menonjolkan perbedaan serat pada tiap potong kayu walnut.'
              : 'In the Jepara workshop, makers round each edge by hand. A coat of oil brings out the distinct grain of every piece of walnut.'}
          </p>
        </div>
        <Print name="wood" alt={id ? 'Perajin menghaluskan kayu walnut' : 'Maker sanding walnut'} />
      </section>
    </>
  )
}
