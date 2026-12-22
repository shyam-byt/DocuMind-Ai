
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
      <header className="page-header">
        <div>
          <p className="breadcrumb">Workspace / Home</p>
          <h2>Home</h2>
          <p className="page-description">
            Your personal document intelligence workspace.
          </p>
        </div>
      </header>

      <section className="panel welcome-card">
        <div className="welcome-content">
          <p className="welcome-label">YOUR WORKSPACE</p>
          <h2>Hello, {userName} 👋</h2>
          <p>
            Welcome back! Manage your documents and get meaningful
            answers with DocuMind AI.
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
              Ask AI
            </button>
          </div>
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
