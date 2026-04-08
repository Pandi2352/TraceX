import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export function AuthRedirect() {
  const { token } = useAuth();
  return <Navigate to={token ? "/dashboard" : "/login"} replace />;
}
