import { useEffect, useRef, useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase";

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

const POS_STORAGE_KEY = "vibebridge_bot_pos";
const BOT_HISTORY_KEY = "vibebridge_bot_history_v1";
const FAB_SIZE = 50;
const EDGE_MARGIN = 12;

const noop = () => {};

function clampPosition(x, y) {
  if (typeof window === "undefined") return { x: 16, y: 16 };
  const maxX = Math.max(
    EDGE_MARGIN,
    window.innerWidth - FAB_SIZE - EDGE_MARGIN,
  );
  const maxY = Math.max(
    EDGE_MARGIN,
    window.innerHeight - FAB_SIZE - EDGE_MARGIN,
  );
  return {
    x: Math.min(Math.max(EDGE_MARGIN, x), maxX),
    y: Math.min(Math.max(EDGE_MARGIN, y), maxY),
  };
}

function getInitialPosition() {
  if (typeof window === "undefined") return { x: 16, y: 16 };
  try {
    const saved = JSON.parse(localStorage.getItem(POS_STORAGE_KEY) || "null");
    if (saved && typeof saved.x === "number" && typeof saved.y === "number") {
      return clampPosition(saved.x, saved.y);
    }
  } catch {}
  return clampPosition(
    window.innerWidth - FAB_SIZE - 16,
    window.innerHeight - FAB_SIZE - 24,
  );
}

function saveLocalBotHistory(entry) {
  try {
    const prev = JSON.parse(localStorage.getItem(BOT_HISTORY_KEY) || "[]");
    const next = [entry, ...(Array.isArray(prev) ? prev : [])].slice(0, 80);
    localStorage.setItem(BOT_HISTORY_KEY, JSON.stringify(next));
  } catch {}
}

function speakText(text) {
  if (!text || typeof window === "undefined" || !("speechSynthesis" in window))
    return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.98;
  window.speechSynthesis.speak(u);
}

function BotSelect({
  label,
  value,
  options,
  onChange,
  openKey,
  setOpenKey,
  fieldKey,
  full = false,
}) {
  const isOpen = openKey === fieldKey;

  return (
    <div
      className={`vb-bot-field ${full ? "full" : ""} ${isOpen ? "is-open" : ""}`}
    >
      <span>{label}</span>
      <button
        type="button"
        className="vb-bot-select-btn"
        onClick={() => setOpenKey(isOpen ? "" : fieldKey)}
        aria-expanded={isOpen}
      >
        <span className="vb-bot-select-val">{value}</span>
        <span className={`vb-bot-caret ${isOpen ? "up" : ""}`}>▾</span>
      </button>

      {isOpen && (
        <div className="vb-bot-menu glass-menu" role="listbox">
          {options.map((opt) => {
            const active = opt === value;
            return (
              <button
                key={opt}
                type="button"
                role="option"
                aria-selected={active}
                className={`vb-bot-option ${active ? "active" : ""}`}
                onClick={() => {
                  onChange(opt);
                  setOpenKey("");
                }}
              >
                <span>{opt}</span>
                {active && <span className="vb-bot-check">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function FloatingBot({
  enabled,
  onTurnOff = noop,
  onOpenHistory = noop,
  apiBase = "",
  language = "Auto detect",
  setLanguage = noop,
  meaningLanguage = "Tanglish",
  setMeaningLanguage = noop,
  replyLanguage = "English",
  setReplyLanguage = noop,
  relationship = "Friend",
  onChangeRelationship = noop,
  mode = "auto",
  setMode = noop,
  personality = "natural",
  setPersonality = noop,
  length = "short",
  setLength = noop,
  emojis = true,
  setEmojis = noop,
}) {
  const [open, setOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [openMenu, setOpenMenu] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState("");

  const [pos, setPos] = useState(getInitialPosition);
  const [dragging, setDragging] = useState(false);
  const rootRef = useRef(null);
  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  useEffect(() => {
    try {
      localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(pos));
    } catch {}
  }, [pos]);

  useEffect(() => {
    function handleResize() {
      setPos((prev) => clampPosition(prev.x, prev.y));
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    function handleOutside(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpenMenu("");
      }
    }
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [openMenu]);

  if (!enabled) return null;

  const targetLanguages = LANGUAGES.filter((l) => l !== "Auto detect");
  const isRightSide =
    typeof window !== "undefined" ? pos.x > window.innerWidth / 2 : true;
  const isBottomSide =
    typeof window !== "undefined" ? pos.y > window.innerHeight / 2 : true;

  function handlePointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos.x,
      originY: pos.y,
    };
    setDragging(true);
  }

  function handlePointerMove(e) {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) > 6) {
      d.moved = true;
    }
    if (d.moved) {
      setPos(clampPosition(d.originX + dx, d.originY + dy));
    }
  }

  function handlePointerUp(e) {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const wasMoved = d.moved;
    d.active = false;
    d.moved = false;
    d.pointerId = null;
    setDragging(false);
    if (!wasMoved) {
      setOpen((v) => !v);
    }
  }

  async function handlePaste() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setText(clip);
    } catch {}
  }

  async function persistBotHistory(queryText, data) {
    const payload = {
      message: queryText,
      relationship,
      language,
      meaningLanguage,
      replyLanguage,
      settings: { mode, personality, length, emojis },
      data: {
        detectedLanguage: data.detectedLanguage || "",
        detectedMode: data.detectedMode || "",
        tanglishMeaning: data.tanglishMeaning || "",
        englishReply: data.englishReply || "",
        replyTanglish: data.replyTanglish || "",
        replyOptions: Array.isArray(data.replyOptions) ? data.replyOptions : [],
        slangNote: data.slangNote || "",
        usedModel: data.usedModel || "",
      },
    };

    const localEntry = {
      id: `local_${Date.now()}`,
      ...payload,
      createdAtMs: Date.now(),
    };
    saveLocalBotHistory(localEntry);

    const uid = auth.currentUser?.uid;
    if (uid) {
      await addDoc(collection(db, "users", uid, "botHistory"), {
        ...payload,
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }
  }

  async function runQuickAssist(e) {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/assist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          language,
          meaningLanguage,
          replyLanguage,
          relationship,
          task: "reply",
          history: [],
          settings: { mode, personality, length, emojis },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to translate.");
      } else {
        setResult(data);
        setShowSettings(false);
        setOpenMenu("");
        await persistBotHistory(trimmed, data);
      }
    } catch {
      setError("Backend unreachable.");
    } finally {
      setLoading(false);
    }
  }

  function copyVal(key, val) {
    if (!val) return;
    navigator.clipboard.writeText(val).catch(() => {});
    setCopied(key);
    setTimeout(() => setCopied(""), 1200);
  }

  const panelStyle = {
    position: "absolute",
    [isRightSide ? "right" : "left"]: 0,
    [isBottomSide ? "bottom" : "top"]: FAB_SIZE + 10,
  };

  return (
    <div
      ref={rootRef}
      className="vb-bot-root"
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        right: "auto",
        bottom: "auto",
        width: `${FAB_SIZE}px`,
        height: `${FAB_SIZE}px`,
      }}
    >
      {open && (
        <div className="vb-bot-panel glass-v2" style={panelStyle}>
          <div className="vb-bot-head-v2">
            <div className="vb-bot-brand">
              <span className="vb-bot-dot" />
              <span className="vb-bot-name">VibeBridge</span>
            </div>

            <div className="vb-bot-actions">
              <button
                type="button"
                className="vb-bot-icon"
                onClick={() => {
                  setOpen(false);
                  setOpenMenu("");
                  onOpenHistory();
                }}
                title="View bot history"
              >
                🕒
              </button>
              <button
                type="button"
                className={`vb-bot-icon ${showSettings ? "active" : ""}`}
                onClick={() => {
                  setShowSettings((v) => !v);
                  setOpenMenu("");
                }}
                title="Settings"
              >
                ⚙
              </button>
              <button
                type="button"
                className="vb-bot-icon"
                onClick={() => {
                  setOpen(false);
                  setOpenMenu("");
                }}
                title="Minimize"
              >
                −
              </button>
              <button
                type="button"
                className="vb-bot-icon danger"
                onClick={onTurnOff}
                title="Turn off bot"
              >
                ⏻
              </button>
            </div>
          </div>

          <button
            type="button"
            className="vb-bot-strip-v2"
            onClick={() => {
              setShowSettings((v) => !v);
              setOpenMenu("");
            }}
            title="Tap to edit translation settings"
          >
            <span className="vb-strip-main">
              {language === "Auto detect" ? "Auto" : language} →{" "}
              {meaningLanguage} → {replyLanguage}
            </span>
            <span className="vb-strip-badge">
              {relationship} · {mode}
            </span>
          </button>

          {showSettings ? (
            <div className="vb-bot-settings">
              <div className="vb-bot-grid">
                <BotSelect
                  label="From"
                  fieldKey="from"
                  value={language}
                  options={LANGUAGES}
                  onChange={setLanguage}
                  openKey={openMenu}
                  setOpenKey={setOpenMenu}
                />

                <BotSelect
                  label="Meaning"
                  fieldKey="meaning"
                  value={meaningLanguage}
                  options={targetLanguages}
                  onChange={setMeaningLanguage}
                  openKey={openMenu}
                  setOpenKey={setOpenMenu}
                />

                <BotSelect
                  label="Reply"
                  fieldKey="reply"
                  value={replyLanguage}
                  options={targetLanguages}
                  onChange={setReplyLanguage}
                  openKey={openMenu}
                  setOpenKey={setOpenMenu}
                />

                <BotSelect
                  label="Relationship"
                  fieldKey="relationship"
                  value={relationship}
                  options={RELATIONSHIPS}
                  onChange={onChangeRelationship}
                  openKey={openMenu}
                  setOpenKey={setOpenMenu}
                />

                <BotSelect
                  label="Mode"
                  fieldKey="mode"
                  value={mode}
                  options={MODES}
                  onChange={setMode}
                  openKey={openMenu}
                  setOpenKey={setOpenMenu}
                />

                <BotSelect
                  label="Tone"
                  fieldKey="tone"
                  value={personality}
                  options={PERSONALITIES}
                  onChange={setPersonality}
                  openKey={openMenu}
                  setOpenKey={setOpenMenu}
                />

                <BotSelect
                  label="Length"
                  fieldKey="length"
                  value={length}
                  options={LENGTHS}
                  onChange={setLength}
                  openKey={openMenu}
                  setOpenKey={setOpenMenu}
                  full
                />
              </div>

              <label className="vb-sheet-toggle">
                <input
                  type="checkbox"
                  checked={emojis}
                  onChange={(e) => setEmojis(e.target.checked)}
                />
                <span>Include emojis</span>
              </label>

              <button
                type="button"
                className="vb-bot-cta"
                onClick={() => {
                  setShowSettings(false);
                  setOpenMenu("");
                }}
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <form onSubmit={runQuickAssist} className="vb-bot-form-v2">
                <div className="vb-bot-input-wrap">
                  <textarea
                    rows={2}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                        runQuickAssist(e);
                      }
                    }}
                    placeholder="Paste or type message..."
                  />
                  <div className="vb-bot-input-tools">
                    <button
                      type="button"
                      className="vb-micro-btn"
                      onClick={handlePaste}
                    >
                      Paste
                    </button>
                    {text && (
                      <button
                        type="button"
                        className="vb-micro-btn"
                        onClick={() => {
                          setText("");
                          setError("");
                        }}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  className="vb-bot-cta"
                  disabled={loading || !text.trim()}
                >
                  {loading ? "Translating..." : "Translate & Reply"}
                </button>
              </form>

              {error && <div className="cg-error">{error}</div>}

              {result && (
                <div className="vb-bot-out">
                  {result.englishReply && (
                    <div className="cg-sub-card glass-card">
                      <div className="cg-sub-head">
                        <span className="cg-sub-label">
                          Reply ({replyLanguage})
                        </span>
                        <div className="vb-btn-group">
                          <button
                            type="button"
                            className="cg-copy"
                            onClick={() => speakText(result.englishReply)}
                          >
                            Listen
                          </button>
                          <button
                            type="button"
                            className="cg-copy"
                            onClick={() => copyVal("r", result.englishReply)}
                          >
                            {copied === "r" ? "Copied" : "Copy"}
                          </button>
                        </div>
                      </div>
                      <div className="cg-sub-text">{result.englishReply}</div>
                    </div>
                  )}

                  {result.tanglishMeaning && (
                    <div className="cg-sub-card glass-card">
                      <div className="cg-sub-head">
                        <span className="cg-sub-label">
                          Meaning ({meaningLanguage})
                        </span>
                        <button
                          type="button"
                          className="cg-copy"
                          onClick={() => copyVal("m", result.tanglishMeaning)}
                        >
                          {copied === "m" ? "Copied" : "Copy"}
                        </button>
                      </div>
                      <div className="cg-sub-text">
                        {result.tanglishMeaning}
                      </div>
                    </div>
                  )}

                  {result.replyTanglish && (
                    <div className="cg-sub-card glass-card">
                      <div className="cg-sub-head">
                        <span className="cg-sub-label">Tanglish Reply</span>
                        <button
                          type="button"
                          className="cg-copy"
                          onClick={() => copyVal("rt", result.replyTanglish)}
                        >
                          {copied === "rt" ? "Copied" : "Copy"}
                        </button>
                      </div>
                      <div className="cg-sub-text">{result.replyTanglish}</div>
                    </div>
                  )}

                  {result.slangNote && (
                    <div className="cg-sub-card glass-card">
                      <div className="cg-sub-head">
                        <span className="cg-sub-label">Slang &amp; Nuance</span>
                      </div>
                      <div className="cg-sub-text">{result.slangNote}</div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      <button
        type="button"
        className={`vb-bot-fab ${open ? "is-open" : ""} ${dragging ? "is-dragging" : ""}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        title="Drag to move or click to open VibeBridge Bot"
      >
        VB
      </button>
    </div>
  );
}
