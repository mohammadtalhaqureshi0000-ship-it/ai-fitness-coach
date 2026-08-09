
import {
  createBrowserRouter,
  RouterProvider,
  Navigate,
} from "react-router-dom";

import Signup from "../pages/Signup";
import Signin from "../pages/SignIn";

import FitnessSetup from "../pages/FitnessSetup";
import Dashboard from "../pages/Dashboard";
import BodyAnalysis from "../pages/BodyAnalysis";

import AdminPanel from "../pages/AdminPanel";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Signin />,
  },

  {
    path: "/signin",
    element: <Signin />,
  },

  {
    path: "/signup",
    element: <Signup />,
  },

  {
    path: "/fitness-setup",
    element: <FitnessSetup />,
  },

  {
    path: "/dashboard",
    element: <Dashboard />,
  },

  {
    path: "/body-analysis",
    element: <BodyAnalysis />,
  },

  {
    path: "/admin",
    element: <AdminPanel />,
  },

  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);

function Layout() {
  return <RouterProvider router={router} />;
}

export default Layout;