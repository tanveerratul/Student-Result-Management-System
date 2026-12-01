import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import api from "../../api/client";
import { errorText } from "../../api/errors";

const PAGE_SIZE = 10;

export default function Courses() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/courses");
      setCourses(res.data);
    } catch (err) {
      setError(errorText(err));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleDelete(course) {
    if (!window.confirm(`Delete ${course.courseCode} - ${course.title}?`)) return;
    setError("");
    try {
      await api.delete(`/api/courses/${course.id}`);
      load();
    } catch (err) {
      setError(errorText(err));   // e.g. "This course has enrollments and cannot be deleted."
    }
  }

  // Filter by course code or title
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const all = courses ?? [];
    if (!term) return all;
    return all.filter(
      (c) => c.courseCode.toLowerCase().includes(term) || c.title.toLowerCase().includes(term)
    );
  }, [courses, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const totalCredit = filtered.reduce((sum, c) => sum + c.credit, 0);

  return (
    <>
      <div className="topbar">
        <h2>Course List</h2>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="action-bar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search by course code or title..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <button className="add-btn" onClick={() => navigate("/admin/courses/new")}>
          <Plus size={16} /> Add Course
        </button>
      </div>

      <table className="student-table">
        <thead>
          <tr>
            <th>Course Code</th>
            <th>Course Title</th>
            <th>Course Credit</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {courses && visible.length === 0 && (
            <tr>
              <td colSpan="4" className="empty-cell">
                {courses.length === 0 ? 'No courses yet. Click "Add Course".' : "No courses match your search."}
              </td>
            </tr>
          )}
          {visible.map((c) => (
            <tr key={c.id}>
              <td>{c.courseCode}</td>
              <td>{c.title}</td>
              <td>{c.credit}</td>
              <td className="actions-cell">
                <button className="icon-btn" title="Edit" onClick={() => navigate(`/admin/courses/${c.id}/edit`)}>
                  <Pencil size={18} />
                </button>
                <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(c)}>
                  <Trash2 size={18} />
                </button>
              </td>
            </tr>
          ))}
          {filtered.length > 0 && (
            <tr className="total-row">
              <td colSpan="2"><strong>{filtered.length} courses</strong></td>
              <td><strong>{totalCredit}</strong></td>
              <td></td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="pager">
        <span className="muted">Page {currentPage} of {totalPages}</span>
        <button disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
        <button disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Next</button>
      </div>
    </>
  );
}