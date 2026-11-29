import { Link } from 'react-router-dom';

export function LearnComingSoon() {
  return <main id="main-content" tabIndex={-1} className="page-container coming-soon">
    <p className="eyebrow">Learn · Coming Soon</p>
    <h1>Your learning journey begins soon.</h1>
    <p>We're building a learning experience that helps you understand AI, one concept at a time.</p>
    <p>Until then, explore the roadmap and discover how the concepts connect.</p>
    <Link className="cta cta-primary" to="/roadmap">Explore the roadmap</Link>
  </main>;
}
