import { useEffect, useRef, useState } from "react";

export function SheetSelect({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    function onOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  return (
    <div className="vb-sheet-field" ref={wrapRef}>
      <span className="vb-sheet-lbl">{label}</span>
      <button
        type="button"
        className={`vb-sheet-btn ${open ? "open" : ""}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{value}</span>
        <span className="vb-caret">▾</span>
      </button>

      {open && (
        <div className="vb-sheet-list">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              className={`vb-sheet-opt ${opt === value ? "active" : ""}`}
              onClick={() => {
                onChange(opt);
                setOpen(false);
              }}
            >
              <span>{opt}</span>
              {opt === value && <span>✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Composer({
  error,
  sheetOpen,
  setSheetOpen,
  languages,
  modes,
  personalities,
  lengths,
  relationships,
  relationship,
  onChangeRelationship,
  language,
  setLanguage,
  meaningLanguage,
  setMeaningLanguage,
  replyLanguage,
  setReplyLanguage,
  mode,
  setMode,
  personality,
  setPersonality,
  length,
  setLength,
  emojis,
  setEmojis,
  input,
  setInput,
  inputRef,
  resizeInput,
  loading,
  onSend,
}) {
  const shortFrom =
    language === "Auto detect" ? "Auto" : language.split(" ")[0];
  const shortMean = meaningLanguage.split(" ")[0];
  const shortReply = replyLanguage.split(" ")[0];
  const targetLanguages = languages.filter((l) => l !== "Auto detect");

  return (
    <div className="cg-composer-zone">
      {error && <div className="cg-error">{error}</div>}

      <div className="cg-composer-wrap">
        {sheetOpen && (
          <div className="vb-sheet">
            <div className="vb-sheet-head">
              <span>Translation &amp; Reply Settings</span>
              <button
                type="button"
                className="cg-copy"
                onClick={() => setSheetOpen(false)}
              >
                Done
              </button>
            </div>

            <div className="vb-sheet-grid">
              <SheetSelect
                label="From"
                value={language}
                options={languages}
                onChange={setLanguage}
              />
              <SheetSelect
                label="Meaning"
                value={meaningLanguage}
                options={targetLanguages}
                onChange={setMeaningLanguage}
              />
              <SheetSelect
                label="Reply"
                value={replyLanguage}
                options={targetLanguages}
                onChange={setReplyLanguage}
              />
              <SheetSelect
                label="Relationship"
                value={relationship}
                options={relationships}
                onChange={onChangeRelationship}
              />
              <SheetSelect
                label="Mode"
                value={mode}
                options={modes}
                onChange={setMode}
              />
              <SheetSelect
                label="Tone"
                value={personality}
                options={personalities}
                onChange={setPersonality}
              />
              <SheetSelect
                label="Length"
                value={length}
                options={lengths}
                onChange={setLength}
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
          </div>
        )}

        <div className="vb-composer-pill">
          <button
            type="button"
            className={`vb-config-chip ${sheetOpen ? "active" : ""}`}
            onClick={() => setSheetOpen((v) => !v)}
          >
            <span>
              {shortFrom} → {shortMean} → {shortReply}
            </span>
            <span className="vb-chip-sub">
              {relationship} · {mode} · {personality}
            </span>
          </button>

          <div className="vb-composer-main">
            <textarea
              ref={inputRef}
              className="cg-input"
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                resizeInput();
              }}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                  e.preventDefault();
                  onSend();
                  return;
                }
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  onSend();
                }
              }}
              placeholder="Ask VibeBridge to translate & reply"
            />

            <button
              type="button"
              className="cg-send-circle"
              onClick={() => onSend()}
              disabled={loading || !input.trim()}
              title="Send"
            >
              {loading ? <span className="vb-btn-spinner" /> : "↑"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
