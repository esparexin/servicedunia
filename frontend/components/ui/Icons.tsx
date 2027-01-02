import type { ReactNode } from 'react';

interface IconProps {
  className?: string;
}

function Svg({ className = 'w-4 h-4 shrink-0', children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function PencilIcon({ className }: IconProps) {
  return <Svg className={className}><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" /></Svg>;
}

export function EyeIcon({ className }: IconProps) {
  return <Svg className={className}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></Svg>;
}

export function CheckCircleIcon({ className }: IconProps) {
  return <Svg className={className}><circle cx="12" cy="12" r="9" /><path d="m9 12 2 2 4-4" /></Svg>;
}

export function DocumentIcon({ className }: IconProps) {
  return <Svg className={className}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6" /></Svg>;
}

export function ArchiveBoxIcon({ className }: IconProps) {
  return <Svg className={className}><rect width="20" height="5" x="2" y="3" rx="1" /><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" /><path d="M10 12h4" /></Svg>;
}

export function TrashIcon({ className }: IconProps) {
  return <Svg className={className}><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></Svg>;
}

export function PlusIcon({ className }: IconProps) {
  return <Svg className={className}><path d="M12 5v14M5 12h14" /></Svg>;
}

export function ArrowLeftIcon({ className }: IconProps) {
  return <Svg className={className}><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></Svg>;
}

export function CartIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <circle cx="9" cy="20" r="1" />
      <circle cx="17" cy="20" r="1" />
      <path d="M2 3h2.4l2.2 11.2a2 2 0 0 0 2 1.6h9.6a2 2 0 0 0 2-1.5L22 7H6" />
    </Svg>
  );
}

export function HomeIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
    </Svg>
  );
}

export function GridIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <rect width="7" height="7" x="3" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="14" rx="1" />
      <rect width="7" height="7" x="3" y="14" rx="1" />
    </Svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return <Svg className={className}><path d="M18 6 6 18M6 6l12 12" /></Svg>;
}

export function SearchIcon({ className }: IconProps) {
  return <Svg className={className}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>;
}

export function SortArrowsIcon({ className }: IconProps) {
  return <Svg className={className}><path d="m7 15 5 5 5-5" /><path d="m7 9 5-5 5 5" /></Svg>;
}

export function FilterIcon({ className }: IconProps) {
  return <Svg className={className}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" /></Svg>;
}

export function HistoryIcon({ className }: IconProps) {
  return <Svg className={className}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l4 2" /></Svg>;
}

export function GearIcon({ className }: IconProps) {
  return <Svg className={className}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" /></Svg>;
}

export function PhotoIcon({ className }: IconProps) {
  return <Svg className={className}><rect width="18" height="18" x="3" y="3" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" /></Svg>;
}

export function MenuIcon({ className }: IconProps) {
  return <Svg className={className}><path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h16" /></Svg>;
}

export function StatusIcon({ status, className = 'w-3.5 h-3.5 shrink-0' }: { status: string; className?: string }) {
  if (status === 'PUBLISHED') return <CheckCircleIcon className={className} />;
  if (status === 'ARCHIVED') return <ArchiveBoxIcon className={className} />;
  return <DocumentIcon className={className} />;
}
