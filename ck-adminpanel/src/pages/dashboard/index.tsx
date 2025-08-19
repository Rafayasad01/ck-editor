import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import Dashboard from './Dashboard';
import { getItem } from '@/utils/storage';

const RoleBasedDashboard = () => {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user: any = getItem('USER');
    console.log('user----->', user);

    if (user) {
      try {
        setRole(user.userRole);
      } catch (error) {
        console.error('Invalid USER in localStorage');
      }
    }
    setLoading(false);
  }, []);

  if (loading) return <div>Loading...</div>;

  if (!role) return <Navigate to="/admin/auth/login" replace />;

  if (role === 'USER' || role === 'SUPER_USER') return <Dashboard />;

  return <div>No dashboard available for your role.</div>;
};

export default RoleBasedDashboard;
