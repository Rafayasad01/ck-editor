'use client';
import * as React from 'react';

import { FooterNavUser } from '@/components/SideBar/footer-nav';
import { NavMain } from '@/components/SideBar/main-nav';
// import { NavProjects } from "@/components/nav-projects"
// import { NavUser } from "@/components/nav-user"
// import { TeamSwitcher } from "@/components/team-switcher"
import assets from '@/assets/images';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar';
import { getItem } from '@/utils/storage';
import { useSelector } from 'react-redux';
import { PERMISSIONS } from '@/utils/constants';
import { hasPermission, isVisibleOnMenu } from '@/utils/hasPermission';

export function MainSidebar({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const authState: any = useSelector((state: any) => state.authState);
  const appState: any = useSelector((state: any) => state.appState);
  const shop: any = getItem('SHOP_TENANT');
  const userRoles: any = getItem('USER');
  const { logo, media } = appState;
  // console.log('authState', userRoles?.role);

  const rolePermissions = userRoles?.permissions || [];

  const userRole = userRoles?.role?.name;

  const navItems = [
    {
      title: 'Dashboard',
      url: '/admin-panel/dashboard',
      icon: assets.images.dashboardSidebarIcon,
      permission: null,
      items: [],
    },
    {
      title: 'ChatBot Agents',
      url: '/admin-panel/dashboard',
      icon: assets.images.dashboardSidebarIcon,
      permission: PERMISSIONS.CHAT_BOT.VIEW,
      items: [],
    },
    {
      title: 'Learning & Development',
      url: '/admin-panel/learning-and-development',
      icon: assets.images.dashboardSidebarIcon,
      permission:
        userRoles?.userRole === 'SUPER_USER'
          ? null
          : PERMISSIONS.LEARNING_AND_DEVELOPMENT.VIEW,
      items: [],
    },
    {
      title: 'Marketing Content',
      url: '/admin-panel/marketing-content',
      icon: assets.images.dashboardSidebarIcon,
      permission:
        userRoles?.userRole === 'SUPER_USER'
          ? null
          : PERMISSIONS.MARKETING_CONTENT.VIEW,
      items: [],
    },
    {
      title: 'Document Library',
      url: '/admin-panel/document-library',
      icon: assets.images.dashboardSidebarIcon,
      permission: null,
      items: [],
    },
  ];

  const filteredNavItems = navItems
    .map((item) => {
      const hasSubItems = Array.isArray(item.items) && item.items.length > 0;

      const filteredItems = hasSubItems
        ? item.items.filter((subItem: any) =>
            hasPermission(rolePermissions, subItem.permission)
          )
        : item.items;

      return { ...item, items: filteredItems };
    })
    .filter((item: any) => {
      const hasPermissionAccess =
        !item.permission || hasPermission(rolePermissions, item.permission);

      const showInMenu =
        !item.permission || isVisibleOnMenu(rolePermissions, item.permission);

      return hasPermissionAccess && showInMenu;
    });

  const data = {
    user: {
      name: `${authState?.user?.firstName} ${authState?.user?.lastName}`,
      email: authState?.user?.email ?? '',
      avatar:
        authState?.user?.avatar ??
        `${authState?.user?.firstName?.charAt(0)}${authState?.user?.lastName?.charAt(0)}`,
    },
    navMain: filteredNavItems || [],
  };

  return (
    <Sidebar className="bg-transparent" collapsible="icon" {...props}>
      <SidebarHeader className=" flex items-center justify-center mt-0 mb-2">
        <div className="text-white flex text-center max-w-[110px] mt-12">
          <img
            src={assets.images.docLogo}
            className="max-w-full w-[56px] object-contain"
          />{' '}
        </div>
        <span className="text-white">Editor Management</span>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
      </SidebarContent>
      <SidebarFooter className="my-3">
        <FooterNavUser
          media={shop ? shop?.media : media ? media : {}}
          user={data.user}
        />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
