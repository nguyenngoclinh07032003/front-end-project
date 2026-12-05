import { useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff, LoaderCircleIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  getChangePasswordSchema,
  type ChangePasswordSchemaType,
} from '../forms/change-password-schema';

const fields = [
  {
    name: 'currentPassword',
    label: 'Mật khẩu hiện tại',
    autocomplete: 'current-password',
  },
  { name: 'newPassword', label: 'Mật khẩu mới', autocomplete: 'new-password' },
  {
    name: 'confirmPassword',
    label: 'Xác nhận mật khẩu mới',
    autocomplete: 'new-password',
  },
] as const;
export function ChangePasswordPage() {
  const { changePassword, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const [visible, setVisible] = useState<
    Partial<Record<keyof ChangePasswordSchemaType, boolean>>
  >({});
  const [error, setError] = useState('');
  const form = useForm<ChangePasswordSchemaType>({
    resolver: zodResolver(getChangePasswordSchema()),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });
  const pending = form.formState.isSubmitting;
  async function submit(values: ChangePasswordSchemaType) {
    setError('');
    try {
      await changePassword(values.currentPassword, values.newPassword);
      form.reset();
      toast.success('Đổi mật khẩu thành công. Vui lòng đăng nhập lại.');
      navigate('/auth/signin', { replace: true });
    } catch (e) {
      const parsed = parseApiError(e);
      setError(parsed.message);
      const fieldErrors = parsed.errors;
      if (fieldErrors && typeof fieldErrors === 'object' && !Array.isArray(fieldErrors)) {
        const mapping: Record<string, keyof ChangePasswordSchemaType> = {
          current_password: 'currentPassword',
          currentPassword: 'currentPassword',
          new_password: 'newPassword',
          newPassword: 'newPassword',
          confirm_password: 'confirmPassword',
          confirmPassword: 'confirmPassword',
        };
        for (const [field, message] of Object.entries(fieldErrors)) {
          const name = mapping[field];
          if (name && message) {
            form.setError(name, { message: String(message) });
          }
        }
      }
    }
  }
  if (loading)
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Đang kiểm tra phiên đăng nhập…
      </p>
    );
  if (!isAuthenticated)
    return (
      <Navigate to="/auth/signin?next=%2Fauth%2Fchange-password" replace />
    );
  return (
    <div className="mx-auto w-full max-w-md">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="space-y-5">
          <div className="space-y-1 pb-2 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">
              Đổi mật khẩu
            </h1>
            <p className="text-sm text-muted-foreground">
              Mật khẩu mới từ 8 đến 64 ký tự và khác mật khẩu hiện tại. Sau khi
              đổi, bạn cần đăng nhập lại.
            </p>
          </div>
          {error && (
            <Alert
              variant="destructive"
              appearance="light"
              onClose={() => setError('')}
            >
              <AlertIcon>
                <AlertCircle />
              </AlertIcon>
              <AlertTitle>{error}</AlertTitle>
            </Alert>
          )}
          {fields.map(({ name, label, autocomplete }) => (
            <FormField
              key={name}
              control={form.control}
              name={name}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{label}</FormLabel>
                  <div className="relative">
                    <FormControl>
                      <Input
                        {...field}
                        disabled={pending}
                        type={visible[name] ? 'text' : 'password'}
                        autoComplete={autocomplete}
                        placeholder={label}
                        className="pe-11"
                        maxLength={64}
                      />
                    </FormControl>
                    <Button
                      type="button"
                      variant="ghost"
                      mode="icon"
                      disabled={pending}
                      aria-label={`${visible[name] ? 'Ẩn' : 'Hiện'} ${label.toLowerCase()}`}
                      aria-pressed={!!visible[name]}
                      onClick={() =>
                        setVisible((previous) => ({
                          ...previous,
                          [name]: !previous[name],
                        }))
                      }
                      className="absolute end-0 top-0 h-full px-3 hover:bg-transparent"
                    >
                      {visible[name] ? (
                        <EyeOff className="text-muted-foreground" />
                      ) : (
                        <Eye className="text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? (
              <>
                <LoaderCircleIcon className="size-4 animate-spin" />
                Đang cập nhật…
              </>
            ) : (
              'Đổi mật khẩu'
            )}
          </Button>
          <div className="text-center text-sm">
            <Link to="/" className="text-muted-foreground hover:text-primary">
              Quay về bảng điều khiển
            </Link>
          </div>
        </form>
      </Form>
    </div>
  );
}
