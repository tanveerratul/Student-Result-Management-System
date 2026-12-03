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
  const [freshIds, setFreshIds] = useState([]);   // notifications that were new when the list opened
  const boxRef = useRef(null);
  const openRef = useRef(false);                  // lets load() know whether the list is open
  const previousUnread = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/notifications");

      // A higher unread count than before means something new arrived
      if (previousUnread.current !== null && res.data.unreadCount > previousUnread.current) {
        onNew?.();
      }

      if (openRef.current && res.data.unreadCount > 0) {
        // The list is open, so these are being seen right now: remember them, then mark them read
        const ids = res.data.items.filter((n) => !n.isRead).map((n) => n.id);
        setFreshIds((old) => [...new Set([...old, ...ids])]);
        await api.post("/api/notifications/read-all");
        previousUnread.current = 0;
        setData({
          unreadCount: 0,
          items: res.data.items.map((n) => ({ ...n, isRead: true })),
        });
        return;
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
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        openRef.current = false;
        setOpen(false);
        setFreshIds([]);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function toggle() {
    if (openRef.current) {
      openRef.current = false;
      setOpen(false);
      setFreshIds([]);
      return;
    }
    // Opening the list: the load marks everything as read automatically
    openRef.current = true;
    setOpen(true);
    await load();
  }

  return (
    <div className="bell-wrap" ref={boxRef}>
      <button className="bell-btn" title="Notifications" onClick={toggle}>
        <Bell size={20} />
        {data.unreadCount > 0 && (
          <span className="bell-badge">{data.unreadCount > 9 ? "9+" : data.unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="bell-menu">
          <div className="bell-menu-head">
            <span>Notifications</span>
          </div>

          {data.items.length === 0 && <div className="bell-empty">No notifications yet.</div>}

          {data.items.map((n) => (
            <div
              key={n.id}
              className={`bell-item ${n.isRead && !freshIds.includes(n.id) ? "" : "unread"}`}
            >
              <p>{n.message}</p>
              <small>{timeAgo(n.createdAtUtc)}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}