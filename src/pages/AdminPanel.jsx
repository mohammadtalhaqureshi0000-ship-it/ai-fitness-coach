
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../supabase/supabase";

function AdminPanel() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [showAddUser, setShowAddUser] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // =========================
  // LOGOUT
  // =========================
  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      // Go to Sign In after successful logout
      navigate("/signin", {
        replace: true,
      });

    } catch (err) {
      console.error("Logout error:", err);

      setError(
        err?.message || "Failed to logout."
      );

    } finally {
      setLoggingOut(false);
    }
  };

  // =========================
  // ADD USER
  // =========================
  const handleAddUser = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    try {
      // TODO:
      // Connect this to your Supabase Edge Function.
      //
      // Example:
      //
      // const { data, error } =
      //   await supabase.functions.invoke(
      //     "create-user",
      //     {
      //       body: {
      //         name,
      //         email,
      //         password,
      //       },
      //     }
      //   );
      //
      // if (error) throw error;

      console.log("Creating user:", {
        name,
        email,
        password,
      });

      setMessage(
        "User creation API is ready to connect."
      );

      setName("");
      setEmail("");
      setPassword("");

    } catch (err) {
      console.error(err);

      setError(
        err?.message ||
          "Failed to create user."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-layout">

      {/* ================= SIDEBAR ================= */}

      <aside className="admin-sidebar">

        <div className="admin-sidebar-header">
          <h2>Admin Panel</h2>
        </div>

        <nav className="admin-nav">

          <a href="/admin">
            Dashboard
          </a>

          <a href="/admin/users">
            Users
          </a>

          <a href="/admin/plans">
            Plans
          </a>

          <a href="/admin/ai-monitoring">
            AI Monitoring
          </a>

          <a href="/admin/moderation">
            Moderation
          </a>

          <a href="/admin/analytics">
            Analytics
          </a>

          <a href="/admin/logs">
            Logs
          </a>

        </nav>

        <div className="admin-sidebar-bottom">

          <p className="admin-email">
            {user?.email}
          </p>

          <button
            type="button"
            className="logout-button"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut
              ? "Logging out..."
              : "Logout"}
          </button>

        </div>

      </aside>


      {/* ================= MAIN CONTENT ================= */}

      <main className="admin-main">

        <div className="admin-header">

          <div>
            <h1>Dashboard</h1>

            <p>
              Welcome Admin
            </p>
          </div>

          <button
            type="button"
            className="add-user-button"
            onClick={() =>
              setShowAddUser(!showAddUser)
            }
          >
            {showAddUser
              ? "Close"
              : "+ Add User"}
          </button>

        </div>


        {/* ================= ERROR ================= */}

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}


        {/* ================= ADD USER ================= */}

        {showAddUser && (
          <div className="add-user-card">

            <h2>Add New User</h2>

            {message && (
              <div className="success-message">
                {message}
              </div>
            )}

            <form onSubmit={handleAddUser}>

              <div className="form-group">
                <label htmlFor="admin-user-name">
                  Full Name
                </label>

                <input
                  id="admin-user-name"
                  type="text"
                  placeholder="Enter full name"
                  value={name}
                  onChange={(e) =>
                    setName(e.target.value)
                  }
                  required
                />
              </div>


              <div className="form-group">
                <label htmlFor="admin-user-email">
                  Email
                </label>

                <input
                  id="admin-user-email"
                  type="email"
                  placeholder="Enter email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  required
                />
              </div>


              <div className="form-group">
                <label htmlFor="admin-user-password">
                  Password
                </label>

                <input
                  id="admin-user-password"
                  type="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  required
                  minLength={6}
                />
              </div>


              <button
                type="submit"
                disabled={loading}
                className="create-user-button"
              >
                {loading
                  ? "Creating..."
                  : "Create User"}
              </button>

            </form>

          </div>
        )}


        {/* ================= STAT CARDS ================= */}

        <div className="admin-stats">

          <div className="stat-card">
            <h3>Total Users</h3>
            <p>0</p>
          </div>

          <div className="stat-card">
            <h3>Active Users</h3>
            <p>0</p>
          </div>

          <div className="stat-card">
            <h3>Plans</h3>
            <p>0</p>
          </div>

          <div className="stat-card">
            <h3>Reports</h3>
            <p>0</p>
          </div>

        </div>


        {/* ================= WELCOME ================= */}

        <div className="admin-card">

          <h2>
            Welcome to Admin Panel
          </h2>

          <p>
            Use the sidebar to manage users,
            plans, moderation, analytics and
            system logs.
          </p>

        </div>

      </main>

    </div>
  );
}

export default AdminPanel;
