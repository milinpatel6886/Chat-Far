import React, { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../src/utils/api";
import { useAuth } from "../../src/context/AuthContext";

const MasterPassword = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const userId = location.state?.userId;
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [useText, setUseText] = useState(false);
  const [textVal, setTextVal] = useState("");
  const refs = useRef([]);

  useEffect(() => {
    if (!userId) navigate("/login");
    refs.current[0]?.focus();
  }, [userId, navigate]);

  // const handleDigit = (i, val) => {
  //   if (!/^\d?$/.test(val)) return;
  //   const next = [...digits];
  //   next[i] = val;
  //   setDigits(next);
  //   if (val && i < 5) refs.current[i + 1]?.focus();
  //   if (next.every((d) => d !== "")) submitDigits(next.join(""));
  // };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
  };

  // const submitDigits = async (password) => {
  //   setLoading(true);
  //   try {
  //     const res = await api.post("/auth/verify-master", { userId, masterPassword: password });
  //     login(res.data.user, res.data.token);
  //     toast.success("Welcome to ChatFar!");
  //     navigate("/");
  //   } catch (err) {
  //     toast.error(err.response?.data?.message || "Invalid master password");
  //     setDigits(["", "", "", "", "", ""]);
  //     refs.current[0]?.focus();
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const submitText = async (e) => {
    e.preventDefault();
    if (!textVal) return toast.error("Enter master password");
    setLoading(true);
    try {
      const res = await api.post("/auth/verify-master", { userId, masterPassword: textVal });
      login(res.data.user, res.data.token);
      toast.success("Welcome to ChatFar!");
      navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.message || "Invalid master password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center px-4"
      style={{ background: "var(--bg)" }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4"
            style={{ background: "rgba(0,200,154,0.12)", border: "1px solid rgba(0,200,154,0.3)" }}>
            <svg viewBox="0 0 24 24" fill="var(--accent)" className="w-7 h-7">
              <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold" style={{ color: "var(--text)" }}>Security check</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text3)" }}>Enter master password to continue</p>
        </div>

        <div className="auth-card p-8">
          {/* {!useText ? (
            <>
              <p className="text-xs text-center mb-5" style={{ color: "var(--text3)" }}>
                Enter the 6-digit master code
              </p>
              <div className="flex gap-2 justify-center mb-6">
                {digits.map((d, i) => (
                  <input key={i} ref={(el) => (refs.current[i] = el)}
                    value={d} onChange={(e) => handleDigit(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(i, e)}
                    type="text" inputMode="numeric" maxLength={1}
                    className="w-11 h-12 text-center text-xl font-semibold rounded-xl transition-all"
                    style={{
                      background: d ? "rgba(0,200,154,0.12)" : "var(--bg4)",
                      border: d ? "1px solid var(--accent)" : "1px solid var(--border)",
                      color: d ? "var(--accent)" : "var(--text)",
                      outline: "none",
                    }} />
                ))}
              </div>
              {loading && (
                <p className="text-center text-sm" style={{ color: "var(--accent)" }}>Verifying…</p>
              )}
              <button onClick={() => setUseText(true)}
                className="w-full text-sm text-center py-2 rounded-xl transition-all"
                style={{ color: "var(--text3)" }}>
                Use text password instead
              </button>
            </>
          ) : ( */}
            <form onSubmit={submitText} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text2)" }}>
                  Master password
                </label>
                <input value={textVal} onChange={(e) => setTextVal(e.target.value)}
                  type="password" placeholder="Enter master password"
                  className="glass-input w-full px-4 py-2.5 rounded-xl text-sm" />
              </div>
              <button type="submit" disabled={loading}
                className="w-full py-2.5 rounded-xl text-sm font-semibold"
                style={{ background: "var(--accent)", color: "#000", opacity: loading ? 0.7 : 1 }}>
                {loading ? "Verifying…" : "Verify →"}
              </button>
              {/* <button type="button" onClick={() => setUseText(false)}
                className="w-full text-sm py-2 rounded-xl"
                style={{ color: "var(--text3)" }}>
                Use pin code instead
              </button> */}
            </form>
          {/* )} */}
        </div>

        <p className="text-center text-xs mt-5" style={{ color: "var(--text3)" }}>
          This is a shared security code for all ChatFar users.
        </p>
      </div>
    </div>
  );
};

export default MasterPassword;
