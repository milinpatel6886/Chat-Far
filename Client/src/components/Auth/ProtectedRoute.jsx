import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center" style={{ background: "var(--bg)" }}>
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
            style={{ background: "var(--accent)" }}>
            <svg viewBox="0 0 24 24" fill="var(--bg)" className="w-6 h-6">
              <path d="M12 2C6.48 2 2 6.48 2 12c0 1.85.5 3.58 1.37 5.07L2 22l5.07-1.34C8.5 21.52 10.2 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2z" />
            </svg>
          </div>
          <div className="flex gap-1.5">
            <span className="dot-1 w-2 h-2 rounded-full" style={{ background: "var(--accent)" }} />
            <span className="dot-2 w-2 h-2 rounded-full" style={{ background: "var(--accent)" }} />
            <span className="dot-3 w-2 h-2 rounded-full" style={{ background: "var(--accent)" }} />
          </div>
        </div>
      </div>
    );
  }

  return user ? children : <Navigate to="/login" replace />;
};

export default ProtectedRoute;
