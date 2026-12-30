'use client'
import { useState } from 'react'

function tools({ live, id }) {
  return { B: live ? 'button' : 'span', H: live ? 'h1' : 'strong', t: (a, b) => (id ? a : b) }
}
const rp = (v) =>
  'Rp' +
  Math.round(v)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
function Shot({ name, live, alt = '' }) {
  return (
    <img
      className="pf-img"
      width="620"
      height="620"
      src={'/images/concepts/' + name + '.webp'}
      loading={live ? 'eager' : 'lazy'}
      alt={alt}
    />
  )
}
function Choices({ p, values, active, choose, locked = [], label }) {
  const { B } = tools(p)
  return (
    <div className="pf-choices" role={p.live ? 'group' : undefined} aria-label={label}>
      {values.map((label, i) => (
        <B
          key={i}
          aria-pressed={active === i}
          disabled={p.live && locked.includes(i)}
          onClick={p.live ? () => choose(i) : undefined}
        >
          {label}
        </B>
      ))}
    </div>
  )
}
function Step({ p, label, value, change, min = 1, max = 8, step = 1 }) {
  const { B, t } = tools(p)
  return (
    <div className="pf-step">
      <span>{label}</span>
      <B
        aria-label={t('Kurangi ', 'Decrease ') + label}
        disabled={p.live && value <= min}
        onClick={p.live ? () => change(Math.max(min, value - step)) : undefined}
      >
        −
      </B>
      <b>{value}</b>
      <B
        aria-label={t('Tambah ', 'Increase ') + label}
        disabled={p.live && value >= max}
        onClick={p.live ? () => change(Math.min(max, value + step)) : undefined}
      >
        +
      </B>
    </div>
  )
}

function Rali(p) {
  const { H, t } = tools(p)
  const [club, setClub] = useState(0),
    [court, setCourt] = useState(0),
    [slot, pick] = useState(1),
    [count, split] = useState(4)
  const blocked = (club * 2 + court + 2) % 4
  const amount = 180000 + club * 60000 + court * 30000 + (slot > 1 ? 60000 : 0)
  function switchCourt(c, k) {
    setClub(c)
    setCourt(k)
    if (slot === (c * 2 + k + 2) % 4) pick((slot + 1) % 4)
  }
  return (
    <div className="pf rali">
      <div className="rali-cover">
        <Shot name="rali" live={p.live} />
        <H>
          rali<span>.</span>
        </H>
        <span>PADEL CLUB &nbsp; / &nbsp; LAMPUNG</span>
      </div>
      <div className="rali-board">
        <div className="pf-between">
          <b>01 ∕ {t('Pesan lapangan', 'Book a court')}</b>
          <small>60 MIN</small>
        </div>
        <Choices
          p={p}
          label={t('Cabang', 'Club')}
          values={['Pahoman', 'Way Halim']}
          active={club}
          choose={(v) => switchCourt(v, court)}
        />
        <Choices
          p={p}
          label={t('Lapangan', 'Court')}
          values={['Court A', 'Court B']}
          active={court}
          choose={(v) => switchCourt(club, v)}
        />
        <small>{t('Sabtu · Pilih jam', 'Saturday · Pick a time')}</small>
        <Choices
          p={p}
          values={['15.00', '16.00', '17.00', '18.00']}
          active={slot}
          choose={pick}
          locked={[blocked]}
        />
        <Step p={p} label={t('Pemain', 'Players')} min={2} max={4} value={count} change={split} />
        <div className="rali-price">
          <small>
            {rp(amount)} ÷ {count}
          </small>
          <output>
            {rp(amount / count)} <em>/ {t('orang', 'each')}</em>
          </output>
        </div>
      </div>
    </div>
  )
}

function Smash(p) {
  const { B, H, t } = tools(p)
  const [wins, set] = useState([null, null, null])
  const teams = ['Orbit', 'Falcon', 'Tiger', 'Lima']
  function match(n, a, b) {
    return (
      <div className="sm-match">
        <small>{n < 2 ? 'SF 0' + (n + 1) : 'FINAL'}</small>
        <Choices
          p={p}
          active={wins[n] === null ? -1 : [a, b].indexOf(wins[n])}
          values={[a, b].map((k) => teams[k] || '—')}
          locked={a === null || b === null ? [0, 1] : []}
          choose={(i) => {
            const copy = [...wins]
            copy[n] = [a, b][i]
            if (n < 2 && copy[n] !== wins[n]) copy[2] = null
            set(copy)
          }}
        />
      </div>
    )
  }
  return (
    <div className="pf smash">
      <div className="sm-photo">
        <Shot name="smash" live={p.live} />
        <small>BADMINTON / OPEN CUP</small>
        <H>
          Smash
          <br />
          Arena<span>✦</span>
        </H>
        <p>{t('Ketuk nama pemenang setiap laga.', 'Pick the winner of each match.')}</p>
      </div>
      <div className="sm-grid">
        <div>
          {match(0, 0, 1)}
          {match(1, 2, 3)}
        </div>
        {match(2, wins[0], wins[1])}
      </div>
      <div className="pf-between sm-win">
        <output>
          {t('Juara', 'Winner')} &nbsp; / &nbsp; {teams[wins[2]] || '—'}
        </output>
        <B onClick={p.live ? () => set([null, null, null]) : undefined}>↺ {t('Ulang', 'Reset')}</B>
      </div>
    </div>
  )
}

function Napas(p) {
  const { H, B, t } = tools(p)
  const [athlete, who] = useState(0),
    [index, review] = useState(4)
  const times = [
    [3972, 3892, null, 3712, 3580],
    [4150, null, 3931, null, 3785],
    [3670, 3614, 3650, 3517, 3512],
  ][athlete]
  const result = times[index]
  return (
    <div className="pf napas">
      <Shot name="napas" live={p.live} />
      <div className="pf-between np-top">
        <H>≈ napas</H>
        <small>50 M / {t('GAYA BEBAS', 'FREESTYLE')}</small>
      </div>
      <Choices
        p={p}
        values={['Dina', 'Rio', 'Lia']}
        active={athlete}
        choose={(i) => {
          who(i)
          review(4)
        }}
      />
      <div className="np-result">
        <span>
          {t('Kehadiran', 'Attendance')} {times.filter(Boolean).length}/5 &nbsp; · &nbsp;{' '}
          {t('Sesi', 'Session')} 0{index + 1}
        </span>
        <output>{result ? (result / 100).toFixed(2) + ' s' : t('Absen', 'Absent')}</output>
      </div>
      <div className="np-graph">
        {times.map((time, i) => (
          <B
            key={i}
            onClick={p.live ? () => review(i) : undefined}
            aria-pressed={i === index}
            style={{ '--rise': time ? (4340 - time) / 10 + '%' : '7%' }}
          >
            <i />
            <b>0{i + 1}</b>
          </B>
        ))}
      </div>
    </div>
  )
}

function Temu(p) {
  const { H, B, t } = tools(p)
  const [level, pick] = useState(0),
    [joined, join] = useState(null)
  const on = joined === level
  return (
    <div className="pf temu">
      <div className="tm-brand">
        <H>
          Temu<span>✳</span>
        </H>
        <b>
          TENNIS
          <br />
          SOCIAL CLUB
        </b>
      </div>
      <div className="tm-pic">
        <Shot name="temu" live={p.live} />
        <span>2×2</span>
      </div>
      <div className="tm-play">
        <em>{t('Cari teman main.', 'Find your four.')}</em>
        <Choices
          p={p}
          values={[t('Pemula', 'Beginner'), t('Menengah', 'Intermediate')]}
          active={level}
          choose={pick}
        />
        <b>{level ? t('Minggu · 16.00', 'Sunday · 16.00') : t('Sabtu · 08.00', 'Saturday · 08.00')}</b>
        <div className="tm-team">
          {(level ? ['F', 'N', 'K'] : ['A', 'M', 'R']).map((v) => (
            <i key={v}>{v}</i>
          ))}
          <i>{on ? t('Aku', 'Me') : '?'}</i>
          <output>{on ? 4 : 3}/4</output>
        </div>
        <B className="tm-join" aria-pressed={on} onClick={p.live ? () => join(on ? null : level) : undefined}>
          {on
            ? t('Batal ikut', 'Leave session')
            : joined === null
              ? t('Ikut main ↗', 'Join session ↗')
              : t('Pindah sesi ↗', 'Change session ↗')}
        </B>
      </div>
    </div>
  )
}

function Serambi(p) {
  const { H, B, t } = tools(p)
  const [view, pick] = useState(0),
    [nights, stay] = useState(2)
  const names = [t('Kabin', 'Cabin'), t('Kamar', 'Bedroom'), t('Kolam', 'Pool')]
  return (
    <div className="pf serambi">
      <Shot name={['serambi', 'bilik', 'kolam'][view]} live={p.live} alt={names[view]} />
      <div className="pf-between sr-brand">
        <b>△ SERAMBI</b>
        <small>PUNCAK · 0{view + 1} / 03</small>
      </div>
      <div className="sr-copy">
        <H>
          {
            [
              t('Pulang ke hening.', 'A quiet return.'),
              t('Tidur di awan.', 'Sleep in the clouds.'),
              t('Pagi di tepi rimba.', 'By the forest.'),
            ][view]
          }
        </H>
        <span>
          {
            [
              t('Satu vila pribadi · 4 tamu', 'One private cabin · 4 guests'),
              t('2 kamar · Tempat tidur king', '2 bedrooms · King beds'),
              t('Kolam pribadi · Dek kayu', 'Private pool · Timber deck'),
            ][view]
          }
        </span>
      </div>
      <div className="sr-menu">
        {names.map((v, i) => (
          <B key={i} aria-pressed={i === view} onClick={p.live ? () => pick(i) : undefined}>
            0{i + 1} &nbsp; {v}
          </B>
        ))}
      </div>
      <div className="sr-strip pf-between">
        <Step p={p} label={t('Malam', 'Nights')} value={nights} change={stay} max={14} />
        <output>{rp(nights * 1450000)}</output>
      </div>
    </div>
  )
}

function Kunci(p) {
  const { H, B, t } = tools(p)
  const [staff, role] = useState(0),
    [status, update] = useState([0, 0, 0])
  const tasks = [
    t('Handuk bersih', 'Fresh towels'),
    t('Rapikan kamar', 'Room cleaning'),
    t('Isi air minum', 'Drinking water'),
  ]
  const state = [
    t('Minta', 'Request'),
    t('Menunggu', 'Queued'),
    t('Dikerjakan', 'In progress'),
    t('Selesai', 'Done'),
  ]
  return (
    <div className="pf kunci">
      <div className="ku-photo">
        <Shot name="kunci" live={p.live} />
        <H>
          Kunci<em>07</em>
        </H>
      </div>
      <div className="ku-list">
        <Choices p={p} active={staff} choose={role} values={[t('Tamu', 'Guest'), t('Staf', 'Staff')]} />
        <p>{staff ? t('Tugas kamar 07', 'Room 07 tasks') : t('Perlu bantuan?', 'Need anything?')}</p>
        {tasks.map((task, i) => {
          const s = status[i],
            disabled = staff ? s === 0 || s === 3 : s === 1 || s === 2
          return (
            <div key={i} className="pf-between ku-row">
              <b>{task}</b>
              <B
                disabled={disabled}
                data-step={s}
                onClick={
                  p.live
                    ? () => update(status.map((v, k) => (i === k ? (s === 3 ? 1 : s + 1) : v)))
                    : undefined
                }
              >
                {staff
                  ? [t('Kosong', 'Idle'), t('Mulai', 'Start'), t('Tuntaskan', 'Complete'), state[3]][s]
                  : s === 3
                    ? t('Minta lagi', 'Repeat')
                    : state[s]}
              </B>
            </div>
          )
        })}
        <output>
          {status.filter((s) => s === 3).length} {t('selesai', 'done')} ·{' '}
          {status.filter((s) => s === 1 || s === 2).length} {t('aktif', 'open')}
        </output>
      </div>
    </div>
  )
}

function Teduh(p) {
  const { H, t } = tools(p)
  const [guests, count] = useState(6),
    [twin, twins] = useState(1),
    [family, groups] = useState(1)
  const capacity = twin * 2 + family * 4
  return (
    <div className="pf teduh">
      <div className="td-post">
        <H>
          Teduh
          <br />
          <em>House</em>
        </H>
        <Shot name="teduh" live={p.live} />
        <small>YOGYAKARTA &nbsp; ✳ &nbsp; GUEST HOUSE</small>
      </div>
      <div className="td-plan">
        <b>{t('Menginap bersama', 'Stay together')}</b>
        <Step p={p} label={t('Tamu', 'Guests')} value={guests} max={16} change={count} />
        <Step p={p} label="Twin · 2" value={twin} max={4} min={0} change={twins} />
        <Step p={p} label="Family · 4" value={family} max={2} min={0} change={groups} />
        <div className="td-arches" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((v) => (
            <span key={v} data-lit={v < 4 ? v < twin : v - 4 < family}>
              {v < 4 ? 'T' : 'F'}
            </span>
          ))}
        </div>
        <output>
          {capacity < guests
            ? t('Kurang ', 'Short by ') + (guests - capacity) + t(' tempat', ' beds')
            : t('Cukup untuk ', 'Fits ') + capacity + t(' tamu', ' guests')}
        </output>
        <span>
          {rp(350000 * twin + 590000 * family)} / {t('malam', 'night')}
        </span>
      </div>
    </div>
  )
}
function Buih(p) {
  const { H, B, t } = tools(p)
  const [slot, pick] = useState(0),
    [persons, party] = useState(2),
    [pass, show] = useState(false)
  const slots = ['07.00', '09.00', '11.00'],
    quota = [6, 3, 8]
  return (
    <div className="pf buih">
      <Shot name="buih" live={p.live} />
      <div className="bh-brand">
        <H>buih°</H>
        <span>ISLAND CLUB</span>
      </div>
      <div className="bh-card">
        <div className="pf-between">
          <small>{pass ? t('PAS DEMO', 'DEMO PASS') : 'OPEN TRIP'}</small>
          <b>★ LAMPUNG</b>
        </div>
        <strong>Pahawang</strong>
        {pass ? (
          <>
            <div className="bh-pass">
              <b>{t('Dermaga Ketapang', 'Ketapang Pier')}</b>
              <span>
                {slots[slot]} · {persons} pax
              </span>
              <i />
            </div>
          </>
        ) : (
          <>
            <Choices
              p={p}
              active={slot}
              values={slots}
              choose={(v) => {
                pick(v)
                party(Math.min(persons, quota[v]))
              }}
            />
            <Step p={p} label={t('Peserta', 'Guests')} value={persons} change={party} max={quota[slot]} />
            <span>
              {t('Sisa kuota', 'Available')} · {quota[slot]} pax
            </span>
          </>
        )}
        <output>{rp(persons * 225000)}</output>
        <B onClick={p.live ? () => show(!pass) : undefined}>
          {pass ? t('← Ubah pilihan', '← Edit plan') : t('Lihat pas kapal ↗', 'View boarding pass ↗')}
        </B>
      </div>
    </div>
  )
}

function Jalur(p) {
  const { H, t, B } = tools(p)
  const [route, select] = useState(0),
    [seats, book] = useState([1])
  const reserved = route ? [1, 3, 8] : [2, 6, 7],
    cities = ['Bandung', 'Jakarta']
  return (
    <div className="pf jalur">
      <div className="jl-top">
        <H>
          JALUR<span>↗</span>
        </H>
        <small>SHUTTLE / 10</small>
      </div>
      <div className="jl-text">
        <Shot name="jalur" live={p.live} />
        <div>
          <small>{t('Dari Lampung', 'From Lampung')} ↗</small>
          <b>{cities[route]}</b>
        </div>
      </div>
      <div className="jl-map">
        <Choices
          p={p}
          values={cities}
          active={route}
          choose={(i) => {
            if (route !== i) {
              select(i)
              book([])
            }
          }}
        />
        <div className="pf-between">
          <b>{t('Pilih kursi', 'Choose seats')}</b>
          <small>{route ? '08.00' : '06.00'} WIB</small>
        </div>
        <div className="jl-bus">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((i) => (
            <B
              key={i}
              disabled={reserved.includes(i)}
              aria-pressed={seats.includes(i)}
              onClick={
                p.live
                  ? () => book(seats.includes(i) ? seats.filter((v) => v !== i) : [...seats, i])
                  : undefined
              }
            >
              {reserved.includes(i) ? '×' : i}
            </B>
          ))}
        </div>
        <div className="pf-between">
          <span>
            {seats.length} × {rp(route ? 260000 : 340000)}
          </span>
          <output>{rp(seats.length * (route ? 260000 : 340000))}</output>
        </div>
      </div>
    </div>
  )
}

function Kelana(p) {
  const { H, t, B } = tools(p)
  const [visits, plan] = useState([0, 1]),
    [count, group] = useState(30)
  const places = ['Borobudur', t('Desa gerabah', 'Pottery village'), t('Museum seni', 'Art museum')]
  const buses = Math.ceil(count / 40)
  const cost = buses * 2400000 + visits.reduce((sum, i) => sum + [50000, 30000, 20000][i] * count, 0)
  return (
    <div className="pf kelana">
      <div className="kl-print">
        <H>Kelana</H>
        <small>STUDY TOUR / JAWA</small>
        <Shot name="kelana" live={p.live} />
        <span>✳ MAGELANG</span>
      </div>
      <div className="kl-book">
        <p>{t('Agenda sehari', 'Day planner')}</p>
        <div className="kl-tasks">
          {places.map((v, i) => (
            <B
              key={i}
              aria-pressed={visits.includes(i)}
              onClick={
                p.live
                  ? () => plan(visits.includes(i) ? visits.filter((j) => j !== i) : [...visits, i])
                  : undefined
              }
            >
              <i>{visits.includes(i) ? '✓' : '+'}</i>
              <b>{v}</b>
              <span>{visits.includes(i) ? ['08.00', '11.00', '14.00'][visits.indexOf(i)] : '—'}</span>
            </B>
          ))}
        </div>
        <Step
          p={p}
          label={t('Peserta', 'Students')}
          min={10}
          max={100}
          value={count}
          step={5}
          change={group}
        />
        <div className="kl-cost">
          <small>
            {buses} {t('bus', buses > 1 ? 'buses' : 'bus')} · {rp(cost)}
          </small>
          <output>
            {rp(Math.ceil(cost / count))} / {t('orang', 'person')}
          </output>
        </div>
      </div>
    </div>
  )
}

export const portfolios = {
  rali: Rali,
  serambi: Serambi,
  napas: Napas,
  temu: Temu,
  smash: Smash,
  kunci: Kunci,
  teduh: Teduh,
  buih: Buih,
  jalur: Jalur,
  kelana: Kelana,
}
