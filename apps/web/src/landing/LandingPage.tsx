import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAccess } from '../auth/client';
import { FolioMark, OverviewIcon } from '../domain/OverviewIcon';
import { ProductPreview } from './ProductPreview';
import { useLandingMotion } from './useLandingMotion';
import './landing.css';

function OrbitalScene() {
  return (
    <div className="landing-space" aria-hidden="true">
      <div className="landing-space-grid" />
      <div className="landing-planet" />
      <svg viewBox="0 0 1500 900" className="landing-orbits">
        <g className="orbit-track">
          <ellipse cx="750" cy="400" rx="730" ry="275" />
          <ellipse cx="750" cy="400" rx="690" ry="185" transform="rotate(-17 750 400)" />
          <ellipse cx="750" cy="400" rx="610" ry="330" transform="rotate(25 750 400)" />
        </g>
        <g className="orbit-stars orbit-stars-one">
          <circle cx="180" cy="220" r="3" />
          <circle cx="1270" cy="350" r="4" />
          <circle cx="720" cy="94" r="2.5" />
          <circle cx="1020" cy="670" r="2" />
        </g>
        <g className="orbit-stars orbit-stars-two">
          <circle cx="350" cy="580" r="2" />
          <circle cx="1180" cy="160" r="3" />
          <circle cx="1390" cy="490" r="2" />
        </g>
      </svg>
      {Array.from({ length: 18 }, (_, i) => (
        <span
          className="landing-star"
          key={i}
          style={{
            left: `${(i * 37 + 9) % 100}%`,
            top: `${(i * 23 + 13) % 90}%`,
            animationDelay: `-${i * 1.7}s`,
            animationDuration: `${14 + (i % 7) * 3}s`,
          }}
        />
      ))}
    </div>
  );
}
export default function LandingPage() {
  const authenticated = useAccess((s) => s.status === 'authenticated');
  const { root, paused, reduced, toggle } = useLandingMotion();
  const destination = authenticated ? '/dashboard' : '/auth/register';
  useEffect(() => {
    const previous = document.title;
    document.title = 'Folio — Every investment. One clear perspective.';
    return () => {
      document.title = previous;
    };
  }, []);
  return (
    <div
      ref={root}
      className="folio-landing"
      data-theme="dark"
      data-motion={reduced || paused ? 'paused' : 'playing'}
      onFocusCapture={(event) => event.target.closest('[data-reveal]')?.classList.add('is-visible')}
    >
      <a className="landing-skip" href="#landing-main">
        Skip to content
      </a>
      <header className="landing-header">
        <div className="landing-header-inner">
          <Link to="/" className="landing-brand" aria-label="Folio home">
            <FolioMark />
            <span>Folio</span>
          </Link>
          <nav className="landing-nav" aria-label="Landing navigation">
            <a href="#platform">Platform</a>
            <a href="#markets">Markets</a>
            <a href="#how-it-works">How it works</a>
          </nav>
          <div className="landing-account">
            {authenticated ? (
              <Link className="landing-button landing-primary" to="/dashboard">
                Open dashboard <span aria-hidden="true">↗</span>
              </Link>
            ) : (
              <>
                <Link className="landing-button landing-secondary" to="/auth/login">
                  Sign in
                </Link>
                <Link className="landing-button landing-primary" to="/auth/register">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="landing-main" id="landing-main" tabIndex={-1}>
        <section className="landing-hero" aria-labelledby="landing-title">
          <OrbitalScene />
          <div className="landing-hero-copy">
            <p className="landing-eyebrow">YOUR INVESTMENTS. ONE CLEAR VIEW.</p>
            <h1 id="landing-title">
              Every investment.
              <br />
              One <span>clear perspective.</span>
            </h1>
            <p className="landing-intro">
              Track your holdings. Understand your returns.
              <br className="landing-mobile-break" /> Stay in control.
            </p>
            <div className="landing-hero-actions">
              <Link className="landing-button landing-primary" to={destination}>
                {authenticated ? 'Open your dashboard' : 'Create your account'}
                <span aria-hidden="true">↗</span>
              </Link>
              <a className="landing-button landing-secondary" href="#platform">
                Explore the platform <span aria-hidden="true">→</span>
              </a>
            </div>
            <div className="landing-hero-meta">
              <span>
                Stocks <i>/</i> ETFs <i>/</i> Crypto
              </span>
              <button
                type="button"
                className="landing-motion"
                onClick={toggle}
                disabled={reduced}
                aria-pressed={paused || reduced}
                aria-label={
                  reduced
                    ? 'Motion disabled by your system preference'
                    : paused
                      ? 'Resume animations'
                      : 'Pause animations'
                }
              >
                <span aria-hidden="true">{paused || reduced ? '▷' : 'Ⅱ'}</span>
                {reduced ? 'Reduced motion' : paused ? 'Motion paused' : 'Pause motion'}
              </button>
            </div>
          </div>
          <div className="landing-product-wrap">
            <ProductPreview />
          </div>
        </section>
        <section
          className="landing-features landing-section"
          id="markets"
          aria-labelledby="features-title"
        >
          <div data-reveal>
            <p className="landing-eyebrow">THE WHOLE PICTURE. LESS NOISE.</p>
            <h2 id="features-title">
              Built for a <span>clearer picture.</span>
            </h2>
          </div>
          <div className="landing-feature-grid">
            {[
              [
                '/holdings',
                'Your portfolio, together.',
                'Holdings, allocation and activity in one place.',
              ],
              [
                '/transactions',
                'Every transaction, accounted for.',
                'Reviewed entries. FIFO cost basis. Clear provenance.',
              ],
              [
                '/markets',
                'Market context, without the noise.',
                'Asset charts, price updates and relevant news.',
              ],
            ].map(([path, title, copy], i) => (
              <article
                className="landing-feature"
                data-reveal
                key={title}
                style={{ transitionDelay: `${i * 90}ms` }}
              >
                <span className="landing-feature-icon">
                  <OverviewIcon path={path!} />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </article>
            ))}
          </div>
          <p className="landing-availability" data-reveal>
            Stocks, ETFs and crypto. Data availability varies by asset and provider.
          </p>
        </section>
        <section
          className="landing-how landing-section"
          id="how-it-works"
          aria-labelledby="how-title"
        >
          <h2 id="how-title" data-reveal>
            From your first entry to a clearer view.
          </h2>
          <ol>
            {['Create your account', 'Record your investments', 'Explore your portfolio'].map(
              (step, i) => (
                <li data-reveal key={step} style={{ transitionDelay: `${i * 100}ms` }}>
                  <span className="landing-step-number">0{i + 1}</span>
                  <h3>{step}</h3>
                </li>
              ),
            )}
          </ol>
        </section>
        <section className="landing-final" aria-labelledby="final-title">
          <div className="landing-horizon" aria-hidden="true" />
          <div className="landing-final-copy" data-reveal>
            <p className="landing-eyebrow">A CLEARER VIEW STARTS HERE.</p>
            <h2 id="final-title">
              Make your next view
              <br />a <span>clearer one.</span>
            </h2>
            <Link className="landing-button landing-primary" to={destination}>
              {authenticated ? 'Go to dashboard' : 'Get started'} <span aria-hidden="true">↗</span>
            </Link>
            {!authenticated && (
              <p>
                Already have an account? <Link to="/auth/login">Sign in</Link>
              </p>
            )}
          </div>
        </section>
      </main>
      <footer className="landing-footer">
        <div>
          <Link to="/" className="landing-brand">
            <FolioMark />
            <span>Folio</span>
          </Link>
          <p>Investment tracking. Thoughtfully built.</p>
        </div>
        <nav aria-label="Footer">
          <a href="#how-it-works">How it works</a>
          <Link to="/privacy">Privacy</Link>
          <a href="#landing-title">Back to top ↑</a>
        </nav>
      </footer>
    </div>
  );
}
