
import type { KeyboardEvent } from "react";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type Source = {
  filename?: string;
  chunk_id: number;
  similarity_score: number;
};

type Document = {
  filename: string;
  size: number;
};

type AIAssistantProps = {
  documents: Document[];
  selectedDocument: string;
  messages: ChatMessage[];
  sources: Source[];
  question: string;
  loading: boolean;
  onDocumentChange: (filename: string) => void;
  onQuestionChange: (value: string) => void;
  onSend: () => void;
  onClear: () => void;
};

function AIAssistant({
  documents,
  selectedDocument,
  messages,
  sources,
  question,
  loading,
  onDocumentChange,
  onQuestionChange,
  onSend,
  onClear,
}: AIAssistantProps) {
  const isAllDocuments = selectedDocument === "__all__";

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      onSend();
    }
  };

  return (
    <div className="assistant-page">
      <header className="page-header">
        <div>
          <p className="breadcrumb">Workspace / AI Assistant</p>
          <h2>AI Assistant</h2>
          <p className="page-description">
            Ask questions and get answers from your documents.
          </p>
        </div>
      </header>

      <section className="panel assistant-panel">
        <div className="panel-header assistant-header">
          <div>
            <h3>DocuMind AI</h3>
            <p>Your document intelligence assistant</p>
          </div>

          <button
            type="button"
            className="clear-button"
            onClick={onClear}
          >
            Clear Chat
          </button>
        </div>

        <label className="field-label">Select Chat Mode</label>

        <select
          value={selectedDocument}
          onChange={(event) => onDocumentChange(event.target.value)}
          className="form-select"
        >
          <option value="">Choose a document</option>

          {documents.length > 0 && (
            <option value="__all__">All Documents</option>
          )}

          {documents.map((doc) => (
            <option key={doc.filename} value={doc.filename}>
              {doc.filename}
            </option>
          ))}
        </select>

        <div className="chat-messages">
          {messages.length === 0 && (
            <div className="chat-empty">
              <div className="empty-icon">✦</div>
              <p>Your AI assistant is ready</p>
              <span>
                {!selectedDocument
                  ? "Select a document to start."
                  : isAllDocuments
                    ? "Ask questions across all uploaded PDFs."
                    : "Start asking questions about your PDF."}
              </span>
            </div>
          )}

          {messages.map((chat, index) => (
            <div
              key={index}
              className={`chat-bubble ${
                chat.role === "user" ? "chat-user" : "chat-assistant"
              }`}
            >
              <p className="chat-sender">
                {chat.role === "user" ? "You" : "DocuMind AI"}
              </p>
              {chat.content}
            </div>
          ))}

          {loading && (
            <div className="chat-bubble chat-assistant chat-thinking">
              AI is thinking...
            </div>
          )}
        </div>

        {sources.length > 0 && (
          <div className="sources-panel">
            <p className="sources-title">Retrieved Sources</p>

            <div className="sources-list">
              {sources.map((source, index) => (
                <div key={index} className="source-item">
                  <p>{source.filename}</p>
                  <span>
                    Chunk {source.chunk_id} · Similarity{" "}
                    {(source.similarity_score * 100).toFixed(2)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <textarea
          value={question}
          onChange={(event) => onQuestionChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isAllDocuments
              ? "Ask anything across all documents..."
              : "Ask anything about your document..."
          }
          rows={3}
          className="text-area chat-input"
        />

        <button
          type="button"
          onClick={onSend}
          disabled={
            !selectedDocument ||
            !question.trim() ||
            loading ||
            documents.length === 0
          }
          className="primary-button send-button"
        >
          {loading ? "Thinking..." : "Send Message →"}
        </button>
      </section>
    </div>
  );
}

export default AIAssistant;
