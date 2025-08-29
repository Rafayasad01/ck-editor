import * as React from 'react';

type Props = {
  isOpen: boolean;
  anchorClassName?: string;
  onClose: () => void;
  children: React.ReactNode;
};

export default function InlinePopover({
  isOpen,
  onClose,
  children,
  anchorClassName,
}: Props) {
  if (!isOpen) return null;
  return (
    <div className={`relative ${anchorClassName || ''}`}>
      <div className="absolute right-0 z-20 mt-2 w-64 rounded-lg border border-gray-200 bg-white p-3 shadow-lg">
        {children}
        <button
          onClick={onClose}
          className="absolute -top-2 -right-2 size-6 rounded-full bg-gray-200 text-gray-600 hover:bg-gray-300"
          aria-label="Close"
        >
          ×
        </button>
      </div>
    </div>
  );
}
