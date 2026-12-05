'use client';

import { LoaderCircleIcon } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';

export function ScreenLoader() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-background/85 backdrop-blur-xs transition-opacity duration-300 ease-in-out">
      <img
        className="h-12 w-auto max-w-none object-contain dark:hidden"
        src={toAbsoluteUrl('/media/app/LogoHRMSS.png')}
        alt="Logo HRMSS"
      />
      <img
        className="hidden h-12 w-auto max-w-none object-contain dark:block"
        src={toAbsoluteUrl('/media/app/logoHRMSS_dark.png')}
        alt="Logo HRMSS"
      />
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <LoaderCircleIcon className="size-4 animate-spin text-primary" />
        <span>Đang tải dữ liệu...</span>
      </div>
    </div>
  );
}
