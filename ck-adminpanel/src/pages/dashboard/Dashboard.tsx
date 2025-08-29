// src/components/UserDashboard.tsx
import { getItem } from '@/utils/storage';
import * as React from 'react';
import { useSelector } from 'react-redux';

type User = {
  name: string;
  role: string;
  lastLogin: string; // ISO date
};

type Announcement = {
  title: string;
  value: string;
};

export default function UserDashboard() {
  // ---- mock data (replace with API data) ----
  // const user: any = useSelector((state: any) => state.authState.user);
  const user: any = getItem('USER');
  console.log('user from redux state:', user);

  // const user: User = {
  //   name: 'Steven',
  //   role: 'Program Manager',
  //   lastLogin: '2025-01-09T09:00:00Z',
  // };

  const updatesCount = 0;
  const announcements: Announcement[] = [
    { title: 'Dealers Conference', value: 'Tuesday, January 21, 2025' },
    { title: 'IMS Release 1.2', value: 'Sunday, March 21, 2025' },
  ];

  // ---- helpers ----
  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: '2-digit',
    });

  return (
    <div className="w-full bg-gray-50 rounded-xl">
      {/* Header */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6">
        <div className="flex items-start justify-between">
          {/* Left: avatar + name/role */}
          <div className="flex items-center gap-4">
            <div className="size-14 rounded-full bg-violet-100 flex items-center justify-center">
              {/* simple avatar icon */}
              <svg
                viewBox="0 0 24 24"
                className="size-8 text-violet-500"
                fill="currentColor"
              >
                <path d="M12 12c2.76 0 5-2.46 5-5.5S14.76 1 12 1 7 3.46 7 6.5 9.24 12 12 12zm0 2c-4.42 0-8 2.46-8 5.5V22h16v-2.5c0-3.04-3.58-5.5-8-5.5z" />
              </svg>
            </div>
            <div className="pt-1">
              <h1 className="text-2xl font-semibold text-violet-700 leading-none capitalize">
                {user.fullname}
              </h1>
              <p className="text-sm text-gray-500 mt-1">{user.userRole}</p>
            </div>
          </div>

          {/* Right: Contact Admin */}
          {user.userRole !== 'SUPER_USER' && (
            <a
              href="mailto:admin@example.com?subject=Support%20Request"
              className="inline-flex items-center gap-2 rounded-md bg-violet-500 px-4 py-2 text-white shadow hover:bg-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-400"
            >
              <svg
                className="size-4"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden
              >
                <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
              </svg>
              Contact Admin
            </a>
          )}
        </div>
      </div>

      {/* Cards row */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pb-10 grid grid-cols-1 md:grid-cols-3 gap-5 h-full">
        {/* Card 1: Last Session */}
        <Card>
          <CardIcon />
          <h3 className="text-violet-700 font-semibold text-lg">
            Last Session
          </h3>
          <div className="mt-6 text-sm text-gray-600">
            <span className="font-semibold">Login Date :</span>{' '}
            {formatDate(user?.lastLogin)}
          </div>
          <div className="mt-6">
            <CircleButton aria-label="Back">
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="size-5"
                aria-hidden
              >
                <path d="M19 11H7.83l4.58-4.59L11 5l-7 7 7 7 1.41-1.41L7.83 13H19v-2z" />
              </svg>
            </CircleButton>
          </div>
        </Card>

        {/* Card 2: Updates */}
        <Card>
          <CardIcon />
          <h3 className="text-violet-700 font-semibold text-lg">Updates</h3>
          <div className="mt-6 text-sm text-gray-600">
            <span className="font-semibold">{updatesCount}</span> New documents
            uploaded
          </div>
          <div className="mt-6">
            <button className="rounded-md bg-violet-500 px-5 py-2 text-white shadow hover:bg-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-400">
              Explore
            </button>
          </div>
        </Card>

        {/* Card 3: Announcement */}
        <Card>
          <CardIcon />
          <h3 className="text-violet-700 font-semibold text-lg">
            Announcement
          </h3>
          <div className="mt-6 space-y-3 text-sm text-gray-700">
            {announcements.map((a) => (
              <div key={a.title}>
                <span className="font-semibold">{a.title}</span> : {a.value}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ---------- tiny UI helpers ---------- */

function Card({ children }: React.PropsWithChildren) {
  return (
    <div className="rounded-2xl bg-white shadow-sm border border-gray-200 p-6">
      {children}
    </div>
  );
}

function CardIcon() {
  return (
    <div className="mb-6 inline-flex items-center justify-center rounded-xl border-2 border-dashed border-violet-300 p-6 text-violet-400">
      {/* grid-like icon to mimic the screenshot */}
      <svg viewBox="0 0 24 24" className="size-8" fill="currentColor">
        <path d="M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 0h8v8h-8v-8z" />
      </svg>
    </div>
  );
}

function CircleButton({
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className="inline-flex size-10 items-center justify-center rounded-full border border-gray-300 text-gray-600 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-violet-400"
      {...props}
    >
      {children}
    </button>
  );
}
