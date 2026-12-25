import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, signOut, updateProfile } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "./firebase";
import LoginPage from "./LoginPage";
import Sidebar from "./components/Sidebar";
import ChatFeed from "./components/ChatFeed";
import Composer, { SheetSelect } from "./components/Composer";

const FloatingBot = lazy(() => import("./components/FloatingBot"));
const BotHistoryModal = lazy(() => import("./components/BotHistoryModal"));

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";
const MONTHLY_REQUEST_TARGET = 500;
const BOT_STORAGE_KEY = "vibebridge_bot_enabled";
const BOT_HISTORY_KEY = "vibebridge_bot_history_v1";

const LANGUAGES = [
  "Auto detect",
  "English",
  "Tanglish",
  "Tamil",
  "Portuguese (Brazil)",
  "Japanese",
  "Chinese (Simplified)",
  "Spanish",
  "Hindi",
  "Korean",
];

const MODES = [
  "auto",
  "sad",
  "love",
  "friendship",
  "couples",
  "flirting",
  "adult",
  "passion",
  "funny",
  "attitude",
  "deep",
  "professional",
  "casual",
];

const PERSONALITIES = ["natural", "sweet", "playful", "confident"];
const LENGTHS = ["short", "medium", "long"];
const RELATIONSHIPS = [
  "Friend",
  "Partner",
  "Manager",
  "Client",
  "Family",
  "General",
];

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 21) return "Good evening";
  return "Good night";
}

function SidebarIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <line x1="9" y1="4" x2="9" y2="20" />
    </svg>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileName, setProfileName] = useState("");

  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth > 820 : true,
  );
  const [sheetOpen, setSheetOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [botHistoryOpen, setBotHistoryOpen] = useState(false);
  const [botEnabled, setBotEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem(BOT_STORAGE_KEY);
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });
  const [editName, setEditName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState("");

  const [search, setSearch] = useState("");
  const [usage, setUsage] = useState({
    totalRequests: 0,
    inputTokens: 0,
    outputTokens: 0,
  });

  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [botHistory, setBotHistory] = useState([]);

  const [input, setInput] = useState("");
  const [language, setLanguage] = useState("Auto detect");
  const [meaningLanguage, setMeaningLanguage] = useState("Tanglish");
  const [replyLanguage, setReplyLanguage] = useState("English");
  const [relationship, setRelationship] = useState("Friend");
  const [mode, setMode] = useState("auto");
  const [personality, setPersonality] = useState("natural");
  const [length, setLength] = useState("short");
  const [emojis, setEmojis] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [modelNotice, setModelNotice] = useState("");
  const [copiedId, setCopiedId] = useState("");

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    let rafId = 0;
    function handleResize() {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (window.innerWidth <= 820) {
          setSidebarOpen(false);
        }
      });
    }
    window.addEventListener("resize", handleResize, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(BOT_STORAGE_KEY, String(botEnabled));
    } catch {}
  }, [botEnabled]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setProfileName(u?.displayName || u?.email || "User");
      setAuthReady(true);
      if (!u) {
        setChats([]);
        setActiveChatId(null);
        setMessages([]);
        setBotHistory([]);
        setProfileOpen(false);
        setBotHistoryOpen(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;
    const usageRef = doc(db, "users", user.uid, "meta", "usage");
    return onSnapshot(usageRef, (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setUsage({
          totalRequests: d.totalRequests ?? 0,
          inputTokens: d.inputTokens ?? 0,
          outputTokens: d.outputTokens ?? 0,
        });
      } else {
        setUsage({ totalRequests: 0, inputTokens: 0, outputTokens: 0 });
      }
    });
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "users", user.uid, "chats"),
      orderBy("updatedAt", "desc"),
    );
    return onSnapshot(q, (snap) => {
      setChats(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, [user]);

  useEffect(() => {
    if (!user || (!botHistoryOpen && !sidebarOpen)) return;
    const q = query(
      collection(db, "users", user.uid, "botHistory"),
      orderBy("createdAt", "desc"),
    );
    return onSnapshot(q, (snap) => {
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setBotHistory(docs);
    });
  }, [user, botHistoryOpen, sidebarOpen]);

  useEffect(() => {
    const active = chats.find((c) => c.id === activeChatId);
    if (active?.relationship) {
      setRelationship(active.relationship);
    }
  }, [activeChatId, chats]);

  useEffect(() => {
    if (!user || !activeChatId) {
      setMessages([]);
      return;
    }
    const q = query(
      collection(db, "users", user.uid, "chats", activeChatId, "messages"),
      orderBy("createdAt", "asc"),
    );
    return onSnapshot(q, (snap) => {
      setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, [user, activeChatId]);

  useEffect(() => {
    if (messages.length === 0 && !loading) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, loading]);

  const filteredChats = useMemo(() => {
    const t = search.trim().toLowerCase();
    if (!t) return chats;
    return chats.filter((c) => (c.title || "").toLowerCase().includes(t));
  }, [chats, search]);

  const totalTokens = (usage.inputTokens || 0) + (usage.outputTokens || 0);
  const usagePct = Math.min(
    100,
    Math.round(((usage.totalRequests || 0) / MONTHLY_REQUEST_TARGET) * 100),
  );

  function resizeInput() {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }

  function handleNewChat() {
    setActiveChatId(null);
    setMessages([]);
    setInput("");
    setError("");
    if (window.innerWidth <= 820) setSidebarOpen(false);
    if (inputRef.current) inputRef.current.style.height = "auto";
  }

  async function handleRelationshipChange(nextRel) {
    setRelationship(nextRel);
    if (user && activeChatId) {
      await updateDoc(doc(db, "users", user.uid, "chats", activeChatId), {
        relationship: nextRel,
      }).catch(() => {});
    }
  }

  async function handleTogglePin(e, chat) {
    e.stopPropagation();
    if (!user) return;
    await updateDoc(doc(db, "users", user.uid, "chats", chat.id), {
      pinned: !chat.pinned,
    });
  }

  async function handleRenameChat(chatId, newTitle) {
    if (!user) return;
    await updateDoc(doc(db, "users", user.uid, "chats", chatId), {
      title: newTitle.slice(0, 60),
    });
  }

  async function handleExportChat(e, chat, format = "txt") {
    e.stopPropagation();
    if (!user) return;
    const msgSnap = await getDocs(
      query(
        collection(db, "users", user.uid, "chats", chat.id, "messages"),
        orderBy("createdAt", "asc"),
      ),
    );
    const items = msgSnap.docs.map((d) => d.data());
    const content =
      format === "json"
        ? JSON.stringify(
            {
              title: chat.title,
              relationship: chat.relationship,
              messages: items,
            },
            null,
            2,
          )
        : items
            .map((m) =>
              m.role === "user"
                ? `You: ${m.text}`
                : `VibeBridge (${m.data?.detectedLanguage || ""}):\nReply: ${
                    m.data?.englishReply || ""
                  }\nMeaning: ${m.data?.tanglishMeaning || ""}`,
            )
            .join("\n\n---\n\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(chat.title || "vibebridge-chat").replace(/[^a-z0-9-_]/gi, "_")}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleDeleteChat(e, chatId) {
    e.stopPropagation();
    if (!user) return;
    await deleteDoc(doc(db, "users", user.uid, "chats", chatId));
    if (activeChatId === chatId) {
      setActiveChatId(null);
      setMessages([]);
    }
  }

  async function handleClearAllChats() {
    if (!user || chats.length === 0) return;
    const ok = window.confirm(
      "Delete all your saved chats? This cannot be undone.",
    );
    if (!ok) return;
    await Promise.all(
      chats.map((c) => deleteDoc(doc(db, "users", user.uid, "chats", c.id))),
    );
    setActiveChatId(null);
    setMessages([]);
    setProfileOpen(false);
  }

  async function handleCopy(id, text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(""), 1400);
    } catch {
      setError("Copy failed.");
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    const cleaned = editName.trim();
    if (!cleaned || !auth.currentUser) return;
    setSavingProfile(true);
    setProfileNotice("");
    try {
      await updateProfile(auth.currentUser, { displayName: cleaned });
      setProfileName(cleaned);
      setProfileNotice("Profile updated.");
      setTimeout(() => {
        setProfileOpen(false);
        setProfileNotice("");
      }, 800);
    } catch (err) {
      setProfileNotice(err?.message || "Failed to update name.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSend(customText, rewriteInstruction = "") {
    const trimmed = (
      typeof customText === "string" ? customText : input
    ).trim();
    if (!trimmed || !user || loading) return;

    setError("");
    setSheetOpen(false);
    if (!rewriteInstruction) {
      setInput("");
      if (inputRef.current) inputRef.current.style.height = "auto";
    }
    setLoading(true);

    try {
      let chatId = activeChatId;
      if (!chatId) {
        const ref = await addDoc(collection(db, "users", user.uid, "chats"), {
          title: trimmed.slice(0, 36),
          pinned: false,
          relationship,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        chatId = ref.id;
        setActiveChatId(chatId);
      }

      const history = messages
        .slice(-3)
        .map((m) =>
          m.role === "user"
            ? `U: ${m.text}`
            : `R: ${m.data?.englishReply || ""}`,
        );

      if (!rewriteInstruction) {
        await addDoc(
          collection(db, "users", user.uid, "chats", chatId, "messages"),
          {
            role: "user",
            text: trimmed,
            createdAt: serverTimestamp(),
          },
        );
      }

      const res = await fetch(`${API_BASE}/api/assist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          language,
          meaningLanguage,
          replyLanguage,
          relationship,
          rewriteInstruction,
          task: "reply",
          history,
          settings: { mode, personality, length, emojis },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to translate.");
      } else {
        if (data?.switchNotice?.message) {
          setModelNotice(data.switchNotice.message);
          setTimeout(() => setModelNotice(""), 6500);
        }

        const reqIn = Number(data?.lastUsage?.inputTokens) || 0;
        const reqOut = Number(data?.lastUsage?.outputTokens) || 0;

        setDoc(
          doc(db, "users", user.uid, "meta", "usage"),
          {
            totalRequests: increment(1),
            inputTokens: increment(reqIn),
            outputTokens: increment(reqOut),
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        ).catch(() => {});

        await addDoc(
          collection(db, "users", user.uid, "chats", chatId, "messages"),
          {
            role: "ai",
            data: {
              detectedLanguage: data.detectedLanguage || "",
              detectedMode: data.detectedMode || "",
              tanglishMeaning: data.tanglishMeaning || "",
              englishReply: data.englishReply || "",
              replyTanglish: data.replyTanglish || "",
              replyOptions: Array.isArray(data.replyOptions)
                ? data.replyOptions
                : [],
              slangNote: data.slangNote || "",
              usedModel: data.usedModel || "",
            },
            createdAt: serverTimestamp(),
          },
        );

        updateDoc(doc(db, "users", user.uid, "chats", chatId), {
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    } catch {
      setError("Backend unreachable.");
    } finally {
      setLoading(false);
    }
  }

  if (!authReady) {
    return (
      <div className="auth-screen vb-splash">
        <div
          className="vb-splash-wrap"
          role="status"
          aria-label="Loading VibeBridge"
        >
          <div className="vb-splash-orb">
            <span className="vb-splash-ring r1" />
            <span className="vb-splash-ring r2" />
            <span className="vb-splash-logo">VB</span>
          </div>
          <span className="vb-splash-brand">VibeBridge</span>
          <div className="vb-splash-bar">
            <span />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const targetLanguages = LANGUAGES.filter((l) => l !== "Auto detect");

  return (
    <div className="cg-layout">
      <div
        className={`cg-backdrop ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <Sidebar
        activeChatId={activeChatId}
        chats={filteredChats}
        onSelectChat={(id) => {
          setActiveChatId(id);
          if (window.innerWidth <= 820) setSidebarOpen(false);
        }}
        search={search}
        setSearch={setSearch}
        setSidebarOpen={setSidebarOpen}
        sidebarOpen={sidebarOpen}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        onTogglePin={handleTogglePin}
        onRenameChat={handleRenameChat}
        onExportChat={handleExportChat}
        onOpenBotHistory={() => setBotHistoryOpen(true)}
        botHistoryCount={botHistory.length}
        usage={usage}
        usagePct={usagePct}
        totalTokens={totalTokens}
        profileName={profileName}
        user={user}
        onOpenProfile={() => {
          setEditName(profileName);
          setProfileNotice("");
          setProfileOpen(true);
        }}
        onLogout={() => signOut(auth)}
      />

      <main className="cg-main">
        <header className="cg-topbar">
          <div className="cg-top-left">
            {!sidebarOpen && (
              <button
                type="button"
                className="cg-icon-btn"
                onClick={() => setSidebarOpen(true)}
                title="Open sidebar"
                aria-label="Open sidebar"
              >
                <SidebarIcon />
              </button>
            )}
            <span className="cg-model-label">VibeBridge AI</span>
          </div>

          <div className="cg-top-right">
            <button
              type="button"
              className="cg-meta-pill"
              onClick={() => setBotEnabled((v) => !v)}
            >
              {botEnabled ? "Bot On" : "Bot Off"}
            </button>
          </div>
        </header>

        {modelNotice && (
          <div className="vb-toast" role="status">
            <span>{modelNotice}</span>
            <button
              type="button"
              className="cg-copy"
              onClick={() => setModelNotice("")}
            >
              Dismiss
            </button>
          </div>
        )}

        <ChatFeed
          copiedId={copiedId}
          greeting={getTimeGreeting()}
          loading={loading}
          meaningLanguage={meaningLanguage}
          messages={messages}
          onCopy={handleCopy}
          onRetry={(text) => handleSend(text)}
          profileName={profileName}
          replyLanguage={replyLanguage}
          onRewrite={(text, inst) => handleSend(text, inst)}
          bottomRef={bottomRef}
        />

        <Composer
          emojis={emojis}
          error={error}
          input={input}
          inputRef={inputRef}
          language={language}
          languages={LANGUAGES}
          length={length}
          lengths={LENGTHS}
          loading={loading}
          meaningLanguage={meaningLanguage}
          mode={mode}
          modes={MODES}
          onChangeRelationship={handleRelationshipChange}
          onSend={handleSend}
          personalities={PERSONALITIES}
          personality={personality}
          relationship={relationship}
          relationships={RELATIONSHIPS}
          replyLanguage={replyLanguage}
          resizeInput={resizeInput}
          setEmojis={setEmojis}
          setInput={setInput}
          setLanguage={setLanguage}
          setLength={setLength}
          setMeaningLanguage={setMeaningLanguage}
          setMode={setMode}
          setPersonality={setPersonality}
          setReplyLanguage={setReplyLanguage}
          setSheetOpen={setSheetOpen}
          sheetOpen={sheetOpen}
        />
      </main>

      <Suspense fallback={null}>
        <FloatingBot
          enabled={botEnabled}
          onTurnOff={() => setBotEnabled(false)}
          onOpenHistory={() => setBotHistoryOpen(true)}
          apiBase={API_BASE}
          language={language}
          setLanguage={setLanguage}
          meaningLanguage={meaningLanguage}
          setMeaningLanguage={setMeaningLanguage}
          replyLanguage={replyLanguage}
          setReplyLanguage={setReplyLanguage}
          relationship={relationship}
          onChangeRelationship={handleRelationshipChange}
          mode={mode}
          setMode={setMode}
          personality={personality}
          setPersonality={setPersonality}
          length={length}
          setLength={setLength}
          emojis={emojis}
          setEmojis={setEmojis}
        />

        <BotHistoryModal
          open={botHistoryOpen}
          onClose={() => setBotHistoryOpen(false)}
          items={botHistory}
          onReuseInChat={(msg) => {
            setInput(msg);
            inputRef.current?.focus();
          }}
          onDeleteItem={async (item) => {
            setBotHistory((prev) => prev.filter((x) => x.id !== item.id));
            if (user && item.id && !String(item.id).startsWith("local_")) {
              await deleteDoc(
                doc(db, "users", user.uid, "botHistory", item.id),
              ).catch(() => {});
            }
          }}
          onClearAll={async () => {
            const current = [...botHistory];
            setBotHistory([]);
            try {
              localStorage.removeItem(BOT_HISTORY_KEY);
            } catch {}
            if (user) {
              await Promise.all(
                current
                  .filter((x) => x.id && !String(x.id).startsWith("local_"))
                  .map((x) =>
                    deleteDoc(doc(db, "users", user.uid, "botHistory", x.id)),
                  ),
              ).catch(() => {});
            }
          }}
        />
      </Suspense>

      {profileOpen && (
        <div className="vb-modal-overlay" onClick={() => setProfileOpen(false)}>
          <form
            className="vb-modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveProfile}
          >
            <div className="vb-modal-head">
              <h2>Profile &amp; Privacy</h2>
              <button
                type="button"
                className="cg-copy"
                onClick={() => setProfileOpen(false)}
              >
                Close
              </button>
            </div>

            <div className="vb-modal-field">
              <label>Display Name</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Your name"
              />
            </div>

            <div className="vb-modal-field">
              <label>Email</label>
              <input type="text" value={user.email || ""} disabled />
            </div>

            <div className="vb-modal-grid">
              <SheetSelect
                label="Default Meaning"
                options={targetLanguages}
                value={meaningLanguage}
                onChange={setMeaningLanguage}
              />
              <SheetSelect
                label="Default Reply"
                options={targetLanguages}
                value={replyLanguage}
                onChange={setReplyLanguage}
              />
            </div>

            {profileNotice && <p className="vb-modal-note">{profileNotice}</p>}

            <div className="vb-modal-actions">
              <button
                type="submit"
                className="google-btn"
                disabled={savingProfile || !editName.trim()}
              >
                {savingProfile ? "Saving..." : "Save Changes"}
              </button>
              <button
                type="button"
                className="vb-danger-btn"
                onClick={handleClearAllChats}
                disabled={chats.length === 0}
              >
                Clear All Saved Chats
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
