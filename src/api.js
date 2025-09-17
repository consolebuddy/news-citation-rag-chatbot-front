const API = import.meta.env.VITE_API_URL || "http://localhost:3001";

export async function ask(message, sessionId) {
  const res = await fetch(`${API}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, sessionId })
  });
  return res.json();
}

export function streamAsk(message, sessionId, onChunk, onDone) {
  const url = new URL(`${API}/chat/stream`);
  if (sessionId) url.searchParams.set("sessionId", sessionId);
  url.searchParams.set("message", message);
  const es = new EventSource(url);
  es.onmessage = (e) => {
    const data = JSON.parse(e.data);
    if (data.type === "chunk") onChunk?.(data.content);
    if (data.type === "done") { onDone?.(data.sources || []); es.close(); }
  };
  es.onerror = () => { es.close(); };
  return es;
}

export async function getHistory(sessionId) {
  const res = await fetch(`${API}/session/${sessionId}`);
  return res.json();
}

export async function resetSession(sessionId) {
  const res = await fetch(`${API}/session/${sessionId}`, { method: "DELETE" });
  return res.json();
}
