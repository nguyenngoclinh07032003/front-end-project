import { Link, Outlet } from 'react-router';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Card, CardContent } from '@/components/ui/card';

export function BrandedLayout() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center grow p-6 lg:p-10">
      <div className="mb-6">
        <Link to="/">
          <img
            src={toAbsoluteUrl('/media/app/LogoHRMSS.png')}
            className="h-24 w-auto max-w-full shrink-0 object-contain dark:hidden"
            alt="Logo HRMSS"
          />
          <img
            src={toAbsoluteUrl('/media/app/logoHRMSS_dark.png')}
            className="h-24 w-auto max-w-full shrink-0 object-contain hidden dark:block"
            alt="Logo HRMSS"
          />
        </Link>
      </div>
      <Card className="w-full max-w-[420px] border border-border shadow-xs">
        <CardContent className="p-6 sm:p-8">
          <Outlet />
        </CardContent>
      </Card>
    </div>
  );
}
