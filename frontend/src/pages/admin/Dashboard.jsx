import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, FileText, LogOut, MapPin, Pencil, Plus, Search, Trash2, TrendingUp, Users } from "lucide-react";
import api from "../../api/client";
import { errorText } from "../../api/errors";
import { useAuth } from "../../context/AuthContext";
import BangladeshMap from "../../components/BangladeshMap";
import DivisionStudents from "../../components/DivisionStudents";

const PAGE_SIZE = 10;

export default function Dashboard() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [divisions, setDivisions] = useState([]);
  const [selectedDivision, setSelectedDivision] = useState(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [list, setList] = useState({ items: [], total: 0 });
  const [error, setError] = useState("");

  const loadStats = useCallback(async () => {
    try {
      const [s, d] = await Promise.all([
        api.get("/api/dashboard/stats"),
        api.get("/api/dashboard/division-stats"),
      ]);
      setStats(s.data);
      setDivisions(d.data);
    } catch (err) {
      setError(errorText(err));
    }
  }, []);

  const loadStudents = useCallback(async () => {
    try {
      const res = await api.get("/api/students", {
        params: { search: query || undefined, page, pageSize: PAGE_SIZE },
      });
      setList(res.data);
    } catch (err) {
      setError(errorText(err));
    }
  }, [query, page]);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { loadStudents(); }, [loadStudents]);

  // Search 300 ms after the admin stops typing, starting from page 1
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  async function handleDelete(student) {
    const ok = window.confirm(
      `Delete ${student.fullName} (${student.studentCode})?\nThis also deletes their login and results.`
    );
    if (!ok) return;
    try {
      await api.delete(`/api/students/${student.id}`);
      if (list.items.length === 1 && page > 1) setPage(page - 1);
      else loadStudents();
      loadStats();
    } catch (err) {
      setError(errorText(err));
    }
  }

  const counts = Object.fromEntries(divisions.map((d) => [d.division, d.studentCount]));
  const totalPages = Math.max(1, Math.ceil(list.total / PAGE_SIZE));

  return (
    <>
      <div className="topbar">
        <h2>Welcome, Admin</h2>
        <button className="profile-btn" onClick={logout}>
          <LogOut size={16} /> Log out
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="stats-container">
        <div className="card">
          <div className="icon"><Users size={26} /></div>
          <div className="info">
            <p>Total Students</p>
            <h3>{stats ? stats.totalStudents : "..."}</h3>
          </div>
        </div>
        <div className="card">
          <div className="icon"><FileText size={26} /></div>
          <div className="info">
            <p>Total Courses</p>
            <h3>{stats ? stats.totalCourses : "..."}</h3>
          </div>
        </div>
        <div className="card">
          <div className="icon"><TrendingUp size={26} /></div>
          <div className="info">
            <p>Avg. CGPA</p>
            <h3>{stats ? stats.averageCgpa.toFixed(2) : "..."}</h3>
          </div>
        </div>
      </div>

      <div style={{ margin: "20px 0 30px", background: "white", padding: 20, borderRadius: 8, border: "1px solid #e2e8f0" }}>
        <h3 className="section-title" style={{ marginBottom: 10, color: "#1e223c" }}>
          <MapPin size={20} /> Students Distribution
        </h3>
        <p style={{ fontSize: 12, color: "#555", marginBottom: 15 }}>
          Hover over a division to see how many students live there, and click it to list them
        </p>

        <BangladeshMap
          counts={counts}
          selected={selectedDivision}
          onSelect={(name) => setSelectedDivision((current) => (current === name ? null : name))}
        />

        {selectedDivision && (
          <DivisionStudents
            key={selectedDivision}
            division={selectedDivision}
            refreshKey={stats?.totalStudents}
            onClose={() => setSelectedDivision(null)}
          />
        )}
      </div>

      <div className="action-bar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search by name, ID or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="add-btn" onClick={() => navigate("/admin/students/new")}>
          <Plus size={16} /> Add Student
        </button>
      </div>

      <table className="student-table">
        <thead>
          <tr>
            <th>Student ID</th>
            <th>Student Name</th>
            <th>Phone No.</th>
            <th>Division</th>
            <th>Courses</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {list.items.length === 0 && (
            <tr><td colSpan="6" className="empty-cell">No students found.</td></tr>
          )}
          {list.items.map((s) => (
            <tr key={s.id}>
              <td>{s.studentCode}</td>
              <td>{s.fullName}</td>
              <td>{s.phone}</td>
              <td>{s.division}</td>
              <td>{s.courseCount}</td>
              <td className="actions-cell">
                <button className="icon-btn" title="View profile" onClick={() => navigate(`/admin/students/${s.id}`)}>
                  <Eye size={18} />
                </button>
                <button className="icon-btn" title="Edit" onClick={() => navigate(`/admin/students/${s.id}/edit`)}>
                  <Pencil size={18} />
                </button>
                <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(s)}>
                  <Trash2 size={18} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="pager">
        <span className="muted">Page {page} of {totalPages} ({list.total} students)</span>
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <button disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </>
  );
}