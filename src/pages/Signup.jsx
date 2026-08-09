
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../supabase/supabase";

export default function Signup() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "user",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setMessage("");
    setLoading(true);

    try {
      const fullName = formData.fullName.trim();
      const email = formData.email.trim();

      if (!fullName) {
        throw new Error("Please enter your full name.");
      }

      if (!email) {
        throw new Error("Please enter your email.");
      }

      if (formData.password.length < 6) {
        throw new Error(
          "Password must be at least 6 characters."
        );
      }

      const { data, error } =
        await supabase.auth.signUp({
          email,
          password: formData.password,

          options: {
            data: {
              full_name: fullName,
              role: formData.role,
            },
          },
        });

      if (error) {
        if (error.status === 429) {
          throw new Error(
            "Too many signup attempts. Please wait a few minutes and try again."
          );
        }

        throw error;
      }

      console.log("Signup:", data);
      console.log("Selected role:", formData.role);

      if (!data.session) {
        setMessage(
          "Account created successfully. Please check your email to confirm your account."
        );

        return;
      }

      if (formData.role === "admin") {
        navigate("/admin", {
          replace: true,
        });

        return;
      }

      navigate("/dashboard", {
        replace: true,
      });

    } catch (err) {
      console.error("Signup error:", err);

      setError(
        err?.message ||
          "Unable to create account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">

      <div className="signup-container">

        <h1>Create Account</h1>

        <p className="auth-subtitle">
          Create your account to get started.
        </p>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {message && (
          <div className="success-message">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit}>

          {/* Full Name */}
          <div className="form-group">
            <label htmlFor="fullName">
              Full Name
            </label>

            <input
              id="fullName"
              className="form-input"
              type="text"
              name="fullName"
              placeholder="Enter your full name"
              value={formData.fullName}
              onChange={handleChange}
              autoComplete="name"
              required
            />
          </div>

          {/* Email */}
          <div className="form-group">
            <label htmlFor="email">
              Email Address
            </label>

            <input
              id="email"
              className="form-input"
              type="email"
              name="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </div>

          {/* Password */}
          <div className="form-group">
            <label htmlFor="password">
              Password
            </label>

            <input
              id="password"
              className="form-input"
              type="password"
              name="password"
              placeholder="Create a password"
              value={formData.password}
              onChange={handleChange}
              autoComplete="new-password"
              minLength={6}
              required
            />

            <small
              style={{
                display: "block",
                marginTop: "6px",
                color: "#64748b",
                fontSize: "12px",
              }}
            >
              Password must be at least 6 characters.
            </small>
          </div>

          {/* Role */}
          <div className="form-group">
            <label htmlFor="role">
              Account Type
            </label>

            <select
              id="role"
              name="role"
              className="form-input"
              value={formData.role}
              onChange={handleChange}
              required
            >
              <option value="user">
                User Account
              </option>

              <option value="admin">
                Admin Account
              </option>
            </select>
          </div>

          {/* Selected Role */}
          <p
            style={{
              marginTop: "-5px",
              marginBottom: "18px",
              color: "#64748b",
              fontSize: "13px",
            }}
          >
            Selected account:{" "}
            <strong>
              {formData.role === "admin"
                ? "Admin"
                : "User"}
            </strong>
          </p>

          {/* Submit */}
          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
          >
            {loading
              ? "Creating Account..."
              : "Create Account"}
          </button>

        </form>

        <div className="auth-divider">
          <span>Already registered?</span>
        </div>

        <Link
          to="/signin"
          className="btn-secondary"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textDecoration: "none",
          }}
        >
          Sign In
        </Link>

        <p className="auth-footer">
          By creating an account, you agree to our
          terms and conditions.
        </p>

      </div>

    </div>
  );
}