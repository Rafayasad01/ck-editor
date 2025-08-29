import { ROLE_PREFIX } from '@/utils/constants';
import network from '@/utils/network';
export type RequestedMode = 'View' | 'View/Create' | 'View/Create/Update';
export type RequestStatus = 'PENDING' | 'APPROVED' | 'DECLINED';
export type PendingRequest = {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  profileId: string;
  moduleKey: string; // e.g. "learning_and_development"
  requestedMode: RequestedMode;
  status: RequestStatus;
  createdAt: string;
};

const PERMISSION_REQUEST = 'permission-requests';

const list = (qp: any) => {
  return network.get(`${ROLE_PREFIX}/list`, qp);
};

const create = (data: any) => {
  return network.post(`${ROLE_PREFIX}/create`, data);
};

const update = (id: string, data: any) => {
  return network.post(`${ROLE_PREFIX}/update/${id}`, data);
};

const deleteRole = (id: string) => {
  return network.post(`${ROLE_PREFIX}/delete/${id}`, {});
};

const lov = () => {
  return network.get(`${ROLE_PREFIX}/lov`, {}, 'super');
};

// PERMISSIONS
const permissionList = () => {
  return network.get(`${ROLE_PREFIX}/permission/list`);
};

// requested-permissions
const permissionLov = () => {
  return network.get(`${PERMISSION_REQUEST}/permissions-lov`);
};
const sendRequest = (data: any) => {
  return network.post(`${PERMISSION_REQUEST}/send-permission`, data);
};
const listPermissionRequests = (qp: any) => {
  return network.get(`${PERMISSION_REQUEST}/permission-requests-list`, qp);
};
const permissionResolve = (data: any) => {
  return network.post(`${PERMISSION_REQUEST}/permission-resolve`, data);
};
const permissionRevoke = (id: string, data: any) => {
  return network.post(`${PERMISSION_REQUEST}/permission-revoke/${id}`, data);
};

export default {
  list,
  create,
  update,
  deleteRole,
  lov,
  permissionList,
  permissionLov,
  sendRequest,
  listPermissionRequests,
  permissionResolve,
  permissionRevoke,
};
