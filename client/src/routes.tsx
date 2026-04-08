import { type RouteObject } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthRedirect } from "./components/AuthRedirect";
import Login from "./pages/auth/Login";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ChangePassword from "./pages/auth/ChangePassword";
import ResetPassword from "./pages/auth/ResetPassword";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import ProjectBugs from "./pages/ProjectBugs";
import ProjectAnalytics from "./pages/ProjectAnalytics";
import Bugs from "./pages/Bugs";
import Team from "./pages/Team";
import Notifications from "./pages/Notifications";
import SettingsPage from "./pages/SettingsPage";
import AuditLogs from "./pages/AuditLogs";
import Profile from "./pages/Profile";
import UserProfile from "./pages/UserProfile";
import NotFound from "./pages/NotFound";
import BugDetail from "./pages/BugDetail";

export const routes: RouteObject[] = [
  {
    path: "/",
    element: <AuthRedirect />,
  },
  { path: "/login", element: <Login /> },
  { path: "/forgot-password", element: <ForgotPassword /> },
  { path: "/change-password", element: <ChangePassword /> },
  { path: "/reset-password", element: <ResetPassword /> },
  {
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: "/dashboard", element: <Dashboard /> },
      { path: "/projects", element: <Projects /> },
      { path: "/projects/:projectId/bugs", element: <ProjectBugs /> },
      { path: "/projects/:projectId/analytics", element: <ProjectAnalytics /> },
      { path: "/bugs", element: <Bugs /> },
      { path: "/bugs/:id", element: <BugDetail /> },
      { path: "/team", element: <Team /> },
      { path: "/notifications", element: <Notifications /> },
      { path: "/settings", element: <SettingsPage /> },
      { path: "/admin/logs", element: <AuditLogs /> },
      { path: "/profile", element: <Profile /> },
      { path: "/profile/:userId", element: <UserProfile /> },
      { path: "*", element: <NotFound /> },
    ],
  },
];
