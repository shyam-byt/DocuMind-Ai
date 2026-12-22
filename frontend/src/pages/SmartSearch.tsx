
type Source = {
  filename?: string;
  chunk_id: number;
  similarity_score: number;
  text?: string;
};

type SmartSearchProps = {
  selectedDocument: string;
  searchQuestion: string;
  searchLoading: boolean;
  searchResults: Source[];
  searchError: string;
  onQuestionChange: (value: string) => void;
  onSearch: () => void;
};

function SmartSearch({
  selectedDocument,
  searchQuestion,
  searchLoading,
  searchResults,
  searchError,
  onQuestionChange,
  onSearch,
}: SmartSearchProps) {
  return (
    <div className="search-page">
      <header className="page-header">
        <div>
          <p className="breadcrumb">Workspace / Smart Search</p>
          <h2>Smart Search</h2>
          <p className="page-description">
            Find relevant information inside your documents.
          </p>
        </div>
      </header>

      <section className="panel search-panel">
        <div className="section-heading">
          <h3>Search Your Documents</h3>
          <p>
            Ask a question and find matching information using AI-powered
            semantic search.
          </p>
        </div>

        <div className="search-field">
          <label className="field-label">Search Question</label>

          <textarea
            value={searchQuestion}
            onChange={(event) => onQuestionChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                onSearch();
              }
            }}
            rows={3}
            placeholder="Example: What is machine learning and how does it work?"
            className="text-area search-input"
          />
        </div>

        <button
          type="button"
          onClick={onSearch}
          disabled={
            !selectedDocument ||
            selectedDocument === "__all__" ||
            !searchQuestion.trim() ||
            searchLoading
          }
          className="primary-button search-button"
        >
          {searchLoading ? "Searching..." : "Search Documents →"}
        </button>

        {!selectedDocument && (
          <p className="helper-text">
            Select a PDF from My Documents or AI Assistant first.
          </p>
        )}

        {selectedDocument === "__all__" && (
          <p className="warning-text">
            Smart Search currently supports one PDF at a time.
          </p>
        )}

        {searchError && (
          <div className="error-message search-error">{searchError}</div>
        )}

        {searchResults.length > 0 && (
          <div className="search-results">
            <div className="results-header">
              <h4>Search Results</h4>
              <span>{searchResults.length} results found</span>
            </div>

            <div className="results-list">
              {searchResults.map((result, index) => (
                <div
                  key={`${result.filename}-${result.chunk_id}-${index}`}
                  className="result-card"
                >
                  <div className="result-header">
                    <div>
                      <p className="result-filename">
                        {result.filename || selectedDocument}
                      </p>
                      <span>Chunk {result.chunk_id}</span>
                    </div>

                    <span className="similarity-badge">
                      {(result.similarity_score * 100).toFixed(2)}%
                      Similarity
                    </span>
                  </div>

                  <p className="result-text">
                    {result.text || "No text available."}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default SmartSearch;
