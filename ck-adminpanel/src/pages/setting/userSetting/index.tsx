import * as React from 'react';
import {
  Upload,
  Eye,
  EyeOff,
  Download,
  CloudUpload,
  Send,
  Moon,
} from 'lucide-react';
import { getItem } from '@/utils/storage';

type Doc = {
  id: string;
  title: string;
  status: 'Active' | 'Archived';
};

type AuthRow = {
  id: string;
  label: string;
  checked: boolean;
  mode: 'View' | 'View/Create' | 'View/Create/Update';
};

const LABEL_TO_MODULE: Record<string, string> = {
  'Learning & Development': 'learning_and_development',
  'Marketing Content': 'marketing_content',
  'Chat Bot': 'chat_bot',
};

type PermObj = {
  name: string; // e.g. "learning_and_development_create"
  action: string; // "visible" | "display" | "create" | "update"
  isActive?: boolean;
};

type Mode = 'View' | 'View/Create' | 'View/Create/Update';

const ALL_MODES: Mode[] = [
  'View',
  'View/Create',
  'View/Create/Update',
] as const;

// Get module key from row label
function moduleKeyFromLabel(label: string): string {
  if (LABEL_TO_MODULE[label]) return LABEL_TO_MODULE[label];
  // safe fallback: slugify to snake_case
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

// Filter user's permissions for a given module, return the set of actions they already have
function actionsForModule(perms: PermObj[], moduleKey: string): Set<string> {
  const set = new Set<string>();
  perms
    ?.filter(
      (p) => p?.name?.startsWith(`${moduleKey}_`) && (p.isActive ?? true)
    )
    .forEach((p) => set.add(p.action));
  return set;
}

// Max mode based on actions present
function maxModeFromActions(actions: Set<string>): Mode | null {
  if (actions.has('update')) return 'View/Create/Update';
  if (actions.has('create')) return 'View/Create';
  if (actions.has('display') || actions.has('visible')) return 'View';
  return null; // no permissions yet
}

// Allowed options up to a max
function optionsUpTo(max: Mode): Mode[] {
  const idx = ALL_MODES.indexOf(max);
  return ALL_MODES.slice(0, idx + 1);
}

// Should disable "Send" if user owns ANY permission in this module
function shouldDisableSend(perms: PermObj[], moduleKey: string): boolean {
  return perms?.some((p) => p?.name?.startsWith(`${moduleKey}_`)) ?? false;
}

function UserSettings() {
  const user: any = getItem('USER');
  const userPerms: PermObj[] = user?.permissions ?? [];
  // ---------- Mock user/form state ----------
  const [avatar, setAvatar] = React.useState<string | null>(null);
  const [firstName, setFirstName] = React.useState('Steven');
  const [lastName, setLastName] = React.useState('Smith');
  const [currentPw, setCurrentPw] = React.useState('');
  const [newPw, setNewPw] = React.useState('');
  const [showPw, setShowPw] = React.useState({ current: false, next: false });
  const [nightMode, setNightMode] = React.useState(false);
  const [notify, setNotify] = React.useState(true);
  const [notifyFreq, setNotifyFreq] = React.useState('Weekly');

  const [docs] = React.useState<Doc[]>([
    { id: '0082', title: 'ABC Document', status: 'Active' },
    { id: '0034', title: 'XYZ Document', status: 'Active' },
  ]);

  const [authRows, setAuthRows] = React.useState<AuthRow[]>([
    {
      id: 'ld',
      label: 'Learning & Development',
      checked: true,
      mode: 'View/Create/Update',
    },
    {
      id: 'mc',
      label: 'Marketing Content',
      checked: false,
      mode: 'View/Create/Update',
    },
    { id: 'mb', label: 'Mark-Bot', checked: false, mode: 'View/Create/Update' },
  ]);

  // storage mock
  const usedGB = 1.6;
  const totalGB = 4.0;
  const usedPct = Math.min(100, Math.round((usedGB / totalGB) * 100));

  // ---------- Handlers ----------
  const onAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    setAvatar(url);
  };

  const saveInfo = () => {
    // TODO: call your API
    console.log({
      firstName,
      lastName,
      nightMode,
      notify,
      notifyFreq,
    });
    alert('Saved!');
  };

  const toggleAuthCheck = (id: string) =>
    setAuthRows((rows) =>
      rows.map((r) => (r.id === id ? { ...r, checked: !r.checked } : r))
    );

  const setAuthMode = (id: string, mode: AuthRow['mode']) =>
    setAuthRows((rows) => rows.map((r) => (r.id === id ? { ...r, mode } : r)));

  const sendAuth = (row: AuthRow) => {
    // TODO: call your API
    alert(
      `Sent authorization request for "${row.label}" with mode "${row.mode}"`
    );
  };

  // ---------- UI ----------
  return (
    <div className="min-h-screen bg-gray-50 pb-10 rounded-xl">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h1 className="text-2xl sm:text-3xl font-semibold text-violet-700 pt-6 pb-4 capitalize">
          Settings – {user?.fullname}
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left column --------------------------------------------------- */}
          <div className="rounded-2xl border-2 border-dashed border-violet-200 bg-white p-6">
            {/* Profile upload */}
            <div className="flex items-start gap-5">
              <div className="relative">
                <div className="size-20 rounded-full bg-violet-100 overflow-hidden flex items-center justify-center">
                  {avatar ? (
                    <img
                      src={avatar}
                      alt="avatar"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      className="size-10 text-violet-500"
                      fill="currentColor"
                    >
                      <path d="M12 12c2.8 0 5-2.2 5-5s-2.2-5-5-5-5 2.2-5 5 2.2 5 5 5zm0 2c-4.4 0-8 2.2-8 5v3h16v-3c0-2.8-3.6-5-8-5z" />
                    </svg>
                  )}
                </div>
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-500 mb-1">
                  Upload your Photo in JPG Format
                </p>
                <label className="inline-flex items-center gap-2 rounded-md bg-violet-500 text-white px-4 py-2 text-sm font-medium cursor-pointer hover:bg-violet-600">
                  <Upload className="size-4" />
                  Choose Image
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={onAvatarChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Name fields */}
            <div className="grid sm:grid-cols-2 gap-4 mt-6">
              <input
                className="h-11 rounded-lg border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                placeholder="Full Name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
              <input
                className="h-11 rounded-lg border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                placeholder="Full Name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
              <input
                className="h-11 rounded-lg border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400 sm:col-span-2"
                placeholder="Full Name"
              />
            </div>

            {/* Account */}
            <div className="mt-8">
              <h2 className="text-xl text-violet-700 font-semibold mb-3">
                Account
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="relative">
                  <input
                    type={showPw.current ? 'text' : 'password'}
                    placeholder="Current Password"
                    className="h-11 w-full rounded-lg border border-gray-300 px-3 pr-9 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                    value={currentPw}
                    onChange={(e) => setCurrentPw(e.target.value)}
                  />
                  <button
                    type="button"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
                    onClick={() =>
                      setShowPw((s) => ({ ...s, current: !s.current }))
                    }
                    aria-label="toggle current password"
                  >
                    {showPw.current ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>

                <div className="relative">
                  <input
                    type={showPw.next ? 'text' : 'password'}
                    placeholder="New Password"
                    className="h-11 w-full rounded-lg border border-gray-300 px-3 pr-9 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                  />
                  <button
                    type="button"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
                    onClick={() => setShowPw((s) => ({ ...s, next: !s.next }))}
                    aria-label="toggle new password"
                  >
                    {showPw.next ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Preference */}
            <div className="mt-8">
              <h2 className="text-xl text-violet-700 font-semibold mb-3">
                Preference
              </h2>

              <div className="flex items-center gap-3 mb-4">
                <Moon className="size-5 text-gray-500" />
                <span className="text-sm text-gray-700">Night Mode</span>
                {/* <label className="ml-auto relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    checked={nightMode}
                    onChange={(e) => setNightMode(e.target.checked)}
                    className="peer sr-only"
                  />
                  <div className="h-6 w-11 rounded-full bg-gray-300 peer-checked:bg-violet-500 transition-colors"></div>
                  <div className="absolute left-1 top-1 size-4 rounded-full bg-white transition-transform peer-checked:translate-x-5"></div>
                </label> */}
              </div>

              <label className="flex items-center gap-3 text-sm text-gray-700">
                <input
                  type="checkbox"
                  className="size-4 rounded border-gray-300"
                  checked={notify}
                  onChange={(e) => setNotify(e.target.checked)}
                />
                Receive document management update –
                <select
                  className="ml-2 h-9 rounded-md border border-gray-300 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                  value={notifyFreq}
                  onChange={(e) => setNotifyFreq(e.target.value)}
                >
                  <option>Daily</option>
                  <option>Weekly</option>
                  <option>Monthly</option>
                </select>
              </label>

              <button
                onClick={saveInfo}
                className="mt-6 inline-flex items-center justify-center rounded-md bg-violet-500 px-5 py-2.5 text-white font-medium shadow hover:bg-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-400"
              >
                Save Information
              </button>
            </div>
          </div>

          {/* Right column -------------------------------------------------- */}
          <div className="space-y-6">
            {/* My Documents */}
            <div className="rounded-2xl border-2 border-dashed border-violet-200 bg-white p-6">
              <h2 className="text-xl text-violet-700 font-semibold mb-4">
                My Documents
              </h2>

              {/* top row: pie + usage */}
              <div className="flex items-center gap-6">
                {/* pure CSS pie using conic-gradient */}
                <div
                  className="size-28 rounded-full"
                  style={{
                    background: `conic-gradient(#7c3aed ${usedPct}%, #e5e7eb 0)`,
                  }}
                  aria-label={`Storage used ${usedPct}%`}
                />
                <div className="text-sm">
                  <div className="flex items-center gap-2">
                    <span className="inline-block size-3 rounded-full bg-violet-600" />
                    <span>Data Uploaded (GBs)</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="inline-block size-3 rounded-full bg-gray-300" />
                    <span>Available Storage (GBs)</span>
                  </div>

                  <div className="mt-3 text-lg">
                    <span className="font-semibold text-violet-700">
                      {usedGB} GB
                    </span>{' '}
                    Used
                  </div>
                  <div className="text-gray-500">
                    {(totalGB - usedGB).toFixed(1)} GB Available
                  </div>
                </div>
              </div>

              {/* docs table */}
              <div className="mt-6 overflow-hidden rounded-xl border border-gray-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-violet-50 text-violet-700">
                    <tr>
                      <th className="px-4 py-3">Document ID</th>
                      <th className="px-4 py-3">Title</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {docs.map((d) => (
                      <tr key={d.id} className="border-t">
                        <td className="px-4 py-3">{d.id}</td>
                        <td className="px-4 py-3">{d.title}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">
                            {d.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <button className="size-9 inline-flex items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50">
                              <Download className="size-4" />
                            </button>
                            <button className="size-9 inline-flex items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50">
                              <CloudUpload className="size-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Authorization Request */}
            <div className="rounded-2xl border-2 border-dashed border-orange-300 bg-white p-6">
              <h2 className="text-xl text-violet-700 font-semibold mb-4">
                Authorization Request
              </h2>

              <div className="overflow-hidden rounded-xl border border-gray-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-violet-50 text-violet-700">
                    <tr>
                      {/* <th className="px-2 py-3">Check</th> */}
                      <th className="px-4 py-3">Module</th>
                      <th className="px-7 py-3">Permission</th>
                      <th className="px-7 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {authRows.map((row) => {
                      const moduleKey = moduleKeyFromLabel(row.label);
                      const userActions = actionsForModule(
                        userPerms,
                        moduleKey
                      );
                      const maxMode = maxModeFromActions(userActions);
                      const allowedOptions: Mode[] = maxMode
                        ? optionsUpTo(maxMode)
                        : ALL_MODES;
                      const effectiveValue: Mode = allowedOptions.includes(
                        row.mode
                      )
                        ? row.mode
                        : allowedOptions[allowedOptions.length - 1];

                      const disableSend = shouldDisableSend(
                        userPerms,
                        moduleKey
                      );

                      return (
                        <tr key={row.id} className="border-t">
                          <td className="px-4 py-3">{row.label}</td>

                          <td className="px-6 py-3">
                            <select
                              className="h-9 rounded-md border border-gray-300 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                              value={effectiveValue}
                              onChange={(e) =>
                                setAuthMode(row.id, e.target.value as Mode)
                              }
                            >
                              {allowedOptions.map((opt) => (
                                <option key={opt}>{opt}</option>
                              ))}
                            </select>
                          </td>

                          <td className="px-2 py-3">
                            <div className="flex justify-end">
                              <button
                                onClick={() =>
                                  sendAuth({ ...row, mode: effectiveValue })
                                }
                                className="inline-flex items-center gap-2 rounded-md bg-violet-500 px-4 py-2 text-white shadow hover:bg-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-400 disabled:opacity-50"
                                disabled={disableSend}
                                title={
                                  disableSend
                                    ? 'You already have permission(s) for this module.'
                                    : 'Send permission request'
                                }
                              >
                                <Send className="size-4" /> Send
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          {/* /Right column */}
        </div>
      </div>
    </div>
  );
}

export default UserSettings;
