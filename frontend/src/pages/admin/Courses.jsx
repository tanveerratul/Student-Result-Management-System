import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil, Plus, Trash2 } from "lucide-react";
import api from "../../api/client";
import { errorText } from "../../api/errors";

export default function Courses() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState(null);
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

  const totalCredit = (courses ?? []).reduce((sum, c) => sum + c.credit, 0);

  return (
    <>
      <div className="topbar">
        <h2>Course List</h2>
        <button className="add-btn" onClick={() => navigate("/admin/courses/new")}>
          <Plus size={16} /> Add Course
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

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
          {courses && courses.length === 0 && (
            <tr><td colSpan="4" className="empty-cell">No courses yet. Click "Add Course".</td></tr>
          )}
          {(courses ?? []).map((c) => (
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
          {courses && courses.length > 0 && (
            <tr className="total-row">
              <td colSpan="2"><strong>{courses.length} courses</strong></td>
              <td><strong>{totalCredit}</strong></td>
              <td></td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}