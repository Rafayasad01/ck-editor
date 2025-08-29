import * as React from 'react';
import {
  Pencil,
  Users,
  Eye,
  ChevronUp,
  ChevronDown,
  HardDriveDownload,
  Trash2,
  CheckCircle2,
  Clock3,
  XCircle,
  Send,
  Search,
  Filter,
  X as Close,
} from 'lucide-react';
import service, {
  type PendingRequest,
  type RequestStatus,
} from '@/services/adminapp/role-permissions';
import userServices from '@/services/adminapp/users';
import InlinePopover from '@/components/InlinePopover';
import { getItem } from '@/utils/storage';

/* ---------- tiny util ---------- */
function useDebounced<T>(value: T, delay = 350) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

/* ---------- types for users API ---------- */
type ActivePerm = {
  profileId: string;
  profileName: string;
  moduleKey: string; // pretty “learning and development”
  mode: 'View' | 'View/Create' | 'View/Create/Update';
  expiresAt: string | null;
};
type UserItem = {
  id: string;
  name: string;
  email?: string;
  status: 'Active' | 'InActive';
  lastLogin?: string | null;
  createdAt: string;
  permissions: ActivePerm[];
};

/* ---------- docs mock (unchanged) ---------- */
type DocRow = {
  id: string;
  size: string;
  status: 'Active' | 'InActive';
  allow: 'Active' | 'InActive';
};

function AdminSettings() {
  const user = getItem('USER') as any;
  /* ---------- Requests: filters + list + pagination ---------- */
  const [statusFilter, setStatusFilter] =
    React.useState<RequestStatus>('PENDING');
  const [searchText, setSearchText] = React.useState('');
  const debouncedQ = useDebounced(searchText, 350);

  const [list, setList] = React.useState<PendingRequest[]>([]);
  const [total, setTotal] = React.useState(0);
  const [limit, setLimit] = React.useState(10);
  const [offset, setOffset] = React.useState(0);
  const page = Math.floor(offset / limit) + 1;
  const pages = Math.max(1, Math.ceil(total / limit));

  /* ---------- Users: filters + list + pagination ---------- */
  const [userStatusFilter, setUserStatusFilter] = React.useState<
    'ALL' | 'ACTIVE' | 'INACTIVE'
  >('ACTIVE');
  const [userSearchText, setUserSearchText] = React.useState('');
  const userDebouncedQ = useDebounced(userSearchText, 350);

  const [users, setUsers] = React.useState<UserItem[]>([]);
  const [userTotal, setUserTotal] = React.useState(0);
  const [userLimit, setUserLimit] = React.useState(10);
  const [userOffset, setUserOffset] = React.useState(0);
  const userPage = Math.floor(userOffset / userLimit) + 1;
  const userPages = Math.max(1, Math.ceil(userTotal / userLimit));

  const [viewOpen, setViewOpen] = React.useState(false);
  const [viewUser, setViewUser] = React.useState<UserItem | null>(null);

  /* ---------- shared state ---------- */
  const [loading, setLoading] = React.useState(false);
  const [rowBusy, setRowBusy] = React.useState<string | null>(null);

  // partial popover state
  const [openPartialFor, setOpenPartialFor] = React.useState<string | null>(
    null
  );
  const [partialDays, setPartialDays] = React.useState<number>(7);
  const [partialNote, setPartialNote] = React.useState<string>('');

  // inside AdminSettings component:
  const [revokeFor, setRevokeFor] = React.useState<string | null>(null);
  const [revokeBusy, setRevokeBusy] = React.useState<string | null>(null);
  const [revokeNote, setRevokeNote] = React.useState('');

  /* ---------- Load Requests ---------- */
  async function loadRequests() {
    setLoading(true);
    try {
      const resp: any = await service.listPermissionRequests({
        status: statusFilter,
        q: debouncedQ || undefined,
        limit,
        offset,
      });
      if (resp?.data?.success) {
        setList(resp.data.data.list);
        setTotal(resp.data.data.total);
      }
    } catch (e) {
      console.error('Failed to load requests', e);
    } finally {
      setLoading(false);
    }
  }
  React.useEffect(() => {
    loadRequests();
  }, [statusFilter, debouncedQ, limit, offset]);

  /* ---------- Load Users (NEW) ---------- */
  async function loadUsers() {
    setLoading(true);
    try {
      const resp: any = await userServices.userslist({
        status: userStatusFilter, // 'ALL' | 'ACTIVE' | 'INACTIVE'
        q: userDebouncedQ || undefined, // search name/email
        limit: userLimit,
        offset: userOffset,
      });
      if (resp?.data?.success) {
        setUsers(resp.data.data.list || []);
        setUserTotal(Number(resp.data.data.total || 0));
      }
    } catch (e) {
      console.error('Failed to load users', e);
    } finally {
      setLoading(false);
    }
  }
  React.useEffect(() => {
    loadUsers();
  }, [userStatusFilter, userDebouncedQ, userLimit, userOffset]);

  const refresh = () => {
    loadUsers();
    loadRequests();
  };

  /* ---------- Request actions ---------- */
  const removeRow = (id: string) =>
    setList((rows) => rows.filter((r) => r.id !== id));

  async function onGrantFull(row: PendingRequest) {
    try {
      setRowBusy(row.id);
      await service.permissionResolve({
        requestId: row.id,
        action: 'APPROVED',
      });
      removeRow(row.id);
      loadUsers(); // user now has a permission
    } catch (e) {
      console.error('Grant failed', e);
      alert('Grant failed');
    } finally {
      setRowBusy(null);
    }
  }

  async function onReject(row: PendingRequest) {
    try {
      setRowBusy(row.id);
      await service.permissionResolve({
        requestId: row.id,
        action: 'DECLINED',
      });
      removeRow(row.id);
    } catch (e) {
      console.error('Reject failed', e);
      alert('Reject failed');
    } finally {
      setRowBusy(null);
    }
  }

  async function onPartialSubmit(row: PendingRequest) {
    try {
      setRowBusy(row.id);
      await service.permissionResolve({
        requestId: row.id,
        action: 'APPROVED',
        accessDays: partialDays > 0 ? partialDays : 1,
        adminComments: partialNote?.trim() || undefined,
      });
      removeRow(row.id);
      setOpenPartialFor(null);
      setPartialNote('');
      loadUsers();
    } catch (e) {
      console.error('Partial approve failed', e);
      alert('Partial approve failed');
    } finally {
      setRowBusy(null);
    }
  }

  async function onRevokePermission(permissionId: string) {
    try {
      setRevokeBusy(permissionId);
      let data = {
        reason: revokeNote || 'No reason provided',
        adminId: user.id, // replace with actual admin ID if available
      };
      await service.permissionRevoke(permissionId, data);
      // remove from current viewUser.permissions
      setViewUser((u: any) =>
        !u
          ? u
          : {
              ...u,
              permissions: u.permissions.filter(
                (p: any) => p.id !== permissionId
              ),
            }
      );
      // Update the row inside the Users table (LOCAL PATCH)
      setUsers((rows: any[]) =>
        rows.map((row: any) =>
          row.id !== viewUser?.id
            ? row
            : {
                ...row,
                permissions: Array.isArray(row.permissions)
                  ? row.permissions.filter((p: any) => p.id !== permissionId)
                  : row.permissions,
              }
        )
      );
      setRevokeFor(null);
      setRevokeNote('');
    } catch (e) {
      console.error('Revoke failed', e);
      alert('Failed to revoke permission');
    } finally {
      setRevokeBusy(null);
    }
  }

  /* ---------- docs mock ---------- */
  const [docs, setDocs] = React.useState<DocRow[]>([
    { id: '0082', size: '12 MB', status: 'Active', allow: 'InActive' },
    { id: '0034', size: '29 MB', status: 'InActive', allow: 'InActive' },
    { id: '0034-02', size: '13 MB', status: 'Active', allow: 'InActive' },
  ]);
  const setDocAllow = (id: string, allow: DocRow['allow']) =>
    setDocs((rows) => rows.map((r) => (r.id === id ? { ...r, allow } : r)));

  const usedGB = 75;
  const totalGB = 100;
  const usedPct = Math.round((usedGB / totalGB) * 100);

  return (
    <div className="min-h-screen bg-gray-50 pb-10 rounded-xl">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <div className="pt-6 pb-4 flex items-start justify-between">
          <h1 className="text-2xl sm:text-3xl font-semibold text-violet-700">
            Settings – Administrator
          </h1>
          <div className="flex items-center gap-2">
            <button
              onClick={refresh}
              className="inline-flex items-center gap-2 rounded-md border border-violet-200 bg-white px-3 py-2 text-violet-600 hover:bg-violet-50"
              title="Refresh"
            >
              <Filter className="size-4" />
              Refresh
            </button>
            <button className="inline-flex items-center justify-center rounded-md border border-violet-200 bg-white p-2 text-violet-600 hover:bg-violet-50">
              <Pencil className="size-4" />
            </button>
            <button className="inline-flex items-center justify-center rounded-md border border-violet-200 bg-white p-2 text-violet-600 hover:bg-violet-50">
              <Users className="size-4" />
            </button>
          </div>
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <KPI title="Users" value="2,490" delta="+5%" deltaUp />
          <KPI title="Active Users" value="1,980" delta="-25%" />
          <KPI title="New User" value="490" delta="+12%" deltaUp />
        </div>

        {/* Main grid */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left side */}
          <div className="space-y-6">
            {/* User List (DYNAMIC) */}
            <Panel title="User List">
              {/* Filters for users */}
              <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-600">Status</label>
                  <select
                    className="h-9 rounded-md border border-gray-300 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                    value={userStatusFilter}
                    onChange={(e) => {
                      setUserStatusFilter(e.target.value as any);
                      setUserOffset(0);
                    }}
                  >
                    <option value="ALL">All</option>
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">InActive</option>
                  </select>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
                  <input
                    className="w-full h-9 rounded-md border border-gray-300 pl-8 pr-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                    placeholder="Search by name/email…"
                    value={userSearchText}
                    onChange={(e) => {
                      setUserSearchText(e.target.value);
                      setUserOffset(0);
                    }}
                  />
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-gray-200">
                <table className="table-auto w-full text-left text-sm">
                  <thead className="bg-violet-50 text-violet-700">
                    <tr>
                      <th className="px-4 py-3">User</th>
                      {/* <th className="px-4 py-3">Last Login</th> */}
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Activity Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.length === 0 && (
                      <tr>
                        <td className="px-4 py-6 text-gray-500" colSpan={4}>
                          No users found.
                        </td>
                      </tr>
                    )}
                    {users.map((u) => (
                      <tr key={u.id} className="border-t">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="size-8 rounded-full bg-violet-100" />
                            <div className="flex flex-col">
                              <span className="font-medium">{u.name}</span>
                              {u.email && (
                                <span className="text-xs text-gray-500">
                                  {u.email}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        {/* <td className="px-4 py-3">
                          {u.lastLogin
                            ? new Date(u.lastLogin).toLocaleDateString()
                            : '—'}
                        </td> */}
                        <td className="px-4 py-3">
                          <Badge
                            tone={u.status === 'Active' ? 'green' : 'rose'}
                          >
                            {u.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end">
                            <button
                              onClick={() => {
                                setViewUser(u);
                                setViewOpen(true);
                              }}
                              className="inline-flex items-center gap-2 rounded-md bg-violet-500 px-4 py-2 text-white shadow hover:bg-violet-600"
                            >
                              <Eye className="size-4" /> View
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Users pagination */}
                <div className="flex items-center justify-between px-4 py-3">
                  <div className="text-sm text-gray-600">
                    Showing{' '}
                    <span className="font-medium">{userOffset + 1}</span>–
                    <span className="font-medium">
                      {Math.min(userOffset + userLimit, userTotal)}
                    </span>{' '}
                    of <span className="font-medium">{userTotal}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      className="h-9 rounded-md border border-gray-300 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                      value={userLimit}
                      onChange={(e) => {
                        setUserLimit(Number(e.target.value));
                        setUserOffset(0);
                      }}
                    >
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                    </select>
                    <button
                      onClick={() =>
                        setUserOffset((o) => Math.max(0, o - userLimit))
                      }
                      disabled={userPage <= 1}
                      className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Prev
                    </button>
                    <span className="text-sm text-gray-700">
                      Page {userPage} / {userPages}
                    </span>
                    <button
                      onClick={() =>
                        setUserOffset((o) =>
                          o + userLimit < userTotal ? o + userLimit : o
                        )
                      }
                      disabled={userOffset + userLimit >= userTotal}
                      className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            </Panel>

            {/* User Permissions (Requests) */}
            <Panel title="User Permissions" dashedAccent="orange">
              {/* Filters */}
              <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-600">Status</label>
                  <select
                    className="h-9 rounded-md border border-gray-300 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value as RequestStatus);
                      setOffset(0);
                    }}
                  >
                    <option value="PENDING">Pending</option>
                    <option value="APPROVED">Approved</option>
                    <option value="DECLINED">Declined</option>
                  </select>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
                  <input
                    className="w-full h-9 rounded-md border border-gray-300 pl-8 pr-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                    placeholder="Search by user/name/email…"
                    value={searchText}
                    onChange={(e) => {
                      setSearchText(e.target.value);
                      setOffset(0);
                    }}
                  />
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-gray-200">
                <table className="table-auto w-full text-left text-sm">
                  <thead className="bg-violet-50 text-violet-700">
                    <tr>
                      <th className="px-6 py-3">User</th>
                      <th className="px-4 py-3">Module</th>
                      <th className="px-4 py-3">Requested</th>
                      <th className="px-32 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading && (
                      <tr>
                        <td className="px-4 py-6 text-gray-500" colSpan={4}>
                          Loading requests…
                        </td>
                      </tr>
                    )}
                    {!loading && list.length === 0 && (
                      <tr>
                        <td className="px-4 py-6 text-gray-500" colSpan={4}>
                          No requests found.
                        </td>
                      </tr>
                    )}
                    {list.map((r: any) => (
                      <tr key={r.id} className="border-t">
                        <td className="px-2 py-3">
                          <div className="flex items-center gap-3">
                            <span className="inline-block size-3 rounded-full bg-sky-400" />
                            <div>
                              <div className="font-medium">{r.userName}</div>
                              {r.userEmail && (
                                <div className="text-xs text-gray-500">
                                  {r.userEmail}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 capitalize">
                          {r.moduleKey.replaceAll('_', ' ')}
                        </td>
                        <td className="px-4 py-3">{r.requestedMode}</td>
                        <td className="px-4 py-3">
                          <div className="relative flex justify-end gap-2">
                            {/* Grant (full) */}
                            <button
                              disabled={
                                rowBusy === r.id || r.status !== 'PENDING'
                              }
                              onClick={() => onGrantFull(r)}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-500 px-3 py-2 text-white shadow hover:bg-emerald-600 disabled:opacity-50"
                              title="Grant full access"
                            >
                              <CheckCircle2 className="size-4" />
                              Grant
                            </button>

                            {/* Partial grant */}
                            <div className="relative">
                              <button
                                disabled={
                                  rowBusy === r.id || r.status !== 'PENDING'
                                }
                                onClick={() =>
                                  setOpenPartialFor((id) =>
                                    id === r.id ? null : r.id
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-3 py-2 text-white shadow hover:bg-amber-600 disabled:opacity-50"
                                title="Grant temporary access"
                              >
                                <Clock3 className="size-4" />
                                Partial
                              </button>

                              <InlinePopover
                                isOpen={openPartialFor === r.id}
                                onClose={() => setOpenPartialFor(null)}
                                anchorClassName="inline-block"
                              >
                                <div className="space-y-2">
                                  <div className="text-sm font-medium text-gray-700">
                                    Temporary Access
                                  </div>
                                  <label className="block text-sm text-gray-600">
                                    Days
                                    <input
                                      type="number"
                                      min={1}
                                      className="mt-1 w-full h-9 rounded-md border border-gray-300 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                                      value={partialDays}
                                      onChange={(e) =>
                                        setPartialDays(
                                          Math.max(
                                            1,
                                            Number(e.target.value) || 1
                                          )
                                        )
                                      }
                                    />
                                  </label>
                                  <label className="block text-sm text-gray-600">
                                    Note (optional)
                                    <input
                                      type="text"
                                      className="mt-1 w-full h-9 rounded-md border border-gray-300 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                                      placeholder="Reason / scope…"
                                      value={partialNote}
                                      onChange={(e) =>
                                        setPartialNote(e.target.value)
                                      }
                                    />
                                  </label>
                                  <div className="flex justify-end gap-2 pt-1">
                                    <button
                                      onClick={() => setOpenPartialFor(null)}
                                      className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      disabled={rowBusy === r.id}
                                      onClick={() => onPartialSubmit(r)}
                                      className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-3 py-1.5 text-white shadow hover:bg-amber-600 disabled:opacity-50"
                                    >
                                      <Send className="size-4" />
                                      Send
                                    </button>
                                  </div>
                                </div>
                              </InlinePopover>
                            </div>

                            {/* Reject */}
                            <button
                              disabled={
                                rowBusy === r.id || r.status !== 'PENDING'
                              }
                              onClick={() => onReject(r)}
                              className="inline-flex items-center gap-1 rounded-md bg-rose-500 px-3 py-2 text-white shadow hover:bg-rose-600 disabled:opacity-50"
                              title="Reject request"
                            >
                              <XCircle className="size-4" />
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Requests pagination */}
                <div className="flex items-center justify-between px-4 py-3">
                  <div className="text-sm text-gray-600">
                    Showing <span className="font-medium">{offset + 1}</span>–
                    <span className="font-medium">
                      {Math.min(offset + limit, total)}
                    </span>{' '}
                    of <span className="font-medium">{total}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      className="h-9 rounded-md border border-gray-300 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                      value={limit}
                      onChange={(e) => {
                        setLimit(Number(e.target.value));
                        setOffset(0);
                      }}
                    >
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                    </select>
                    <button
                      onClick={() => setOffset((o) => Math.max(0, o - limit))}
                      disabled={page <= 1}
                      className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Prev
                    </button>
                    <span className="text-sm text-gray-700">
                      Page {page} / {pages}
                    </span>
                    <button
                      onClick={() =>
                        setOffset((o) => (o + limit < total ? o + limit : o))
                      }
                      disabled={offset + limit >= total}
                      className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            </Panel>
          </div>

          {/* Right side (Storage) */}
          <div className="space-y-6">
            <Panel title="Storage">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* pie + legend */}
                <div className="flex items-start gap-5">
                  <div
                    className="size-28 rounded-full"
                    style={{
                      background: `conic-gradient(#7c3aed ${usedPct}%, #e5e7eb 0)`,
                    }}
                  />
                  <div className="text-sm space-y-2">
                    <LegendDot
                      color="violet-600"
                      label="Learning & Development"
                    />
                    <LegendDot color="rose-400" label="Marketing Content" />
                    <LegendDot color="emerald-500" label="Document Library" />
                    <LegendDot color="gray-300" label="Available Space" />
                    <div className="pt-2">
                      <div className="text-2xl font-semibold text-violet-700">
                        {usedGB} GB{' '}
                        <span className="text-base font-normal text-gray-500">
                          Used
                        </span>
                      </div>
                      <div className="text-indigo-600">
                        {totalGB - usedGB} GB Available
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex md:justify-end gap-3">
                  <button className="rounded-md bg-violet-500 px-4 py-2 text-white shadow hover:bg-violet-600">
                    More Storage Request
                  </button>
                  <button className="rounded-md bg-sky-500 px-4 py-2 text-white shadow hover:bg-sky-600">
                    Clean Up Space
                  </button>
                </div>
              </div>

              {/* Document List */}
              <div className="mt-6 overflow-hidden rounded-xl border border-gray-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-violet-50 text-violet-700">
                    <tr>
                      <th className="px-4 py-3">Document ID</th>
                      <th className="px-4 py-3">Document Size</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Document Access</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {docs.map((d) => (
                      <tr key={d.id} className="border-t">
                        <td className="px-4 py-3">{d.id}</td>
                        <td className="px-4 py-3">{d.size}</td>
                        <td className="px-4 py-3">
                          <Badge
                            tone={d.status === 'Active' ? 'green' : 'rose'}
                          >
                            {d.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            className="h-9 rounded-md border border-gray-300 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                            value={d.allow}
                            onChange={(e) =>
                              setDocAllow(
                                d.id,
                                e.target.value as DocRow['allow']
                              )
                            }
                          >
                            <option>Active</option>
                            <option>InActive</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <button className="size-9 inline-flex items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50">
                              <ChevronUp className="size-4" />
                            </button>
                            <button className="size-9 inline-flex items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50">
                              <ChevronDown className="size-4" />
                            </button>
                            <button className="size-9 inline-flex items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50">
                              <HardDriveDownload className="size-4" />
                            </button>
                            <button className="size-9 inline-flex items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50">
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
        </div>
      </div>

      {/* ---------- User View Drawer/Modal ---------- */}
      {viewOpen && viewUser && (
        <div className="fixed inset-0 z-50 flex items-start justify-end">
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => setViewOpen(false)}
          />
          <div className="relative h-full w-full max-w-md bg-white shadow-xl p-6 overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-violet-700">
                User Details
              </h3>
              <button
                className="p-1 rounded-md hover:bg-gray-100"
                onClick={() => setViewOpen(false)}
              >
                <Close className="size-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-full bg-violet-100" />
                <div>
                  <div className="font-medium">{viewUser.name}</div>
                  {viewUser.email && (
                    <div className="text-gray-500">{viewUser.email}</div>
                  )}
                </div>
              </div>
              <div className="flex gap-3">
                <Badge tone={viewUser.status === 'Active' ? 'green' : 'rose'}>
                  {viewUser.status}
                </Badge>
                <div className="text-gray-600">
                  Last login:{' '}
                  {viewUser.lastLogin
                    ? new Date(viewUser.lastLogin).toLocaleString()
                    : '—'}
                </div>
              </div>

              <div className="mt-4">
                <div className="text-sm font-semibold text-gray-700 mb-2">
                  Active Permissions
                </div>
                {viewUser.permissions.length === 0 ? (
                  <div className="text-gray-500">No active permissions.</div>
                ) : (
                  <div className="space-y-2">
                    {viewUser.permissions.map((p: any) => (
                      <div
                        key={p.id}
                        className="rounded-lg border border-gray-200 p-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="font-medium capitalize">
                              {p.moduleKey.replaceAll('_', ' ')}
                            </div>
                            <div className="text-sm text-gray-600">
                              Mode:{' '}
                              <span className="font-medium">{p.mode}</span>
                              {' • '}Expires:{' '}
                              <span className="font-medium">
                                {p.expiresAt
                                  ? new Date(p.expiresAt).toLocaleString()
                                  : 'Unlimited'}
                              </span>
                            </div>
                          </div>

                          {/* Ungrant action */}
                          <div className="relative">
                            <button
                              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
                              onClick={() =>
                                setRevokeFor((id) =>
                                  id === p.id ? null : p.id
                                )
                              }
                              disabled={revokeBusy === p.id}
                              title="Remove this permission"
                            >
                              Ungrant
                            </button>

                            {/* Tiny confirm popover */}
                            {revokeFor === p.id && (
                              <div className="absolute right-0 z-10 mt-2 w-64 rounded-lg border border-gray-200 bg-white p-3 shadow-md">
                                <div className="text-sm font-medium text-gray-800 mb-1">
                                  Revoke permission?
                                </div>
                                <div className="text-xs text-gray-600 mb-2">
                                  This will disable this permission for the
                                  user.
                                </div>
                                <input
                                  className="w-full h-9 rounded-md border border-gray-300 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-300 mb-2"
                                  placeholder="Reason (optional)"
                                  value={revokeNote}
                                  onChange={(e) =>
                                    setRevokeNote(e.target.value)
                                  }
                                />
                                <div className="flex justify-end gap-2">
                                  <button
                                    className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
                                    onClick={() => {
                                      setRevokeFor(null);
                                      setRevokeNote('');
                                    }}
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    className="rounded-md bg-rose-500 px-3 py-1.5 text-white text-sm shadow hover:bg-rose-600 disabled:opacity-50"
                                    onClick={() => onRevokePermission(p.id)}
                                    disabled={revokeBusy === p.id}
                                  >
                                    Yes, revoke
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- primitives ---------- */
function KPI({
  title,
  value,
  delta,
  deltaUp,
}: {
  title: string;
  value: string;
  delta: string;
  deltaUp?: boolean;
}) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-violet-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-gray-500 text-sm">{title}</div>
          <div className="text-2xl font-semibold text-violet-700 mt-1">
            {value}
          </div>
        </div>
        <svg
          width="90"
          height="40"
          viewBox="0 0 90 40"
          className="text-violet-400"
        >
          <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            points="0,30 15,20 30,22 45,12 60,18 75,10 90,16"
          />
        </svg>
      </div>
      <div
        className={`mt-2 text-sm ${deltaUp ? 'text-emerald-600' : 'text-rose-600'}`}
      >
        {delta}
      </div>
    </div>
  );
}

function Panel({
  title,
  children,
  dashedAccent = 'violet',
}: React.PropsWithChildren<{
  title: string;
  dashedAccent?: 'violet' | 'orange';
}>) {
  const border =
    dashedAccent === 'orange' ? 'border-orange-300' : 'border-violet-200';
  return (
    <div
      className={`rounded-2xl border-2 border-dashed ${border} bg-white p-6`}
    >
      <h2 className="text-xl text-violet-700 font-semibold mb-4">{title}</h2>
      {children}
    </div>
  );
}

function Badge({
  children,
  tone = 'gray',
}: React.PropsWithChildren<{ tone?: 'green' | 'rose' | 'gray' }>) {
  const styles =
    tone === 'green'
      ? 'bg-green-100 text-green-700'
      : tone === 'rose'
        ? 'bg-rose-100 text-rose-700'
        : 'bg-gray-100 text-gray-700';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles}`}
    >
      {children}
    </span>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-gray-700">
      <span className={`inline-block size-3 rounded-full bg-${color}`} />
      <span>{label}</span>
    </div>
  );
}

export default AdminSettings;
