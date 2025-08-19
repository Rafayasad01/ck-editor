import * as React from 'react';
import {
  Pencil,
  Users,
  Eye,
  ChevronUp,
  ChevronDown,
  HardDriveDownload,
  Trash2,
} from 'lucide-react';

type UserRow = {
  id: string;
  name: string;
  lastLogin: string;
  status: 'Active' | 'InActive';
};
type PermissionRow = {
  id: string;
  user: string;
  module: string;
  request: string;
  checked: boolean;
};
type DocRow = {
  id: string;
  size: string;
  status: 'Active' | 'InActive';
  allow: 'Active' | 'InActive';
};

function AdminSettings() {
  // ---- mock data ----
  const [users] = React.useState<UserRow[]>([
    {
      id: 'u1',
      name: 'Jennifer Martinez',
      lastLogin: '06/03/2025',
      status: 'Active',
    },
    {
      id: 'u2',
      name: 'Jennifer Harris',
      lastLogin: '01/03/2025',
      status: 'InActive',
    },
  ]);

  const [permissions, setPermissions] = React.useState<PermissionRow[]>([
    {
      id: 'p1',
      user: 'Jennifer Martinez',
      module: 'Learning & Development',
      request: 'Upload',
      checked: true,
    },
    {
      id: 'p2',
      user: 'Jennifer Harris',
      module: 'MarkBot',
      request: 'Access',
      checked: false,
    },
  ]);

  const [docs, setDocs] = React.useState<DocRow[]>([
    { id: '0082', size: '12 MB', status: 'Active', allow: 'InActive' },
    { id: '0034', size: '29 MB', status: 'InActive', allow: 'InActive' },
    { id: '0034-02', size: '13 MB', status: 'Active', allow: 'InActive' },
  ]);

  const usedGB = 75;
  const totalGB = 100;
  const usedPct = Math.round((usedGB / totalGB) * 100);

  const togglePermCheck = (id: string) =>
    setPermissions((rows) =>
      rows.map((r) => (r.id === id ? { ...r, checked: !r.checked } : r))
    );

  const setDocAllow = (id: string, allow: DocRow['allow']) =>
    setDocs((rows) => rows.map((r) => (r.id === id ? { ...r, allow } : r)));

  return (
    <div className="min-h-screen bg-gray-50 pb-10 rounded-xl">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <div className="pt-6 pb-4 flex items-start justify-between">
          <h1 className="text-2xl sm:text-3xl font-semibold text-violet-700">
            Settings – Administrator
          </h1>
          <div className="flex items-center gap-2">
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
            {/* User List */}
            <Panel title="User List">
              <div className="overflow-hidden rounded-xl border border-gray-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-violet-50 text-violet-700">
                    <tr>
                      <th className="px-4 py-3">User List</th>
                      <th className="px-4 py-3">Last Login</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Activity Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id} className="border-t">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="size-8 rounded-full bg-violet-100" />
                            <span>{u.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">{u.lastLogin}</td>
                        <td className="px-4 py-3">
                          <Badge
                            tone={u.status === 'Active' ? 'green' : 'rose'}
                          >
                            {u.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end">
                            <button className="inline-flex items-center gap-2 rounded-md bg-violet-500 px-4 py-2 text-white shadow hover:bg-violet-600">
                              <Eye className="size-4" /> View
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>

            {/* User Permissions */}
            <Panel title="User Permissions" dashedAccent="orange">
              <div className="overflow-hidden rounded-xl border border-gray-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-violet-50 text-violet-700">
                    <tr>
                      {/* <th className="px-2 py-3">Check</th> */}
                      <th className="px-6 py-3">User</th>
                      <th className="px-4 py-3">Module Name</th>
                      <th className="px-4 py-3">Request</th>
                      <th className="px-4 py-3 text-right">Permission</th>
                    </tr>
                  </thead>
                  <tbody>
                    {permissions.map((r) => (
                      <tr key={r.id} className="border-t">
                        {/* <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            className="size-4 rounded border-gray-300"
                            checked={r.checked}
                            onChange={() => togglePermCheck(r.id)}
                          />
                        </td> */}
                        <td className="px-2 py-3">
                          <div className="flex items-center gap-3">
                            <span className="inline-block size-3 rounded-full bg-sky-400" />
                            {r.user}
                          </div>
                        </td>
                        <td className="px-4 py-3">{r.module}</td>
                        <td className="px-4 py-3">{r.request}</td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end">
                            <button className="rounded-md bg-violet-500 px-4 py-2 text-white shadow hover:bg-violet-600">
                              Grant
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

          {/* Right side */}
          <div className="space-y-6">
            {/* Storage */}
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

                {/* actions */}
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
        {/* tiny sparkline */}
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
