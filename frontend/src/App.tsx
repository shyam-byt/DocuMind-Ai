
import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import {
  Routes,
  Route,
  Navigate,
  NavLink,
  useNavigate,
} from "react-router-dom";

import "./App.css";

import Sidebar from "./pages/sidebar";
import Home from "./pages/Home";
import Documents from "./pages/Documents";
import AIAssistant from "./pages/AIAssistant";
import SmartSearch from "./pages/SmartSearch";
import Settings from "./pages/Settings";

import AuthPage from "./AuthPage";
import ProfilePage from "./ProfilePage";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

type AuthUser = {
  id: number;
  full_name: string;
  email: string;
};

type Document = {
  filename: string;
  size: number;
  file_type?: string;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type Source = {
  filename?: string;
  chunk_id: number;
  similarity_score: number;
  text?: string;
};

function App() {
  const navigate = useNavigate();

  // Authentication
  const [token, setToken] = useState<string | null>(
    localStorage.getItem("access_token")
  );

  const [user, setUser] = useState<AuthUser | null>(() => {
    const savedUser = localStorage.getItem("user");

    if (!savedUser) return null;

    try {
      return JSON.parse(savedUser) as AuthUser;
    } catch {
      return null;
    }
  });

  const userName = user?.full_name || "there";

  // Documents
  const [documents, setDocuments] = useState<Document[]>([]);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState("");
  const [uploading, setUploading] = useState(false);

  // Document text preview
  const [previewText, setPreviewText] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [chunkCount, setChunkCount] = useState(0);

  // PDF and Image Viewer
  const [pdfUrl, setPdfUrl] = useState("");
  const [pdfFilename, setPdfFilename] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState("");

  // AI Assistant
  const [question, setQuestion] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [sources, setSources] = useState<Source[]>([]);

  // Smart Search
  const [searchQuestion, setSearchQuestion] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<Source[]>([]);
  const [searchError, setSearchError] = useState("");

  // Common API headers
  const getHeaders = () => ({
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  });

  // Release old viewer URL
  useEffect(() => {
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [pdfUrl]);

  // Login successful
  const handleLogin = (newToken: string, newUser: AuthUser) => {
    localStorage.setItem("access_token", newToken);
    localStorage.setItem("user", JSON.stringify(newUser));
    localStorage.setItem("userName", newUser.full_name);

    setToken(newToken);
    setUser(newUser);

    navigate("/home", { replace: true });
  };

  // Logout
  const handleLogout = () => {
    setToken(null);
    setUser(null);

    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    localStorage.removeItem("userName");

    setDocuments([]);
    setSelectedDocument("");
    setChatMessages([]);
    setSources([]);
    setSearchResults([]);

    setPdfUrl("");
    setPdfFilename("");
    setPdfError("");

    navigate("/login", { replace: true });
  };

  // Load documents
  const loadDocuments = async () => {
    if (!token) return;

    setDocumentsLoading(true);

    try {
      const response = await fetch(`${API_URL}/documents`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Unable to load documents.");
      }

      const data = await response.json();
      const documentList: Document[] = data.documents || [];

      setDocuments(documentList);

      setSelectedDocument((previous) => {
        if (
          previous &&
          previous !== "__all__" &&
          documentList.some((doc) => doc.filename === previous)
        ) {
          return previous;
        }

        return documentList.length > 0
          ? documentList[0].filename
          : "";
      });
    } catch (error) {
      console.error("Document loading error:", error);
    } finally {
      setDocumentsLoading(false);
    }
  };

  // Load extracted document text
  const loadDocumentPreview = async (filename: string) => {
    if (!token || !filename || filename === "__all__") {
      setPreviewText("");
      setChunkCount(0);
      setPreviewError("");
      return;
    }

    // Images do not have extracted text
    if (/\.(png|jpe?g)$/i.test(filename)) {
      setPreviewText("");
      setChunkCount(0);
      setPreviewError("");
      setPreviewLoading(false);
      return;
    }

    setPreviewLoading(true);
    setPreviewError("");

    try {
      const response = await fetch(
        `${API_URL}/documents/${encodeURIComponent(filename)}/text`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load document preview.");
      }

      setPreviewText(data.text || data.extracted_text || "");
      setChunkCount(data.chunk_count || 0);
    } catch (error) {
      setPreviewText("");
      setChunkCount(0);

      setPreviewError(
        error instanceof Error
          ? error.message
          : "Unable to load document preview."
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  // Load documents after login
  useEffect(() => {
    if (token) {
      loadDocuments();
    }
  }, [token]);

  // Update text preview when selection changes
  useEffect(() => {
    if (selectedDocument && selectedDocument !== "__all__") {
      loadDocumentPreview(selectedDocument);
    } else {
      setPreviewText("");
      setChunkCount(0);
      setPreviewError("");
    }
  }, [selectedDocument, token]);

  // Upload PDF, PNG and JPG
  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file || !token) return;

    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
    ];

    const allowedExtensions = /\.(pdf|png|jpe?g)$/i.test(file.name);

    if (!allowedTypes.includes(file.type) || !allowedExtensions) {
      alert("Please select a PDF, PNG or JPG file.");
      event.target.value = "";
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_URL}/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Document upload failed.");
      }

      await loadDocuments();

      alert("Document uploaded successfully.");
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Something went wrong during upload."
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  // Change selected document
  const handleDocumentChange = (filename: string) => {
    setSelectedDocument(filename);

    setChatMessages([]);
    setSources([]);

    setSearchResults([]);
    setSearchError("");
  };

  // Open PDF or Image viewer
  const handleOpenPdf = async (filename: string) => {
    if (!token || !filename) return;

    setPdfLoading(true);
    setPdfError("");
    setPdfFilename(filename);
    setPdfUrl("");

    try {
      const fileUrl = `${API_URL}/documents/${encodeURIComponent(filename)}/file`;

      const response = await fetch(fileUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();

        console.error("File API Error:", {
          status: response.status,
          url: response.url,
          response: errorText,
        });

        throw new Error(`File request failed: ${response.status}`);
      }

      const originalBlob = await response.blob();

      if (originalBlob.size === 0) {
        throw new Error("The requested file is empty.");
      }

      const contentType = (
        response.headers.get("content-type") ||
        originalBlob.type ||
        ""
      ).toLowerCase();

      const isPdf = /\.pdf$/i.test(filename);
      const isPng = /\.png$/i.test(filename);
      const isJpeg = /\.(jpg|jpeg)$/i.test(filename);

      if (!isPdf && !isPng && !isJpeg) {
        throw new Error("Unsupported document format.");
      }

      let expectedType = "";

      if (isPdf) {
        expectedType = "application/pdf";
      } else if (isPng) {
        expectedType = "image/png";
      } else if (isJpeg) {
        expectedType = "image/jpeg";
      }

      const isValidResponse =
        contentType.includes(expectedType) ||
        contentType.includes("application/octet-stream") ||
        !contentType;

      if (!isValidResponse) {
        console.error("Unexpected file response:", {
          contentType,
          filename,
          size: originalBlob.size,
        });
      }

      // Set correct MIME type using filename
      const blob = new Blob([originalBlob], {
        type: expectedType,
      });

      const objectUrl = URL.createObjectURL(blob);

      setPdfUrl(objectUrl);
      setSelectedDocument(filename);

      console.log("File opened successfully:", {
        filename,
        contentType,
        expectedType,
        size: blob.size,
      });
    } catch (error) {
      console.error("File loading error:", error);

      setPdfError(
        error instanceof Error
          ? error.message
          : "Unable to open document."
      );
    } finally {
      setPdfLoading(false);
    }
  };

  // Close viewer
  const handleClosePdf = () => {
    setPdfUrl("");
    setPdfFilename("");
    setPdfError("");
    setPdfLoading(false);
  };

  // Delete document
  const handleDeleteDocument = async (filename: string) => {
    if (!token) return;

    try {
      const response = await fetch(
        `${API_URL}/documents/${encodeURIComponent(filename)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to delete document.");
      }

      if (selectedDocument === filename) {
        setSelectedDocument("");
        setPreviewText("");
        setPreviewError("");
        setChunkCount(0);
      }

      if (pdfFilename === filename) {
        handleClosePdf();
      }

      setChatMessages([]);
      setSources([]);
      setSearchResults([]);
      setSearchError("");

      await loadDocuments();

      alert("Document deleted successfully.");
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Unable to delete document."
      );
    }
  };

  // Clear AI chat
  const clearChat = () => {
    setChatMessages([]);
    setSources([]);
    setQuestion("");
  };

  // AI Assistant
  const handleChat = async () => {
    if (!token || !question.trim() || !selectedDocument || chatLoading) {
      return;
    }

    if (
      selectedDocument !== "__all__" &&
      !documents.some((doc) => doc.filename === selectedDocument)
    ) {
      return;
    }

    const currentQuestion = question.trim();

    const updatedMessages: ChatMessage[] = [
      ...chatMessages,
      {
        role: "user",
        content: currentQuestion,
      },
    ];

    setChatMessages(updatedMessages);
    setQuestion("");
    setChatLoading(true);
    setSources([]);

    try {
      const isMultiDocument = selectedDocument === "__all__";
      const endpoint = isMultiDocument ? "/chat/multi" : "/chat";

      const requestBody = isMultiDocument
        ? {
            question: currentQuestion,
            history: chatMessages,
            top_k: 5,
          }
        : {
            filename: selectedDocument,
            question: currentQuestion,
            history: chatMessages,
            top_k: 3,
          };

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to get AI response.");
      }

      setChatMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.answer || "No answer available.",
        },
      ]);

      setSources(data.sources || []);
    } catch (error) {
      setChatMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "Something went wrong. Please try again.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // Smart Search
  const handleSearch = async () => {
    if (
      !token ||
      !searchQuestion.trim() ||
      !selectedDocument ||
      selectedDocument === "__all__" ||
      searchLoading
    ) {
      return;
    }

    setSearchLoading(true);
    setSearchError("");
    setSearchResults([]);

    try {
      const response = await fetch(`${API_URL}/search`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          filename: selectedDocument,
          question: searchQuestion.trim(),
          top_k: 5,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Search failed.");
      }

      setSearchResults(data.results || data.sources || []);
    } catch (error) {
      setSearchError(
        error instanceof Error
          ? error.message
          : "Something went wrong during search."
      );
    } finally {
      setSearchLoading(false);
    }
  };

  // Update user name from profile
  const handleNameChange = (newName: string) => {
    if (!user) return;

    const updatedUser = {
      ...user,
      full_name: newName,
    };

    setUser(updatedUser);

    localStorage.setItem("user", JSON.stringify(updatedUser));
    localStorage.setItem("userName", newName);
  };

  // Authentication screen
  if (!token || !user) {
    return (
      <Routes>
        <Route
          path="/login"
          element={<AuthPage onLogin={handleLogin} />}
        />

        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    );
  }

  // Main application
  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-content">
        <Routes>
          <Route
            path="/"
            element={<Navigate to="/home" replace />}
          />

          <Route
            path="/home"
            element={
              <Home
                userName={userName}
                documentCount={documents.length}
                documentsLoading={documentsLoading}
                onNavigate={navigate}
              />
            }
          />

          <Route
            path="/documents"
            element={
              <Documents
                documents={documents}
                loading={documentsLoading}
                uploading={uploading}
                selectedDocument={selectedDocument}
                previewText={previewText}
                previewLoading={previewLoading}
                previewError={previewError}
                chunkCount={chunkCount}
                onUpload={handleUpload}
                onSelect={handleDocumentChange}
                onRefresh={loadDocuments}
                onDelete={handleDeleteDocument}
                onOpenPdf={handleOpenPdf}
                pdfUrl={pdfUrl}
                pdfFilename={pdfFilename}
                pdfLoading={pdfLoading}
                pdfError={pdfError}
                onClosePdf={handleClosePdf}
              />
            }
          />

          <Route
            path="/assistant"
            element={
              <AIAssistant
                documents={documents}
                selectedDocument={selectedDocument}
                messages={chatMessages}
                sources={sources}
                question={question}
                loading={chatLoading}
                onDocumentChange={handleDocumentChange}
                onQuestionChange={setQuestion}
                onSend={handleChat}
                onClear={clearChat}
              />
            }
          />

          <Route
            path="/search"
            element={
              <SmartSearch
                selectedDocument={selectedDocument}
                searchQuestion={searchQuestion}
                searchLoading={searchLoading}
                searchResults={searchResults}
                searchError={searchError}
                onQuestionChange={setSearchQuestion}
                onSearch={handleSearch}
              />
            }
          />

          <Route
            path="/settings"
            element={
              <Settings
                userName={userName}
                onLogout={handleLogout}
              />
            }
          />

          <Route
            path="/profile"
            element={
              <ProfilePage
                userName={userName}
                token={token}
                apiUrl={API_URL}
                onBack={() => navigate("/settings")}
                onNameChange={handleNameChange}
              />
            }
          />

          <Route
            path="*"
            element={<Navigate to="/home" replace />}
          />
        </Routes>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav">
        <NavLink
          to="/home"
          className={({ isActive }) =>
            isActive ? "mobile-nav-item active" : "mobile-nav-item"
          }
        >
          <span className="mobile-nav-icon">⌂</span>
          <span>Home</span>
        </NavLink>

        <NavLink
          to="/documents"
          className={({ isActive }) =>
            isActive ? "mobile-nav-item active" : "mobile-nav-item"
          }
        >
          <span className="mobile-nav-icon">▤</span>
          <span>Documents</span>
        </NavLink>

        <NavLink
          to="/assistant"
          className={({ isActive }) =>
            isActive ? "mobile-nav-item active" : "mobile-nav-item"
          }
        >
          <span className="mobile-nav-icon">✦</span>
          <span>Assistant</span>
        </NavLink>

        <NavLink
          to="/search"
          className={({ isActive }) =>
            isActive ? "mobile-nav-item active" : "mobile-nav-item"
          }
        >
          <span className="mobile-nav-icon">⌕</span>
          <span>Search</span>
        </NavLink>

        <NavLink
          to="/settings"
          className={({ isActive }) =>
            isActive ? "mobile-nav-item active" : "mobile-nav-item"
          }
        >
          <span className="mobile-nav-icon">⚙</span>
          <span>Settings</span>
        </NavLink>
      </nav>
    </div>
  );
}

export default App;
