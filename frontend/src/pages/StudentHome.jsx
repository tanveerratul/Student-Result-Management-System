import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import "./Home.css";

export default function StudentHome() {
  const { user, logout } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/api/me/summary")
      .then((res) => setData(res.data))
      .catch(() => setError("Could not load your results."));
  }, []);

  return (
    <div className="home">
      <div className="topbar">
        <h1>Welcome{data ? `, ${data.fullName}` : ""}</h1>
        <div>
          <span className="muted">{user.email} </span>
          <button className="btn-dark" onClick={logout}>Log out</button>
        </div>
      </div>

      {error && <p style={{ color: "var(--danger)" }}>{error}</p>}

      {data && (
        <>
          <div className="cards">
            <div className="stat">
              <div className="label">GPA</div>
              <div className="value">{data.gpa.toFixed(2)}</div>
            </div>
            <div className="stat">
              <div className="label">Credits completed</div>
              <div className="value">{data.creditsCompleted}</div>
            </div>
            <div className="stat">
              <div className="label">Courses enrolled</div>
              <div className="value">{data.coursesEnrolled}</div>
            </div>
          </div>

          <table className="table">
            <thead>
              <tr>
                <th>Code</th><th>Course</th><th>Credit</th><th>Marks</th><th>Grade</th>
              </tr>
            </thead>
            <tbody>
              {data.courses.map((c) => (
                <tr key={c.courseId}>
                  <td>{c.courseCode}</td>
                  <td>{c.title}</td>
                  <td>{c.credit}</td>
                  <td>{c.marks ?? "Pending"}</td>
                  <td>{c.grade ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}