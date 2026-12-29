import { Shell, ContactStrip, contactLink } from '../components/parts'
import { pathFor } from '../lib/slugs'
import { projects } from '../lib/projects'
import { collection, localDemos } from './collection'
import { Gallery, Hero, Stay, Shipping, Coffee, DemoSave } from './showcase'
import './catalog.css'
import './sectors.css'
import './studio.css'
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
        {['timur', 'laju', 'nadi'].map((src) => (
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
      <section className="catalog-intro">
        <h1>
          {id ? 'KATALOG KONSEP' : 'CONCEPT CATALOG'}
          <span>.</span>
        </h1>
        <p>
          {id
            ? 'Coba websitenya seperti pelangganmu. Kalau ada yang cocok, pilih “Bahas konsep” untuk membawanya ke Meraphi.'
            : 'Try the websites as a customer would. Found a direction you like? Choose “Discuss concept” to bring it to Meraphi.'}
        </p>
      </section>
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
  const next = localDemos[(localDemos.indexOf(item) + 1) % localDemos.length]
  return (
    <Shell locale={locale} route={route}>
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
        <Feature id={id} />
        <footer>
          <b>{item.name}</b>
          <span>
            {id ? 'Simulasi tanpa transaksi' : 'Simulation only, no transactions'} &nbsp; / &nbsp; Concept by
            Meraphi
          </span>
        </footer>
      </article>
      <div className="demo-next">
        <p>{id ? item.idText : item.en}</p>
        <a className="inline-link" href={pathFor(locale, 'concepts/' + next.id)}>
          {id ? 'Berikutnya' : 'Next'} · {next.name} →
        </a>
      </div>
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
    </Shell>
  )
}
