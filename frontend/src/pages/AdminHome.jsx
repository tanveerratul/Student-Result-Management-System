import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import "./Home.css";

export default function AdminHome() {
  const { user, logout } = useAuth();
  const [total, setTotal] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/api/students", { params: { pageSize: 1 } })
      .then((res) => setTotal(res.data.total))
      .catch(() => setError("Could not load data from the API."));
  }, []);

  return (
    <div className="home">
      <div className="topbar">
        <h1>Admin dashboard</h1>
        <div>
          <span className="muted">{user.email} </span>
          <button className="btn-dark" onClick={logout}>Log out</button>
        </div>
      </div>

      {error && <p style={{ color: "var(--danger)" }}>{error}</p>}

      <div className="cards">
        <div className="stat">
          <div className="label">Total students</div>
          <div className="value">{total ?? "..."}</div>
        </div>
      </div>

      <p className="muted">
        The real dashboard (map, student table) comes in the next steps.
      </p>
    </div>
  );
}