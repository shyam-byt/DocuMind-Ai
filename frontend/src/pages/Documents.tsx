
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  Document as PdfDocument,
  Page,
  pdfjs,
} from "react-pdf";

import pdfjsWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

pdfjs.GlobalWorkerOptions.workerSrc = pdfjsWorker;

type Document = {
  filename: string;
  size: number;
  file_type?: string;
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

const STOP_WORDS = new Set([
  "about", "after", "again", "also", "been", "being", "between",
  "could", "does", "during", "each", "from", "have", "having",
  "into", "more", "most", "other", "over", "same", "should",
  "some", "such", "than", "that", "their", "them", "then",
  "there", "these", "they", "this", "those", "through", "under",
  "very", "were", "what", "when", "where", "which", "while",
  "with", "would", "your", "will", "shall", "document",
  "documents", "whose", "whereby", "hereby", "using", "used",
  "based", "following", "include", "includes"
]);

function getKeyWords(text: string): string[] {
  const words = text.toLowerCase().match(/\b[a-zA-Z]{5,}\b/g) || [];
  const frequency: Record<string, number> = {};

  words.forEach((word) => {
    if (!STOP_WORDS.has(word)) {
      frequency[word] = (frequency[word] || 0) + 1;
    }
  });

  return Object.entries(frequency)
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([word]) => word);
}

function formatPreviewText(text: string) {
  return text.split(/([^.!?]*\?)/g).map((part, index) => {
    if (part.trim().endsWith("?")) {
      return <strong key={index}>{part}</strong>;
    }
    return part;
  });
}

function isImageFile(filename: string) {
  return /\.(png|jpe?g)$/i.test(filename);
}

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
  const [numPages, setNumPages] = useState(0);
  const [pdfPageWidth, setPdfPageWidth] = useState(300);

  const pdfContainerRef = useRef<HTMLDivElement>(null);

  const isCurrentImage = pdfFilename ? isImageFile(pdfFilename) : false;

  useEffect(() => {
    setZoom(100);
    setNumPages(0);
  }, [pdfUrl]);

  useEffect(() => {
    const container = pdfContainerRef.current;
    if (!container) return;

    const updateWidth = () => {
      setPdfPageWidth(Math.max(200, container.clientWidth - 20));
    };

    updateWidth();

    const observer = new ResizeObserver(updateWidth);
    observer.observe(container);

    return () => observer.disconnect();
  }, [pdfUrl]);

  const formatSize = (size: number) => {
    if (size >= 1024 * 1024) {
      return `${(size / (1024 * 1024)).toFixed(2)} MB`;
    }
    return `${(size / 1024).toFixed(2)} KB`;
  };

  const handlePrint = () => {
    if (!pdfUrl) return;
    window.open(pdfUrl, "_blank", "noopener,noreferrer");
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

    if (confirmed) onDelete(filename);
  };

  const handleViewFile = (filename: string) => {
    onSelect(filename);
    onOpenPdf(filename);
  };

  const cleanText = previewText.replace(/\s+/g, " ").trim();

  const sentences = cleanText
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => sentence.trim().length > 25);

  const keywords = getKeyWords(cleanText);

  const keyPoints = sentences
    .map((sentence, index) => ({
      sentence,
      index,
      score: keywords.reduce(
        (score, word) =>
          score +
          (sentence.toLowerCase().match(
            new RegExp(`\\b${word}\\b`, "g")
          ) || []).length,
        0
      ),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .sort((a, b) => a.index - b.index);

  const overview =
    cleanText.length > 450
      ? cleanText.slice(0, 450).replace(/\s+\S*$/, "") + "..."
      : cleanText;

  return (
    <div className="documents-page">
      <header className="documents-brand-header">
        <div className="documents-brand-icon">D</div>
        <div>
          <h1>
            Document <span>Library</span>
          </h1>
          <p>Manage all your documents in one place</p>
        </div>
      </header>

      <section className="document-upload-section">
        <div className="upload-section-info">
          <div className="upload-section-icon">↑</div>
          <div>
            <h3>Upload your documents</h3>
            <p>Add PDF, PNG and JPG files to your personal library.</p>
          </div>
        </div>

        <label
          className={`document-upload-button ${
            uploading ? "uploading" : ""
          }`}
        >
          <span>{uploading ? "Uploading..." : "+ Upload Document"}</span>
          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            className="hidden-input"
            onChange={onUpload}
            disabled={uploading}
          />
        </label>
      </section>

      <section className="panel document-library-panel">
        <div className="panel-header document-library-header">
          <div>
            <h3>My Files</h3>
            <p>
              {documents.length}{" "}
              {documents.length === 1 ? "document" : "documents"} available
            </p>
          </div>

          <button
            type="button"
            className="secondary-button"
            onClick={onRefresh}
            disabled={loading}
          >
            {loading ? "Loading..." : "↻ Refresh"}
          </button>
        </div>

        {loading ? (
          <div className="loading-state">Loading documents...</div>
        ) : documents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">PDF</div>
            <p>No documents yet</p>
            <span>Upload your first document to get started.</span>
          </div>
        ) : (
          <div className="document-list">
            {documents.map((doc) => {
              const imageFile = isImageFile(doc.filename);
              const fileLabel = imageFile ? "Image" : "PDF";

              return (
                <div
                  key={doc.filename}
                  className={`document-item ${
                    selectedDocument === doc.filename
                      ? "document-item-selected"
                      : ""
                  }`}
                >
                  <div className="document-file-details">
                    <div className="document-icon document-pdf-icon">
                      {imageFile ? "IMG" : "PDF"}
                    </div>

                    <div className="document-info">
                      <p title={doc.filename}>{doc.filename}</p>
                      <span>
                        {fileLabel} Document
                        <span className="document-meta-dot"> · </span>
                        {formatSize(doc.size)}
                      </span>
                    </div>
                  </div>

                  <div className="document-item-actions">
                    <button
                      type="button"
                      className="document-view-button"
                      onClick={() => handleViewFile(doc.filename)}
                    >
                      {imageFile ? "View Image" : "View PDF"}
                    </button>

                    <button
                      type="button"
                      className="document-delete-button"
                      title={`Delete ${doc.filename}`}
                      onClick={() => handleDelete(doc.filename)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {pdfLoading && (
        <section className="panel">
          <div className="loading-state">Opening document...</div>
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
              <h3>{isCurrentImage ? "Image Viewer" : "PDF Viewer"}</h3>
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
                Print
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

          <div
            className="pdf-frame-container"
            ref={pdfContainerRef}
          >
            {isCurrentImage ? (
              <div
                style={{
                  width: "100%",
                  minHeight: "300px",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  overflow: "auto",
                  padding: "16px",
                }}
              >
                <img
                  src={pdfUrl}
                  alt={pdfFilename}
                  style={{
                    maxWidth: "100%",
                    maxHeight: "75vh",
                    width: `${zoom}%`,
                    height: "auto",
                    objectFit: "contain",
                  }}
                />
              </div>
            ) : (
              <PdfDocument
                file={pdfUrl}
                onLoadSuccess={({ numPages }) => setNumPages(numPages)}
                onLoadError={(error) => {
                  console.error("PDF loading error:", error);
                }}
                loading={
                  <div className="loading-state">Loading PDF...</div>
                }
                error={
                  <div className="error-message">
                    Unable to load PDF.
                  </div>
                }
                className="pdf-document"
              >
                {Array.from({ length: numPages }, (_, index) => (
                  <Page
                    key={`page_${index + 1}`}
                    pageNumber={index + 1}
                    width={pdfPageWidth}
                    scale={zoom / 100}
                    renderTextLayer={false}
                    renderAnnotationLayer={false}
                  />
                ))}
              </PdfDocument>
            )}
          </div>
        </section>
      )}

      {!pdfUrl && !pdfLoading && !pdfError && (
        <section className="panel smart-preview-panel">
          <div className="panel-header">
            <div>
              <h3>Smart Document Preview</h3>
              <p>Easy reading with important insights</p>
            </div>

            {previewText && (
              <span className="chunk-badge">{chunkCount} Chunks</span>
            )}
          </div>

          {!selectedDocument ? (
            <div className="empty-state preview-empty">
              <div className="empty-icon">PDF</div>
              <span>Select a document to preview its content.</span>
            </div>
          ) : isImageFile(selectedDocument) ? (
            <div className="empty-state preview-empty">
              <div className="empty-icon">IMG</div>
              <span>Image preview is available using the View Image button.</span>
            </div>
          ) : previewLoading ? (
            <div className="loading-state">
              Preparing document preview...
            </div>
          ) : previewError ? (
            <div className="error-message">{previewError}</div>
          ) : cleanText ? (
            <div className="smart-document-preview">
              <div className="preview-document-name">
                <span className="preview-file-icon">PDF</span>
                <span>{selectedDocument}</span>
              </div>

              <div className="preview-section">
                <div className="preview-section-heading">
                  <span className="preview-heading-icon">✦</span>
                  <h4>Quick Overview</h4>
                </div>
                <p className="preview-overview-text">
                  {formatPreviewText(overview)}
                </p>
              </div>

              <div className="preview-section">
                <div className="preview-section-heading">
                  <span className="preview-heading-icon">✓</span>
                  <h4>Key Points</h4>
                </div>

                {keyPoints.length > 0 ? (
                  <ul className="preview-key-points">
                    {keyPoints.map((item, index) => (
                      <li key={index}>
                        <span className="preview-point-number">
                          {index + 1}
                        </span>
                        <p>{formatPreviewText(item.sentence)}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="preview-overview-text">
                    {formatPreviewText(overview)}
                  </p>
                )}
              </div>

              <div className="preview-section">
                <div className="preview-section-heading">
                  <span className="preview-heading-icon">#</span>
                  <h4>Important Keywords</h4>
                </div>

                {keywords.length > 0 ? (
                  <div className="preview-keyword-list">
                    {keywords.map((word) => (
                      <span className="preview-keyword-tag" key={word}>
                        {word}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="preview-overview-text">
                    No frequently repeated keywords found.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="empty-state preview-empty">
              <div className="empty-icon">PDF</div>
              <span>No extracted text available for this document.</span>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default Documents;
