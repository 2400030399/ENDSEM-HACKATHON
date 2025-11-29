// src/pages/StudentLogin.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function StudentLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();

  const validate = () => {
    if (!username.trim()) return "Please enter username.";
    if (!password) return "Please enter password.";
    if (password.length < 6) return "Password must be at least 6 characters.";
    return null;
  };

  const handleLogin = () => {
    setError("");
    const v = validate();
    if (v) { setError(v); return; }

    const raw = localStorage.getItem(username);
    if (!raw) {
      setError("Account not found. Please check username or Signup first.");
      return;
    }
    try {
      const user = JSON.parse(raw);
      if (user.role !== "student") {
        setError("This is not a student account. Use student credentials.");
        return;
      }
      if (user.password !== password) {
        setError("Incorrect password. Please try again.");
        return;
      }

      login({ username, role: "student", token: null });
      navigate("/student");
    } catch (err) {
      setError("Login failed due to malformed user data. Try re-creating account.");
    }
  };

  return (
    <div className="page-container">
      <div className="info-card" style={{ maxWidth: 480, margin: "20px auto" }}>
        <h2 className="center">Student Login</h2>

        <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
          <input placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />

          {error && <div style={{ color: "#c0392b", fontSize: 14 }}>{error}</div>}

          <button className="btn btn-green" onClick={handleLogin}>Login</button>
          <div className="small">If you logged in but see no data, ask teacher to upload CSV and ensure your username matches the CSV name.</div>
        </div>
      </div>
    </div>
  );
}
