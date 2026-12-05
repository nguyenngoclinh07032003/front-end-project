import { ReactNode } from 'react';

export function Toolbar({ children }: { children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3 px-4 sm:px-6">
      {children}
    </div>
  );
}

export function ToolbarHeading({ children }: { children?: ReactNode }) {
  return <div className="flex flex-col min-w-0">{children}</div>;
}

export function ToolbarActions({ children }: { children?: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>;
}
