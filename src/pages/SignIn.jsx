
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../supabase/supabase";

export default function SignIn() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignin = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      // Sign in with Supabase
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (error) {
        throw error;
      }

      const user = data?.user;

      if (!user) {
        throw new Error(
          "Unable to retrieve your account."
        );
      }

      // Get role from Supabase user metadata
      const role = user.user_metadata?.role;

      console.log("Logged in user:", user);
      console.log("User role:", role);

      // =========================
      // ADMIN
      // =========================
      if (role === "admin") {
        navigate("/admin", {
          replace: true,
        });

        return;
      }

      // =========================
      // NORMAL USER
      // =========================
      navigate("/dashboard", {
        replace: true,
      });

    } catch (err) {
      console.error("Login error:", err);

      setError(
        err?.message ||
          "Invalid email or password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signin-page">

      <div className="signin-container">

        {/* Header */}
        <h1>Welcome Back</h1>

        <p className="auth-subtitle">
          Sign in to your account to continue.
        </p>

        {/* Error */}
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSignin}>

          {/* Email */}
          <div className="form-group">
            <label htmlFor="signin-email">
              Email Address
            </label>

            <input
              id="signin-email"
              className="form-input"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              autoComplete="email"
              required
            />
          </div>

          {/* Password */}
          <div className="form-group">
            <label htmlFor="signin-password">
              Password
            </label>

            <input
              id="signin-password"
              className="form-input"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              autoComplete="current-password"
              required
            />
          </div>

          {/* Forgot Password */}
          <Link
            to="/forgot-password"
            className="forgot-password"
          >
            Forgot password?
          </Link>

          {/* Sign In */}
          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
          >
            {loading
              ? "Signing In..."
              : "Sign In"}
          </button>

        </form>

        {/* Divider */}
        <div className="auth-divider">
          <span>New here?</span>
        </div>

        {/* Create Account */}
        <Link
          to="/signup"
          className="btn-secondary"
        >
          Create Account
        </Link>

        {/* Footer */}
        <p className="auth-footer">
          Don't have an account?{" "}

          <Link to="/signup">
            Sign up
          </Link>
        </p>

      </div>

    </div>
  );
}
