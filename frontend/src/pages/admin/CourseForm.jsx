import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import api from "../../api/client";
import { errorText } from "../../api/errors";

const newRow = () => ({ key: crypto.randomUUID(), courseCode: "", title: "", credit: "" });
const toPayload = (row) => ({
  courseCode: row.courseCode,
  title: row.title,
  credit: Number(row.credit),
});

export default function CourseForm() {
  const { id } = useParams();            // present only when editing
  const editing = Boolean(id);
  const navigate = useNavigate();

  const [rows, setRows] = useState([newRow()]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing) return;
    api
      .get(`/api/courses/${id}`)
      .then((res) =>
        setRows([{
          key: "edit",
          courseCode: res.data.courseCode,
          title: res.data.title,
          credit: String(res.data.credit),
        }])
      )
      .catch((err) => setError(errorText(err)));
  }, [id, editing]);

  const setRow = (key, patch) => setRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const removeRow = (key) => setRows(rows.length > 1 ? rows.filter((r) => r.key !== key) : rows);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/api/courses/${id}`, toPayload(rows[0]));
        navigate("/admin/courses");
        return;
      }

      // Save the rows one by one; saved rows are removed from the form,
      // so pressing Save again never creates duplicates
      const remaining = [];
      let failure = "";
      for (const row of rows) {
        if (failure) { remaining.push(row); continue; }
        try {
          await api.post("/api/courses", toPayload(row));
        } catch (err) {
          failure = `${row.courseCode || "A course"}: ${errorText(err)}`;
          remaining.push(row);
        }
      }

      if (failure) {
        setRows(remaining);
        setError(`${failure} The courses above it were saved. Fix this one and save again.`);
      } else {
        navigate("/admin/courses");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="add-student-container" onSubmit={handleSubmit}>
      <h2 className="page-title">{editing ? "Edit Course" : "Add a New Course"}</h2>

      {error && <div className="alert-error">{error}</div>}

      <div className="form-section">
        <h3>Course Details</h3>

        {rows.map((row) => (
          <div className="course-row multi-input" key={row.key}>
            <div className="input-group" style={{ flex: 2 }}>
              <label>Course Title</label>
              <input
                value={row.title}
                onChange={(e) => setRow(row.key, { title: e.target.value })}
                placeholder="e.g. Structural Programming Language"
                required
              />
            </div>
            <div className="input-group">
              <label>Course Code</label>
              <input
                value={row.courseCode}
                onChange={(e) => setRow(row.key, { courseCode: e.target.value })}
                placeholder="CSE-1101"
                required
              />
            </div>
            <div className="input-group">
              <label>Course Credit</label>
              <input
                type="number" min="0.5" max="12" step="0.5"
                value={row.credit}
                onChange={(e) => setRow(row.key, { credit: e.target.value })}
                placeholder="3"
                required
              />
            </div>
            {!editing && (
              <button type="button" className="delete-btn" title="Remove this row" onClick={() => removeRow(row.key)}>
                <Trash2 size={18} />
              </button>
            )}
          </div>
        ))}

        {!editing && (
          <button type="button" className="add-course-btn" onClick={() => setRows([...rows, newRow()])}>
            <Plus size={16} /> Add Another Course
          </button>
        )}
      </div>

      <div className="form-actions">
        <button type="button" className="cancel-btn" onClick={() => navigate("/admin/courses")}>Cancel</button>
        <button type="submit" className="save-btn" disabled={saving}>
          {saving ? "Saving..." : "Save Course"}
        </button>
      </div>
    </form>
  );
}