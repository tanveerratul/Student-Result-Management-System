import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, X } from "lucide-react";
import api from "../api/client";
import { errorText } from "../api/errors";

const LIMIT = 8;

export default function DivisionStudents({ division, refreshKey, onClose }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api
      .get("/api/students", { params: { division, page: 1, pageSize: LIMIT } })
      .then((res) => {
        if (!cancelled) {
          setData(res.data);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) setError(errorText(err));
      });
    return () => {
      cancelled = true;
    };
  }, [division, refreshKey]);

  return (
    <div className="division-panel">
      <div className="division-panel-head">
        <h4>Students in {division} Division{data ? ` (${data.total})` : ""}</h4>
        <button className="icon-btn" title="Close" onClick={onClose}>
          <X size={18} />
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {!data && !error && <p className="muted">Loading...</p>}

      {data && data.items.length === 0 && (
        <p className="muted">No students are registered in this division yet.</p>
      )}

      {data && data.items.length > 0 && (
        <>
          <table className="student-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Name</th>
                <th>Phone No.</th>
                <th>Courses</th>
                <th>View</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((s) => (
                <tr key={s.id}>
                  <td>{s.studentCode}</td>
                  <td>{s.fullName}</td>
                  <td>{s.phone}</td>
                  <td>{s.courseCount}</td>
                  <td className="actions-cell">
                    <button
                      className="icon-btn"
                      title="View profile"
                      onClick={() => navigate(`/admin/students/${s.id}`)}
                    >
                      <Eye size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {data.total > data.items.length && (
            <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>
              Showing {data.items.length} of {data.total}. Use the search box below to find the others.
            </p>
          )}
        </>
      )}
    </div>
  );
}