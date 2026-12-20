import { DotMatrixHands } from './DotMatrixHands'
import type { TabId } from './TabNav'

interface HeroProps {
  onNavigate: (tab: TabId) => void
}

const NAV_LINKS: Array<{ label: string; tab: TabId }> = [
  { label: 'Donations', tab: 'donations' },
  { label: 'Requests', tab: 'requests' },
  { label: 'Deliveries', tab: 'deliveries' },
  { label: 'Overview', tab: 'admin' },
]

const PARTNERS = [
  {
    name: 'Lumenix',
    path: 'M3 15c0-7 5-12 14-12-1 9-6 14-13 13l-1 2-2-1z',
  },
  {
    name: 'Velora',
    path: 'M10 1l8 4.5v9L10 19l-8-4.5v-9zM10 6l-4 2.3v4.4L10 15l4-2.3V8.3z',
  },
  {
    name: 'Nimbus',
    path: 'M1 5q4.5-3 9 0t9 0v3q-4.5 3-9 0t-9 0zm0 7q4.5-3 9 0t9 0v3q-4.5 3-9 0t-9 0z',
  },
  {
    name: 'Quanta',
    path: 'M10 1a9 9 0 110 18 9 9 0 010-18zm0 3a6 6 0 100 12 6 6 0 000-12zm0 3a3 3 0 110 6 3 3 0 010-6z',
  },
  {
    name: 'Solstice',
    path: 'M1 17L7 6l3 5 3-7 6 13z',
  },
  {
    name: 'Parallax',
    path: 'M10 1l9 4-9 4-9-4zm-9 8l9 4 9-4v3l-9 4-9-4zm0 5l9 4 9-4v2l-9 4-9-4z',
  },
]

export function Hero({ onNavigate }: HeroProps) {
  const go = (tab: TabId) => {
    onNavigate(tab)
    window.requestAnimationFrame(() => {
      document.getElementById('app')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  return (
    <section className="hero" aria-labelledby="hero-title">
      <DotMatrixHands />

      <nav className="hero-nav" aria-label="GiveTogether">
        <a
          className="hero-brand"
          href="#app"
          onClick={(event) => {
            event.preventDefault()
            go('donations')
          }}
        >
          <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true">
            <path
              d="M8 1v16M1.5 4.8l13 8.4M14.5 4.8l-13 8.4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </svg>
          GiveTogether
        </a>

        <div className="hero-nav__links">
          {NAV_LINKS.map((link) => (
            <button
              key={link.tab}
              type="button"
              className="hero-nav__link"
              onClick={() => go(link.tab)}
            >
              {link.label}
            </button>
          ))}
        </div>

        <button type="button" className="hero-nav__pill" onClick={() => go('donations')}>
          Open app
        </button>
      </nav>

      <div className="hero-copy">
        <h1 id="hero-title">
          <span className="hero-copy__muted">Reconnecting</span>
          <span>Human Warmth.</span>
        </h1>
        <p>
          We&apos;re not building another donation app. We&apos;re building a place where no one
          spends winter cold.
        </p>
        <div className="hero-cta">
          <button type="button" className="hero-cta__button" onClick={() => go('donations')}>
            Join the circle
          </button>
        </div>
      </div>

      <div className="hero-logos" aria-label="Community partners">
        {PARTNERS.map((partner) => (
          <span className="hero-logo" key={partner.name}>
            <svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true">
              <path d={partner.path} fill="currentColor" />
            </svg>
            {partner.name}
          </span>
        ))}
      </div>
    </section>
  )
}
