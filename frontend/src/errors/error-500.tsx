import { Fragment } from 'react/jsx-runtime';
import { Link } from 'react-router';
import { Home, RefreshCw } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function Error500() {
  return (
    <Fragment>
      <div className="mb-8">
        <img
          src={toAbsoluteUrl('/media/illustrations/20.svg')}
          className="dark:hidden max-h-[160px]"
          alt="500 Lỗi máy chủ"
        />
        <img
          src={toAbsoluteUrl('/media/illustrations/20-dark.svg')}
          className="hidden dark:block max-h-[160px]"
          alt="500 Lỗi máy chủ"
        />
      </div>

      <Badge variant="destructive" appearance="outline" className="mb-3">
        500 • Lỗi hệ thống
      </Badge>

      <h3 className="text-2xl font-semibold text-mono text-center mb-2">
        Đã xảy ra sự cố từ máy chủ
      </h3>

      <p className="text-sm text-center text-muted-foreground max-w-md mb-8">
        Hệ thống đang gặp trục trặc tạm thời. Vui lòng tải lại trang sau ít phút
        hoặc quay về trang chủ.
      </p>

      <div className="flex items-center gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => window.location.reload()}
          className="gap-1.5"
        >
          <RefreshCw className="size-4" />
          Tải lại trang
        </Button>
        <Button asChild size="sm" className="gap-1.5">
          <Link to="/">
            <Home className="size-4" />
            Về trang chủ
          </Link>
        </Button>
      </div>
    </Fragment>
  );
}
