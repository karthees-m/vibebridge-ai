import { useEffect, useState } from "react";

function CloseSidebarIcon() {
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

function NewChatIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

export default function Sidebar({
  activeChatId,
  chats,
  onSelectChat,
  search,
  setSearch,
  setSidebarOpen,
  sidebarOpen,
  onNewChat,
  onDeleteChat,
  onTogglePin,
  onRenameChat,
  onExportChat,
  onOpenBotHistory,
  botHistoryCount = 0,
  usage,
  usagePct,
  totalTokens,
  profileName,
  user,
  onOpenProfile,
  onLogout,
}) {
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [avatarBroken, setAvatarBroken] = useState(false);

  useEffect(() => {
    setAvatarBroken(false);
  }, [user?.photoURL, user?.uid]);

  const sortedChats = [...chats].sort(
    (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)),
  );

  function startRename(e, chat) {
    e.stopPropagation();
    setEditingId(chat.id);
    setDraftTitle(chat.title || "");
  }

  async function commitRename(e, chatId) {
    e.preventDefault();
    const cleaned = draftTitle.trim();
    setEditingId(null);
    if (cleaned) {
      await onRenameChat(chatId, cleaned);
    }
  }

  return (
    <aside className={`cg-sidebar ${sidebarOpen ? "" : "closed"}`}>
      <div className="cg-side-top">
        <span className="cg-side-brand">VibeBridge</span>
        <button
          type="button"
          className="cg-icon-btn"
          onClick={() => setSidebarOpen(false)}
          title="Close sidebar"
        >
          <CloseSidebarIcon />
        </button>
      </div>

      <button type="button" className="cg-new-chat" onClick={onNewChat}>
        <NewChatIcon />
        <span>New chat</span>
      </button>

      <button
        type="button"
        className="cg-new-chat"
        onClick={() => {
          onOpenBotHistory?.();
          if (window.innerWidth <= 820) setSidebarOpen(false);
        }}
      >
        <span>🕒</span>
        <span>Bot History ({botHistoryCount})</span>
      </button>

      <div className="cg-search-box">
        <SearchIcon />
        <input
          type="text"
          className="cg-search-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search chats"
        />
      </div>

      <div className="cg-section-title">Chats</div>

      <div className="cg-chat-list">
        {sortedChats.map((c) => (
          <div
            key={c.id}
            className={`cg-chat-row ${c.id === activeChatId ? "active" : ""}`}
            onClick={() => {
              if (editingId !== c.id) onSelectChat(c.id);
            }}
          >
            {editingId === c.id ? (
              <form
                className="vb-rename-form"
                onSubmit={(e) => commitRename(e, c.id)}
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="text"
                  className="vb-rename-input"
                  value={draftTitle}
                  autoFocus
                  onChange={(e) => setDraftTitle(e.target.value)}
                  onBlur={(e) => commitRename(e, c.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setEditingId(null);
                  }}
                />
              </form>
            ) : (
              <>
                <span className="cg-chat-title">
                  {c.pinned ? "📌 " : ""}
                  {c.title || "Untitled"}
                </span>
                <div
                  className="vb-chat-actions"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="cg-chat-del"
                    onClick={(e) => onTogglePin(e, c)}
                    title={c.pinned ? "Unpin chat" : "Pin chat"}
                  >
                    {c.pinned ? "📍" : "⊕"}
                  </button>
                  <button
                    type="button"
                    className="cg-chat-del"
                    onClick={(e) => startRename(e, c)}
                    title="Rename chat"
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    className="cg-chat-del"
                    onClick={(e) => onExportChat(e, c, "txt")}
                    title="Export chat (.txt)"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="cg-chat-del"
                    onClick={(e) => onDeleteChat(e, c.id)}
                    title="Delete chat"
                  >
                    ✕
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="vb-usage-box">
        <div className="vb-usage-head">
          <span>Your Usage</span>
          <span>{usagePct}%</span>
        </div>
        <div className="vb-usage-bar">
          <div className="vb-usage-fill" style={{ width: `${usagePct}%` }} />
        </div>
        <div className="vb-usage-meta">
          <span>{usage.totalRequests || 0} req</span>
          <span>{chats.length} chats</span>
          <span>{totalTokens} tok</span>
        </div>
      </div>

      <div className="cg-side-footer">
        <button type="button" className="cg-user-btn" onClick={onOpenProfile}>
          {user?.photoURL && !avatarBroken ? (
            <img
              src={user.photoURL}
              alt=""
              className="cg-avatar"
              referrerPolicy="no-referrer"
              onError={() => setAvatarBroken(true)}
            />
          ) : (
            <span className="cg-avatar">
              {(profileName || "U")[0].toUpperCase()}
            </span>
          )}
          <span className="cg-user-name">{profileName}</span>
        </button>
        <button type="button" className="cg-signout" onClick={onLogout}>
          Logout
        </button>
      </div>
    </aside>
  );
}
