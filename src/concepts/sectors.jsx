'use client'
import { useState } from 'react'

const covers = {
  nara: [
    'Nara Asri',
    'BANDUNG   /   01',
    ['Room to grow.', 'Ruang bertumbuh.'],
    ['Floor plans', 'Lihat denah'],
    ['Interiors', 'Interior'],
  ],
  sesaat: [
    'sesaat',
    'WEDDING ORGANIZER',
    ['A day of our own.', 'Sehari milik kita.'],
    ['Plan the day', 'Susun acara'],
    ['Album', 'Album'],
  ],
  lumi: [
    'lumi',
    'SKIN STUDIO',
    ['A moment for you.', 'Waktu untukmu.'],
    ['Pick a time', 'Pilih jadwal'],
    ['The studio', 'Ruang kami'],
  ],
  pilar: [
    'PILAR',
    '01 — 04   /   INDUSTRIAL',
    ['Built in stages.', 'Tahap demi tahap.'],
    ['Follow the build', 'Telusuri proyek'],
    ['Handover', 'Serah terima'],
  ],
  praba: [
    'Praba & Rekan',
    'JAKARTA   /   INDONESIA',
    ['Where to begin?', 'Mulai dari mana?'],
    ['Find a practice', 'Cari layanan'],
    ['Our office', 'Kantor kami'],
  ],
}

function Picture({ name, alt = '', eager = false }) {
  return (
    <img
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      src={'/images/concepts/' + name + '.webp'}
      width="758"
      height="502"
    />
  )
}

export function SectorHero({ code, id, live }) {
  const [brand, kicker, headline, action, story] = covers[code]
  const A = live ? 'a' : 'span',
    H = live ? 'h1' : 'strong',
    locale = Number(id)
  const split = headline[locale].lastIndexOf(' ')
  return (
    <div className={'edition cover-' + code}>
      <div className="edition-photo">
        <Picture name={code} eager={live || code === 'nara' || code === 'sesaat'} />
      </div>
      <div className="edition-bar">
        <b>
          {code === 'lumi' && <i aria-hidden="true">✳</i>}
          {brand}
        </b>
        <A href={live ? '#story' : undefined}>{story[locale]} ↘</A>
      </div>
      {code === 'sesaat' && (
        <div className="paper-print">
          <Picture name="flowers" />
        </div>
      )}
      <div className="edition-title">
        <span>{kicker}</span>
        <H>
          {headline[locale].slice(0, split)} <em>{headline[locale].slice(split + 1)}</em>
        </H>
        <A href={live ? '#try' : undefined}>
          {action[locale]} <i aria-hidden="true">↓</i>
        </A>
      </div>
      {code === 'pilar' && <div className="pillar-stripe" />}
      {code === 'nara' && <div className="nara-index">01 &nbsp; / &nbsp; 03</div>}
    </div>
  )
}

function Picks({ label, items, index, onPick }) {
  return (
    <div className="sector-picks" role="group" aria-label={label}>
      {items.map((item, i) => (
        <button key={item} type="button" aria-pressed={i === index} onClick={() => onPick(i)}>
          {item}
        </button>
      ))}
    </div>
  )
}

const units = [
  ['Aster', 45, 72, 1, 1],
  ['Damar', 72, 105, 2, 1],
  ['Cendana', 96, 144, 3, 2],
]
function Plan({ unit, id }) {
  const [, area, , rooms, baths] = units[unit]
  const labels = id
    ? ['Ruang keluarga', 'Dapur', 'Kamar', 'KM', 'Taman']
    : ['Living', 'Kitchen', 'Bed', 'Bath', 'Garden']
  const space = 300 / rooms
  return (
    <figure className="home-plan">
      <svg viewBox="0 0 360 295" role="img" aria-label={(id ? 'Skema tipe ' : 'Layout ') + area}>
        <g fill="none" stroke="currentColor" strokeWidth="3">
          <path d="M30 26H330V225H110 M76 225H30V26 M215 122V151 M215 178V225" />
          <path d={baths === 2 ? 'M215 178H232 M252 178H283 M303 178H330' : 'M215 178H260 M284 178H330'} />
          {Array.from({ length: rooms }, (_, i) => (
            <g key={i}>
              {i > 0 && <path d={`M${30 + i * space} 26v96`} />}
              <path d={`M${30 + i * space} 122h${space - 27}`} />
              <rect x={30 + (i + 0.5) * space - 18} y="38" width="36" height="46" strokeWidth="1" />
              <path d={`M${30 + (i + 0.5) * space - 18} 51h36`} strokeWidth="1" />
            </g>
          ))}
          {baths === 2 && <path d="M271 178V225" />}
          <path strokeWidth="1" d="M54 142v11h67v-11 M54 145h67 M274 131H293V155H286V138H274Z" />
          <path strokeDasharray="4 3" strokeWidth="1" d="M30 227v39h300v-40" />
        </g>
        <g fill="currentColor" textAnchor="middle" fontFamily="Arial" fontSize="12">
          {Array.from({ length: rooms }, (_, i) => (
            <text x={30 + (i + 0.5) * space} y="107" key={i}>
              {labels[2]} {i + 1}
            </text>
          ))}
          <text x="117" y="188">
            {labels[0]}
          </text>
          <text x="251" y="154">
            {labels[1]}
          </text>
          <text x={baths === 2 ? 244 : 272} y="206">
            {labels[3]}
          </text>
          {baths === 2 && (
            <text x="301" y="206">
              {labels[3]}
            </text>
          )}
          <text x="180" y="250">
            {labels[4]}
          </text>
        </g>
      </svg>
      <figcaption>
        {id ? 'Skema ruang, tanpa skala' : 'Illustration, not to scale'} &nbsp; / &nbsp; {area} m²
      </figcaption>
    </figure>
  )
}

export function Property({ id }) {
  const [unit, set] = useState(1)
  const [name, size, plot, rooms, baths] = units[unit]
  return (
    <>
      <section id="try" className="home-types">
        <div>
          <small>NARA ASRI &nbsp; / &nbsp; {id ? 'TIPE HUNIAN' : 'RESIDENCES'}</small>
          <h2>{id ? 'Pilih denah.' : 'Choose a layout.'}</h2>
          <Picks
            label={id ? 'Tipe rumah' : 'Homes'}
            items={units.map((u) => u[0])}
            index={unit}
            onPick={set}
          />
          <output aria-live="polite">
            <b>
              {name} / {size}
            </b>
            <span>
              {id ? 'Luas tanah' : 'Plot'} {plot} m² · {id ? 'Bangunan' : 'Floor area'} {size} m²
            </span>
            <span>
              {rooms} {id ? 'kamar tidur' : rooms === 1 ? 'bedroom' : 'bedrooms'} · {baths}{' '}
              {id ? 'kamar mandi' : baths === 1 ? 'bathroom' : 'bathrooms'}
            </span>
          </output>
        </div>
        <Plan unit={unit} id={id} />
        <details className="home-compare">
          <summary>{id ? 'Bandingkan semua tipe' : 'Compare all homes'}</summary>
          <table>
            <thead>
              <tr>
                {(id
                  ? ['Tipe', 'Rumah', 'Tanah', 'Kamar', 'KM']
                  : ['Type', 'Floor', 'Plot', 'Beds', 'Baths']
                ).map((text) => (
                  <th scope="col" key={text}>
                    {text}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {units.map(([type, floor, land, bed, bath], i) => (
                <tr key={type} data-current={i === unit}>
                  <th scope="row">{type}</th>
                  <td>{floor} m²</td>
                  <td>{land} m²</td>
                  <td>{bed}</td>
                  <td>{bath}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>
      <section id="story" className="home-story">
        <Picture
          name="living"
          alt={id ? 'Ruang keluarga yang terbuka ke taman' : 'A living room opening onto the garden'}
        />
        <div>
          <small>02 / INTERIOR</small>
          <h2>{id ? 'Taman di balik pintu.' : 'A garden at your door.'}</h2>
          <p>
            {id
              ? 'Pintu kaca geser membuka ruang keluarga ke taman. Ketiga tipe rumah mempertahankan sudut hijau ini, bahkan di denah paling ringkas.'
              : 'Sliding doors open the living room onto a private garden. All three floor plans keep this green space, even in the smallest home.'}
          </p>
        </div>
      </section>
    </>
  )
}

export function Wedding({ id }) {
  const [time, set] = useState(1)
  const [copy, copied] = useState('')
  const start = [9, 15, 17][time]
  const events = id
    ? ['Persiapan', 'Upacara', 'Foto keluarga', 'Resepsi', 'Penutup']
    : ['Getting ready', 'Ceremony', 'Family photos', 'Reception', 'Farewell']
  const times = [start - 2, start, start + 1, start + 2, start + 4].map(
    (h) => String(h).padStart(2, '0') + '.00',
  )
  return (
    <>
      <section id="try" className="wedding-plan">
        <div>
          <small>01 / {id ? 'HARI PERNIKAHAN' : 'THE WEDDING DAY'}</small>
          <h2>{id ? 'Janji di taman.' : 'Garden vows.'}</h2>
          <p>
            {id
              ? 'Pilih jam upacara untuk melihat urutan acara dari persiapan sampai pulang.'
              : 'Choose a ceremony time to plan the day, from getting ready to the last goodbye.'}
          </p>
          <Picks
            label={id ? 'Jam upacara' : 'Ceremony time'}
            items={['09.00', '15.00', '17.00']}
            index={time}
            onPick={(i) => {
              set(i)
              copied('')
            }}
          />
          <button
            type="button"
            className="agenda-copy"
            onClick={async () => {
              const text = events.map((e, i) => times[i] + '  ' + e).join('\n')
              try {
                await navigator.clipboard.writeText(text)
                copied('ok')
              } catch {
                copied(text)
              }
            }}
          >
            {copy === 'ok' ? (id ? 'Tersalin ✓' : 'Copied ✓') : id ? 'Salin susunan acara' : 'Copy timeline'}
          </button>
          {copy && copy !== 'ok' && (
            <textarea
              aria-label={id ? 'Salin manual' : 'Copy manually'}
              readOnly
              rows="5"
              onFocus={(e) => e.target.select()}
              value={copy}
            />
          )}
        </div>
        <output aria-live="polite">
          <b>{id ? 'Susunan acara' : 'Order of events'}</b>
          {events.map((e, i) => (
            <span key={e}>
              <i>{times[i]}</i>
              {e}
            </span>
          ))}
        </output>
      </section>
      <section id="story" className="wedding-story">
        <h2>{id ? 'Dari pagi hingga malam.' : 'From dawn to dusk.'}</h2>
        <figure>
          <Picture name="aisle" alt={id ? 'Lorong bunga menuju altar' : 'A flower-lined aisle'} />
          <figcaption>01 / {id ? 'Upacara di taman' : 'Garden ceremony'}</figcaption>
        </figure>
        <figure>
          <Picture name="feast" alt={id ? 'Meja resepsi diterangi lilin' : 'A candlelit reception table'} />
          <figcaption>02 / {id ? 'Makan malam bersama' : 'Dinner under the trees'}</figcaption>
        </figure>
      </section>
    </>
  )
}

export function Clinic({ id }) {
  const [day, pickDay] = useState(0),
    [slot, pickSlot] = useState(null)
  const days = id ? ['Selasa', 'Kamis', 'Sabtu'] : ['Tuesday', 'Thursday', 'Saturday']
  const slots = [
    ['10.00', '13.30', '16.00'],
    ['09.00', '11.30', '15.00'],
    ['10.30', '12.00', '13.00'],
  ]
  const start = slots[day][slot]
  const end =
    start &&
    (start.endsWith('.30')
      ? String(Number(start.slice(0, 2)) + 1).padStart(2, '0') + '.00'
      : start.slice(0, 2) + '.30')
  return (
    <>
      <section id="try" className="clinic-plan">
        <div>
          <small>LUMI / 01</small>
          <h2>{id ? 'Kunjungan pertama.' : 'Your first visit.'}</h2>
          <p>
            {id
              ? 'Pilih hari dan waktu untuk sesi perkenalan selama 30 menit. Ini hanya contoh jadwal.'
              : 'Choose a day and time for a 30-minute introduction. This is a sample schedule.'}
          </p>
        </div>
        <div className="clinic-book">
          <Picks
            label={id ? 'Hari' : 'Day'}
            items={days}
            index={day}
            onPick={(i) => {
              pickDay(i)
              pickSlot(null)
            }}
          />
          <Picks label={id ? 'Jam' : 'Time'} items={slots[day]} index={slot} onPick={pickSlot} />
          <output aria-live="polite">
            {slot === null
              ? id
                ? 'Pilih jam kunjungan'
                : 'Choose a time'
              : days[day] + ' · ' + start + ' – ' + end + ' WIB'}
          </output>
          {slot !== null && (
            <button type="button" className="clinic-reset" onClick={() => pickSlot(null)}>
              {id ? 'Batal pilih jam' : 'Clear time'}
            </button>
          )}
        </div>
      </section>
      <section id="story" className="clinic-story">
        <Picture name="lobby" alt={id ? 'Meja penerima tamu Lumi' : 'Lumi reception desk'} />
        <div>
          <small>LUMI / 02</small>
          <h2>{id ? 'Masuk, duduk, cerita.' : 'Come in. Take a seat.'}</h2>
          <p>
            {id
              ? 'Temui tim di meja resepsionis, lalu lanjutkan percakapan di ruang konsultasi pribadi. Pendamping bisa menunggu di lounge.'
              : 'Meet the team at reception before moving into a private consultation room. Friends and family can wait in the lounge.'}
          </p>
        </div>
      </section>
    </>
  )
}

export function Construction({ id }) {
  const [stage, set] = useState(0)
  const entries = id
    ? [
        ['Tapak', 'Tim memetakan batas gudang, jalur kendaraan proyek dan posisi area bongkar muat.'],
        [
          'Struktur',
          'Kolom dan rangka atap membentuk bentang utama gudang. Tim mencatat hasil inspeksi setiap zona.',
        ],
        ['Selubung', 'Fasad metal, pintu muat dan kanopi dipasang. Aksen kuning menandai akses utama.'],
        [
          'Serah terima',
          'Tim meninjau ruang bersama pengelola, mencatat pekerjaan tersisa dan menyerahkan berkas proyek.',
        ],
      ]
    : [
        ['Site', 'The team maps the building footprint, site access and loading areas.'],
        [
          'Structure',
          'Columns and roof trusses define the main span. The team records inspection results for each zone.',
        ],
        ['Envelope', 'Metal cladding, dock doors and canopies go in. Yellow panels mark the entrance.'],
        [
          'Handover',
          'The team walks the building with the operator, logs remaining tasks and hands over the project record.',
        ],
      ]
  return (
    <>
      <section id="try" className="site-log">
        <div>
          <small>PK—07 &nbsp; / &nbsp; {id ? 'CATATAN LAPANGAN' : 'FIELD NOTES'}</small>
          <h2>{id ? 'JURNAL PROYEK' : 'PROJECT LOG'}</h2>
          <Picks
            label={id ? 'Tahap' : 'Stage'}
            items={entries.map(([label], i) => '0' + (i + 1) + ' / ' + label)}
            index={stage}
            onPick={set}
          />
        </div>
        <output aria-live="polite">
          <div className="log-illustration">
            <b>0{stage + 1}</b>
            <svg
              viewBox="0 0 230 124"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M7 81L126 48L222 80L100 116Z" strokeDasharray={stage ? '' : '4 4'} />
              {stage >= 1 && (
                <path d="M7 81V38L126 6V48 M222 80V37L100 73V116 M100 73L7 38 M126 6L222 37 M46 70V27L140 61V104 M86 59V17L181 49V92" />
              )}
              {stage >= 2 && (
                <path
                  fill="var(--b)"
                  d="M7 38V81L100 116L222 80V37L126 6L7 38L100 73L222 37 M100 73V116 M18 48L88 74V83L18 57Z"
                />
              )}
              {stage === 3 && (
                <path
                  fill="currentColor"
                  d="M114 111V84L138 77V104Z M151 100V73L175 66V93Z M188 89V62L212 55V82Z"
                />
              )}
            </svg>
          </div>
          <div className="log-track">
            {entries.map(([name], i) => (
              <i aria-hidden="true" key={name} className={i <= stage ? 'filled' : ''} />
            ))}
          </div>
          <strong>{entries[stage][0]}</strong>
          <p>{entries[stage][1]}</p>
        </output>
      </section>
      <section id="story" className="site-finish">
        <Picture
          name="depot"
          alt={id ? 'Gudang dengan pintu masuk kuning' : 'Warehouse with yellow entrance'}
        />
        <div>
          <small>04 / {id ? 'SERAH TERIMA' : 'HANDOVER'}</small>
          <h2>{id ? 'GUDANG 07' : 'DEPOT 07'}</h2>
          <p>
            {id
              ? 'Dari luar, warna pintu masuk memandu pengemudi menuju kantor penerimaan. Di balik fasad, area bongkar muat dipisahkan dari ruang administrasi.'
              : 'The yellow entrance leads drivers to reception. Behind the cladding, the loading docks are separated from the administration wing.'}
          </p>
        </div>
      </section>
    </>
  )
}

export function Law({ id }) {
  const [topic, set] = useState(0)
  const topics = id
    ? [
        [
          'Membuka usaha',
          'Korporasi',
          'Siapa yang akan terlibat dalam usaha dan bagaimana peran masing-masing?',
          'Ceritakan rencana usaha dan hal yang ingin disepakati para pendiri.',
        ],
        [
          'Menjalin kemitraan',
          'Kontrak komersial',
          'Apa yang diharapkan kedua pihak dari kerja sama ini?',
          'Bahas lingkup pekerjaan, jadwal dan cara berkomunikasi.',
        ],
        [
          'Menangani perselisihan',
          'Penyelesaian sengketa',
          'Kapan perbedaan pendapat pertama kali muncul?',
          'Susun urutan peristiwa dan tujuan pertemuan.',
        ],
      ]
    : [
        [
          'Starting a business',
          'Corporate',
          'Who will take part and what role will each person play?',
          'Describe the business and what the founders want to agree on.',
        ],
        [
          'Working with a partner',
          'Commercial contracts',
          'What does each party expect from the partnership?',
          'Discuss the scope, timeline and ways to communicate.',
        ],
        [
          'Managing a dispute',
          'Dispute resolution',
          'When did the disagreement first arise?',
          'Outline the timeline and your goals for the meeting.',
        ],
      ]
  return (
    <>
      <section id="try" className="practice">
        <div>
          <small>{id ? 'BIDANG LAYANAN' : 'PRACTICE AREAS'}</small>
          <h2>{id ? 'Apa topikmu?' : 'What brings you here?'}</h2>
          <Picks
            label={id ? 'Topik konsultasi' : 'Meeting topic'}
            items={topics.map((x) => x[0])}
            index={topic}
            onPick={set}
          />
        </div>
        <output aria-live="polite">
          <small>
            {id ? 'AGENDA PERTEMUAN' : 'MEETING AGENDA'} / 0{topic + 1}
          </small>
          <b>{topics[topic][1]}</b>
          <p>{topics[topic][2]}</p>
          <p>{topics[topic][3]}</p>
        </output>
        <div className="law-check" key={topic}>
          <strong>{id ? 'Catatan untuk dibawa' : 'What to bring'}</strong>
          {(id
            ? [
                ['Nama para pendiri', 'Pembagian peran', 'Rencana kegiatan'],
                ['Rancangan kerja sama', 'Pembagian tugas', 'Tenggat utama'],
                ['Kronologi singkat', 'Daftar pihak terkait', 'Tujuan pertemuan'],
              ]
            : [
                ['Founder names', 'Proposed roles', 'Planned activities'],
                ['Draft agreement', 'Responsibilities', 'Key dates'],
                ['Brief timeline', 'Parties involved', 'Meeting goals'],
              ])[topic].map((item) => (
            <label key={item}>
              <input type="checkbox" />
              {item}
            </label>
          ))}
        </div>
      </section>
      <section id="story" className="law-office">
        <div>
          <small>PRABA & REKAN / JAKARTA</small>
          <h2>{id ? 'Ruang percakapan.' : 'Room for discussion.'}</h2>
          <p>
            {id
              ? 'Pertemuan dimulai dengan mendengar cerita di balik usaha Anda. Agenda di atas memberi gambaran percakapan awal. Tidak ada dokumen atau informasi pribadi yang dikumpulkan.'
              : 'The first meeting begins with the story behind your business. The agenda above illustrates an opening conversation. No documents or personal details are collected.'}
          </p>
        </div>
        <Picture name="study" alt={id ? 'Ruang pertemuan pribadi' : 'Private meeting room'} />
      </section>
    </>
  )
}
