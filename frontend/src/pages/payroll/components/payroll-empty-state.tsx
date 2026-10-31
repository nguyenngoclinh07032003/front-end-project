import {
  AlertCircle,
  ArrowRight,
  Calculator,
  Calendar,
  Coins,
  FileQuestion,
  Plus,
  RefreshCw,
  UserCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export type EmptyStateType =
  | 'PERIOD_NOT_CONFIGURED'
  | 'NO_CLOSED_RECORDS'
  | 'NO_ELIGIBLE_USERS'
  | 'ALL_MISSING_RATES'
  | 'GENERIC_ERROR'
  | 'NO_SEARCH_RESULTS';

interface PayrollEmptyStateProps {
  type: EmptyStateType;
  errorMessage?: string;
  onRetry?: () => void;
  onPreviewClick?: () => void;
  payMonth?: number;
  payYear?: number;
}

export function PayrollEmptyState({
  type,
  errorMessage,
  onRetry,
  onPreviewClick,
  payMonth,
  payYear,
}: PayrollEmptyStateProps) {
  switch (type) {
    case 'PERIOD_NOT_CONFIGURED':
      return (
        <Card className="border border-blue-500/20 bg-blue-500/[0.02]">
          <CardContent className="p-8 sm:p-12 flex flex-col items-center justify-center text-center max-w-lg mx-auto">
            <div className="size-14 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4">
              <Calendar className="size-7" />
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-foreground mb-1.5">
              Kỳ lương tháng {payMonth}/{payYear} chưa được cấu hình
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground mb-6 leading-relaxed">
              Hệ thống cần có ngày bắt đầu - kết thúc và định mức thưởng chuyên cần của kỳ này
              để tính toán chính xác số tiền lương cho nhân viên.
            </p>
            <Button asChild className="gap-2">
              <Link to="/salaries/config/periods">
                <Plus className="size-4" />
                <span>Cấu hình Kỳ tính lương {payMonth}/{payYear}</span>
                <ArrowRight className="size-4 ml-1" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      );

    case 'NO_CLOSED_RECORDS':
      return (
        <Card className="border border-dashed border-border bg-muted/10">
          <CardContent className="p-8 sm:p-12 flex flex-col items-center justify-center text-center max-w-md mx-auto">
            <div className="size-14 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center mb-4">
              <Calculator className="size-7" />
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-foreground mb-1.5">
              Chưa có bảng lương nào được chốt cho kỳ {payMonth}/{payYear}
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground mb-6 leading-relaxed">
              Kỳ lương này chưa được chốt vào cơ sở dữ liệu. Bạn hãy bấm <strong>Tính nháp</strong>{' '}
              để hệ thống tổng hợp toàn bộ ca làm và bắt đầu quá trình soát lương.
            </p>
            {onPreviewClick && (
              <Button onClick={onPreviewClick} className="gap-2 shadow-xs">
                <Calculator className="size-4" />
                <span>Bắt đầu Tính nháp</span>
              </Button>
            )}
          </CardContent>
        </Card>
      );

    case 'NO_ELIGIBLE_USERS':
      return (
        <Card className="border border-amber-500/20 bg-amber-500/[0.02]">
          <CardContent className="p-8 sm:p-12 flex flex-col items-center justify-center text-center max-w-lg mx-auto">
            <div className="size-14 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4">
              <Users className="size-7" />
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-foreground mb-1.5">
              Chưa có nhân viên nào thuộc diện chấm công
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground mb-6 leading-relaxed">
              Bảng tính nháp trả về danh sách rỗng vì chưa có nhân sự nào được bật cờ{' '}
              <strong>"Yêu cầu chấm công"</strong> trong hồ sơ nhân viên.
            </p>
            <Button asChild variant="outline" className="gap-2">
              <Link to="/users">
                <UserCheck className="size-4" />
                <span>Quản lý Nhân sự & Cờ chấm công</span>
                <ArrowRight className="size-4 ml-1" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      );

    case 'ALL_MISSING_RATES':
      return (
        <Card className="border border-blue-500/20 bg-blue-500/[0.02]">
          <CardContent className="p-8 sm:p-12 flex flex-col items-center justify-center text-center max-w-lg mx-auto">
            <div className="size-14 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4">
              <Coins className="size-7" />
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-foreground mb-1.5">
              Chưa cấu hình đơn giá ca cho nhân sự
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground mb-6 leading-relaxed">
              Tất cả nhân viên trong kỳ đều chưa có đơn giá ca có hiệu lực tại ngày cuối kỳ, nên
              mọi ca làm việc đang được tính là 0 ₫. Vui lòng thiết lập đơn giá ca trước khi chốt.
            </p>
            <Button asChild className="gap-2">
              <Link to="/salaries/config/shift-rates">
                <Coins className="size-4" />
                <span>Cấu hình Đơn giá ca</span>
                <ArrowRight className="size-4 ml-1" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      );

    case 'NO_SEARCH_RESULTS':
      return (
        <div className="p-8 text-center text-muted-foreground flex flex-col items-center justify-center">
          <FileQuestion className="size-8 mb-2 opacity-50" />
          <p className="text-xs">Không tìm thấy nhân viên phù hợp với từ khóa tìm kiếm</p>
        </div>
      );

    case 'GENERIC_ERROR':
    default:
      return (
        <Card className="border border-destructive/30 bg-destructive/[0.02]">
          <CardContent className="p-8 sm:p-12 flex flex-col items-center justify-center text-center max-w-md mx-auto">
            <div className="size-14 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mb-4">
              <AlertCircle className="size-7" />
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-foreground mb-1.5">
              Không thể tải dữ liệu bảng lương
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground mb-6 leading-relaxed">
              {errorMessage || 'Đã có lỗi xảy ra khi liên lạc với máy chủ. Vui lòng thử lại.'}
            </p>
            {onRetry && (
              <Button onClick={onRetry} variant="outline" className="gap-2">
                <RefreshCw className="size-4" />
                <span>Thử lại</span>
              </Button>
            )}
          </CardContent>
        </Card>
      );
  }
}
