// src/pages/StudentPage.jsx
import { useEffect, useState } from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

function loadFeedbacks() {
  try {
    const raw = localStorage.getItem("feedbacks");
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

export default function StudentPage() {
  const [student, setStudent] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);

  useEffect(() => {
    const username = localStorage.getItem("loggedInUser") || "";
    const classData = JSON.parse(localStorage.getItem("classData") || "[]");
    const record = classData.find(s => (s.name || "").toLowerCase() === username?.toLowerCase());
    setStudent(record || null);

    const all = loadFeedbacks();
    const list = (record && all[record.name]) ? all[record.name] : [];
    setFeedbacks(list);
  }, []);

  if (!student) {
    return (
      <div className="page-container">
        <div className="info-card">
          <h2>No Data Found</h2>
          <p>Please ask your teacher to upload the marks or ensure your username matches the CSV name.</p>
        </div>
      </div>
    );
  }

  const total = student.math + student.science + student.english;
  const percentage = ((total / 300) * 100).toFixed(2);

  const chartData = {
    labels: ["Math", "Science", "English"],
    datasets: [{ label: `${student.name}'s Marks`, data: [student.math, student.science, student.english], backgroundColor: ["#3498db","#f1c40f","#9b59b6"] }]
  };

  return (
    <div className="page-container">
      <div className="info-card">
        <h2>Welcome, {student.name}</h2>

        <table style={{ marginTop: 12 }}>
          <tbody>
            <tr><td style={{ paddingRight: 16 }}>Math</td><td>{student.math}</td></tr>
            <tr><td style={{ paddingRight: 16 }}>Science</td><td>{student.science}</td></tr>
            <tr><td style={{ paddingRight: 16 }}>English</td><td>{student.english}</td></tr>
            <tr><td style={{ paddingRight: 16 }}><b>Total Marks</b></td><td><b>{total}</b></td></tr>
            <tr><td style={{ paddingRight: 16 }}><b>Percentage</b></td><td><b>{percentage}%</b></td></tr>
          </tbody>
        </table>

        <div style={{ marginTop: 20 }} className="chart-box">
          <Bar data={chartData} />
        </div>

        <div style={{ marginTop: 24 }}>
          <h3>Teacher Feedback</h3>
          {feedbacks.length === 0 ? (
            <div className="small">No feedback yet. Ask your teacher to add feedback.</div>
          ) : (
            <ul style={{ paddingLeft: 0, listStyle: "none", marginTop: 8 }}>
              {feedbacks.map((f, i) => (
                <li key={i} className="feedback-item">
                  <div>{f.text}</div>
                  <div className="feedback-meta">{new Date(f.date).toLocaleString()}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
