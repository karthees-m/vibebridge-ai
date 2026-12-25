import { useMemo, useState } from "react";

export default function BotHistoryModal({
  open,
  onClose,
  items = [],
  onDeleteItem,
  onClearAll,
  onReuseInChat,
}) {
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const msg = (item.message || "").toLowerCase();
      const reply = (item.data?.englishReply || "").toLowerCase();
      const meaning = (item.data?.tanglishMeaning || "").toLowerCase();
      return msg.includes(q) || reply.includes(q) || meaning.includes(q);
    });
  }, [items, search]);

  if (!open) return null;

  function copyText(id, val) {
    if (!val) return;
    navigator.clipboard.writeText(val).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 1200);
  }

  return (
    <div className="vb-modal-overlay" onClick={onClose}>
      <div className="vb-history-modal" onClick={(e) => e.stopPropagation()}>
        <div className="vb-modal-head">
          <div>
            <h2>Bot History</h2>
            <p className="vb-history-sub">{items.length} saved bot queries</p>
          </div>
          <div className="vb-btn-group">
            {items.length > 0 && (
              <button
                type="button"
                className="vb-danger-btn-sm"
                onClick={onClearAll}
              >
                Clear All
              </button>
            )}
            <button type="button" className="cg-copy" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        <input
          type="text"
          className="vb-history-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search bot queries, replies, meaning..."
        />

        <div className="vb-history-list">
          {filtered.length === 0 ? (
            <div className="vb-history-empty">No bot history found.</div>
          ) : (
            filtered.map((item) => (
              <div key={item.id} className="vb-history-card">
                <div className="vb-history-top">
                  <span className="cg-tag">
                    {item.relationship || "Friend"}
                  </span>
                  {item.data?.usedModel && (
                    <span className="cg-tag">{item.data.usedModel}</span>
                  )}
                  <div className="vb-btn-group">
                    <button
                      type="button"
                      className="cg-copy"
                      onClick={() => {
                        onReuseInChat(item.message || "");
                        onClose();
                      }}
                    >
                      Use in Chat
                    </button>
                    <button
                      type="button"
                      className="cg-copy"
                      onClick={() =>
                        copyText(
                          item.id,
                          item.data?.englishReply || item.message || "",
                        )
                      }
                    >
                      {copiedId === item.id ? "Copied" : "Copy"}
                    </button>
                    <button
                      type="button"
                      className="cg-chat-del"
                      onClick={() => onDeleteItem(item)}
                      title="Delete"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                <div className="vb-history-q">{item.message}</div>

                {item.data?.englishReply && (
                  <div className="vb-history-a">
                    <strong>Reply:</strong> {item.data.englishReply}
                  </div>
                )}
                {item.data?.tanglishMeaning && (
                  <div className="vb-history-a muted">
                    <strong>Meaning:</strong> {item.data.tanglishMeaning}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
