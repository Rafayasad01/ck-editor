import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import UserSettings from './userSetting';
import AdminSettings from './adminSetting';
import { getItem } from '@/utils/storage';

const RoleBasedSettings = () => {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user: any = getItem('USER');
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

  if (role === 'USER') return <UserSettings />;
  if (role === 'SUPER_USER') return <AdminSettings />;

  return <div>No settings available for your role.</div>;
};

export default RoleBasedSettings;
