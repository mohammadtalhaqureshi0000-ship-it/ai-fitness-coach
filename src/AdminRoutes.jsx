import { Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

const ADMIN_EMAIL = "qtalha926@gmail.com";

function AdminRoutes({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default AdminRoutes;