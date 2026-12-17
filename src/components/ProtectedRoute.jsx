import { Navigate } from "react-router-dom";
import { getAuthToken } from "../services/backend";

function ProtectedRoute({ children }) {
  const token = getAuthToken();

  return token ? children : <Navigate to="/" replace />;
}

export default ProtectedRoute;
