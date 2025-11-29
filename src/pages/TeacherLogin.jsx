// src/pages/TeacherLogin.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function TeacherLogin() {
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
      if (user.role !== "teacher") {
        setError("This is not a teacher account. Use teacher credentials.");
        return;
      }
      if (user.password !== password) {
        setError("Incorrect password. Please try again.");
        return;
      }

      login({ username, role: "teacher", token: null });
      navigate("/teacher");
    } catch (err) {
      setError("Login failed due to malformed user data. Try re-creating account.");
    }
  };

  return (
    <div className="page-container">
      <div className="info-card" style={{ maxWidth: 480, margin: "20px auto" }}>
        <h2 className="center">Teacher Login</h2>

        <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
          <input placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />

          {error && <div style={{ color: "#c0392b", fontSize: 14 }}>{error}</div>}

          <button className="btn btn-blue" onClick={handleLogin}>Login</button>
          <div className="small">Password must be at least 6 characters.</div>
        </div>
      </div>
    </div>
  );
}
