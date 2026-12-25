
import { useEffect, useRef, useState } from "react";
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
  onDelete: (filename: string) => void;

  onOpenPdf: (filename: string) => void;
  pdfUrl: string;
  pdfFilename: string;
  pdfLoading: boolean;
  pdfError: string;
  onClosePdf: () => void;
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
  onDelete,
  onOpenPdf,
  pdfUrl,
  pdfFilename,
  pdfLoading,
  pdfError,
  onClosePdf,
}: DocumentsProps) {
  const [zoom, setZoom] = useState(100);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    setZoom(100);
  }, [pdfUrl]);

  const formatSize = (size: number) => {
    if (size >= 1024 * 1024) {
      return `${(size / (1024 * 1024)).toFixed(2)} MB`;
    }
    return `${(size / 1024).toFixed(2)} KB`;
  };

  const handlePrint = () => {
    iframeRef.current?.contentWindow?.print();
  };

  const handleDownload = () => {
    if (!pdfUrl) return;

    const link = document.createElement("a");
    link.href = pdfUrl;
    link.download = pdfFilename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDelete = (filename: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${filename}"?`
    );

    if (confirmed) {
      onDelete(filename);
    }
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
              <div
                key={doc.filename}
                className={`document-item ${
                  selectedDocument === doc.filename
                    ? "document-item-selected"
                    : ""
                }`}
              >
                <button
                  type="button"
                  className="document-open-button"
                  onClick={() => {
                    onSelect(doc.filename);
                    onOpenPdf(doc.filename);
                  }}
                >
                  <div className="document-icon">📄</div>

                  <div className="document-info">
                    <p>{doc.filename}</p>
                    <span>PDF Document · {formatSize(doc.size)}</span>
                  </div>
                </button>

                <button
                  type="button"
                  className="document-delete-button"
                  title={`Delete ${doc.filename}`}
                  onClick={() => handleDelete(doc.filename)}
                >
                  <span className="delete-icon">🗑</span>
                  <span>Delete</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {pdfLoading && (
        <section className="panel">
          <div className="loading-state">Opening PDF document...</div>
        </section>
      )}

      {pdfError && (
        <section className="panel">
          <div className="error-message">{pdfError}</div>
        </section>
      )}

      {pdfUrl && (
        <section className="panel pdf-viewer-panel">
          <div className="panel-header pdf-viewer-header">
            <div className="pdf-title">
              <h3>PDF Viewer</h3>
              <p>{pdfFilename}</p>
            </div>

            <button
              type="button"
              className="secondary-button"
              onClick={onClosePdf}
            >
              ✕ Close
            </button>
          </div>

          <div className="pdf-toolbar">
            <div className="pdf-zoom-controls">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setZoom((current) => Math.max(50, current - 10))}
                disabled={zoom <= 50}
              >
                −
              </button>

              <span>{zoom}%</span>

              <button
                type="button"
                className="secondary-button"
                onClick={() => setZoom((current) => Math.min(200, current + 10))}
                disabled={zoom >= 200}
              >
                +
              </button>
            </div>

            <div className="pdf-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={handlePrint}
              >
                🖨 Print
              </button>

              <button
                type="button"
                className="primary-button"
                onClick={handleDownload}
              >
                ↓ Download
              </button>
            </div>
          </div>

          <div className="pdf-frame-container">
            <iframe
              ref={iframeRef}
              title={`PDF Viewer - ${pdfFilename}`}
              src={`${pdfUrl}#toolbar=0&navpanes=0&zoom=${zoom}`}
              className="pdf-frame"
            />
          </div>
        </section>
      )}

      {!pdfUrl && !pdfLoading && !pdfError && (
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
      )}
    </div>
  );
}

export default Documents;
