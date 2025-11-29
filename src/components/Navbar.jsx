// src/components/Navbar.jsx
import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header style={{
      background: "linear-gradient(90deg, rgba(59,130,246,0.06), rgba(16,185,129,0.02))",
      padding: "12px 0",
      borderBottom: "1px solid rgba(12,18,30,0.04)"
    }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "0 20px" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <Link to="/" style={{ textDecoration: "none", color: "#0f172a", fontWeight: 700, fontSize: 18 }}>
            Student Performance
          </Link>
        </div>

        <nav style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {!user && (
            <>
              <Link to="/teacher-login" className="btn btn-blue">Teacher Login</Link>
              <Link to="/student-login" className="btn btn-green">Student Login</Link>
              <Link to="/signup" className="btn">Signup</Link>
            </>
          )}

          {user?.role === "teacher" && <Link to="/teacher" className="btn btn-blue">Dashboard</Link>}
          {user?.role === "student" && <Link to="/student" className="btn btn-green">My Report</Link>}

          {user ? (
            <>
              <span style={{ marginLeft: 8, color: "#374151" }}>Hi, <strong>{user.username}</strong></span>
              <button onClick={handleLogout} className="btn btn-red">Logout</button>
            </>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
