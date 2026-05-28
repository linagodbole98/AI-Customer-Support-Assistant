# 🤖 AI Customer Support Assistant

> A full-stack MERN application with **RAG (Retrieval-Augmented Generation)** and **Agentic AI** capabilities. Upload documents, ask questions, and let AI agents summarize documents or draft professional email replies — all powered by OpenAI, LangChain, and Pinecone.

![Tech Stack](https://img.shields.io/badge/Stack-MERN-blue) ![AI](https://img.shields.io/badge/AI-OpenAI%20%7C%20LangChain-green) ![VectorDB](https://img.shields.io/badge/VectorDB-Pinecone-purple) ![Deploy](https://img.shields.io/badge/Deploy-Vercel%20%7C%20Render-orange)

---

## 📋 Table of Contents

1. [Features](#features)
2. [Architecture](#architecture)
3. [Folder Structure](#folder-structure)
4. [Prerequisites](#prerequisites)
5. [Local Setup](#local-setup)
6. [Environment Variables](#environment-variables)
7. [API Documentation](#api-documentation)
8. [Docker Setup](#docker-setup)
9. [Deployment](#deployment)
10. [Resume Description](#resume-description)
11. [Interview Explanation](#interview-explanation)

---

## ✨ Features

| Feature | Description |
|---|---|
| **JWT Authentication** | Secure register/login with bcrypt password hashing |
| **Document Upload** | PDF and TXT file uploads via drag-and-drop (up to 10MB) |
| **Document Processing** | Async pipeline: extract → chunk → embed → store |
| **RAG-powered Q&A** | Retrieve relevant chunks + generate contextual AI answers |
| **Source Attribution** | Every response shows which document chunks were used |
| **AI Agent: Summarize** | Structured document summary with key points and topics |
| **AI Agent: Email Reply** | Professional email drafts based on document context |
| **Chat History** | Persistent conversation sessions stored in MongoDB |
| **Responsive UI** | Dark-themed interface built with Tailwind CSS |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND (React)                      │
│  Login/Register → Dashboard → Chat / Documents / Agents     │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS / REST API
┌────────────────────────▼────────────────────────────────────┐
│                   BACKEND (Express.js)                       │
│                                                              │
│  Auth Routes    Document Routes    Chat Routes               │
│       │               │                │                     │
│  JWT Middleware   Multer Upload    RAG Service               │
│       │               │                │                     │
│  User Model    Document Model    Embedding Service           │
│       │               │                │                     │
│  ┌────▼───────────────▼────────────────▼────┐               │
│  │             MongoDB Atlas                 │               │
│  │   Users | Documents | Chats/Messages      │               │
│  └───────────────────────────────────────────┘               │
│                                                              │
│  ┌─────────────────────────────────────────────┐            │
│  │           Vector Pipeline (LangChain)        │            │
│  │  PDF Parse → Text Splitter → OpenAI Embed   │            │
│  │              → Pinecone Upsert/Query         │            │
│  └─────────────────────────────────────────────┘            │
│                                                              │
│  ┌─────────────────────────────────────────────┐            │
│  │        Agentic AI (OpenAI Function Calling)  │            │
│  │   Summarize Tool | Email Reply Tool          │            │
│  └─────────────────────────────────────────────┘            │
└─────────────────────────────────────────────────────────────┘
```

### RAG Pipeline Flow

```
User Query
    │
    ▼
Generate Query Embedding (OpenAI text-embedding-ada-002)
    │
    ▼
Vector Search in Pinecone (Top-5 similar chunks, cosine similarity)
    │
    ▼
Build Context String from Retrieved Chunks
    │
    ▼
Construct Messages: [System Prompt + Context] + [Chat History] + [User Query]
    │
    ▼
OpenAI Chat Completion (gpt-3.5-turbo)
    │
    ▼
Return Answer + Sources → Store in MongoDB → Display to User
```

---

## 📁 Folder Structure

```
ai-customer-support/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js                # MongoDB Atlas connection
│   │   │   └── pinecone.js          # Pinecone client & index setup
│   │   ├── controllers/
│   │   │   ├── authController.js    # Register, login, profile
│   │   │   ├── documentController.js# Upload, list, delete, status
│   │   │   └── chatController.js    # RAG Q&A, agent actions
│   │   ├── middleware/
│   │   │   ├── auth.js              # JWT verification middleware
│   │   │   ├── errorHandler.js      # Global error handler
│   │   │   └── upload.js            # Multer file upload config
│   │   ├── models/
│   │   │   ├── User.js              # User schema + bcrypt + JWT
│   │   │   ├── Document.js          # Document metadata schema
│   │   │   └── Chat.js              # Chat sessions + messages
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── documents.js
│   │   │   └── chat.js
│   │   └── services/
│   │       ├── embeddingService.js  # Extract → Chunk → Embed → Store
│   │       ├── ragService.js        # RAG pipeline (retrieve + generate)
│   │       └── agentService.js      # Summarize + Email reply agents
│   ├── uploads/                     # Uploaded files (gitignored)
│   ├── server.js                    # Express app entry point
│   ├── package.json
│   ├── .env.example
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Auth/
│   │   │   │   ├── Login.jsx
│   │   │   │   └── Register.jsx
│   │   │   ├── Chat/
│   │   │   │   ├── ChatInterface.jsx # Main RAG chat UI
│   │   │   │   ├── MessageBubble.jsx # Message + source display
│   │   │   │   ├── TypingIndicator.jsx
│   │   │   │   └── AgentsPanel.jsx   # AI agents UI
│   │   │   ├── Documents/
│   │   │   │   └── FileUpload.jsx    # Drag-drop upload + doc list
│   │   │   └── Layout/
│   │   │       ├── Navbar.jsx
│   │   │       └── LoadingScreen.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx       # Global auth state
│   │   ├── pages/
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── RegisterPage.jsx
│   │   ├── services/
│   │   │   └── api.js               # Axios + interceptors + API methods
│   │   ├── App.jsx                  # Router + protected routes
│   │   ├── main.jsx
│   │   └── index.css                # Tailwind + custom styles
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   ├── vercel.json
│   └── Dockerfile
│
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## ⚙️ Prerequisites

Before starting, make sure you have:

- **Node.js** v18+ ([download](https://nodejs.org))
- **npm** v9+
- **MongoDB Atlas** account — [cloud.mongodb.com](https://cloud.mongodb.com) (free M0 tier works)
- **OpenAI API Key** — [platform.openai.com](https://platform.openai.com/api-keys)
- **Pinecone Account** — [app.pinecone.io](https://app.pinecone.io) (free Starter tier works)

---

## 🚀 Local Setup

### Step 1 — Clone the Repository

```bash
git clone https://github.com/yourusername/ai-customer-support.git
cd ai-customer-support
```

### Step 2 — Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create your environment file
cp .env.example .env

# Edit .env with your credentials (see Environment Variables section)
nano .env   # or open in your editor
```

### Step 3 — Frontend Setup

```bash
cd ../frontend

# Install dependencies
npm install

# Create your environment file
cp .env.example .env

# Edit VITE_API_URL if needed (default points to localhost:5000)
```

### Step 4 — Set Up Pinecone Index

The backend auto-creates the Pinecone index on first run if it doesn't exist. Just make sure your `PINECONE_API_KEY` and `PINECONE_INDEX_NAME` are set correctly in `.env`.

> ⚠️ **Note:** Pinecone Serverless index creation can take up to 60 seconds. The app waits for it automatically.

### Step 5 — Run the Application

Open two terminal windows:

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# Server starts at http://localhost:5000
# You should see: ✅ MongoDB Connected, ✅ Pinecone client initialized
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# App starts at http://localhost:5173
```

### Step 6 — Test the App

1. Open [http://localhost:5173](http://localhost:5173)
2. Register a new account
3. Go to the **Documents** tab → upload a PDF or TXT file
4. Wait for the status to change from "Processing" → "Ready" (watch the badge refresh)
5. Go to the **Chat** tab → ask a question about your document
6. Try **AI Agents** tab → Summarize your document or generate an email reply

---

## 🔐 Environment Variables

### Backend (`backend/.env`)

```env
# Server
PORT=5000
NODE_ENV=development

# MongoDB Atlas
# Get from: https://cloud.mongodb.com → Your Cluster → Connect → Drivers
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/ai-support?retryWrites=true&w=majority

# JWT
# Generate a strong secret: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
JWT_SECRET=your_64_char_hex_secret_here
JWT_EXPIRES_IN=7d

# OpenAI
# Get from: https://platform.openai.com/api-keys
OPENAI_API_KEY=sk-proj-...
OPENAI_MODEL=gpt-3.5-turbo

# Pinecone
# Get from: https://app.pinecone.io → API Keys
PINECONE_API_KEY=...
PINECONE_INDEX_NAME=ai-support-docs

# CORS
FRONTEND_URL=http://localhost:5173
```

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:5000/api
```

---

## 📡 API Documentation

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ❌ | Register new user |
| POST | `/api/auth/login` | ❌ | Login and get JWT |
| GET | `/api/auth/me` | ✅ | Get current user |
| PUT | `/api/auth/profile` | ✅ | Update profile |

### Documents

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/documents` | ✅ | List all user documents |
| POST | `/api/documents/upload` | ✅ | Upload PDF/TXT (`multipart/form-data`, field: `document`) |
| GET | `/api/documents/:id` | ✅ | Get document details |
| GET | `/api/documents/:id/status` | ✅ | Poll processing status |
| DELETE | `/api/documents/:id` | ✅ | Delete document + vectors |

### Chat & AI

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/chat/message` | ✅ | Send message (RAG pipeline) |
| GET | `/api/chat/sessions` | ✅ | List chat sessions |
| GET | `/api/chat/sessions/:id` | ✅ | Get full chat history |
| DELETE | `/api/chat/sessions/:id` | ✅ | Delete chat session |
| POST | `/api/chat/agent/summarize` | ✅ | Summarize document |
| POST | `/api/chat/agent/email-reply` | ✅ | Generate email reply |

#### Example: Send Message
```json
POST /api/chat/message
Authorization: Bearer <token>
{
  "message": "What are the key terms in this contract?",
  "documentIds": ["65f1a2b3c4d5e6f7a8b9c0d1"],
  "chatId": null
}
```

#### Example: Summarize Document
```json
POST /api/chat/agent/summarize
Authorization: Bearer <token>
{
  "documentId": "65f1a2b3c4d5e6f7a8b9c0d1"
}
```

---

## 🐳 Docker Setup

### Prerequisites
- Docker and Docker Compose installed

### Run with Docker Compose

```bash
# From the project root
# Create a .env file with all backend variables
cp backend/.env.example .env

# Build and start all services
docker-compose --env-file .env up --build

# Backend: http://localhost:5000
# Frontend: http://localhost:3000
```

### Individual Service Builds

```bash
# Backend only
cd backend
docker build -t ai-support-backend .
docker run -p 5000:5000 --env-file .env ai-support-backend

# Frontend only
cd frontend
docker build --build-arg VITE_API_URL=http://localhost:5000/api -t ai-support-frontend .
docker run -p 3000:80 ai-support-frontend
```

---

## 🌐 Deployment

### Frontend → Vercel

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com) → **New Project** → Import your repo
3. Set **Root Directory** to `frontend`
4. Add Environment Variable:
   - `VITE_API_URL` = `https://your-backend.onrender.com/api`
5. Click **Deploy**

The `vercel.json` file handles SPA routing automatically.

### Backend → Render

1. Go to [render.com](https://render.com) → **New Web Service**
2. Connect your GitHub repo
3. Configure:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Environment**: `Node`
4. Add all environment variables from `backend/.env.example`
5. Set `NODE_ENV=production` and `FRONTEND_URL=https://your-app.vercel.app`
6. Click **Create Web Service**

### Post-Deployment Checklist

- [ ] Update `FRONTEND_URL` in Render to your Vercel URL (CORS)
- [ ] Update `VITE_API_URL` in Vercel to your Render URL
- [ ] Test health endpoint: `https://your-backend.onrender.com/health`
- [ ] Register a user and upload a test document end-to-end

---

## 📄 Resume Description

```
AI Customer Support Assistant | MERN + RAG + Agentic AI
Technologies: MongoDB Atlas, Express.js, React.js (Vite), Node.js, 
              OpenAI API, LangChain, Pinecone, Tailwind CSS, JWT, Docker

• Architected a full-stack AI-powered document Q&A platform using MERN stack,
  processing PDF/TXT uploads through a LangChain pipeline: text extraction →
  recursive chunking (1,000-char chunks, 200-char overlap) → OpenAI embeddings
  (text-embedding-ada-002) → Pinecone vector storage.

• Implemented a production-grade RAG pipeline that performs cosine-similarity
  vector search on Pinecone to retrieve top-5 relevant chunks, constructs
  context-aware prompts with conversation history, and returns OpenAI
  (gpt-3.5-turbo) responses with source attribution.

• Built Agentic AI features using OpenAI Function Calling: an autonomous
  Document Summarizer that extracts structured summaries (title, overview, key
  points, topics), and an Email Reply Generator that drafts professional emails
  from document context, both implemented as typed tool definitions.

• Engineered secure JWT authentication with bcrypt hashing, asynchronous
  document processing pipeline with real-time status polling, and a modular
  Express.js REST API with rate limiting, CORS, and global error handling.

• Deployed frontend on Vercel and backend on Render with MongoDB Atlas cloud
  database; containerized with Docker multi-stage builds for optimized images.
```

---

## 🎤 Interview Explanation

### "Walk me through this project"

> "I built an AI Customer Support Assistant that lets users upload PDF and text documents, then ask natural-language questions about them. The core of the system is a RAG pipeline — that stands for Retrieval-Augmented Generation.
>
> Here's how it works end-to-end: When a user uploads a document, the backend extracts the raw text using `pdf-parse`, then uses LangChain's `RecursiveCharacterTextSplitter` to break it into 1,000-character chunks with 200-character overlaps — the overlap maintains context at chunk boundaries. Those chunks are then sent to OpenAI's `text-embedding-ada-002` model to generate 1,536-dimensional vector embeddings, which are stored in Pinecone with document and user metadata.
>
> When a user asks a question, we embed that query the same way, then do a cosine similarity search in Pinecone to find the 5 most relevant chunks. We inject those chunks into a system prompt alongside the conversation history, and GPT-3.5-turbo generates a grounded answer. The response includes source attribution so users can see exactly which chunk was used.
>
> On top of that, I added Agentic AI features using OpenAI's Function Calling API. I defined structured tool schemas — one for document summarization that returns a typed JSON object with title, overview, key points, and topics; and one for email generation. The model is forced to call those functions, giving us structured output we can render directly in the UI.
>
> The full stack is MongoDB for persistent storage, Express with JWT auth, React with Vite and Tailwind on the frontend, and the whole thing is containerized with Docker and deployed on Render and Vercel."

---

### Common Follow-up Questions

**Q: Why did you choose Pinecone over MongoDB Atlas Vector Search?**

> "Both are valid. Pinecone is purpose-built for vector workloads with its serverless tier, purpose-optimized ANN algorithms, and a clean namespace API that made user isolation straightforward. MongoDB Atlas Vector Search is a great choice too if you want to minimize infrastructure — you'd store vectors directly in MongoDB documents and use `$vectorSearch` in aggregation pipelines. I went with Pinecone for this project to demonstrate explicit vector database integration, but the `embeddingService.js` is abstracted enough that switching would be a one-file change."

**Q: What's the difference between RAG and fine-tuning?**

> "Fine-tuning bakes knowledge into the model weights — it's expensive, can lead to catastrophic forgetting, and requires re-training every time your data changes. RAG keeps the knowledge external and retrieves it dynamically at inference time. For a customer support use case where documents change frequently, RAG is the right choice — zero retraining cost, and the sources are always current."

**Q: How do you handle document security? Can User A access User B's documents?**

> "Every query to Pinecone uses a user-scoped namespace: `user_${userId}`. Every API route checks `userId: req.user.id` in MongoDB queries. The auth middleware attaches the verified JWT user to `req.user`, so even if someone passes a valid token, they can only access their own namespace and documents."

**Q: What would you improve with more time?**

> "A few things: First, streaming responses with SSE so the UI renders token-by-token instead of waiting for the full answer. Second, a re-ranking step after vector retrieval — cross-encoder reranking significantly improves answer quality. Third, multi-modal support for images in PDFs using vision models. Fourth, a hybrid search combining vector similarity with BM25 keyword search for better recall on exact-match queries."

**Q: How did you handle the async document processing?**

> "The upload endpoint responds immediately with a 202 status while triggering the pipeline as a fire-and-forget async function. The frontend polls `GET /api/documents/:id/status` every 3 seconds using `setInterval`, and stops polling when the status reaches `completed` or `failed`. In production, I'd replace polling with WebSockets or Server-Sent Events for push-based updates."

---

## 🛠️ Tech Stack Summary

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 18 + Vite | SPA with fast HMR |
| Styling | Tailwind CSS | Utility-first responsive design |
| Routing | React Router v6 | Client-side navigation |
| HTTP Client | Axios | API calls with interceptors |
| Backend | Node.js + Express | REST API server |
| Database | MongoDB Atlas | User, document, and chat storage |
| ODM | Mongoose | Schema modeling + validation |
| Auth | JWT + bcrypt | Stateless authentication |
| File Upload | Multer | Multipart form handling |
| PDF Parsing | pdf-parse | Text extraction from PDFs |
| AI Framework | LangChain | Text splitting + embedding pipeline |
| Embeddings | OpenAI Ada-002 | 1536-dim vector generation |
| LLM | OpenAI GPT-3.5-turbo | Response generation |
| Vector DB | Pinecone | ANN similarity search |
| Containerization | Docker | Reproducible builds |
| CI/CD | GitHub + Vercel/Render | Automated deployments |

---

## 📝 License

MIT License — free to use for personal and commercial projects.

---

*Built with ❤️ as a full-stack AI portfolio project demonstrating RAG, Agentic AI, and modern MERN development practices.*
