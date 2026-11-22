import { useState } from 'react';
import { ShieldCheck, Clock, XCircle, Copy, Check, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { EWarrantyInfo } from '../types/order.types';

interface WarrantyCardProps {
  warranty: EWarrantyInfo;
  title?: string;
  isCompact?: boolean;
}

export function WarrantyCard({ warranty, title, isCompact = false }: WarrantyCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!warranty.warranty_code) return;
    void navigator.clipboard.writeText(warranty.warranty_code);
    setCopied(true);
    toast.success(`Đã sao chép mã bảo hành: ${warranty.warranty_code}`);
    setTimeout(() => setCopied(false), 2000);
  };

  const remaining = warranty.remaining_days ?? 0;
  const duration = warranty.warranty_days ?? 0;
  const elapsed = duration > 0 ? Math.max(0, duration - Math.max(0, remaining)) : 0;
  const progressPercent = duration > 0 ? Math.min(100, Math.round((elapsed / duration) * 100)) : 0;

  const renderBadge = () => {
    switch (warranty.status) {
      case 'VALID':
        return (
          <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 text-[11px]">
            <ShieldCheck className="size-3 mr-1" />
            Còn {remaining} ngày bảo hành
          </Badge>
        );
      case 'EXPIRING_SOON':
        return (
          <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/30 text-[11px]">
            <Clock className="size-3 mr-1" />
            {remaining === 0 ? 'Hôm nay là ngày cuối' : `Sắp hết hạn (còn ${remaining} ngày)`}
          </Badge>
        );
      case 'OUT_OF_WARRANTY':
        return (
          <Badge className="bg-rose-500/10 text-rose-600 border-rose-500/30 text-[11px]">
            <XCircle className="size-3 mr-1" />
            Đã hết hạn {Math.abs(remaining)} ngày
          </Badge>
        );
      case 'NONE':
        return (
          <Badge variant="outline" className="bg-muted text-muted-foreground border-border text-[11px]">
            <Clock className="size-3 mr-1" />
            Chờ nghiệm thu
          </Badge>
        );
      case 'NO_WARRANTY':
      default:
        return (
          <Badge variant="outline" className="bg-muted text-muted-foreground border-border text-[11px]">
            Không bảo hành
          </Badge>
        );
    }
  };

  if (warranty.status === 'NO_WARRANTY') {
    return (
      <div className="p-3 rounded-xl border border-border/80 bg-muted/20 text-xs text-muted-foreground flex items-center justify-between">
        <span>{title || 'Bảo hành điện tử'}: Dịch vụ trong đơn không áp dụng bảo hành.</span>
        {renderBadge()}
      </div>
    );
  }

  if (warranty.status === 'NONE') {
    return (
      <div className="p-3.5 rounded-xl border border-border/80 bg-card space-y-1.5 text-xs">
        <div className="flex items-center justify-between">
          <div className="font-semibold text-foreground flex items-center gap-1.5">
            <ShieldCheck className="size-4 text-muted-foreground" />
            <span>{title || 'Bảo hành điện tử'}</span>
          </div>
          <div>{renderBadge()}</div>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Bảo hành {duration} ngày, bắt đầu tính từ khi văn phòng lập biên bản nghiệm thu đạt (PASSED).
        </p>
      </div>
    );
  }

  if (isCompact) {
    return (
      <div className="p-3 rounded-xl border border-border/80 bg-card space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground font-medium">Mã BH:</span>
            <span className="font-mono font-bold text-primary">{warranty.warranty_code || '—'}</span>
            {warranty.warranty_code && (
              <button
                type="button"
                onClick={handleCopy}
                className="text-muted-foreground hover:text-foreground inline-flex ml-0.5"
                title="Sao chép mã bảo hành"
              >
                {copied ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
              </button>
            )}
          </div>
          <div>{renderBadge()}</div>
        </div>
        <div className="flex items-center justify-between text-[11px] text-muted-foreground font-mono">
          <span>Kích hoạt: {warranty.starts_at ? new Date(warranty.starts_at).toLocaleDateString('vi-VN') : '—'}</span>
          <span>Hết hạn: {warranty.expires_at ? new Date(warranty.expires_at).toLocaleDateString('vi-VN') : '—'}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-xl border border-border bg-card space-y-3 text-xs">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
            {warranty.status === 'OUT_OF_WARRANTY' ? (
              <ShieldAlert className="size-4 text-rose-600" />
            ) : (
              <ShieldCheck className="size-4" />
            )}
          </div>
          <div>
            <div className="font-semibold text-foreground flex items-center gap-1.5">
              <span>{title || 'Thẻ bảo hành điện tử (E-Warranty)'}:</span>
              <span className="font-mono text-primary font-bold">{warranty.warranty_code || '—'}</span>
              {warranty.warranty_code && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="text-muted-foreground hover:text-foreground inline-flex ml-0.5"
                  title="Sao chép mã bảo hành"
                >
                  {copied ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
                </button>
              )}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Gói bảo hành kỹ thuật: <strong className="text-foreground">{duration} ngày</strong>
            </div>
          </div>
        </div>
        <div>{renderBadge()}</div>
      </div>

      {/* Timeline & Progress Bar */}
      <div className="space-y-1.5 pt-1 border-t border-border/60">
        <div className="flex justify-between text-[11px] text-muted-foreground font-mono">
          <span>Kích hoạt: {warranty.starts_at ? new Date(warranty.starts_at).toLocaleDateString('vi-VN') : '—'}</span>
          <span>Hết hạn: {warranty.expires_at ? new Date(warranty.expires_at).toLocaleDateString('vi-VN') : '—'}</span>
        </div>
        <Progress value={progressPercent} className="h-1.5" />
      </div>

      {warranty.terms && (
        <p className="text-[11px] text-muted-foreground bg-muted/30 p-2 rounded-lg border border-border/50">
          <strong className="text-foreground">Phạm vi bảo hành: </strong>
          {warranty.terms}
        </p>
      )}
    </div>
  );
}
