import { Shell, ContactStrip, contactLink } from '../components/parts'
import { pathFor } from '../lib/slugs'
import { projects } from '../lib/projects'
import { collection, localDemos, sectors } from './collection'
import { Gallery, Hero, Stay, Shipping, Coffee, DemoSave } from './showcase'
import './catalog.css'
import './sectors.css'
import './studio.css'
import './cinema.css'
import './lab.css'
import './instruments.css'
import './experiences.css'
import './portfolios.css'
import {Planetarium, Press, Reef, Terrarium} from './lab'
import { Flight } from './flight'
import { briefs } from './briefs'
import { detailPages } from '../lib/pages'
import { PageSchema } from '../components/structured-data'
import { Garage, Fragrance, Trip, Dinner, Chair } from './studio'
import { Property, Wedding, Clinic, Construction, Law } from './sectors'

export function CatalogLink({ locale }) {
  const id = locale === 'id'
  return (
    <a className="catalog-teaser" href={pathFor(locale, 'concepts')}>
      <div>
        <p>{id ? 'Katalog konsep website' : 'Website concept catalog'}</p>
        <h2>{id ? 'MANA YANG COCOK UNTUK USAHAMU?' : 'WHICH ONE FITS YOUR BUSINESS?'}</h2>
        <span>{id ? 'Jelajahi semua konsep' : 'Browse all concepts'} ↗</span>
      </div>
      <div className="teaser-prints" aria-hidden="true">
        {['palung', 'laju', 'lumut'].map((src) => (
          <img key={src} loading="lazy" src={'/images/concepts/' + src + '.webp'} alt="" />
        ))}
      </div>
    </a>
  )
}

const discuss = (locale, item) =>
  contactLink(locale, (locale === 'id' ? 'Konsep website — ' : 'Website concept — ') + item.name, 0)

export function Catalog({ locale }) {
  const id = locale === 'id'
  const trigon = projects.find((p) => p.id === 'trigon').demoUrl
  const links = collection.map((item) => ({
    href: item.sector === 'swim' ? new URL(item.id, trigon).href : pathFor(locale, 'concepts/' + item.id),
    contact: discuss(locale, item),
  }))
  return (
    <Shell locale={locale} route="concepts">
      <Flight
        id={id}
        title={id ? 'KATALOG KONSEP' : 'CONCEPT CATALOG'}
        intro={
          id
            ? collection.length+' konsep website untuk '+(Object.keys(sectors).length-1)+' bidang usaha. Coba seperti pelangganmu, lalu pilih “Bahas konsep” kalau ada yang cocok.'
            : collection.length+' website concepts across '+(Object.keys(sectors).length-1)+' industries. Try them as a customer would, then choose “Discuss concept” if one fits.'
        }
        hrefs={Object.fromEntries(collection.map((item, i) => [item.id, links[i].href]))}
      />
      <Gallery id={id} links={links} contact={contactLink(locale, '', 0)} />
      <ContactStrip
        locale={locale}
        title={id ? 'BELUM ADA SEKTORMU?' : 'MISSING YOUR INDUSTRY?'}
        body={
          id
            ? 'Ceritakan usahamu dan apa yang perlu dilakukan pelanggan saat membuka websitemu.'
            : 'Tell us about your business and what customers need to do on your website.'
        }
        href={contactLink(
          locale,
          id ? 'Konsep website untuk sektor lain' : 'Website concept for another industry',
          0,
        )}
      />
    </Shell>
  )
}

const sections = {
  kala: Planetarium, tindih: Press, palung: Reef, lumut: Terrarium,
  laju: Garage,
  nadi: Fragrance,
  timur: Trip,
  sumi: Dinner,
  raut: Chair,
  sela: Stay,
  lintas: Shipping,
  takar: Coffee,
  nara: Property,
  sesaat: Wedding,
  lumi: Clinic,
  pilar: Construction,
  praba: Law,
}
export function Demo({ locale, route }) {
  const id = locale === 'id'
  const item = localDemos.find((d) => route === 'concepts/' + d.id)
  const Feature = sections[item.id]
  const brief = briefs[item.id]
  const next = localDemos[(localDemos.indexOf(item) + 1) % localDemos.length]
  return (
    <Shell locale={locale} route={route}>
      <PageSchema locale={locale} route={route} />
      <div className="demo-rail">
        <a href={pathFor(locale, 'concepts') + '#' + item.id}>← {id ? 'Katalog' : 'Catalog'}</a>
        <span>
          {id ? 'Demo fiktif' : 'Fictional demo'}
          <span> · {item.name}</span>
        </span>
        <DemoSave code={item.id} id={id} />
        <a href={discuss(locale, item)}>{id ? 'Bahas konsep' : 'Discuss concept'} ↗</a>
      </div>
      <article className={'sample sample-' + item.id}>
        <Hero code={item.id} id={id} live />
        {Feature && <Feature id={id} />}
        <footer>
          <b>{item.name}</b>
          <span>
            {id ? 'Simulasi tanpa transaksi' : 'Simulation only, no transactions'} &nbsp; / &nbsp; Concept by
            Meraphi
          </span>
        </footer>
      </article>
      <section className="concept-brief">
        <div>
          <h2>{id ? 'Tentang konsep ini' : 'About this concept'}</h2>
          <p>{brief.goal[+id]}</p>
          {brief.app && <a className="inline-link ops-enquiry" href={contactLink(locale,(id?'Aplikasi ':'App for ')+brief.app[+id]+' · '+item.name,2)}>
            {id?'Bahas aplikasi '+brief.app[1]:'Discuss an app for '+brief.app[0]} ↗
          </a>}
        </div>
        <div>
          <ul>
            {brief.features[+id].map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          <div className="link-row">
            {brief.links.map((key) => (
              <a key={key} className="inline-link" href={pathFor(locale, key)}>
                {detailPages[key][locale].name}
                <span aria-hidden="true">↗︎</span>
              </a>
            ))}
          </div>
        </div>
      </section>
      <ContactStrip
        locale={locale}
        title={id ? 'COCOK UNTUK USAHAMU?' : 'A FIT FOR YOUR BUSINESS?'}
        body={
          id
            ? 'Gunakan ' +
              item.name +
              ' sebagai titik awal. Meraphi akan menyesuaikan isi, tampilan dan alurnya dengan kebutuhan usahamu.'
            : 'Start with ' +
              item.name +
              '. Meraphi can tailor the content, design and interactions to your business.'
        }
        href={discuss(locale, item)}
      />
      <a className="next-demo wide" href={pathFor(locale, 'concepts/' + next.id)}>
        <div>
          <span className="page-label">{id ? 'Konsep berikutnya' : 'Next concept'}</span>
          <strong>{next.name}</strong>
          <em>{id ? 'Coba demonya' : 'Try the demo'} →</em>
        </div>
        <figure data-morph="" aria-hidden="true">
          <Hero code={next.id} id={id} />
        </figure>
      </a>
    </Shell>
  )
}
