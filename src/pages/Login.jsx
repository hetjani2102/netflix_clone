import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  BACKEND_BASE,
  getAuthToken,
  setAuthSession,
  loginUser,
  registerUser,
} from "../services/backend";
import { applyServerUserData } from "../services/storage";

function Login() {
  const navigate = useNavigate();

  const [mode, setMode] = useState("login"); // "login" | "register"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (getAuthToken()) {
      navigate("/home");
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const data =
        mode === "register"
          ? await registerUser(email.trim(), password)
          : await loginUser(email.trim(), password);

      setAuthSession(data.token, data.user);
      applyServerUserData({ profiles: data.profiles });
      navigate("/home");
    } catch (err) {
      const isStaticHost = !import.meta.env.DEV && !BACKEND_BASE;
      const status = err?.response?.status;
      if (isStaticHost && (!status || status === 404 || status === 405)) {
        setAuthSession(`demo-local-${Date.now()}`, {
          id: "demo-user",
          email: email.trim().toLowerCase(),
        });
        navigate("/home");
        return;
      }
      const msg =
        err?.response?.data?.error ||
        "Could not connect to the backend server. Make sure `npm run dev` is running.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login_page">
      <div className="login_overlay">
        <div className="login_content">
          <h1>MOVIES HUB</h1>

          <h2>Unlimited Movies, TV Shows &amp; Entertainment</h2>

          <p>Watch Trending Movies &amp; Series Anytime.</p>

          <div className="login_mode_tabs">
            <button
              type="button"
              className={`login_mode_tab ${mode === "login" ? "active" : ""}`}
              onClick={() => {
                setMode("login");
                setError("");
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`login_mode_tab ${mode === "register" ? "active" : ""}`}
              onClick={() => {
                setMode("register");
                setError("");
              }}
            >
              Create Account
            </button>
          </div>

          {error && <div className="login_error_banner">{error}</div>}

          <form className="email_box auth_form_stack" onSubmit={handleSubmit}>
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />

            <input
              type="password"
              placeholder="Password (min 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              required
            />

            <button type="submit" disabled={loading}>
              {loading
                ? "Please wait..."
                : mode === "register"
                ? "Create Account →"
                : "Sign In →"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Login;
