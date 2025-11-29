import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children, role }) {
  const { user } = useAuth();

  // Not logged in → send to home
  if (!user) {
    return <Navigate to="/" replace />;
  }

  // Logged in but wrong role → send to home
  if (role && user.role !== role) {
    return <Navigate to="/" replace />;
  }

  // Allowed
  return children;
}
