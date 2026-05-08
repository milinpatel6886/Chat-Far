import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../src/utils/api";

const Login = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [loading, setLoading] = useState(false);

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.password)
      return toast.error("Please fill all fields");
    setLoading(true);
    try {
      const res = await api.post("/auth/login", form);
      if (res.data.stepOneVerified) {
        navigate("/master-password", { state: { userId: res.data.userId } });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center px-4"
      style={{ background: "var(--bg)" }}>
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4"
            style={{ background: "var(--accent)" }}>
            <svg viewBox="0 0 24 24" fill="var(--bg)" className="w-7 h-7">
              <path d="M12 2C6.48 2 2 6.48 2 12c0 1.85.5 3.58 1.37 5.07L2 22l5.07-1.34C8.5 21.52 10.2 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2z" />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold" style={{ color: "var(--text)" }}>Welcome back</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text3)" }}>Sign in to ChatFar</p>
        </div>

        <div className="auth-card p-8">
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text2)" }}>
                Username
              </label>
              <input
                name="username" value={form.username} onChange={handle}
                type="text" placeholder="Enter your username" autoComplete="username"
                className="glass-input w-full px-4 py-2.5 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text2)" }}>
                Password
              </label>
              <input
                name="password" value={form.password} onChange={handle}
                type="password" placeholder="Enter your password" autoComplete="current-password"
                className="glass-input w-full px-4 py-2.5 rounded-xl text-sm"
              />
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all mt-2"
              style={{ background: loading ? "var(--bg4)" : "var(--accent)", color: "#000",
                       opacity: loading ? 0.7 : 1 }}>
              {loading ? "Signing in…" : "Continue →"}
            </button>
          </form>
        </div>

        <p className="text-center text-sm mt-5" style={{ color: "var(--text3)" }}>
          Don't have an account?{" "}
          <Link to="/signup" style={{ color: "var(--accent)" }} className="font-medium">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
