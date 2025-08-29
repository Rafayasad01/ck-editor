import { MainSidebar } from '@/components/SideBar/index';
import { SidebarProvider } from '@/components/ui/sidebar';
import { Toaster } from '@/components/ui/toaster';
import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

function AppLayout() {
  const location = useLocation();
  const authState: any = useSelector((state: any) => state);
  // console.log('authstate', authState.authState.user);

  if (!authState.authState.user) {
    return <Navigate to="/admin-panel/auth" />;
  }

  const fullBleedPrefixes = [
    '/admin-panel/learning-and-development/add',
    '/admin-panel/marketing-content/add',
  ];

  const fullBleed = fullBleedPrefixes.some((p) =>
    location.pathname.startsWith(p)
  );

  return (
    <SidebarProvider className="bg-panel">
      {fullBleed ? (
        <div className="w-full mt-10 p-5 bg-transparent">
          <Outlet />
        </div>
      ) : (
        <>
          <MainSidebar />
          <Toaster />
          <div className="w-full mt-10 p-5 bg-transparent">
            <Outlet />
          </div>
        </>
      )}
    </SidebarProvider>
  );
}

export default AppLayout;
