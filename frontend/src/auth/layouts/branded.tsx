import { Link, Outlet } from 'react-router';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Card, CardContent } from '@/components/ui/card';

export function BrandedLayout() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center grow overflow-hidden bg-gradient-to-b from-muted/50 via-background to-background px-4 py-8 sm:px-6 lg:p-10">
      {/* Subtle ambient background accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl dark:bg-primary/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,hsl(var(--border)/0.45)_1px,transparent_0)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_60%,transparent_100%)]"
      />

      <div className="relative z-10 flex w-full max-w-[430px] flex-col items-center">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link to="/" className="transition-opacity hover:opacity-90">
            <img
              src={toAbsoluteUrl('/media/app/LogoHRMSS.png')}
              className="h-20 w-auto max-w-full shrink-0 object-contain dark:hidden"
              alt="Logo HRMSS"
            />
            <img
              src={toAbsoluteUrl('/media/app/logoHRMSS_dark.png')}
              className="hidden h-20 w-auto max-w-full shrink-0 object-contain dark:block"
              alt="Logo HRMSS"
            />
          </Link>
          <p className="mt-2 text-xs font-medium tracking-wide text-muted-foreground">
            Hệ thống Quản lý Dịch vụ Sửa chữa &amp; Bảo dưỡng
          </p>
        </div>

        <Card className="w-full overflow-hidden rounded-2xl border border-border/80 bg-card/95 shadow-lg shadow-black/[0.04] backdrop-blur-sm dark:shadow-black/25">
          <div className="h-1 w-full bg-gradient-to-r from-primary/60 via-primary to-primary/60" />
          <CardContent className="p-6 sm:p-8">
            <Outlet />
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-xs text-muted-foreground/80">
          © {new Date().getFullYear()} HRMSS · Cổng quản trị &amp; vận hành nội bộ
        </p>
      </div>
    </div>
  );
}
