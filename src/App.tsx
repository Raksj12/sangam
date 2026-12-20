import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { MembershipPlan } from '../shared/api.ts'
import { fetchMembershipPlans } from './api/membership.ts'
import './App.css'

const steps = [
  {
    number: '01',
    title: 'Create your profile',
    description:
      'Share the details that matter to you. You stay in control of what you include and who can see it.',
  },
  {
    number: '02',
    title: 'Discover member profiles',
    description:
      'Browse profiles shared by members who opt in, and search by location, interests, or education.',
  },
  {
    number: '03',
    title: 'Choose your next step',
    description:
      'Take things at your pace. Messaging is not available yet, and your contact details stay private.',
  },
]

const currentYear = new Date().getFullYear()

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [plans, setPlans] = useState<MembershipPlan[]>([])
  const [plansStatus, setPlansStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [plansRequest, setPlansRequest] = useState(0)

  useEffect(() => {
    let active = true

    fetchMembershipPlans()
      .then(({ plans: fetchedPlans }) => {
        if (active) {
          setPlans(fetchedPlans)
          setPlansStatus('ready')
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to load membership options from the API', error)
        if (active) {
          setPlansStatus('error')
        }
      })

    return () => {
      active = false
    }
  }, [plansRequest])

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#home" aria-label="Sangam home" onClick={closeMenu}>
            <span className="brand-mark" aria-hidden="true">
              s
            </span>
            <span>Sangam</span>
          </a>

          <button
            className="menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span />
            <span />
          </button>

          <nav
            className={`primary-navigation${menuOpen ? ' is-open' : ''}`}
            id="primary-navigation"
            aria-label="Main navigation"
          >
            <a href="#how-it-works" onClick={closeMenu}>
              How it works
            </a>
            <a href="#membership" onClick={closeMenu}>
              Membership
            </a>
            <a href="#safety" onClick={closeMenu}>
              Safety &amp; privacy
            </a>
            <Link className="text-link" to="/login" onClick={closeMenu}>
              Sign in
            </Link>
            <Link className="button button-small button-outline" to="/join" onClick={closeMenu}>
              Join free
            </Link>
          </nav>
        </div>
      </header>

      <main id="main">
        <section className="hero section-shell" id="home">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              Made for Indian Americans, wherever life takes you
            </p>
            <h1>
              Your story.
              <br />
              Your kind of <span>connection.</span>
            </h1>
            <p className="hero-description">
              A more thoughtful way to meet people who share your values, your
              culture, and your hopes for what comes next.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#how-it-works">
                See how it works <span aria-hidden="true">→</span>
              </a>
              <a className="text-link" href="#safety">
                Get to know our approach
              </a>
            </div>
            <div className="hero-note">
              <span className="note-icon" aria-hidden="true">
                18+
              </span>
              <p>
                A community for adults
                <br />
                <span>Built around choice and respect</span>
              </p>
            </div>
          </div>

          <div className="hero-art" aria-label="A preview of the Sangam experience">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="floating-sparkle sparkle-one" aria-hidden="true">
              ✦
            </div>
            <div className="floating-sparkle sparkle-two" aria-hidden="true">
              ✧
            </div>
            <article className="preview-card">
              <div className="preview-card-top">
                <span className="preview-label">A thoughtful start</span>
                <span className="preview-menu" aria-hidden="true">
                  ···
                </span>
              </div>
              <div className="preview-portrait" aria-hidden="true">
                <div className="portrait-sun" />
                <div className="portrait-person">
                  <span className="portrait-head" />
                  <span className="portrait-body" />
                </div>
                <span className="portrait-leaf leaf-left" />
                <span className="portrait-leaf leaf-right" />
              </div>
              <div className="preview-profile">
                <div>
                  <span className="preview-name">A connection, on your terms</span>
                  <span className="preview-location">Thoughtful profiles. Real intentions.</span>
                </div>
                <span className="preview-heart" aria-hidden="true">
                  ♡
                </span>
              </div>
              <div className="privacy-chip">
                <span aria-hidden="true">✦</span> Your privacy, your choice
              </div>
            </article>
            <div className="art-caption">
              <span className="caption-line" />
              <span>Where shared roots meet new beginnings</span>
            </div>
          </div>
        </section>

        <section className="values-strip" aria-label="Our values">
          <div className="values-inner">
            <p>
              <span aria-hidden="true">✳</span> Rooted in community
            </p>
            <p>
              <span aria-hidden="true">✳</span> Made for the US
            </p>
            <p>
              <span aria-hidden="true">✳</span> Privacy by choice
            </p>
            <p>
              <span aria-hidden="true">✳</span> Connection with intention
            </p>
          </div>
        </section>

        <section className="section-shell how-section" id="how-it-works">
          <div className="section-heading">
            <p className="eyebrow">A better way to begin</p>
            <h2>Meaningful connections, made simpler.</h2>
            <p>
              The journey should feel as considered as the person you hope to
              meet. Start with what matters to you, and take it one step at a time.
            </p>
          </div>
          <div className="steps-grid">
            {steps.map((step) => (
              <article className="step-card" key={step.number}>
                <span className="step-number">{step.number}</span>
                <span className="step-rule" />
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="connection-section">
          <div className="connection-inner section-shell">
            <div className="connection-art" aria-hidden="true">
              <div className="connection-circle circle-large" />
              <div className="connection-circle circle-small" />
              <span className="connection-star star-top">✦</span>
              <span className="connection-star star-bottom">✧</span>
              <span className="connection-loop loop-one" />
              <span className="connection-loop loop-two" />
              <span className="connection-center">S</span>
            </div>
            <div className="connection-copy">
              <p className="eyebrow">More than a profile</p>
              <h2>For the life you’re building—and the roots you carry.</h2>
              <p>
                Culture is personal. Your profile should be, too. Share your
                interests, languages, family background, and the things that
                make your story yours.
              </p>
              <ul className="check-list">
                <li>Browse profiles shared by members who opt in</li>
                <li>Choose which profile details you share</li>
                <li>Keep private contact information private</li>
              </ul>
              <a className="text-link" href="#membership">
                Find the right way to begin <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>
        </section>

        <section className="section-shell membership-section" id="membership">
          <div className="section-heading">
            <p className="eyebrow">Membership, your way</p>
            <h2>Start free. Find your pace.</h2>
            <p>
              Explore the community for free, then choose extra features only
              if they make your experience better. Pricing will be shared clearly
              before launch.
            </p>
          </div>
          <div className="plans-grid" aria-live="polite">
            {plansStatus === 'loading' && (
              <p className="plans-state" role="status">Loading membership options…</p>
            )}
            {plansStatus === 'error' && (
              <div className="plans-state plans-error" role="alert">
                <p>Membership options are unavailable right now.</p>
                <button
                  className="button button-outline"
                  type="button"
                  onClick={() => {
                    setPlansStatus('loading')
                    setPlansRequest((request) => request + 1)
                  }}
                >
                  Try again
                </button>
              </div>
            )}
            {plansStatus === 'ready' && plans.map((plan) => (
              <article
                className={`plan-card${plan.featured ? ' plan-featured' : ''}`}
                key={plan.id}
              >
                {plan.featured && <span className="plan-badge">More ways to connect</span>}
                <p className="plan-name">{plan.name}</p>
                <p className="plan-description">{plan.description}</p>
                <ul>
                  {plan.features.map((feature) => (
                    <li key={feature}>
                      <span aria-hidden="true">✓</span> {feature}
                    </li>
                  ))}
                </ul>
                <a
                  className={`button ${plan.featured ? 'button-primary' : 'button-outline'}`}
                  href="#safety"
                >
                  {plan.actionLabel}
                </a>
              </article>
            ))}
          </div>
          <p className="membership-footnote">
            Safety is never a paid feature. Blocking, reporting, privacy
            controls, and account deletion should be available to every member.
          </p>
        </section>

        <section className="safety-section" id="safety">
          <div className="safety-inner section-shell">
            <div className="safety-copy">
              <p className="eyebrow">Trust is built together</p>
              <h2>Your comfort comes first.</h2>
              <p>
                We believe a good matchmaking experience gives you clear
                choices and practical ways to stay in control. Here’s what
                we’re building toward:
              </p>
              <a className="button button-light" href="#how-it-works">
                Our approach, at a glance
              </a>
            </div>
            <div className="safety-list">
              <article>
                <span className="safety-icon" aria-hidden="true">01</span>
                <div>
                  <h3>You choose what to share</h3>
                  <p>Photo and profile visibility controls designed around your preferences.</p>
                </div>
              </article>
              <article>
                <span className="safety-icon" aria-hidden="true">02</span>
                <div>
                  <h3>Support when you need it</h3>
                  <p>Clear ways to report, block, and get help with suspicious activity.</p>
                </div>
              </article>
              <article>
                <span className="safety-icon" aria-hidden="true">03</span>
                <div>
                  <h3>Honest about verification</h3>
                  <p>We’ll explain what checks do—and do not—confirm. No false guarantees.</p>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="closing-section section-shell">
          <div className="closing-flower" aria-hidden="true">✿</div>
          <p className="eyebrow">A new chapter can start with one hello</p>
          <h2>Let’s make room for a meaningful connection.</h2>
          <a className="button button-primary" href="#home">
            Back to the beginning <span aria-hidden="true">↑</span>
          </a>
          <p className="closing-note">We’re shaping the experience. Membership is not open yet.</p>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-main section-shell">
          <div>
            <a className="brand footer-brand" href="#home">
              <span className="brand-mark" aria-hidden="true">s</span>
              <span>Sangam</span>
            </a>
            <p className="footer-tagline">
              A thoughtful space for Indian-American matchmaking.
            </p>
          </div>
          <div className="footer-links">
            <a href="#how-it-works">How it works</a>
            <a href="#membership">Membership</a>
            <a href="#safety">Safety &amp; privacy</a>
          </div>
        </div>
        <div className="footer-bottom section-shell">
          <p>© {currentYear} Sangam. Working name; availability not yet checked.</p>
          <p>For adults 18 and older · Made with intention in the USA</p>
        </div>
      </footer>
    </>
  )
}

export default App
