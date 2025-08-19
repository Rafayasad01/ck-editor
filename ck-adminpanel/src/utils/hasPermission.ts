import { useSelector } from 'react-redux';

type Permission = {
  name: string;
  action: string;
  showOnMenu: boolean; // ✅ use camelCase
  isActive?: boolean;
};

export function hasPermission(
  rolePermissions: Permission[],
  requiredPermission: string
): boolean {
  return rolePermissions?.some((perm) => perm.name === requiredPermission);
}

export function isVisibleOnMenu(
  rolePermissions: Permission[],
  requiredPermission: string
): boolean {
  return rolePermissions?.some(
    (perm) => perm.name === requiredPermission && perm.showOnMenu
  );
}

export function usePermission() {
  const authState = useSelector((state: any) => state.authState);
  const userPermissions: any[] = authState?.user?.permissions || [];

  const can = (permissionName: string): boolean => {
    return userPermissions.some((p) => p.name === permissionName);
  };

  const canAny = (permissions: string[]): boolean => {
    return permissions.some((name) =>
      userPermissions.some((p) => p.name === name)
    );
  };

  return { can, canAny };
}
