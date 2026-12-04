import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-canvas flex items-center justify-center p-6">
        <div className="rounded-shell bg-brand-shell p-8 shadow-shell w-full max-w-md animate-pulse">
          <div className="h-6 w-36 bg-brand-border rounded-full mb-4" />
          <div className="h-4 w-full bg-brand-border rounded-full mb-2" />
          <div className="h-4 w-2/3 bg-brand-border rounded-full" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && roles.length > 0 && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
