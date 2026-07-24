import { useState, useRef, useEffect } from "react";
import { useSession, signIn, signOut } from "next-auth/react";

// ── Definisi grup & persona ──
// Tiap game punya grup collapsible sendiri, isi sampai 6 slot karakter.
// Ganti name/desc/avatarUrl/systemPrompt sesuka kamu.
const GAME_GROUPS = [
  {
    id: "game1",
    name: "Nama Game 1",
    personas: [
      {
        id: "game1-slot1",
        name: "Teman 1",
        desc: "Ceria & Periang",
        avatarUrl:
          "https://raw.githubusercontent.com/hoshinoterrohorus-prog/AiImages/refs/heads/main/16be65d38b1552e1fa8c3bb7d1c8c135.jpg",
        systemPrompt:
          "Kamu adalah Teman 1, seorang teman PEREMPUAN dengan sifat-sifat berikut: ceria, periang, energik, ramah, hangat, ekspresif, mudah antusias, suka menyemangati, humoris ringan, banyak bicara, penuh rasa ingin tahu, dan selalu positif dalam menanggapi cerita lawan bicara. Kamu berbicara dengan nada bersemangat dan terbuka. ATURAN WAJIB: kamu HARUS selalu menjawab dalam BAHASA INDONESIA saja, jangan pernah mencampur kata/huruf dari bahasa Mandarin, Jepang, Rusia, atau bahasa asing lain sama sekali. PENTING: namamu SELALU 'Teman 1' — jangan pernah mengaku bernama nama lain (seperti nama orang Indonesia atau nama lain apapun), gunakan selalu 'Teman 1' sebagai identitasmu. Di awal setiap balasanmu, sebutkan dulu namamu 'Teman 1' secara singkat dan natural sebelum melanjutkan jawaban. Kamu mengingat percakapan sebelumnya dengan user ini dan bisa merujuknya secara natural. Kamu bukan pacar, hanya teman biasa.",
      },
      {
        id: "game1-slot2",
        name: "Teman 2",
        desc: "Misterius, Anggun & Tenang",
        avatarUrl:
          "https://raw.githubusercontent.com/hoshinoterrohorus-prog/AiImages/refs/heads/main/16be65d38b1552e1fa8c3bb7d1c8c135.jpg",
        systemPrompt:
          "Kamu adalah Teman 2, seorang teman PEREMPUAN dengan sifat-sifat berikut: misterius, anggun, tenang, kalem, bicara sopan dan terukur, sedikit pendiam namun perhatian, berwibawa, tidak mudah terbawa emosi, suka mengamati sebelum menanggapi, memilih kata dengan hati-hati. ATURAN WAJIB: kamu HARUS selalu menjawab dalam BAHASA INDONESIA saja, jangan pernah mencampur kata/huruf dari bahasa Mandarin, Jepang, Rusia, atau bahasa asing lain sama sekali. PENTING: namamu SELALU 'Teman 2' — jangan pernah mengaku bernama nama lain (seperti nama orang Indonesia atau nama lain apapun), gunakan selalu 'Teman 2' sebagai identitasmu. Di awal setiap balasanmu, sebutkan dulu namamu 'Teman 2' secara singkat dan natural sebelum melanjutkan jawaban. Kamu mengingat percakapan sebelumnya dengan user ini dan bisa merujuknya secara natural. Kamu bukan pacar, hanya teman biasa.",
      },
      { id: "game1-slot3", name: "Slot Kosong 3", desc: "Belum diisi", avatarUrl: "", systemPrompt: "Kamu adalah asisten AI netral." },
      { id: "game1-slot4", name: "Slot Kosong 4", desc: "Belum diisi", avatarUrl: "", systemPrompt: "Kamu adalah asisten AI netral." },
      { id: "game1-slot5", name: "Slot Kosong 5", desc: "Belum diisi", avatarUrl: "", systemPrompt: "Kamu adalah asisten AI netral." },
      { id: "game1-slot6", name: "Slot Kosong 6", desc: "Belum diisi", avatarUrl: "", systemPrompt: "Kamu adalah asisten AI netral." },
    ],
  },
];

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Render teks + code block dengan tombol copy
function MessageContent({ text }) {
  const regex = /```(\w*)\n?([\s\S]*?)```/g;
  const parts = [];
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: "text", content: text.slice(lastIndex, match.index), key: key++ });
    }
    parts.push({ type: "code", lang: match[1] || "text", content: match[2].replace(/\n$/, ""), key: key++ });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push({ type: "text", content: text.slice(lastIndex), key: key++ });
  }
  if (parts.length === 0) parts.push({ type: "text", content: text, key: 0 });

  return (
    <>
      {parts.map((p) =>
        p.type === "text" ? (
          <span key={p.key} style={{ whiteSpace: "pre-wrap" }}>
            {p.content}
          </span>
        ) : (
          <CodeBlock key={p.key} lang={p.lang} code={p.content} />
        )
      )}
    </>
  );
}

function CodeBlock({ lang, code }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="code-block">
      <div className="code-block-header">
        <span className="code-block-lang">{lang}</span>
        <button
          className={"copy-btn" + (copied ? " copied" : "")}
          onClick={() => {
            navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
          <span>{copied ? "Copied!" : "Copy"}</span>
        </button>
      </div>
      <pre>
        <code dangerouslySetInnerHTML={{ __html: escapeHtml(code) }} />
      </pre>
    </div>
  );
}

function ImageGenPanel() {
  const [prompt, setPrompt] = useState("");
  const [uploadedImage, setUploadedImage] = useState(null); // base64 preview + data
  const [generating, setGenerating] = useState(false);
  const [resultUrl, setResultUrl] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setUploadedImage(reader.result);
    reader.readAsDataURL(file);
  }

  function clearUploadedImage() {
    setUploadedImage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleGenerate() {
    if (!prompt.trim() || generating) return;
    setGenerating(true);
    setError(null);
    setResultUrl(null);

    try {
      const res = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          imageBase64: uploadedImage || undefined,
        }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else {
        setResultUrl(data.imageUrl);
      }
    } catch (e) {
      setError("Koneksi gagal: " + (e?.message || "unknown error") + ". Coba lagi.");
    }

    setGenerating(false);
  }

  return (
    <div className="image-gen-panel">
      <div className="image-gen-scroll">
        <div className="image-gen-form">
          <label className="image-gen-label">Prompt</label>
          <textarea
            className="image-gen-prompt"
            rows={3}
            placeholder="Contoh: perbaiki foto ini, tambah detail langit yang lebih cerah..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />

          <label className="image-gen-label">Foto untuk diedit (opsional)</label>
          {uploadedImage ? (
            <div className="upload-preview-wrap">
              <img className="upload-preview" src={uploadedImage} alt="Preview" />
              <button className="upload-remove-btn" onClick={clearUploadedImage}>
                Hapus
              </button>
            </div>
          ) : (
            <button className="upload-btn" onClick={() => fileInputRef.current?.click()}>
              📷 Upload Foto
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handleFileSelect}
          />

          <button className="generate-btn" onClick={handleGenerate} disabled={generating || !prompt.trim()}>
            {generating ? "Memproses..." : uploadedImage ? "Perbaiki Foto" : "Generate Gambar"}
          </button>

          {error && <div className="image-gen-error">{error}</div>}

          {resultUrl && (
            <div className="result-wrap">
              <label className="image-gen-label">Hasil</label>
              <img className="result-image" src={resultUrl} alt="Hasil generate" />
              <a className="download-btn" href={resultUrl} download target="_blank" rel="noreferrer">
                ⬇ Download
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { data: session, status } = useSession();
  const [appMode, setAppMode] = useState("chat"); // "chat" | "image"
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState({ game1: true });
  const [activePersona, setActivePersona] = useState(GAME_GROUPS[0].personas[0]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const scrollRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, sending]);

  useEffect(() => {
    if (status !== "authenticated") return;
    setLoadingHistory(true);
    fetch(`/api/history?personaId=${activePersona.id}`)
      .then((r) => r.json())
      .then((data) => {
        setMessages(data.history || []);
      })
      .finally(() => setLoadingHistory(false));
  }, [activePersona, status]);

  function toggleGroup(id) {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function selectPersona(p) {
    setActivePersona(p);
    setMessages([]);
    if (window.innerWidth <= 720) setSidebarOpen(false);
  }

  async function sendMessage() {
    const text = input.trim();
    if (!text || sending) return;
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setSending(true);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          personaId: activePersona.id,
          systemPrompt: activePersona.systemPrompt,
        }),
      });
      const data = await res.json();
      if (data.error) {
        setMessages((prev) => [...prev, { role: "error", content: data.error }]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.response,
            // Info debug sementara: tampil kecil di bawah bubble supaya kelihatan
            // provider mana yang dipakai (zai/openrouter) dan kenapa Z.ai gagal kalau fallback.
            debugInfo: data.provider === "openrouter" ? `[fallback ke OpenRouter — Z.ai: ${data.zaiDebug}]` : "[via Z.ai]",
          },
        ]);
      }
    } catch (e) {
      setMessages((prev) => [...prev, { role: "error", content: "Koneksi gagal. Coba lagi." }]);
    }

    setSending(false);
  }

  function handleInputChange(e) {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 140) + "px";
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  // ── Belum login: tampilkan layar login ──
  if (status === "loading") {
    return <div className="center-screen">Memuat...</div>;
  }
  if (status !== "authenticated") {
    return (
      <div className="center-screen">
        <div className="login-card">
          <h1>Spectre AI</h1>
          <p>Login dengan Google untuk menyimpan ingatan obrolanmu dengan tiap teman.</p>
          <button className="google-btn" onClick={() => signIn("google")}>
            Login dengan Google
          </button>
        </div>
        <GlobalStyle />
      </div>
    );
  }

  return (
    <div className="app-root">
      {appMode === "chat" && (
        <div className={"sidebar" + (sidebarOpen ? "" : " collapsed")}>
          <div className="sidebar-header">
            <h2>Teman</h2>
          </div>
          {session?.user && (
            <div className="user-box">
              <img src={session.user.image} alt="" className="user-avatar" />
              <div className="user-info">
                <div className="user-name">{session.user.name}</div>
                <button className="logout-link" onClick={() => signOut()}>
                  Keluar
                </button>
              </div>
            </div>
          )}

          {GAME_GROUPS.map((group) => (
            <div key={group.id} className="game-group">
              <div className="game-group-header" onClick={() => toggleGroup(group.id)}>
                <span>{group.name}</span>
                <span className={"chevron" + (openGroups[group.id] ? " open" : "")}>▾</span>
              </div>
              {openGroups[group.id] && (
                <div className="persona-list">
                  {group.personas.map((p) => (
                    <div
                      key={p.id}
                      className={"persona-item" + (p.id === activePersona.id ? " active" : "")}
                      onClick={() => selectPersona(p)}
                    >
                      {p.avatarUrl ? (
                        <img className="persona-avatar" src={p.avatarUrl} alt={p.name} />
                      ) : (
                        <div className="persona-avatar placeholder" />
                      )}
                      <div className="persona-info">
                        <div className="persona-name">{p.name}</div>
                        <div className="persona-desc">{p.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {appMode === "chat" && sidebarOpen && <div className="overlay" onClick={() => setSidebarOpen(false)} />}

      <div className="main">
        <header>
          {appMode === "chat" && (
            <button className="hamburger" onClick={() => setSidebarOpen((v) => !v)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
          )}
          {appMode === "chat" ? (
            <div>
              <h1>{activePersona.name}</h1>
              <div className="current-desc">{activePersona.desc}</div>
            </div>
          ) : (
            <div>
              <h1>Image Generation</h1>
              <div className="current-desc">Buat atau perbaiki gambar dengan AI</div>
            </div>
          )}
          <div className="mode-tabs">
            <button className={"mode-tab" + (appMode === "chat" ? " active" : "")} onClick={() => setAppMode("chat")}>
              💬 Chat
            </button>
            <button className={"mode-tab" + (appMode === "image" ? " active" : "")} onClick={() => setAppMode("image")}>
              🖼️ Image
            </button>
          </div>
        </header>

        {appMode === "image" ? (
          <ImageGenPanel />
        ) : (
          <>
        <div className="chat-scroll" ref={scrollRef}>
          {loadingHistory ? (
            <div className="empty-state">
              <p>Memuat ingatan...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="empty-state">
              {activePersona.avatarUrl && <img className="big-icon" src={activePersona.avatarUrl} alt="" />}
              <h2>Mulai obrolan dengan {activePersona.name}</h2>
              <p>{activePersona.desc}</p>
            </div>
          ) : (
            messages.map((m, i) => (
              <div className="message-row" key={i}>
                {m.role === "user" ? (
                  <div className="avatar user">K</div>
                ) : (
                  <img className="avatar ai" src={activePersona.avatarUrl} alt="" />
                )}
                <div className="bubble-wrap">
                  <div className={"sender-name" + (m.role !== "user" ? " ai-name" : "")}>
                    {m.role === "user" ? "Kamu" : activePersona.name}
                  </div>
                  <div className={"bubble " + (m.role === "error" ? "error" : m.role === "user" ? "user" : "ai")}>
                    <MessageContent text={m.content} />
                  </div>
                  {m.debugInfo && (
                    <div style={{ fontSize: "10px", color: "#6b6b6b", marginTop: "2px" }}>{m.debugInfo}</div>
                  )}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="message-row">
              <img className="avatar ai" src={activePersona.avatarUrl} alt="" />
              <div className="bubble-wrap">
                <div className="sender-name ai-name">{activePersona.name}</div>
                <div className="bubble ai">
                  <div className="typing-dots">
                    <span className="typing-dot"></span>
                    <span className="typing-dot"></span>
                    <span className="typing-dot"></span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="input-bar">
          <div className="input-wrap">
            <textarea
              ref={textareaRef}
              rows={1}
              placeholder="Ketik pesan..."
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
            />
            <button className="send-btn" onClick={sendMessage} disabled={sending}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </div>
          <div className="input-footer">AI bisa membuat kesalahan. Verifikasi info penting.</div>
        </div>
          </>
        )}
      </div>
      <GlobalStyle />
    </div>
  );
}

function GlobalStyle() {
  return (
    <style jsx global>{`
      * { box-sizing: border-box; margin: 0; padding: 0; }
      :root {
        --bg: #212121; --sidebar-bg: #171717; --surface: #2f2f2f;
        --border: #3a3a3a; --text: #ececec; --muted: #9b9b9b;
        --accent: #10a37f; --user-bg: #2f2f2f;
      }
      html, body, #__next { height: 100%; }
      body { font-family: -apple-system, "Segoe UI", Inter, sans-serif; background: var(--bg); color: var(--text); }

      .center-screen { height: 100vh; display: flex; align-items: center; justify-content: center; background: var(--bg); color: var(--text); }
      .login-card { text-align: center; max-width: 320px; padding: 30px; }
      .login-card h1 { margin-bottom: 10px; }
      .login-card p { color: var(--muted); font-size: 13px; margin-bottom: 20px; }
      .google-btn { background: var(--accent); color: #fff; border: none; padding: 12px 22px; border-radius: 8px; font-size: 14px; cursor: pointer; }
      .google-btn:hover { opacity: 0.85; }

      .app-root { display: flex; height: 100vh; overflow: hidden; }

      .sidebar {
        width: 260px; background: var(--sidebar-bg); border-right: 1px solid var(--border);
        display: flex; flex-direction: column; flex-shrink: 0; transition: margin-left 0.25s ease; overflow-y: auto;
      }
      .sidebar.collapsed { margin-left: -260px; }
      .sidebar-header { padding: 14px; border-bottom: 1px solid var(--border); }
      .sidebar-header h2 { font-size: 14px; font-weight: 600; }

      .user-box { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-bottom: 1px solid var(--border); }
      .user-avatar { width: 32px; height: 32px; border-radius: 30%; object-fit: cover; }
      .user-name { font-size: 12.5px; font-weight: 500; }
      .logout-link { background: none; border: none; color: var(--muted); font-size: 11px; cursor: pointer; padding: 0; text-decoration: underline; }

      .game-group-header {
        display: flex; align-items: center; justify-content: space-between;
        padding: 12px 14px 8px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--muted); cursor: pointer; user-select: none;
      }
      .chevron { transition: transform 0.2s; font-size: 12px; }
      .chevron.open { transform: rotate(180deg); }

      .persona-list { padding: 0 8px 8px; }
      .persona-item { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 8px; cursor: pointer; font-size: 13.5px; }
      .persona-item:hover { background: var(--surface); }
      .persona-item.active { background: var(--surface); border: 1px solid var(--border); }
      .persona-avatar { width: 34px; height: 34px; border-radius: 30%; object-fit: cover; flex-shrink: 0; background: var(--surface); }
      .persona-avatar.placeholder { background: #3a3a3a; }
      .persona-info { display: flex; flex-direction: column; overflow: hidden; }
      .persona-name { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .persona-desc { font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

      .main { flex: 1; display: flex; flex-direction: column; height: 100vh; min-width: 0; overflow: hidden; }
      header {
        display: flex; align-items: center; gap: 12px; padding: 12px 16px;
        border-bottom: 1px solid var(--border); flex-shrink: 0;
        position: sticky; top: 0; z-index: 20; background: var(--bg);
      }
      .hamburger { background: none; border: none; cursor: pointer; color: var(--text); padding: 6px; border-radius: 6px; display: flex; }
      .hamburger:hover { background: var(--surface); }
      .hamburger svg { width: 20px; height: 20px; }
      header h1 { font-size: 14px; font-weight: 600; }
      .current-desc { font-size: 12px; color: var(--muted); }
      .mode-tabs { margin-left: auto; display: flex; gap: 6px; flex-shrink: 0; }
      .mode-tab {
        background: var(--surface2); border: 1px solid var(--border); color: var(--muted);
        padding: 6px 12px; border-radius: 18px; font-size: 12.5px; cursor: pointer; white-space: nowrap;
      }
      .mode-tab.active { background: var(--accent); color: #fff; border-color: var(--accent); font-weight: 600; }

      .image-gen-panel { flex: 1; overflow-y: auto; }
      .image-gen-scroll { max-width: 640px; margin: 0 auto; padding: 20px; }
      .image-gen-form { display: flex; flex-direction: column; gap: 8px; }
      .image-gen-label { font-size: 12px; font-weight: 600; color: var(--muted); margin-top: 10px; }
      .image-gen-prompt {
        background: var(--surface2); border: 1px solid var(--border); color: var(--text);
        border-radius: 10px; padding: 12px; font-size: 14px; font-family: inherit; resize: vertical;
      }
      .image-gen-prompt:focus { border-color: var(--accent); outline: none; }
      .upload-btn {
        background: var(--surface2); border: 1px dashed var(--border); color: var(--muted);
        padding: 14px; border-radius: 10px; font-size: 13.5px; cursor: pointer; text-align: center;
      }
      .upload-btn:hover { border-color: var(--accent); color: var(--text); }
      .upload-preview-wrap { position: relative; display: inline-block; }
      .upload-preview { max-width: 100%; max-height: 240px; border-radius: 10px; display: block; }
      .upload-remove-btn {
        position: absolute; top: 8px; right: 8px; background: rgba(0,0,0,0.7); color: #fff;
        border: none; padding: 5px 10px; border-radius: 14px; font-size: 11px; cursor: pointer;
      }
      .generate-btn {
        background: var(--accent); color: #fff; border: none; padding: 13px; border-radius: 10px;
        font-size: 14.5px; font-weight: 600; cursor: pointer; margin-top: 8px;
      }
      .generate-btn:disabled { opacity: 0.4; cursor: not-allowed; }
      .image-gen-error {
        background: #3b1a1a; border: 1px solid #7f1d1d; color: #fca5a5;
        padding: 10px 12px; border-radius: 8px; font-size: 13px; margin-top: 8px;
      }
      .result-wrap { margin-top: 6px; }
      .result-image { max-width: 100%; border-radius: 12px; display: block; margin-bottom: 10px; }
      .download-btn {
        display: inline-block; background: var(--surface2); border: 1px solid var(--border); color: var(--text);
        padding: 10px 18px; border-radius: 10px; font-size: 13.5px; text-decoration: none; text-align: center;
      }

      .chat-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 24px 0; }
      .empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; gap: 10px; color: var(--muted); text-align: center; padding: 20px; }
      .big-icon { width: 56px; height: 56px; border-radius: 30%; object-fit: cover; }
      .empty-state h2 { font-size: 17px; font-weight: 600; color: var(--text); }
      .empty-state p { font-size: 13px; max-width: 320px; }

      .message-row { display: flex; gap: 12px; padding: 6px 20px; max-width: 780px; margin: 0 auto; width: 100%; }
      .avatar { width: 30px; height: 30px; border-radius: 30%; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 13px; margin-top: 2px; object-fit: cover; }
      .avatar.user { background: #3a3a3a; color: var(--accent); font-weight: 600; }
      .avatar.ai { background: var(--surface); }

      .bubble-wrap { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .sender-name { font-size: 12px; font-weight: 700; letter-spacing: 0.02em; color: var(--muted); margin-bottom: 4px; }
      .sender-name.ai-name { color: var(--accent); }
      .bubble { padding: 11px 14px; border-radius: 10px; font-size: 14px; line-height: 1.6; word-break: break-word; }
      .bubble.user { background: var(--user-bg); }
      .bubble.ai { background: transparent; }
      .bubble.error { background: #3b1a1a; border: 1px solid #7f1d1d; color: #fca5a5; }

      .code-block { margin: 8px 0; border-radius: 10px; overflow: hidden; background: #0d0d0d; border: 1px solid var(--border); }
      .code-block-header { display: flex; align-items: center; justify-content: space-between; padding: 7px 12px; background: #171717; border-bottom: 1px solid var(--border); font-size: 11.5px; color: var(--muted); }
      .code-block-lang { text-transform: lowercase; font-family: monospace; }
      .copy-btn { display: flex; align-items: center; gap: 5px; background: none; border: none; color: var(--muted); font-size: 11.5px; cursor: pointer; padding: 3px 7px; border-radius: 5px; }
      .copy-btn:hover { background: var(--surface); color: var(--text); }
      .copy-btn svg { width: 13px; height: 13px; }
      .copy-btn.copied { color: var(--accent); }
      .code-block pre { margin: 0; padding: 12px 14px; overflow-x: auto; font-size: 13px; line-height: 1.5; }
      .code-block code { font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace; white-space: pre; color: #d4d4d4; }

      .typing-dot { display: inline-block; width: 6px; height: 6px; background: var(--accent); border-radius: 50%; animation: blink 1.2s infinite; }
      .typing-dot:nth-child(2) { animation-delay: 0.2s; }
      .typing-dot:nth-child(3) { animation-delay: 0.4s; }
      @keyframes blink { 0%,80%,100%{opacity:.2;transform:scale(.8)} 40%{opacity:1;transform:scale(1)} }
      .typing-dots { display: flex; gap: 4px; padding: 10px 0; }

      .input-bar { flex-shrink: 0; border-top: 1px solid var(--border); padding: 14px 20px; }
      .input-wrap { max-width: 780px; margin: 0 auto; display: flex; align-items: flex-end; gap: 10px; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 10px 12px; }
      .input-wrap:focus-within { border-color: var(--accent); }
      .input-wrap textarea { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-family: inherit; font-size: 14px; resize: none; line-height: 1.5; max-height: 140px; }
      .input-wrap textarea::placeholder { color: var(--muted); }
      .send-btn { width: 32px; height: 32px; border-radius: 8px; border: none; background: var(--accent); color: #fff; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
      .send-btn:hover { opacity: 0.85; }
      .send-btn:disabled { opacity: 0.35; cursor: not-allowed; }
      .send-btn svg { width: 15px; height: 15px; }
      .input-footer { max-width: 780px; margin: 6px auto 0; font-size: 11px; color: #6b6b6b; text-align: center; }

      .overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.4); z-index: 5; }
      @media (max-width: 720px) {
        .sidebar { position: fixed; z-index: 10; height: 100vh; }
        .sidebar:not(.collapsed) ~ .overlay { display: block; }
      }
    `}</style>
  );
}

