# DocuMind-AI

**An AI-powered document management and assistant platform.**

DocuMind-AI helps users upload documents, understand their content, and get answers through an AI-powered chat assistant.

## About the Project

Managing and finding information in multiple documents can be time-consuming. DocuMind-AI aims to make this process easier by allowing users to interact with their documents using simple questions.

## Features

- Upload and manage PDF documents.
- Extract text from PDF files.
- Chat with uploaded documents using AI.
- Ask follow-up questions.
- Get answers based on document content.
- Simple and clean dashboard.
- View uploaded documents.

## Tech Stack

**Frontend**
- React
- TypeScript
- Tailwind CSS
- Vite

**Backend**
- Python
- FastAPI
- Uvicorn

**AI & Document Processing**
- Google Gemini API
- PyMuPDF

**Environment & Tools**
- Git and GitHub
- PostgreSQL (planned)

## Project Structure

```text
DocuMind-AI/
│
├── backend/
│   ├── app/
│   │   └── main.py
│   ├── uploads/
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── docs/
├── infrastructure/
├── .env.example
├── .gitignore
├── README.md
└── LICENSE
```

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/shyam-byt/DocuMind-AI.git
cd DocuMind-AI
```

### 2. Backend Setup

```bash
cd backend
pip install -r requirements.txt
```

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_api_key_here
```

Start the backend:

```bash
python -m uvicorn app.main:app --reload
```

Backend URL: `http://127.0.0.1:8000`

API Documentation: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

## How It Works

1. Upload a PDF document.
2. The backend extracts text from the PDF.
3. Select the uploaded document.
4. Ask questions about its content.
5. Gemini AI generates answers using the document text.
6. Continue the conversation with follow-up questions.

## Upcoming Features

- RAG-based document search.
- Text chunking and embeddings.
- Vector database integration.
- Document summaries.
- Multi-document chat.
- Semantic search.
- Document comparison.
- Hindi and English support.
- Important date and expiry reminders.

## Project Goal

The goal of DocuMind-AI is to build a smart document assistant that makes storing, searching, understanding, and managing documents easier.

*DocuMind-AI – Making documents easier to understand.*
