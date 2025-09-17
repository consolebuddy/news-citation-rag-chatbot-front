# Voosh RAG Chatbot — Frontend (React + SCSS)

A minimal chat UI:
- Shows past messages (fetched from backend/Redis).
- Input box to send new messages.
- **Streaming** bot replies via SSE (`/chat/stream`) with typed-out effect.
- Reset session button.
- Uses `VITE_API_URL` to point to backend (default `http://localhost:3001`).

## Run
```bash
cd frontend
npm i
npm run dev
# open http://localhost:5173
```

## Env
Create `.env` (optional):
```
VITE_API_URL=http://localhost:3001
```
