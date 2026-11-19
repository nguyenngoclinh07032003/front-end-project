import {
  AlertCircle,
  AlertTriangle,
  Info,
  UserX,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { PayrollWarningCode } from '../types';

interface PayrollWarningBadgeProps {
  code: PayrollWarningCode;
}

export function PayrollWarningBadge({ code }: PayrollWarningBadgeProps) {
  let content = {
    label: '',
    description: '',
    variant: 'secondary' as const,
    className: '',
    icon: <AlertCircle className="size-3" />,
  };

  switch (code) {
    case 'NO_WEEKDAY_RATE':
      content = {
        label: 'Thiếu đơn giá ngày thường',
        description:
          'Nhân viên có ca làm ngày thường nhưng chưa được cấu hình đơn giá ca! Đang tính 0 ₫.',
        variant: 'secondary',
        className:
          'bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/15 font-medium',
        icon: <XCircle className="size-3 text-destructive" />,
      };
      break;

    case 'NO_SUNDAY_RATE':
      content = {
        label: 'Thiếu đơn giá chủ nhật',
        description:
          'Nhân viên có ca làm ngày Chủ nhật nhưng chưa được cấu hình đơn giá ca! Đang tính 0 ₫.',
        variant: 'secondary',
        className:
          'bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/15 font-medium',
        icon: <XCircle className="size-3 text-destructive" />,
      };
      break;

    case 'NO_APPROVED_SHIFTS':
      content = {
        label: 'Chưa có ca được duyệt',
        description:
          'Không tìm thấy ca làm việc nào ở trạng thái ĐÃ DUYỆT trong kỳ này. Có thể kế toán chưa duyệt ca.',
        variant: 'secondary',
        className:
          'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/15 font-medium',
        icon: <AlertTriangle className="size-3 text-amber-600 dark:text-amber-400" />,
      };
      break;

    case 'ALLOWANCE_CUT_BY_VIOLATIONS':
      content = {
        label: 'Cắt phụ cấp (vi phạm)',
        description:
          'Phụ cấp trách nhiệm đã bị cắt theo đúng quy định do số lần vi phạm vượt mức giới hạn cho phép trong kỳ.',
        variant: 'secondary',
        className:
          'bg-muted/80 text-muted-foreground border-border hover:bg-muted font-normal',
        icon: <Info className="size-3 text-muted-foreground" />,
      };
      break;

    case 'INACTIVE_ACCOUNT':
      content = {
        label: 'Tài khoản đã khóa',
        description:
          'Tài khoản này hiện đang bị khóa hoặc đã thôi việc nhưng vẫn phát sinh ca làm hoặc lỗi vi phạm trong kỳ.',
        variant: 'secondary',
        className:
          'bg-muted/80 text-muted-foreground border-border hover:bg-muted font-normal',
        icon: <UserX className="size-3 text-muted-foreground" />,
      };
      break;

    case 'NO_POSITION':
      content = {
        label: 'Chưa có chức vụ',
        description:
          'Nhân viên này chưa được gán chức vụ trong hồ sơ nhân sự. Đang tính đơn giá ca = 0 ₫.',
        variant: 'secondary',
        className:
          'bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/15 font-medium',
        icon: <XCircle className="size-3 text-destructive" />,
      };
      break;

    case 'NO_POSITION_POLICY':
      content = {
        label: 'Chức vụ chưa cấu hình lương',
        description:
          'Chức vụ của nhân viên này chưa được cấu hình chính sách lương. Đang tính đơn giá ca = 0 ₫.',
        variant: 'secondary',
        className:
          'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/15 font-medium',
        icon: <AlertTriangle className="size-3 text-amber-600 dark:text-amber-400" />,
      };
      break;

    default:
      return null;
  }

  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge
            variant={content.variant}
            className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 cursor-help transition-colors border ${content.className}`}
          >
            {content.icon}
            <span>{content.label}</span>
          </Badge>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs text-xs">
          <p>{content.description}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
