import { TransitionLink } from "@/components/UniverseTransition";

export default function HomePage() {
  return (
    <section id="home" className="view">
      <div className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><span></span> Work meets potential.</p>
          <h1>Potential without <em>limits.</em></h1>
          <p className="lead">A new place for hands-on talent and ambitious employers to find one another. Because what you can do matters more than what’s on paper.</p>
          <div className="hero-actions">
            <TransitionLink className="button primary" href="/find-work">Find work <span aria-hidden="true">↗</span></TransitionLink>
            <TransitionLink className="button secondary" href="/hire-talent">Hire talent <span aria-hidden="true">↗</span></TransitionLink>
          </div>
        </div>
        <div className="hero-visual"><img src="/assets/universe.jpg" alt="WebHub's metallic W surrounded by a blue and violet galaxy" width="1125" height="1090" fetchPriority="high" /></div>
      </div>
      <section className="intro" aria-labelledby="intro-title">
        <div className="intro-heading">
          <h2 id="intro-title">A different way to connect.</h2>
          <p>Built around real abilities, initiative, and the drive to grow.</p>
        </div>
        <div className="paths">
          <TransitionLink className="path" href="/find-work">
            <span className="path-symbol" aria-hidden="true">↗</span>
            <div><h3>For job seekers</h3><p>Show what you can do, not just where you studied.</p></div>
            <span className="path-arrow" aria-hidden="true">→</span>
          </TransitionLink>
          <TransitionLink className="path" href="/hire-talent">
            <span className="path-symbol teal" aria-hidden="true">+</span>
            <div><h3>For employers</h3><p>Discover practical experience and overlooked talent.</p></div>
            <span className="path-arrow" aria-hidden="true">→</span>
          </TransitionLink>
        </div>
      </section>
      <section className="mission" aria-labelledby="mission-title">
        <div>
          <h2 id="mission-title">Skills first. Opportunity for everyone.</h2>
          <p>Talent takes many forms: a self-taught developer, an experienced tradesperson, a creative problem-solver, or someone ready to start over. WebHub Hire is built around the idea that real ability deserves a chance to be seen.</p>
        </div>
        <div className="mission-point">
          <strong>More than a résumé.</strong>
          <p>Let your experience, projects, curiosity, and determination tell your story.</p>
        </div>
      </section>
      <section className="toolkit" aria-labelledby="toolkit-title">
        <div className="toolkit-heading">
          <h2 id="toolkit-title">Our team&apos;s recommended toolkit.</h2>
          <p>Meet the AI assistants and developer platforms our WebHub team recommends for turning ambition into action.</p>
        </div>
        <div className="tools-grid">
          <a className="tool-card claude" href="https://claude.ai/" target="_blank" rel="noopener noreferrer"><span className="tool-name">Claude</span><span className="tool-detail">AI collaboration</span><span className="tool-arrow" aria-hidden="true">↗</span></a>
          <a className="tool-card gemini" href="https://gemini.google.com/" target="_blank" rel="noopener noreferrer"><span className="tool-name">Gemini</span><span className="tool-detail">AI exploration</span><span className="tool-arrow" aria-hidden="true">↗</span></a>
          <a className="tool-card chatgpt" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer"><span className="tool-name">ChatGPT</span><span className="tool-detail">AI assistance</span><span className="tool-arrow" aria-hidden="true">↗</span></a>
          <a className="tool-card vercel" href="https://vercel.com/" target="_blank" rel="noopener noreferrer"><span className="tool-name">Vercel</span><span className="tool-detail">Deployment platform</span><span className="tool-arrow" aria-hidden="true">↗</span></a>
          <a className="tool-card supabase" href="https://supabase.com/" target="_blank" rel="noopener noreferrer"><span className="tool-name">Supabase</span><span className="tool-detail">Database &amp; authentication</span><span className="tool-arrow" aria-hidden="true">↗</span></a>
          <a className="tool-card github" href="https://github.com/" target="_blank" rel="noopener noreferrer"><span className="tool-name">GitHub</span><span className="tool-detail">Code collaboration</span><span className="tool-arrow" aria-hidden="true">↗</span></a>
        </div>
      </section>
    </section>
  );
}
