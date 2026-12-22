
import type { ChangeEvent } from "react";

type Document = {
  filename: string;
  size: number;
};

type DocumentsProps = {
  documents: Document[];
  loading: boolean;
  uploading: boolean;
  selectedDocument: string;
  previewText: string;
  previewLoading: boolean;
  previewError: string;
  chunkCount: number;
  onUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  onSelect: (filename: string) => void;
  onRefresh: () => void;
};

function Documents({
  documents,
  loading,
  uploading,
  selectedDocument,
  previewText,
  previewLoading,
  previewError,
  chunkCount,
  onUpload,
  onSelect,
  onRefresh,
}: DocumentsProps) {
  const formatSize = (size: number) => {
    if (size >= 1024 * 1024) {
      return `${(size / (1024 * 1024)).toFixed(2)} MB`;
    }

    return `${(size / 1024).toFixed(2)} KB`;
  };

  return (
    <div className="documents-page">
      <header className="page-header">
        <div>
          <p className="breadcrumb">Workspace / Documents</p>
          <h2>My Documents</h2>
          <p className="page-description">
            Store, organize and access your uploaded PDF documents.
          </p>
        </div>

        <div className="header-actions">
          <label className="primary-button upload-button">
            {uploading ? "Uploading..." : "+ Upload PDF"}
            <input
              type="file"
              accept=".pdf,application/pdf"
              className="hidden-input"
              onChange={onUpload}
              disabled={uploading}
            />
          </label>
        </div>
      </header>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Your Files</h3>
            <p>{documents.length} uploaded documents</p>
          </div>

          <button
            type="button"
            className="secondary-button"
            onClick={onRefresh}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <div className="loading-state">Loading documents...</div>
        ) : documents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📄</div>
            <p>No documents yet</p>
            <span>Upload your first PDF to get started.</span>
          </div>
        ) : (
          <div className="document-list">
            {documents.map((doc) => (
              <button
                type="button"
                key={doc.filename}
                onClick={() => onSelect(doc.filename)}
                className={`document-item ${
                  selectedDocument === doc.filename
                    ? "document-item-selected"
                    : ""
                }`}
              >
                <div className="document-icon">📄</div>

                <div className="document-info">
                  <p>{doc.filename}</p>
                  <span>PDF Document · {formatSize(doc.size)}</span>
                </div>

                <span className="document-arrow">›</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Document Preview</h3>
            <p>Extracted PDF text</p>
          </div>

          {previewText && (
            <span className="chunk-badge">{chunkCount} Chunks</span>
          )}
        </div>

        {!selectedDocument ? (
          <div className="empty-state preview-empty">
            <div className="empty-icon">📑</div>
            <span>Select a document to preview its content.</span>
          </div>
        ) : previewLoading ? (
          <div className="loading-state">
            Loading document preview...
          </div>
        ) : previewError ? (
          <div className="error-message">{previewError}</div>
        ) : (
          <>
            <p className="preview-filename">{selectedDocument}</p>
            <div className="preview-content">
              {previewText || "No extracted text available."}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export default Documents;
