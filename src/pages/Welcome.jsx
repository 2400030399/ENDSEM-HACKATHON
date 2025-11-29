import { Link } from "react-router-dom";

export default function Welcome() {
  return (
    <div className="page-container">
      <h1>Welcome to Student Performance Portal</h1>
      <p>Please choose your login type:</p>

      {/* Teacher Login Button */}
      <Link className="btn btn-blue" to="/teacher-login">
        Login as Teacher
      </Link>

      <span style={{ margin: 10 }}></span>

      {/* Student Login Button */}
      <Link className="btn btn-green" to="/student-login">
        Login as Student
      </Link>

      <div style={{ marginTop: 20 }}>
        <Link to="/signup">Create a New Account</Link>
      </div>
    </div>
  );
}
