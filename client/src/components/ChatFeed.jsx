const REWRITE_CHIPS = [
  {
    label: "Shorter",
    instruction: "Make the reply much shorter and punchier, 1 short sentence.",
  },
  {
    label: "More Tanglish",
    instruction: "Blend more natural casual Tanglish into the reply.",
  },
  {
    label: "Less Formal",
    instruction: "Make the reply relaxed, casual, and less formal.",
  },
  {
    label: "Regenerate",
    instruction: "Give a fresh alternative reply with a different wording.",
  },
];

function ReplySkeleton() {
  return (
    <div className="cg-msg-ai" aria-live="polite">
      <div className="vb-skel-row">
        <span className="vb-skel-pill" />
        <span className="vb-skel-pill short" />
      </div>
      <div className="vb-skel-card primary">
        <span className="vb-skel-line w-35" />
        <span className="vb-skel-line w-90" />
        <span className="vb-skel-line w-65" />
      </div>
      <div className="cg-sub-cards">
        <div className="vb-skel-card">
          <span className="vb-skel-line w-45" />
          <span className="vb-skel-line w-80" />
        </div>
        <div className="vb-skel-card">
          <span className="vb-skel-line w-45" />
          <span className="vb-skel-line w-75" />
        </div>
      </div>
    </div>
  );
}

function speakText(text) {
  if (
    !text ||
    typeof window === "undefined" ||
    !("speechSynthesis" in window)
  ) {
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.98;
  window.speechSynthesis.speak(utterance);
}

export default function ChatFeed({
  messages,
  loading,
  greeting,
  profileName,
  meaningLanguage,
  replyLanguage,
  copiedId,
  onCopy,
  onRetry,
  onRewrite,
  bottomRef,
}) {
  return (
    <main className="cg-feed">
      <div className="cg-feed-inner">
        {messages.length === 0 && !loading ? (
          <div className="cg-empty">
            <span className="cg-greet-sub">{greeting}</span>
            <h1>{profileName}</h1>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const prevUserText =
              idx > 0 && messages[idx - 1]?.role === "user"
                ? messages[idx - 1].text
                : "";

            return msg.role === "user" ? (
              <div key={msg.id} className="vb-user-wrap">
                <div className="cg-msg-user">{msg.text}</div>
                <div className="vb-user-tools">
                  <button
                    type="button"
                    className="cg-copy"
                    onClick={() => speakText(msg.text)}
                    title="Listen"
                  >
                    Listen
                  </button>
                  {idx === messages.length - 1 && !loading && (
                    <button
                      type="button"
                      className="cg-copy"
                      onClick={() => onRetry(msg.text)}
                    >
                      Retry
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div key={msg.id} className="cg-msg-ai">
                <div className="cg-ai-tags">
                  {msg.data?.detectedLanguage && (
                    <span className="cg-tag">{msg.data.detectedLanguage}</span>
                  )}
                  {msg.data?.detectedMode && (
                    <span className="cg-tag">{msg.data.detectedMode}</span>
                  )}
                  {msg.data?.usedModel && (
                    <span className="cg-tag">{msg.data.usedModel}</span>
                  )}
                </div>

                {msg.data?.englishReply && (
                  <div className="cg-reply-card">
                    <div className="cg-sub-head">
                      <span className="cg-sub-label">
                        Reply ({replyLanguage})
                      </span>
                      <div className="vb-btn-group">
                        <button
                          type="button"
                          className="cg-copy"
                          onClick={() => speakText(msg.data.englishReply)}
                        >
                          Listen
                        </button>
                        <button
                          type="button"
                          className="cg-copy"
                          onClick={() =>
                            onCopy(`${msg.id}-reply`, msg.data.englishReply)
                          }
                        >
                          {copiedId === `${msg.id}-reply` ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </div>
                    <div className="cg-sub-text">{msg.data.englishReply}</div>
                  </div>
                )}

                {prevUserText && !loading && (
                  <div className="vb-rewrite-row">
                    {REWRITE_CHIPS.map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        className="vb-rewrite-chip"
                        onClick={() =>
                          onRewrite(prevUserText, chip.instruction)
                        }
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                )}

                {Array.isArray(msg.data?.replyOptions) &&
                  msg.data.replyOptions.length > 0 && (
                    <div className="vb-options-grid">
                      {msg.data.replyOptions.map((opt, optIdx) => (
                        <div key={optIdx} className="cg-sub-card">
                          <div className="cg-sub-head">
                            <span className="cg-sub-label">
                              {opt.label || `Option ${optIdx + 1}`}
                            </span>
                            <button
                              type="button"
                              className="cg-copy"
                              onClick={() =>
                                onCopy(`${msg.id}-opt-${optIdx}`, opt.text)
                              }
                            >
                              {copiedId === `${msg.id}-opt-${optIdx}`
                                ? "Copied"
                                : "Copy"}
                            </button>
                          </div>
                          <div className="cg-sub-text">{opt.text}</div>
                        </div>
                      ))}
                    </div>
                  )}

                <div className="cg-sub-cards">
                  {msg.data?.tanglishMeaning && (
                    <div className="cg-sub-card">
                      <div className="cg-sub-head">
                        <span className="cg-sub-label">
                          Meaning ({meaningLanguage})
                        </span>
                        <button
                          type="button"
                          className="cg-copy"
                          onClick={() =>
                            onCopy(`${msg.id}-m`, msg.data.tanglishMeaning)
                          }
                        >
                          {copiedId === `${msg.id}-m` ? "Copied" : "Copy"}
                        </button>
                      </div>
                      <div className="cg-sub-text">
                        {msg.data.tanglishMeaning}
                      </div>
                    </div>
                  )}

                  {msg.data?.replyTanglish && (
                    <div className="cg-sub-card">
                      <div className="cg-sub-head">
                        <span className="cg-sub-label">Tanglish Reply</span>
                        <button
                          type="button"
                          className="cg-copy"
                          onClick={() =>
                            onCopy(`${msg.id}-r`, msg.data.replyTanglish)
                          }
                        >
                          {copiedId === `${msg.id}-r` ? "Copied" : "Copy"}
                        </button>
                      </div>
                      <div className="cg-sub-text">
                        {msg.data.replyTanglish}
                      </div>
                    </div>
                  )}
                </div>

                {msg.data?.slangNote && (
                  <div className="cg-sub-card">
                    <div className="cg-sub-head">
                      <span className="cg-sub-label">Slang &amp; Nuance</span>
                    </div>
                    <div className="cg-sub-text">{msg.data.slangNote}</div>
                  </div>
                )}
              </div>
            );
          })
        )}

        {loading && <ReplySkeleton />}
        <div ref={bottomRef} />
      </div>
    </main>
  );
}
