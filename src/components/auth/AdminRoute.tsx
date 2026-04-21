import type { ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { isAdminAuthenticated } from '../../lib/adminAuth';

type AdminRouteProps = {
  children: ReactElement;
};

function AdminRoute({ children }: AdminRouteProps) {
  const location = useLocation();

  if (!isAdminAuthenticated()) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}

export default AdminRoute;
