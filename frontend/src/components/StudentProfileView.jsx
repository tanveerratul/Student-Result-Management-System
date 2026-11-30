import {
  Bar, BarChart, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Download, User } from "lucide-react";
import { downloadTranscript } from "../utils/transcript";

const COLORS = ["#1e223c", "#206a5d", "#3b82f6", "#f59e0b", "#8b5cf6", "#ef4444", "#14b8a6", "#64748b"];

export default function StudentProfileView({ data }) {
  // Only courses that already have marks go into the charts
  const graded = data.courses.filter((c) => c.marks !== null);
  const totalMarks = graded.reduce((sum, c) => sum + c.marks, 0);
  const barData = graded.map((c) => ({ name: c.courseCode, marks: c.marks }));
  const pieData = graded.map((c) => ({ name: c.courseCode, value: c.marks }));

  return (
    <div>
      <div className="profile-header-card">
        <div className="student-info">
          <div className="avatar-large"><User size={34} /></div>
          <div>
            <h2>{data.fullName}</h2>
            <p>{data.studentCode}</p>
            <p>{data.division} - {data.email}</p>
          </div>
        </div>
        <button className="download-btn" onClick={() => downloadTranscript(data)}>
          <Download size={16} /> Download Transcript (PDF)
        </button>
      </div>

      <div className="highlight-cards">
        <div className="hl-card dark">
          <p>Total Credit Completed:</p>
          <h2>{data.creditsCompleted}</h2>
        </div>
        <div className="hl-card light">
          <p>CGPA</p>
          <h2>{data.gpa.toFixed(2)}</h2>
        </div>
        <div className="hl-card light">
          <p>Results published</p>
          <h2>{data.resultsPublished} / {data.coursesEnrolled}</h2>
        </div>
      </div>

      {graded.length === 0 ? (
        <p className="muted" style={{ marginBottom: 24 }}>
          No results have been published yet, so there are no charts to show.
        </p>
      ) : (
        <div className="charts-container">
          <div className="chart-box">
            <h4>Subject wise performance</h4>
            <p>Marks earned in each course</p>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={barData} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-45} textAnchor="end" height={60} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="marks" fill="#1e223c" radius={[4, 4, 0, 0]} barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-box">
            <h4>Share of total marks</h4>
            <p>How much each course contributes to the total marks</p>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} stroke="none">
                  {pieData.map((entry, i) => (
                    <Cell key={entry.name} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => [`${v} marks (${((v / totalMarks) * 100).toFixed(1)}%)`, "Share"]}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <table className="student-table profile-table">
        <thead>
          <tr>
            <th>Course Code</th>
            <th>Course Title</th>
            <th>Credit</th>
            <th>Marks</th>
            <th>Grade</th>
            <th>Grade Point</th>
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
              <td>{c.gradePoint !== null ? c.gradePoint.toFixed(2) : "-"}</td>
            </tr>
          ))}
          <tr className="total-row">
            <td colSpan="2"><strong>Total Credit / CGPA</strong></td>
            <td><strong>{data.creditsEnrolled}</strong></td>
            <td></td>
            <td></td>
            <td><strong>{data.gpa.toFixed(2)}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}