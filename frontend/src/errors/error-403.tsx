import { Link } from 'react-router';
import { toAbsoluteUrl } from '@/lib/helpers';

export function Error403() {
  return (
    <>
      <div className="mb-10">
        <img
          src={toAbsoluteUrl('/media/illustrations/19.svg')}
          className="dark:hidden max-h-[160px]"
          alt="403 Forbidden"
        />
        <img
          src={toAbsoluteUrl('/media/illustrations/19-dark.svg')}
          className="hidden dark:block max-h-[160px]"
          alt="403 Forbidden"
        />
      </div>

      <span className="badge badge-destructive badge-outline mb-3">
        403 Truy cập bị từ chối
      </span>

      <h3 className="text-2xl font-semibold text-mono text-center mb-2">
        Bạn không có quyền truy cập chức năng này
      </h3>

      <div className="text-base text-center text-secondary-foreground mb-10">
        Vui lòng liên hệ quản trị viên để được cấp quyền hoặc&nbsp;
        <Link
          to="/"
          className="text-primary font-medium hover:text-primary-active"
        >
          Trở về Trang chủ
        </Link>
        .
      </div>
    </>
  );
}

