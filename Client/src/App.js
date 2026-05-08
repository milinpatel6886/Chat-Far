import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import { ChatProvider } from "./context/ChatContext";
import { CallProvider } from "./context/CallContext";
import ProtectedRoute from "./components/Auth/ProtectedRoute";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import MasterPassword from "./pages/MasterPassword";
import Dashboard from "./pages/Dashboard";

const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CallProvider>
          <SocketProvider>
            <ChatProvider>
              <Toaster
                position="bottom-center"
                toastOptions={{
                  style: {
                    background: "#1e2736",
                    color: "#e8edf3",
                    border: "1px solid rgba(255,255,255,0.10)",
                    borderRadius: "12px",
                    fontSize: "13px",
                    fontFamily: "'DM Sans', sans-serif",
                  },
                  success: { iconTheme: { primary: "#00c89a", secondary: "#000" } },
                  error: { iconTheme: { primary: "#ff5c5c", secondary: "#fff" } },
                }}
              />
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/master-password" element={<MasterPassword />} />
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </ChatProvider>
          </SocketProvider>
        </CallProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
