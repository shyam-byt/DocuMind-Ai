
type HomeProps = {
  userName: string;
  documentCount: number;
  documentsLoading: boolean;
  onNavigate: (path: string) => void;
};

function Home({
  userName,
  documentCount,
  documentsLoading,
  onNavigate,
}: HomeProps) {
  return (
    <div className="home-page">
      <header className="home-brand-header">
        <div className="home-brand-icon">D</div>
        <div>
          <h1>DocuMind <span>AI</span></h1>
          <p>Your Intelligent Document Workspace</p>
        </div>
      </header>

      <section className="home-hero-card">
        <div className="home-hero-content">
          <span className="home-hero-label">
            YOUR WORKSPACE
          </span>

          <h2>Hello, {userName} 👋</h2>

          <p>
            Welcome back! Your documents, insights and AI
            assistant are all in one place.
          </p>

          <div className="welcome-actions">
            <button
              className="primary-button"
              onClick={() => onNavigate("/documents")}
            >
              Explore Documents
            </button>

            <button
              className="secondary-button"
              onClick={() => onNavigate("/assistant")}
            >
              ✦ Ask AI
            </button>
          </div>
        </div>

        <div className="home-hero-decoration">
          <div className="home-hero-orb">✦</div>
          <span className="home-hero-orb-small">▤</span>
        </div>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <p className="stat-label">Total Documents</p>
          <h3 className="stat-value">
            {documentsLoading ? "..." : documentCount}
          </h3>
          <p className="stat-description">
            Your uploaded PDF files
          </p>
        </div>

        <div className="stat-card">
          <p className="stat-label">AI Assistant</p>
          <h3 className="stat-value stat-active">Active</h3>
          <p className="stat-description">
            AI-powered document conversations
          </p>
        </div>
      </section>

      <section className="quick-actions">
        <button
          className="quick-action-card"
          onClick={() => onNavigate("/documents")}
        >
          <span className="quick-action-icon">▤</span>
          <span>
            <strong>My Documents</strong>
            <small>View your PDF collection</small>
          </span>
          <span className="document-arrow">›</span>
        </button>

        <button
          className="quick-action-card"
          onClick={() => onNavigate("/assistant")}
        >
          <span className="quick-action-icon">✦</span>
          <span>
            <strong>AI Assistant</strong>
            <small>Ask questions about documents</small>
          </span>
          <span className="document-arrow">›</span>
        </button>

        <button
          className="quick-action-card"
          onClick={() => onNavigate("/search")}
        >
          <span className="quick-action-icon">⌕</span>
          <span>
            <strong>Smart Search</strong>
            <small>Find information quickly</small>
          </span>
          <span className="document-arrow">›</span>
        </button>
      </section>
    </div>
  );
}

export default Home;
