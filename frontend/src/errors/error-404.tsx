import { Link, useNavigate } from 'react-router';
import { ArrowLeft, Home } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function Error404() {
  const navigate = useNavigate();

  return (
    <>
      <div className="mb-8">
        <img
          src={toAbsoluteUrl('/media/illustrations/19.svg')}
          className="dark:hidden max-h-[160px]"
          alt="404 Không tìm thấy trang"
        />
        <img
          src={toAbsoluteUrl('/media/illustrations/19-dark.svg')}
          className="hidden dark:block max-h-[160px]"
          alt="404 Không tìm thấy trang"
        />
      </div>

      <Badge variant="primary" appearance="outline" className="mb-3">
        404 • Không tìm thấy trang
      </Badge>

      <h3 className="text-2xl font-semibold text-mono text-center mb-2">
        Trang bạn tìm kiếm không tồn tại
      </h3>

      <p className="text-sm text-center text-muted-foreground max-w-md mb-8">
        Đường dẫn có thể đã bị thay đổi, xóa bỏ hoặc bạn nhập sai địa chỉ URL.
      </p>

      <div className="flex items-center gap-2.5">
        <Button variant="outline" size="sm" onClick={() => navigate(-1)} className="gap-1.5">
          <ArrowLeft className="size-4" />
          Quay lại
        </Button>
        <Button asChild size="sm" className="gap-1.5">
          <Link to="/">
            <Home className="size-4" />
            Về trang chủ
          </Link>
        </Button>
      </div>
    </>
  );
}
