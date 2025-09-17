import { useEffect, useMemo, useRef, useState } from "react";
import { ask, streamAsk, getHistory, resetSession } from "./api";
import "./styles.scss";

function uuid() {
  return crypto.randomUUID();
}

export default function App() {
  const [sessionId, setSessionId] = useState(() => uuid());
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [lastSources, setLastSources] = useState([]);
  const chatRef = useRef(null);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, streaming]);

  useEffect(() => {
    // fetch existing (if any)
    getHistory(sessionId).then(r => setMessages(r.messages || []));
  }, [sessionId]);

  const send = async () => {
    if (!input.trim() || streaming) return;
    const user = { role: "user", content: input };
    setMessages(prev => [...prev, user, { role: "assistant", content: "" }]);
    const idx = messages.length + 1;
    setStreaming(true);
    setInput("");

    // try streaming first
    let buf = "";
    const es = streamAsk(user.content, sessionId,
      (chunk) => {
        buf += chunk;
        setMessages(prev => prev.map((m, i) => i === idx ? { ...m, content: buf } : m));
      },
      (sources) => {
        setLastSources(sources);
        setStreaming(false);
      }
    );

    // Fallback: if EventSource fails quickly, do non-streaming
    setTimeout(async () => {
      if (!buf) {
        es.close();
        const r = await ask(user.content, sessionId);
        setMessages(prev => prev.map((m, i) => i === idx ? { ...m, content: r.answer } : m));
        setLastSources(r.sources || []);
        setStreaming(false);
      }
    }, 2000);
  };

  const reset = async () => {
    await resetSession(sessionId);
    setMessages([]);
    setLastSources([]);
  };

  return (
    <div className="app">
      <div className="header">
        <h1>Voosh News RAG Chatbot</h1>
        <button onClick={() => { setSessionId(uuid()); setMessages([]); setLastSources([]); }}>New Session</button>
      </div>

      <div ref={chatRef} className="chat">
        {messages.map((m, i) => (
          <div key={i} className={"msg " + (m.role === "user" ? "user" : "bot")}>
            {m.content}
            {i === messages.length - 1 && m.role === "assistant" && lastSources.length > 0 && (
              <div className="sources">
                Sources:{" "}
                {lastSources.map(s => (
                  <span key={s.idx}>[#{s.idx} <a href={s.url} target="_blank">{s.title || "source"}</a>] </span>
                ))}
              </div>
            )}
          </div>
        ))}
        {messages.length === 0 && (
          <div className="msg bot">Ask me about the latest news. I will cite sources like [#1], [#2].</div>
        )}
      </div>

      <div className="footer">
        <input
          placeholder="Type your question..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" ? send() : null}
          disabled={streaming}
        />
        <button onClick={send} disabled={streaming}>Send</button>
      </div>
      <div className="header">
        <div style={{ color: "#9aabbf", fontSize: 12 }}>Session: {sessionId}</div>
        <button onClick={reset}>Reset Session</button>
      </div>
    </div>
  );
}
