import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";

export default function Signup() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");

  const handleSignup = () => {
    if (!username || !password)
      return alert("Please fill all fields");

    // Save user in localStorage
    localStorage.setItem(
      username,
      JSON.stringify({ password, role })
    );

    alert("Signup successful!");
    navigate("/login");
  };

  return (
    <div className="page-container">
      <div className="form-card">
        <h2>Signup</h2>

        <input
          placeholder="Username"
          onChange={(e) => setUsername(e.target.value)}
        />

        <input
          type="password"
          placeholder="Password"
          onChange={(e) => setPassword(e.target.value)}
        />

        <select onChange={(e) => setRole(e.target.value)}>
          <option value="student">Student</option>
          <option value="teacher">Teacher</option>
        </select>

        <button className="btn btn-green" onClick={handleSignup}>
          Signup
        </button>

        <p style={{ marginTop: "12px" }}>
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}
