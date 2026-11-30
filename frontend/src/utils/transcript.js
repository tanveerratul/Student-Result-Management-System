import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export function downloadTranscript(data) {
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.text("Academic Transcript", 14, 20);

  doc.setFontSize(11);
  doc.text(`Name: ${data.fullName}`, 14, 32);
  doc.text(`Student ID: ${data.studentCode}`, 14, 39);
  doc.text(`Division: ${data.division}`, 14, 46);
  doc.text(`Email: ${data.email}`, 14, 53);

  autoTable(doc, {
    startY: 62,
    head: [["Code", "Course Title", "Credit", "Marks", "Grade", "Grade Point"]],
    body: data.courses.map((c) => [
      c.courseCode,
      c.title,
      c.credit,
      c.marks ?? "Pending",
      c.grade ?? "-",
      c.gradePoint !== null ? c.gradePoint.toFixed(2) : "-",
    ]),
    foot: [["", "Total", data.creditsEnrolled, "", "CGPA", data.gpa.toFixed(2)]],
    headStyles: { fillColor: [30, 34, 60] },
    footStyles: { fillColor: [229, 231, 235], textColor: 20 },
  });

  const y = (doc.lastAutoTable?.finalY ?? 120) + 12;
  doc.text(`Credits completed: ${data.creditsCompleted}`, 14, y);
  doc.text(`Generated on ${new Date().toLocaleDateString()}`, 14, y + 7);

  doc.save(`transcript-${data.studentCode}.pdf`);
}