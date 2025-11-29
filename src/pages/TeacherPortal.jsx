// src/pages/TeacherPortal.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import Papa from "papaparse";
import { Bar, Doughnut } from "react-chartjs-2";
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

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const PASS_MARK_PERCENT = 35;

// feedback helpers
function loadFeedbacks() {
  try {
    const raw = localStorage.getItem("feedbacks");
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
function saveFeedbacks(obj) {
  try {
    localStorage.setItem("feedbacks", JSON.stringify(obj));
  } catch {}
}

// password generator
function generatePassword(len = 8) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let out = "";
  for (let i = 0; i < len; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}

export default function TeacherPortal() {
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [search, setSearch] = useState("");
  const [minPercent, setMinPercent] = useState(0);
  const [subjectForAvg, setSubjectForAvg] = useState("total");
  const [message, setMessage] = useState(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbacks, setFeedbacks] = useState(() => loadFeedbacks());
  const [createdAccounts, setCreatedAccounts] = useState([]); // new accounts created this upload
  const [skippedAccounts, setSkippedAccounts] = useState([]); // existing accounts skipped
  const fileRef = useRef();

  useEffect(() => {
    const raw = localStorage.getItem("classData");
    if (raw) {
      try {
        setStudents(JSON.parse(raw));
      } catch {}
    }
  }, []);

  useEffect(() => {
    setFeedbacks(loadFeedbacks());
  }, []);

  const handleFileUpload = (e) => {
    setMessage(null);
    setCreatedAccounts([]);
    setSkippedAccounts([]);
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedStudent(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => (h ? h.trim().toLowerCase() : h),
      complete: (results) => {
        try {
          if (results.errors && results.errors.length > 0) {
            console.error("Papa parse errors:", results.errors);
            setMessage({ type: "error", text: "CSV parse error — check console." });
            return;
          }
          const rows = results.data;
          if (!rows || rows.length === 0) {
            setMessage({ type: "error", text: "CSV appears empty or invalid." });
            return;
          }
          const required = ["name", "math", "science", "english"];
          const headers = Object.keys(rows[0]).map((k) => (k || "").toLowerCase());
          const missing = required.filter((r) => !headers.includes(r));
          if (missing.length > 0) {
            setMessage({ type: "error", text: `Missing columns: ${missing.join(", ")}` });
            return;
          }

          const data = rows
            .map((row) => {
              const name = (row.name ?? "").toString().trim();
              const math = Number(row.math ?? 0) || 0;
              const science = Number(row.science ?? 0) || 0;
              const english = Number(row.english ?? 0) || 0;
              const total = math + science + english;
              const percent = Number(((total / 300) * 100).toFixed(2));
              return { name, math, science, english, total, percent };
            })
            .filter((r) => r.name);

          if (data.length === 0) {
            setMessage({ type: "error", text: "No valid students found." });
            return;
          }

          // Persist class data
          setStudents(data);
          localStorage.setItem("classData", JSON.stringify(data));
          setMessage({ type: "success", text: `Uploaded ${data.length} students.` });

          // === Automatic account creation for students (only if account not exists) ===
          const created = [];
          const skipped = [];
          data.forEach((s) => {
            const username = s.name;
            // check if account exists in localStorage
            if (localStorage.getItem(username)) {
              skipped.push(username);
            } else {
              const pwd = generatePassword(8);
              const userObj = { username, password: pwd, role: "student" };
              try {
                localStorage.setItem(username, JSON.stringify(userObj));
                created.push({ username, password: pwd });
              } catch (err) {
                console.error("Failed to create account for:", username, err);
              }
            }
          });

          setCreatedAccounts(created);
          setSkippedAccounts(skipped);

          if (fileRef.current) fileRef.current.value = "";
        } catch (err) {
          console.error(err);
          setMessage({ type: "error", text: "Unexpected error while processing CSV." });
        }
      },
      error: (err) => {
        console.error("Papa error:", err);
        setMessage({ type: "error", text: "Failed to read CSV." });
      },
    });
  };

  // Clear everything (class data) — does not remove user accounts by default
  const clearData = () => {
    setStudents([]);
    setSelectedStudent(null);
    localStorage.removeItem("classData");
    setMessage({ type: "info", text: "Class data cleared." });
    setCreatedAccounts([]);
    setSkippedAccounts([]);
  };

  const filteredStudents = useMemo(
    () =>
      students.filter((s) => {
        if (search && !s.name.toLowerCase().includes(search.toLowerCase())) return false;
        if (minPercent && s.percent < Number(minPercent)) return false;
        return true;
      }),
    [students, search, minPercent]
  );

  // KPI calculations
  const kpis = useMemo(() => {
    if (filteredStudents.length === 0) return { classAvgOverall: 0, topPerformer: null, passRate: 0, count: 0 };
    const count = filteredStudents.length;
    const avgPercent = filteredStudents.reduce((acc, s) => acc + s.percent, 0) / count;
    const top = filteredStudents.slice().sort((a, b) => b.total - a.total)[0];
    const passCount = filteredStudents.filter((s) => s.percent >= PASS_MARK_PERCENT).length;
    const passRate = (passCount / count) * 100;
    return { classAvgOverall: Number(avgPercent.toFixed(2)), topPerformer: top, passRate: Number(passRate.toFixed(1)), count };
  }, [filteredStudents]);

  const classBarData = useMemo(() => {
    return {
      labels: filteredStudents.map((s) => s.name),
      datasets: [
        { label: "Math", data: filteredStudents.map((s) => s.math), backgroundColor: "#3498db" },
        { label: "Science", data: filteredStudents.map((s) => s.science), backgroundColor: "#f1c40f" },
        { label: "English", data: filteredStudents.map((s) => s.english), backgroundColor: "#9b59b6" },
      ],
    };
  }, [filteredStudents]);

  const distributionData = useMemo(() => {
    const counts = [0, 0, 0, 0, 0, 0];
    filteredStudents.forEach((s) => {
      const p = s.percent;
      if (p < 50) counts[0] += 1;
      else if (p < 60) counts[1] += 1;
      else if (p < 70) counts[2] += 1;
      else if (p < 80) counts[3] += 1;
      else if (p < 90) counts[4] += 1;
      else counts[5] += 1;
    });
    return { labels: ["<50", "50-59", "60-69", "70-79", "80-89", "90-100"], datasets: [{ label: "Students", data: counts, backgroundColor: "#7fb069" }] };
  }, [filteredStudents]);

  const studentDoughnut = useMemo(() => {
    if (!selectedStudent) return null;
    return {
      labels: ["Math", "Science", "English"],
      datasets: [{ data: [selectedStudent.math, selectedStudent.science, selectedStudent.english], backgroundColor: ["#3498db", "#f1c40f", "#9b59b6"] }],
    };
  }, [selectedStudent]);

  const subjectAverage = useMemo(() => {
    if (filteredStudents.length === 0) return 0;
    if (subjectForAvg === "math") return Number((filteredStudents.reduce((a, s) => a + s.math, 0) / filteredStudents.length).toFixed(2));
    if (subjectForAvg === "science") return Number((filteredStudents.reduce((a, s) => a + s.science, 0) / filteredStudents.length).toFixed(2));
    if (subjectForAvg === "english") return Number((filteredStudents.reduce((a, s) => a + s.english, 0) / filteredStudents.length).toFixed(2));
    return Number((filteredStudents.reduce((a, s) => a + s.total, 0) / filteredStudents.length).toFixed(2));
  }, [filteredStudents, subjectForAvg]);

  const exportCSV = () => {
    if (filteredStudents.length === 0) {
      setMessage({ type: "error", text: "No data to export." });
      return;
    }
    const csv = Papa.unparse(
      filteredStudents.map((s) => ({ name: s.name, math: s.math, science: s.science, english: s.english, total: s.total, percent: s.percent }))
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "filtered_students.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  // export created credentials as CSV
  const exportCredentialsCSV = () => {
    if (!createdAccounts || createdAccounts.length === 0) {
      setMessage({ type: "error", text: "No newly created accounts to export." });
      return;
    }
    const csv = Papa.unparse(createdAccounts);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "student_credentials.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- FEEDBACK CRUD (unchanged) ---
  const handleSaveFeedback = () => {
    if (!selectedStudent) {
      setMessage({ type: "error", text: "Select a student to add feedback." });
      return;
    }
    if (!feedbackText || feedbackText.trim().length === 0) {
      setMessage({ type: "error", text: "Feedback cannot be empty." });
      return;
    }
    const key = selectedStudent.name;
    const all = loadFeedbacks();
    const arr = all[key] ?? [];
    const entry = { text: feedbackText.trim(), date: new Date().toISOString() };
    arr.unshift(entry);
    all[key] = arr;
    saveFeedbacks(all);
    setFeedbacks(all);
    setFeedbackText("");
    setMessage({ type: "success", text: "Feedback saved." });
  };

  const handleDeleteFeedback = (studentName, index) => {
    const all = loadFeedbacks();
    const arr = all[studentName] ?? [];
    if (!arr || index < 0 || index >= arr.length) return;
    arr.splice(index, 1);
    all[studentName] = arr;
    saveFeedbacks(all);
    setFeedbacks(all);
    setMessage({ type: "info", text: "Feedback removed." });
  };

  const handleEditFeedback = (studentName, index, newText) => {
    if (!newText || !newText.trim()) {
      setMessage({ type: "error", text: "Edited feedback cannot be empty." });
      return;
    }
    const all = loadFeedbacks();
    const arr = all[studentName] ?? [];
    if (!arr || index < 0 || index >= arr.length) return;
    arr[index].text = newText.trim();
    arr[index].date = new Date().toISOString();
    all[studentName] = arr;
    saveFeedbacks(all);
    setFeedbacks(all);
    setMessage({ type: "success", text: "Feedback updated." });
  };

  const currentStudentFeedbacks = selectedStudent ? feedbacks[selectedStudent.name] ?? [] : [];

  return (
    <div className="page-container">
      <div className="info-card">
        <h2 className="center">Teacher Dashboard</h2>
        <p className="center small">Upload class CSV to view marks and — automatically create student accounts if they don't exist.</p>

        <div className="controls">
          <input ref={fileRef} type="file" accept=".csv" onChange={handleFileUpload} />
          <button className="btn" onClick={clearData} disabled={students.length === 0}>Clear Data</button>
          <button className="btn btn-green" onClick={exportCSV} disabled={students.length === 0}>Export Filtered CSV</button>
        </div>

        {message && <div style={{ marginTop: 12, color: message.type === "error" ? "#c0392b" : "#1e8449" }}>{message.text}</div>}

        {/* show created accounts + skipped list */}
        {createdAccounts.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <h4>New Student Accounts Created ({createdAccounts.length})</h4>
            <div style={{ overflowX: "auto", marginTop: 8 }}>
              <table style={{ borderCollapse: "collapse", width: "100%" }}>
                <thead>
                  <tr style={{ textAlign: "left" }}>
                    <th style={{ padding: 8 }}>Username</th>
                    <th style={{ padding: 8 }}>Password</th>
                  </tr>
                </thead>
                <tbody>
                  {createdAccounts.map((c, i) => (
                    <tr key={i}>
                      <td style={{ padding: 8 }}>{c.username}</td>
                      <td style={{ padding: 8, fontFamily: "monospace" }}>{c.password}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button className="btn" onClick={() => { navigator.clipboard?.writeText(createdAccounts.map(a => `${a.username},${a.password}`).join("\n")); setMessage({ type: "success", text: "Credentials copied to clipboard." }); }}>Copy to Clipboard</button>
              <button className="btn btn-green" onClick={exportCredentialsCSV}>Download CSV</button>
            </div>

            <div style={{ marginTop: 8, color: "#b45309" }}>
              Note: passwords are stored in plaintext in localStorage for this demo. For real apps use a backend and hashed passwords.
            </div>
          </div>
        )}

        {skippedAccounts.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <h4>Existing Accounts Skipped ({skippedAccounts.length})</h4>
            <div className="small">{skippedAccounts.join(", ")}</div>
          </div>
        )}

        <div className="kpi-row" style={{ marginTop: 18 }}>
          <div className="kpi-card"><div className="kpi-title">Class Avg (%)</div><div className="kpi-value">{kpis.classAvgOverall}%</div><div className="kpi-sub">based on filtered students</div></div>
          <div className="kpi-card"><div className="kpi-title">Top Performer</div><div className="kpi-value">{kpis.topPerformer ? `${kpis.topPerformer.name} (${kpis.topPerformer.total})` : "-"}</div><div className="kpi-sub">highest total marks</div></div>
          <div className="kpi-card"><div className="kpi-title">Pass Rate</div><div className="kpi-value">{kpis.passRate}%</div><div className="kpi-sub">passing ≥ {PASS_MARK_PERCENT}%</div></div>
          <div className="kpi-card"><div className="kpi-title">Students</div><div className="kpi-value">{kpis.count}</div><div className="kpi-sub">filtered</div></div>
          <div className="kpi-card"><div className="kpi-title">Subject Avg</div><div className="kpi-value">{subjectAverage}</div><div className="kpi-sub"><select value={subjectForAvg} onChange={(e) => setSubjectForAvg(e.target.value)}><option value="total">Total</option><option value="math">Math</option><option value="science">Science</option><option value="english">English</option></select></div></div>
        </div>

        <div className="controls" style={{ marginTop: 14 }}>
          <input placeholder="Search name..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <label style={{ display: "flex", alignItems: "center", gap: 8 }}><span className="small">Min %:</span><input type="number" min="0" max="100" value={minPercent} onChange={(e) => setMinPercent(e.target.value)} style={{ width: 90 }} /></label>
          <button className="btn" onClick={() => { setSearch(""); setMinPercent(0); }}>Reset Filters</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 420px", gap: 20, marginTop: 18 }}>
          <div>
            <h3>Students</h3>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Name</th><th>Math</th><th>Science</th><th>English</th><th>Total</th><th>%</th></tr></thead>
                <tbody>
                  {filteredStudents.map((s, idx) => (
                    <tr key={idx} style={{ cursor: "pointer", background: selectedStudent?.name === s.name ? "rgba(59,130,246,0.04)" : "transparent" }} onClick={() => setSelectedStudent(s)}>
                      <td>{s.name}</td><td>{s.math}</td><td>{s.science}</td><td>{s.english}</td><td>{s.total}</td><td>{s.percent}%</td>
                    </tr>
                  ))}
                  {filteredStudents.length === 0 && <tr className="empty-row"><td colSpan={6}>No students found</td></tr>}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: 20 }}>
              <h4>Percentage Distribution</h4>
              <div className="chart-box"><Bar data={distributionData} /></div>
            </div>
          </div>

          <div>
            <h4>Class Comparison</h4>
            <div className="chart-box" style={{ height: 260 }}><Bar data={classBarData} options={{ maintainAspectRatio: false }} /></div>

            <div style={{ marginTop: 18 }}>
              <h4>Selected Student Breakdown</h4>
              {selectedStudent ? (
                <>
                  <div style={{ marginBottom: 8 }}>{selectedStudent.name} — Total: {selectedStudent.total} ({selectedStudent.percent}%)</div>
                  <div style={{ width: 300, height: 260 }}><Doughnut data={studentDoughnut} /></div>

                  {/* Feedback UI */}
                  <div style={{ marginTop: 12 }}>
                    <label style={{ fontWeight: 600 }}>Write feedback for {selectedStudent.name}:</label>
                    <textarea rows={4} placeholder="Write constructive feedback here..." value={feedbackText} onChange={(e) => setFeedbackText(e.target.value)} style={{ width: "100%", padding: 10, borderRadius: 8, marginTop: 8 }} />
                    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                      <button className="btn btn-green" onClick={handleSaveFeedback}>Save Feedback</button>
                      <button className="btn" onClick={() => setFeedbackText("")}>Clear</button>
                    </div>

                    <div style={{ marginTop: 12 }}>
                      <strong>Feedback history for {selectedStudent.name}</strong>
                      {currentStudentFeedbacks.length === 0 ? (
                        <div className="small" style={{ marginTop: 8 }}>No feedback yet.</div>
                      ) : (
                        <ul style={{ listStyle: "none", padding: 0, marginTop: 8 }}>
                          {currentStudentFeedbacks.map((f, i) => (
                            <li key={i} style={{ marginBottom: 10, padding: 10, borderRadius: 8, background: "#fbfbff", border: "1px solid #eef2f8" }}>
                              <EditableFeedback initialText={f.text} onSave={(newText) => handleEditFeedback(selectedStudent.name, i, newText)} />
                              <div style={{ marginTop: 8, display: "flex", gap: 8, alignItems: "center" }}>
                                <small className="feedback-meta">{new Date(f.date).toLocaleString()}</small>
                                <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                                  <button className="btn" onClick={() => handleDeleteFeedback(selectedStudent.name, i)}>Delete</button>
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="small">Click any student row to view their breakdown and add feedback.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// small inline editable component
function EditableFeedback({ initialText, onSave }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(initialText);
  return (
    <div>
      {!editing ? <div style={{ whiteSpace: "pre-wrap" }}>{initialText}</div> : <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} style={{ width: "100%", padding: 8, borderRadius: 6 }} />}
      <div style={{ marginTop: 8 }}>
        {!editing ? <button className="btn" onClick={() => setEditing(true)}>Edit</button> : (
          <>
            <button className="btn btn-blue" onClick={() => { onSave(text); setEditing(false); }}>Save</button>
            <button className="btn" onClick={() => { setText(initialText); setEditing(false); }}>Cancel</button>
          </>
        )}
      </div>
    </div>
  );
}
