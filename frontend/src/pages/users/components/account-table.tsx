import { RefreshCw, UserPlus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { AccountRow } from '../account-record';

interface Props {
  accounts: AccountRow[];
  loading: boolean;
  error?: string;
  canCreate: boolean;
  onRefresh: () => void;
  onCreate: () => void;
}
export function AccountTable({
  accounts,
  loading,
  error,
  canCreate,
  onRefresh,
  onCreate,
}: Props) {
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <h2 className="font-semibold">Danh sách tài khoản</h2>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={onRefresh}
          >
            <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          {canCreate && (
            <Button size="sm" onClick={onCreate}>
              <UserPlus className="size-4" />
              Thêm tài khoản mới
            </Button>
          )}
        </div>
      </div>
      {error ? (
        <p role="alert" className="p-6 text-sm text-destructive">
          {error}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              {[
                'Tài khoản',
                'Họ và tên',
                'Email',
                'Số điện thoại',
                'Vai trò',
                'Trạng thái',
                'Ngày tạo',
              ].map((title) => (
                <TableHead key={title}>{title}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && accounts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center">
                  Đang tải tài khoản…
                </TableCell>
              </TableRow>
            ) : accounts.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-10 text-center text-muted-foreground"
                >
                  Chưa có tài khoản.
                </TableCell>
              </TableRow>
            ) : (
              accounts.map((account) => (
                <TableRow key={account.id}>
                  <TableCell className="font-medium">
                    {account.username || account.id}
                  </TableCell>
                  <TableCell>{account.fullName || '—'}</TableCell>
                  <TableCell>{account.email || '—'}</TableCell>
                  <TableCell>{account.phone || '—'}</TableCell>
                  <TableCell>{account.role || '—'}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        account.status === 'ACTIVE' ? 'success' : 'secondary'
                      }
                      appearance="light"
                    >
                      {account.status === 'ACTIVE'
                        ? 'Hoạt động'
                        : account.status || '—'}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {account.createdAt || '—'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}
