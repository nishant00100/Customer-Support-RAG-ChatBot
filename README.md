# RAG Customer Support Chatbot

A React customer-support chat UI connected to an Express API, Gemini embeddings and generation, and PostgreSQL with pgvector.

## Project structure

```text
Customer_Support_ChatBot/
├── backend/
│   ├── config/
│   ├── Documents/              # Source PDFs used for ingestion
│   ├── routes/
│   ├── service/
│   ├── .env.example
│   └── server.js
└── frontend/
    ├── src/
    ├── .env.example
    └── package.json
```

## Run locally

### 1. Backend

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and set `GEMINI_API_KEY`, `DATABASE_URL`, and the model settings.

```bash
npm run dev
```

The API listens on `http://localhost:5000`. Check `http://localhost:5000/health`.

**Database prerequisite:** PostgreSQL must have the pgvector extension installed, and the `document_chunks` table must already be populated with embeddings generated using the same embedding model and dimensions configured in `.env`. The current server intentionally does not automatically re-ingest PDFs on every restart.

### 2. Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Copy `.env.example` to `.env` (the default API URL is suitable for local development).

```bash
npm run dev
```

Open the Vite URL shown in the terminal, normally `http://localhost:5173`.

## API contract

`POST /api/chat`

Request:

```json
{
  "userMsg": "How do I return an item?",
  "history": [
    { "role": "user", "content": "I ordered a product." },
    { "role": "assistant", "content": "How can I help with your order?" }
  ]
}
```

Response:

```json
{
  "answer": "Hii, Jat! ...",
  "sources": [
    {
      "documentName": "returns-policy.pdf",
      "chunkIndex": 2,
      "similarity": 0.82
    }
  ]
}
```

The frontend keeps conversation history in that browser's local storage and sends the previous messages with each request. The backend does not use a process-global history array, so separate browser sessions do not share one in-memory conversation. This is a lightweight demo approach; for production accounts and cross-device continuity, persist conversations in PostgreSQL and enforce user ownership.

## Deployment

Deploy the backend and frontend as separate services.

### Backend service

- Root/build directory: `backend`
- Install: `npm install`
- Start: `npm start`
- Add all backend environment variables from `.env.example` in the hosting provider dashboard.
- Set `FRONTEND_URL` to the exact deployed frontend origin.
- Ensure the host can connect to your PostgreSQL provider and that pgvector is enabled.

### Frontend static site

- Root/build directory: `frontend`
- Build command: `npm install && npm run build`
- Publish/output directory: `dist`
- Set `VITE_API_BASE_URL` to the deployed backend origin, without `/api/chat`.
- Rebuild the frontend after changing `VITE_API_BASE_URL`, because Vite embeds `VITE_` variables at build time.

### Before going public

- Never commit `.env` files or API keys.
- Restrict CORS to the deployed frontend origin.
- Add authentication, rate limiting, abuse protection, and per-user conversation persistence.
- Add a retrieval relevance threshold and test responses against your actual policy documents.
- Verify that your hosting provider supports the required Node version and outbound PostgreSQL connections.
- Test the deployed `/health` endpoint and `/api/chat` endpoint.

## Notes

- The frontend displays the document names returned by retrieval as source references; it does not expose PDF contents.
- The current UI stores chat history in browser local storage. Clearing browser storage clears that local chat.
- This repository does not include database credentials or a hosted database.
