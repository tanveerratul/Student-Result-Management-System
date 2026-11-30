import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import api from "../../api/client";
import { errorText } from "../../api/errors";
import StudentProfileView from "../../components/StudentProfileView";

export default function AdminStudentProfile() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/api/students/${id}/summary`)
      .then((res) => setData(res.data))
      .catch((err) => setError(errorText(err)));
  }, [id]);

  return (
    <div className="profile-container">
      <div className="profile-top-bar">
        <Link className="back-btn" to="/admin">
          <ArrowLeft size={16} /> Back to Student List
        </Link>
      </div>
      {error && <div className="alert-error">{error}</div>}
      {!data && !error && <p className="muted">Loading...</p>}
      {data && <StudentProfileView data={data} />}
    </div>
  );
}