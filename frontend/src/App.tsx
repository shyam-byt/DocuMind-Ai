
import { useEffect, useState } from "react";

interface Document {
  filename: string;
  size: number;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

function App() {
  const [apiStatus, setApiStatus] = useState("Checking...");
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  const [selectedDocument, setSelectedDocument] = useState("");
  const [question, setQuestion] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  // Load uploaded documents
  const fetchDocuments = async () => {
    try {
      const response = await fetch("http://127.0.0.1:8000/documents");

      if (!response.ok) {
        throw new Error("Unable to load documents");
      }

      const data = await response.json();
      setDocuments(data.documents);

      if (data.documents.length > 0) {
        setSelectedDocument((current) =>
          current || data.documents[0].filename
        );
      }
    } catch (error) {
      console.error("Documents loading failed:", error);
    }
  };

  // Check backend and load documents
  useEffect(() => {
    fetch("http://127.0.0.1:8000/health")
      .then((response) => {
        if (!response.ok) throw new Error("API unavailable");
        return response.json();
      })
      .then((data) => setApiStatus(data.status))
      .catch(() => setApiStatus("Offline"));

    fetchDocuments();
  }, []);

  // Upload a PDF
  const handleUpload = async (file?: File) => {
    if (!file) return;

    setMessage("");

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setMessage("Only PDF files are supported.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setUploading(true);

    try {
      const response = await fetch("http://127.0.0.1:8000/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Upload failed");
      }

      setMessage("PDF uploaded successfully!");
      await fetchDocuments();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Upload failed."
      );
    } finally {
      setUploading(false);
    }
  };

  // Ask a question about the selected PDF
  const handleChat = async () => {
    if (!selectedDocument || !question.trim()) return;

    const currentQuestion = question.trim();

    // Save the previous conversation for Gemini
    const previousHistory = [...chatMessages];

    // Show the user's question immediately
    setChatMessages((previous) => [
      ...previous,
      { role: "user", content: currentQuestion },
    ]);

    setQuestion("");
    setChatLoading(true);

    try {
      const response = await fetch("http://127.0.0.1:8000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          filename: selectedDocument,
          question: currentQuestion,
          history: previousHistory,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "AI response failed");
      }

      // Add the AI answer to chat history
      setChatMessages((previous) => [
        ...previous,
        { role: "assistant", content: data.answer },
      ]);
    } catch (error) {
      setChatMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "Something went wrong.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // Clear chat when another PDF is selected
  const handleDocumentChange = (filename: string) => {
    setSelectedDocument(filename);
    setChatMessages([]);
  };

  return (
    <div className="flex min-h-screen bg-[#0b1120] text-white">

      <aside className="hidden w-64 flex-col border-r border-slate-800 p-6 md:flex">
        <h1 className="text-2xl font-bold">
          DocuMind <span className="text-blue-500">AI</span>
        </h1>

        <p className="mb-4 mt-12 text-xs uppercase tracking-widest text-slate-500">
          Workspace
        </p>

        <nav className="space-y-2">
          {["Dashboard", "My Documents", "AI Assistant", "Smart Search"].map(
            (item, index) => (
              <div
                key={item}
                className={`rounded-lg px-4 py-3 ${
                  index === 0
                    ? "bg-blue-600/15 text-blue-400"
                    : "text-slate-400"
                }`}
              >
                {["⌂", "▤", "✧", "⌕"][index]} {item}
              </div>
            )
          )}
        </nav>

        <div className="mt-auto rounded-xl border border-slate-800 p-4">
          <p className="font-medium">DocuMind AI</p>
          <p className="mt-1 text-xs text-slate-500">
            Intelligent document workspace
          </p>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-5 md:p-10">

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold">Dashboard</h2>
            <p className="mt-1 text-sm text-slate-400">
              Welcome to your intelligent workspace.
            </p>
          </div>

          <span className="rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-300">
            Free Plan
          </span>
        </header>

        <div className="mt-6 flex items-center gap-2 text-sm">
          <span
            className={`h-2 w-2 rounded-full ${
              apiStatus === "healthy" ? "bg-green-500" : "bg-red-500"
            }`}
          />
          <span className="text-slate-400">
            Backend: {apiStatus}
          </span>
        </div>

        <section className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
          {[
            ["Total Documents", String(documents.length)],
            ["Chat Messages", String(chatMessages.length)],
            ["Storage Used", "—"],
          ].map(([title, value]) => (
            <div
              key={title}
              className="rounded-xl border border-slate-800 bg-slate-900 p-6"
            >
              <p className="text-sm text-slate-400">{title}</p>
              <h3 className="mt-4 text-3xl font-bold">{value}</h3>
            </div>
          ))}
        </section>

        <section className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold">Your Documents</h3>
              <p className="mt-2 text-sm text-slate-400">
                Upload and manage your PDF files.
              </p>
            </div>

            <label className="cursor-pointer rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium hover:bg-blue-700">
              {uploading ? "Uploading..." : "+ Upload Document"}
              <input
                type="file"
                accept=".pdf,application/pdf"
                disabled={uploading}
                className="hidden"
                onChange={(event) => {
                  handleUpload(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
          </div>

          {message && (
            <p className="mt-4 text-sm text-blue-400">{message}</p>
          )}

          <div className="mt-6 space-y-3">
            {documents.length === 0 ? (
              <p className="py-8 text-center text-slate-500">
                No documents uploaded yet.
              </p>
            ) : (
              documents.map((doc) => (
                <div
                  key={doc.filename}
                  className="rounded-lg border border-slate-700 bg-slate-800 p-4"
                >
                  📄 {doc.filename}
                  <span className="float-right text-xs text-slate-500">
                    {(doc.size / 1024).toFixed(1)} KB
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-semibold">
                ✨ AI Document Assistant
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                Ask questions and continue your conversation.
              </p>
            </div>

            <button
              onClick={() => setChatMessages([])}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              Clear Chat
            </button>
          </div>

          <div className="mt-6">
            <label className="mb-2 block text-sm text-slate-300">
              Select Document
            </label>

            <select
              value={selectedDocument}
              onChange={(event) =>
                handleDocumentChange(event.target.value)
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white outline-none focus:border-blue-500"
            >
              <option value="">Choose a PDF document</option>
              {documents.map((doc) => (
                <option key={doc.filename} value={doc.filename}>
                  {doc.filename}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-6 max-h-[450px] min-h-[180px] space-y-4 overflow-y-auto rounded-xl border border-slate-800 bg-[#0b1120] p-4">
            {chatMessages.length === 0 && (
              <div className="flex h-full min-h-[150px] items-center justify-center text-center">
                <div>
                  <p className="text-3xl">✧</p>
                  <p className="mt-3 font-medium text-slate-300">
                    Start a conversation
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    Ask anything about your selected PDF.
                  </p>
                </div>
              </div>
            )}

            {chatMessages.map((chat, index) => (
              <div
                key={index}
                className={`flex ${
                  chat.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-xl p-4 ${
                    chat.role === "user"
                      ? "bg-blue-600 text-white"
                      : "border border-slate-700 bg-slate-800 text-slate-200"
                  }`}
                >
                  <p className="mb-2 text-xs font-semibold opacity-70">
                    {chat.role === "user" ? "You" : "DocuMind AI"}
                  </p>
                  <p className="whitespace-pre-wrap text-sm leading-7">
                    {chat.content}
                  </p>
                </div>
              </div>
            ))}

            {chatLoading && (
              <p className="text-sm text-blue-400">
                DocuMind AI is thinking...
              </p>
            )}
          </div>

          <div className="mt-5">
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  handleChat();
                }
              }}
              placeholder="Ask a follow-up question..."
              rows={3}
              disabled={chatLoading}
              className="w-full resize-none rounded-lg border border-slate-700 bg-slate-800 p-4 text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
            />
            <p className="mt-2 text-xs text-slate-500">
              Press Enter to send · Shift + Enter for a new line
            </p>
          </div>

          <button
            onClick={handleChat}
            disabled={
              !selectedDocument || !question.trim() || chatLoading
            }
            className="mt-4 rounded-lg bg-blue-600 px-6 py-3 font-medium hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {chatLoading ? "Thinking..." : "Send Message →"}
          </button>
        </section>

        <footer className="mt-10 text-center text-xs text-slate-600">
          DocuMind AI · Intelligent Document Management
        </footer>

      </main>
    </div>
  );
}

export default App;
