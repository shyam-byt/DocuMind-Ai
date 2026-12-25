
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

      if (
        selectedDocument &&
        question.trim() &&
        !loading &&
        documents.length > 0
      ) {
        onSend();
      }
    }
  };

  return (
    <div className="assistant-page">
      <section className="assistant-panel">

        {/* Top Bar */}
        <div className="assistant-topbar">
          <div className="assistant-document-select">
            <select
              value={selectedDocument}
              onChange={(event) => onDocumentChange(event.target.value)}
              className="form-select assistant-select"
              aria-label="Select document"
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
          </div>

          <button
            type="button"
            className="clear-button assistant-clear-button"
            onClick={onClear}
          >
            Clear Chat
          </button>
        </div>

        {/* Chat Messages */}
        <div className="chat-messages assistant-chat-messages">
          {messages.length === 0 && (
            <div className="chat-empty assistant-empty">
              <div className="empty-icon">✦</div>
              <p>How can I help you today?</p>
              <span>
                {!selectedDocument
                  ? "Select a document above to start chatting."
                  : isAllDocuments
                    ? "Ask anything about all your uploaded documents."
                    : "Ask anything about your selected document."}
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

              <div className="chat-message-content">
                {chat.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="chat-bubble chat-assistant chat-thinking">
              <p className="chat-sender">DocuMind AI</p>
              AI is thinking...
            </div>
          )}
        </div>

        {/* Message Input */}
        <div className="assistant-input-area">
          <textarea
            value={question}
            onChange={(event) => onQuestionChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              !selectedDocument
                ? "Select a document first..."
                : "Ask anything..."
            }
            rows={2}
            className="text-area chat-input assistant-chat-input"
            disabled={!selectedDocument || loading}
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
            className="primary-button send-button assistant-send-button"
          >
            {loading ? "Thinking..." : "Send Message ↑"}
          </button>

          <p className="assistant-input-hint">
            Enter to send · Shift + Enter for a new line
          </p>
        </div>
      </section>
    </div>
  );
}

export default AIAssistant;
