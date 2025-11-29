import { useState } from "react";
import Papa from "papaparse";
import { Bar, Pie } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

export default function TeacherPortal() {
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const data = results.data.map((row) => ({
          name: row.name,
          math: Number(row.math),
          science: Number(row.science),
          english: Number(row.english),
        }));

        setStudents(data);

        // save data for Student Portal
        localStorage.setItem("classData", JSON.stringify(data));
      },
    });
  };

  const barData = {
    labels: students.map((s) => s.name),
    datasets: [
      {
        label: "Math",
        data: students.map((s) => s.math),
        backgroundColor: "#3498db",
      },
      {
        label: "Science",
        data: students.map((s) => s.science),
        backgroundColor: "#f1c40f",
      },
      {
        label: "English",
        data: students.map((s) => s.english),
        backgroundColor: "#9b59b6",
      },
    ],
  };

  const pieData = selectedStudent
    ? {
        labels: ["Math", "Science", "English"],
        datasets: [
          {
            label: "Marks",
            data: [
              selectedStudent.math,
              selectedStudent.science,
              selectedStudent.english,
            ],
            backgroundColor: ["#3498db", "#f1c40f", "#9b59b6"],
          },
        ],
      }
    : null;

  return (
    <div className="page-container">
      <div className="info-card">
        <h2>Teacher Portal</h2>
        <p>Upload class CSV to view student marks and analysis.</p>

        {/* File upload */}
        <input type="file" accept=".csv" onChange={handleFileUpload} />

        {/* Show table AFTER upload */}
        {students.length > 0 && (
          <>
            <h3 style={{ marginTop: 30 }}>Student Marks</h3>

            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Math</th>
                  <th>Science</th>
                  <th>English</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {students.map((s, index) => (
                  <tr key={index}>
                    <td>{s.name}</td>
                    <td>{s.math}</td>
                    <td>{s.science}</td>
                    <td>{s.english}</td>
                    <td>
                      <button
                        className="btn btn-blue"
                        onClick={() => setSelectedStudent(s)}
                      >
                        View Pie Chart
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Bar Chart */}
            <div style={{ marginTop: 40 }}>
              <h3>Class-wise Marks Comparison</h3>
              <Bar data={barData} />
            </div>

            {/* Pie Chart for selected student */}
            {selectedStudent && (
              <div style={{ marginTop: 40 }}>
                <h3>{selectedStudent.name}'s Marks Breakdown</h3>
                <Pie data={pieData} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
