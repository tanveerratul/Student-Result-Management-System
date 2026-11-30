import { useCallback, useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import api from "../api/client";
import { errorText } from "../api/errors";
import { useAuth } from "../context/AuthContext";
import StudentProfileView from "../components/StudentProfileView";
import NotificationBell from "../components/NotificationBell";

export default function StudentHome() {
  const { logout } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api
      .get("/api/me/summary")
      .then((res) => setData(res.data))
      .catch((err) => setError(errorText(err)));
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="student-shell">
      <div className="topbar">
        <h2>Welcome{data ? `, ${data.fullName}` : ""}</h2>
        <div className="topbar-right">
          {/* When a new notification arrives, reload the results too */}
          <NotificationBell onNew={load} />
          <button className="profile-btn" onClick={logout}>
            <LogOut size={16} /> Log out
          </button>
        </div>
      </div>
      {error && <div className="alert-error">{error}</div>}
      {!data && !error && <p className="muted">Loading...</p>}
      {data && <StudentProfileView data={data} />}
    </div>
  );
}