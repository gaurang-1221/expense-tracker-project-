import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import Spinner from './Spinner.jsx';

export default function ProtectedRoute({ children }) {
  const { user, token, loading } = useAuth();

  if (loading) {
    return <Spinner fullScreen />;
  }

  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }

  return children || <Outlet />;
}
