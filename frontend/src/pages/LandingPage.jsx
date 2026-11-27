export default function LandingPage({ onGetStarted, onSignIn }) {
  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="landing-brand">AQUA</div>
        <nav className="landing-links">
          <a href="#about">About</a>
          <a href="#features">Features</a>
          <button className="btn btn-ghost" onClick={onSignIn}>Sign In</button>
          <button className="btn btn-primary" onClick={onGetStarted}>Get Started</button>
        </nav>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <p className="landing-eyebrow">Personal wellbeing platform</p>
            <h1>
              A little more<br />
              clarity.<br />
              A little more<br />
              balance.
            </h1>
            <p className="landing-intro">
              Your personal space for focus, mindfulness, movement and growth.
            </p>
            <div className="landing-actions">
              <button className="btn btn-primary" onClick={onGetStarted}>Get Started</button>
              <button className="btn" onClick={onSignIn}>Sign In</button>
            </div>
          </div>

          <div className="landing-hero-visual" aria-hidden="true">
            <img src="/images/mistymountains.jpg" alt="Misty mountains" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "8px" }} />
          </div>
        </section>

        <section id="about" className="landing-section landing-about">
          <div>
            <h2>What SOLACE is</h2>
            <p className="card-text">
              AQUA is a personal environment for focus, mindfulness, movement and study support. It is designed to help you make steady progress without clutter or noise.
            </p>
          </div>
          <div className="landing-about-panel">
            <p className="landing-panel-label">Core experience</p>
            <p className="card-text">A quiet interface for daily clarity, guided practice and learning support.</p>
          </div>
        </section>

        <section id="features" className="landing-section">
          <h2>Features</h2>
          <div className="landing-feature-layout">
            <article className="landing-feature landing-feature-focus">
              <p className="landing-panel-label">Focus</p>
              <h3>Build better concentration and make meaningful progress.</h3>
              <p className="card-text">Keep your attention on what matters and move through work with fewer distractions.</p>
            </article>

            <div className="landing-pillar-row">
              <article className="landing-feature landing-feature-meditation">
                <p className="landing-panel-label">Meditation</p>
                <h3>Accessible guided mindfulness and relaxation.</h3>
              </article>
              <article className="landing-feature landing-feature-yoga">
                <p className="landing-panel-label">Yoga</p>
                <h3>Explore movement and simple yoga practices.</h3>
              </article>
            </div>

            <div className="landing-support-row">
              <article className="landing-feature">
                <p className="landing-panel-label">AI Companion</p>
                <h3>A conversational companion for guidance and support.</h3>
              </article>
              <article className="landing-feature">
                <p className="landing-panel-label">Study Support</p>
                <h3>Organise learning materials and get help understanding concepts.</h3>
              </article>
            </div>
          </div>
        </section>

        <section className="landing-cta">
          <h2>Begin with a calmer, more focused space.</h2>
          <button className="btn btn-primary" onClick={onGetStarted}>Get Started</button>
        </section>
      </main>

      <footer className="landing-footer">
        <div>AQUA</div>
        <div className="file-meta">A personal wellbeing platform.</div>
      </footer>
    </div>
  );
}
