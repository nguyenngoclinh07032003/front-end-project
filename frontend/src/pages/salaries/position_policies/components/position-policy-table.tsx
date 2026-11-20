import { useState } from 'react';
import { Card, CardFooter, CardTable } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Briefcase,
  History,
  Loader2,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { usePositionCurrentPolicies } from '../api';
import { formatSalaryDate } from '../../common/formatters';
import { PositionPolicyFormDialog } from './position-policy-form-dialog';
import { PositionPolicyHistoryDialog } from './position-policy-history-dialog';
import type { PositionCurrentPolicyRow } from '../types';

interface Props {
  asOfDate?: string;
  canManage: boolean;
}

function formatVnd(val?: number | null): string {
  if (val === null || val === undefined) return '—';
  return `${new Intl.NumberFormat('vi-VN').format(val)} ₫`;
}

export function PositionPolicyTable({ asOfDate, canManage }: Props) {
  const {
    data: positions = [],
    isLoading,
    isFetching,
    refetch,
  } = usePositionCurrentPolicies(asOfDate);

  const [selectedPosition, setSelectedPosition] = useState<PositionCurrentPolicyRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const configuredCount = positions.filter((p) => p.policy !== null).length;

  return (
    <Card className="border border-border shadow-xs overflow-hidden">
      {/* Header toolbar */}
      <div className="p-4 sm:p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card">
        <div>
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Briefcase className="size-4 text-primary" />
            <span>2. Chính sách lương theo chức vụ</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Định mức đơn giá ca, phụ cấp và thưởng chuyên cần quy định theo từng chức vụ và vai trò.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1.5"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Tải lại</span>
          </Button>
        </div>
      </div>

      {/* Table */}
      <CardTable>
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted font-bold text-foreground text-xs uppercase tracking-wider select-none">
                <th className="py-2.5 px-4 min-w-[180px] border-e border-border">
                  Chức vụ & Vai trò
                </th>
                <th className="py-2.5 px-3 min-w-[120px] border-e border-border text-right">
                  Ngày thường
                </th>
                <th className="py-2.5 px-3 min-w-[120px] border-e border-border text-right">
                  Chủ nhật
                </th>
                <th className="py-2.5 px-3 min-w-[130px] border-e border-border text-right">
                  Phụ cấp trách nhiệm
                </th>
                <th className="py-2.5 px-3 min-w-[130px] border-e border-border text-right">
                  Thưởng chuyên cần
                </th>
                <th className="py-2.5 px-3 min-w-[120px] border-e border-border text-center">
                  Hiệu lực từ
                </th>
                <th className="py-2.5 px-4 min-w-[150px] text-center">
                  Thao tác
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="size-6 animate-spin text-primary" />
                      <span>Đang tải chính sách lương theo chức vụ...</span>
                    </div>
                  </td>
                </tr>
              ) : positions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-muted-foreground">
                    Chưa có danh sách chức vụ nào trong hệ thống.
                  </td>
                </tr>
              ) : (
                positions.map((row) => {
                  const policy = row.policy;
                  const isConfigured = Boolean(policy);

                  return (
                    <tr
                      key={row.position.id}
                      className={`hover:bg-muted/30 transition-colors ${
                        !isConfigured ? 'bg-amber-500/[0.02]' : ''
                      }`}
                    >
                      {/* Chức vụ */}
                      <td className="py-3 px-4 border-e border-border">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground text-xs">
                            {row.position.name}
                          </span>
                          {row.position.roleCode && (
                            <Badge variant="outline" size="xs" className="font-mono text-[10px]">
                              {row.position.roleCode}
                            </Badge>
                          )}
                        </div>
                      </td>

                      {/* Ngày thường */}
                      <td className="py-3 px-3 border-e border-border text-right font-mono">
                        {isConfigured ? (
                          <span className="font-semibold text-foreground">
                            {formatVnd(policy?.weekdayRate)}
                          </span>
                        ) : (
                          <Badge
                            variant="outline"
                            size="xs"
                            className="text-[10px] bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30"
                          >
                            Chưa cấu hình
                          </Badge>
                        )}
                      </td>

                      {/* Chủ nhật */}
                      <td className="py-3 px-3 border-e border-border text-right font-mono">
                        {isConfigured ? (
                          <span className="font-semibold text-foreground">
                            {formatVnd(policy?.sundayRate)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      {/* Phụ cấp */}
                      <td className="py-3 px-3 border-e border-border text-right font-mono">
                        {isConfigured ? (
                          <span>{formatVnd(policy?.allowance)}</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      {/* Thưởng chuyên cần */}
                      <td className="py-3 px-3 border-e border-border text-right font-mono">
                        {isConfigured ? (
                          policy?.attendanceBonus !== null && policy?.attendanceBonus !== undefined ? (
                            <span>{formatVnd(policy.attendanceBonus)}</span>
                          ) : (
                            <span className="text-muted-foreground italic text-[11px]">
                              Theo kỳ
                            </span>
                          )
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      {/* Hiệu lực từ */}
                      <td className="py-3 px-3 border-e border-border text-center font-mono text-[11px]">
                        {isConfigured && policy?.effectiveDate ? (
                          <span>{formatSalaryDate(policy.effectiveDate)}</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      {/* Thao tác */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {canManage && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs gap-1 border-primary/30 text-primary hover:bg-primary/10"
                              onClick={() => {
                                setSelectedPosition(row);
                                setFormOpen(true);
                              }}
                            >
                              <Plus className="size-3" />
                              <span>{isConfigured ? 'Đặt mức mới' : 'Thiết lập'}</span>
                            </Button>
                          )}

                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground"
                            onClick={() => {
                              setSelectedPosition(row);
                              setHistoryOpen(true);
                            }}
                          >
                            <History className="size-3" />
                            <span>Lịch sử</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </CardTable>

      {/* Footer */}
      <CardFooter className="py-3 px-5 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
        <span>
          Đã cấu hình: <strong className="text-foreground">{configuredCount}</strong> / {positions.length} chức vụ
        </span>
        <span className="text-[11px]">
          Chức vụ chưa có chính sách sẽ dùng đơn giá 0 kèm cảnh báo khi tính lương.
        </span>
      </CardFooter>

      {/* Form Dialog */}
      <PositionPolicyFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        positionRow={selectedPosition}
        onSuccess={() => {
          void refetch();
        }}
      />

      {/* History Dialog */}
      <PositionPolicyHistoryDialog
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        positionRow={selectedPosition}
        onAddNew={() => {
          setFormOpen(true);
        }}
      />
    </Card>
  );
}
