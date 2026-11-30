import { useCallback, useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import api from "../api/client";

function timeAgo(iso) {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString();
}

export default function NotificationBell({ onNew }) {
  const [data, setData] = useState({ unreadCount: 0, items: [] });
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const previousUnread = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/notifications");
      // A higher unread count than before means something new arrived
      if (previousUnread.current !== null && res.data.unreadCount > previousUnread.current) {
        onNew?.();
      }
      previousUnread.current = res.data.unreadCount;
      setData(res.data);
    } catch {
      // keep showing the last known state
    }
  }, [onNew]);

  // Ask the server for news every 30 seconds
  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  // Close the list when clicking anywhere else
  useEffect(() => {
    function onClick(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function markRead(n) {
    if (n.isRead) return;
    try {
      await api.post(`/api/notifications/${n.id}/read`);
    } catch {
      // ignore: the list reloads below anyway
    }
    load();
  }

  async function markAll() {
    try {
      await api.post("/api/notifications/read-all");
    } catch {
      // ignore: the list reloads below anyway
    }
    load();
  }

  return (
    <div className="bell-wrap" ref={boxRef}>
      <button className="bell-btn" title="Notifications" onClick={() => setOpen((o) => !o)}>
        <Bell size={20} />
        {data.unreadCount > 0 && (
          <span className="bell-badge">{data.unreadCount > 9 ? "9+" : data.unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="bell-menu">
          <div className="bell-menu-head">
            <span>Notifications</span>
            {data.unreadCount > 0 && (
              <button className="bell-link" onClick={markAll}>Mark all as read</button>
            )}
          </div>

          {data.items.length === 0 && <div className="bell-empty">No notifications yet.</div>}

          {data.items.map((n) => (
            <button
              key={n.id}
              className={`bell-item ${n.isRead ? "" : "unread"}`}
              onClick={() => markRead(n)}
            >
              <p>{n.message}</p>
              <small>{timeAgo(n.createdAtUtc)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}