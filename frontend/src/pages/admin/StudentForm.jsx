import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import api from "../../api/client";
import { errorText } from "../../api/errors";

const DIVISIONS = ["Barishal", "Chattogram", "Dhaka", "Khulna", "Mymensingh", "Rajshahi", "Rangpur", "Sylhet"];

const emptyForm = {
  studentCode: "", fullName: "", email: "", password: "",
  phone: "", address: "", division: "",
};

const newRow = () => ({ key: crypto.randomUUID(), courseId: "", marks: "" });

export default function StudentForm() {
  const { id } = useParams();            // present only when editing
  const editing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [rows, setRows] = useState([]);
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const coursesRes = await api.get("/api/courses");
        setCourses(coursesRes.data);

        if (editing) {
          const [detail, summary] = await Promise.all([
            api.get(`/api/students/${id}`),
            api.get(`/api/students/${id}/summary`),
          ]);
          const s = detail.data;
          setForm({
            studentCode: s.studentCode, fullName: s.fullName, email: s.email,
            password: "", phone: s.phone, address: s.address, division: s.division,
          });
          setRows(summary.data.courses.map((c) => ({
            key: crypto.randomUUID(),
            courseId: String(c.courseId),
            marks: c.marks === null ? "" : String(c.marks),
          })));
        } else {
          setRows([newRow()]);
        }
      } catch (err) {
        setError(errorText(err));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, editing]);

  const setField = (name) => (e) => setForm({ ...form, [name]: e.target.value });
  const setRow = (key, patch) => setRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const removeRow = (key) => setRows(rows.filter((r) => r.key !== key));

  // Marks: digits and one decimal point only, at most 2 decimals, never above 100
  function handleMarks(key, value) {
    if (!/^(\d{1,3}(\.\d{0,2})?)?$/.test(value)) return;
    if (value !== "" && Number(value) > 100) return;
    setRow(key, { marks: value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const filled = rows.filter((r) => r.courseId !== "");
    const ids = filled.map((r) => Number(r.courseId));
    if (new Set(ids).size !== ids.length) {
      setError("The same course is selected more than once.");
      return;
    }

    const payload = { ...form, courseIds: ids };
    if (editing && !payload.password) delete payload.password;

    setSaving(true);
    try {
      let studentId = id;
      if (editing) {
        await api.put(`/api/students/${id}`, payload);
      } else {
        const res = await api.post("/api/students", payload);
        studentId = res.data.id;
      }

      // Marks go to a second endpoint; the server works out grade and grade point
      const results = filled.map((r) => ({
        courseId: Number(r.courseId),
        marks: r.marks === "" ? null : Number(r.marks),
      }));

      if (results.length > 0) {
        try {
          await api.put(`/api/students/${studentId}/results`, { results });
        } catch (err) {
          window.alert(`The student was saved, but the marks were not: ${errorText(err)}`);
          navigate(`/admin/students/${studentId}/edit`);
          return;
        }
      }

      navigate("/admin");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="muted">Loading...</p>;

  const chosen = rows.map((r) => r.courseId);

  return (
    <form className="add-student-container" onSubmit={handleSubmit}>
      <h2 className="page-title">{editing ? "Edit Student" : "Register a New Student"}</h2>

      {error && <div className="alert-error">{error}</div>}

      <div className="form-section">
        <h3>Basic Details</h3>
        <div className="input-grid">
          <div className="input-group">
            <label>Full Name:</label>
            <input value={form.fullName} onChange={setField("fullName")} placeholder="e.g. Tanveer Ratul" required />
          </div>
          <div className="input-group">
            <label>Student ID:</label>
            <input value={form.studentCode} onChange={setField("studentCode")} placeholder="e.g. 05202601" required />
          </div>
          <div className="input-group">
            <label>Email (used to log in):</label>
            <input type="email" value={form.email} onChange={setField("email")} placeholder="student@example.com" required />
          </div>
          <div className="input-group">
            <label>{editing ? "New password (leave empty to keep):" : "Password (at least 8 characters):"}</label>
            <input
              type="password"
              value={form.password}
              onChange={setField("password")}
              minLength={8}
              required={!editing}
              autoComplete="new-password"
            />
          </div>
          <div className="input-group">
            <label>Contact No.</label>
            <input value={form.phone} onChange={setField("phone")} placeholder="+880 1****-*****" />
          </div>
          <div className="input-group">
            <label>Address:</label>
            <input value={form.address} onChange={setField("address")} placeholder="Street, City" />
          </div>
          <div className="input-group">
            <label>Division:</label>
            <select value={form.division} onChange={setField("division")} required>
              <option value="">Select Your Division</option>
              {DIVISIONS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="form-section">
        <h3>Courses and Marks</h3>
        <p className="muted" style={{ marginBottom: 14, fontSize: 14 }}>
          Choose the courses. Marks are optional now and can be added later.
          The grade is calculated automatically.
        </p>

        {rows.map((row) => {
          const course = courses.find((c) => String(c.id) === row.courseId);
          return (
            <div className="course-row multi-input" key={row.key}>
              <div className="input-group" style={{ flex: 3 }}>
                <label>Course</label>
                <select value={row.courseId} onChange={(e) => setRow(row.key, { courseId: e.target.value })}>
                  <option value="">Select a course</option>
                  {courses
                    .filter((c) => String(c.id) === row.courseId || !chosen.includes(String(c.id)))
                    .map((c) => (
                      <option key={c.id} value={c.id}>{c.courseCode} - {c.title}</option>
                    ))}
                </select>
              </div>
              <div className="course-credit">Credit: {course ? course.credit : "-"}</div>
              <div className="input-group">
                <label>Marks (0-100)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={row.marks}
                  onChange={(e) => handleMarks(row.key, e.target.value)}
                  placeholder="e.g. 82"
                />
              </div>
              <button type="button" className="delete-btn" title="Remove this row" onClick={() => removeRow(row.key)}>
                <Trash2 size={18} />
              </button>
            </div>
          );
        })}

        <button type="button" className="add-course-btn" onClick={() => setRows([...rows, newRow()])}>
          <Plus size={16} /> Add Another Course
        </button>
      </div>

      <div className="form-actions">
        <button type="button" className="cancel-btn" onClick={() => navigate("/admin")}>Cancel</button>
        <button type="submit" className="save-btn" disabled={saving}>
          {saving ? "Saving..." : "Save Student"}
        </button>
      </div>
    </form>
  );
}