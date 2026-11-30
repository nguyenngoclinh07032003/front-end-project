import { useEffect, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  Eye,
  EyeOff,
  LoaderCircleIcon,
  ShieldCheck,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { getSigninSchema, SigninSchemaType } from '../forms/signin-schema';

export function SignInPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, login2fa } = useAuth();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 2FA Challenge state (Stored strictly in React state - NEVER in localStorage)
  const [twoFactorChallenge, setTwoFactorChallenge] = useState<{
    challengeToken: string;
    expiresInSeconds: number;
  } | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [twoFactorSecondsLeft, setTwoFactorSecondsLeft] = useState(300);

  const form = useForm<SigninSchemaType>({
    resolver: zodResolver(getSigninSchema()),
    defaultValues: {
      identifier: '',
      password: '',
      rememberMe: true,
    },
  });

  // Countdown timer for 2FA challenge (5 minutes = 300s)
  useEffect(() => {
    if (!twoFactorChallenge) return;

    setTwoFactorSecondsLeft(twoFactorChallenge.expiresInSeconds || 300);

    const interval = setInterval(() => {
      setTwoFactorSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setTwoFactorChallenge(null);
          setErrorMessage(
            'Mã không đúng hoặc phiên đã hết hạn. Vui lòng đăng nhập lại.',
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [twoFactorChallenge]);

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  async function onSubmit(values: SigninSchemaType) {
    try {
      setIsProcessing(true);
      setErrorMessage(null);

      // Sign in using InJ Auth Context
      const result = await login(values.identifier.trim(), values.password, 'web');

      // Check if 2FA is required before touching accessToken
      if (result && 'twoFactorRequired' in result && result.twoFactorRequired) {
        setTwoFactorChallenge({
          challengeToken: result.challengeToken,
          expiresInSeconds: result.expiresInSeconds || 300,
        });
        setTwoFactorCode('');
        return;
      }

      // If 2FA not required, navigate to 'next' destination or default to home dashboard
      const nextPath = searchParams.get('next') || '/';
      navigate(nextPath, { replace: true });
    } catch (err: any) {
      if (err?.message === 'CUSTOMER_ROLE_BLOCKED') {
        navigate('/error/404', { replace: true });
        return;
      }

      console.error('Sign-in error:', err);

      const status = err?.response?.status;
      const data = err?.response?.data;

      if (status === 401) {
        setErrorMessage('Email hoặc mật khẩu không đúng');
      } else if (status === 403) {
        const code = data?.code;
        if (code === 'ACCOUNT_LOCKED') {
          setErrorMessage('Tài khoản đã bị khóa, vui lòng liên hệ quản trị viên.');
        } else if (code === 'ACCOUNT_INACTIVE') {
          setErrorMessage('Tài khoản đã ngừng hoạt động, vui lòng liên hệ quản trị viên.');
        } else {
          setErrorMessage(data?.message || 'Từ chối truy cập vào tài khoản này.');
        }
      } else if (status === 429) {
        setErrorMessage(
          'Quá nhiều yêu cầu đăng nhập. Vui lòng thử lại sau vài phút.',
        );
      } else if (status === 400 && Array.isArray(data?.message)) {
        setErrorMessage(data.message.join(', '));
      } else if (status >= 500) {
        setErrorMessage('Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.');
      } else {
        setErrorMessage(
          data?.message || err?.message || 'Đăng nhập thất bại. Vui lòng thử lại.',
        );
      }
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle 2FA verification code submission
  async function handleTwoFactorSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!twoFactorChallenge || !twoFactorCode.trim()) return;

    try {
      setIsProcessing(true);
      setErrorMessage(null);

      // Submit 2FA code (TOTP 6 digits or 10-character recovery code)
      await login2fa(twoFactorChallenge.challengeToken, twoFactorCode.trim());

      // If successful, navigate to destination
      const nextPath = searchParams.get('next') || '/';
      navigate(nextPath, { replace: true });
    } catch (err: any) {
      if (err?.message === 'CUSTOMER_ROLE_BLOCKED') {
        navigate('/error/404', { replace: true });
        return;
      }

      console.error('2FA verification error:', err);
      const status = err?.response?.status;

      // 401 for all cases (expired challenge, invalid code, used code, max guesses)
      // Display exact required message and return completely to login screen
      if (status === 401) {
        setErrorMessage('Mã không đúng hoặc phiên đã hết hạn. Vui lòng đăng nhập lại.');
        setTwoFactorChallenge(null);
        setTwoFactorCode('');
      } else {
        setErrorMessage(
          err?.response?.data?.message || 'Xác thực không thành công. Vui lòng thử lại.',
        );
      }
    } finally {
      setIsProcessing(false);
    }
  }

  // If in 2FA Challenge step, render 2FA verification form
  if (twoFactorChallenge) {
    return (
      <div className="block w-full space-y-5">
        <div className="text-center space-y-2 pb-2">
          <div className="inline-flex items-center justify-center size-12 rounded-full bg-primary/10 text-primary mx-auto mb-1">
            <ShieldCheck className="size-6" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Xác thực hai lớp (2FA)</h1>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            Nhập mã gồm 6 chữ số từ ứng dụng xác thực (Authenticator) hoặc mã khôi phục của bạn.
          </p>
        </div>

        {/* Countdown timer alert */}
        <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground bg-muted/40 py-2 px-3 rounded-md border border-border/50">
          <Clock className="size-3.5 text-primary" />
          <span>Phiên xác thực hết hạn sau:</span>
          <span className="font-semibold text-foreground font-mono text-xs">
            {formatCountdown(twoFactorSecondsLeft)}
          </span>
        </div>

        {errorMessage && (
          <Alert
            variant="destructive"
            appearance="light"
            onClose={() => setErrorMessage(null)}
          >
            <AlertIcon>
              <AlertCircle />
            </AlertIcon>
            <AlertTitle>{errorMessage}</AlertTitle>
          </Alert>
        )}

        <form onSubmit={handleTwoFactorSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="2fa-code" className="text-sm font-medium text-foreground">
                Mã xác thực
              </label>
            </div>
            <Input
              id="2fa-code"
              placeholder="Nhập mã 6 số hoặc mã khôi phục"
              value={twoFactorCode}
              onChange={(e) => setTwoFactorCode(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              className="text-center font-mono tracking-widest text-base"
              disabled={isProcessing}
            />
            <p className="text-xs text-muted-foreground">
              Nhận cả mã 6 số hoặc mã khôi phục (dạng ABCD-EFGHJK). Cho phép dán trực tiếp.
            </p>
          </div>

          <div className="space-y-2 pt-2">
            <Button
              type="submit"
              className="w-full"
              disabled={isProcessing || !twoFactorCode.trim()}
            >
              {isProcessing ? (
                <span className="flex items-center gap-2">
                  <LoaderCircleIcon className="h-4 w-4 animate-spin" /> Đang xác thực...
                </span>
              ) : (
                'Xác nhận đăng nhập'
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              className="w-full gap-1.5 cursor-pointer"
              disabled={isProcessing}
              onClick={() => {
                setTwoFactorChallenge(null);
                setTwoFactorCode('');
                setErrorMessage(null);
              }}
            >
              <ArrowLeft className="size-4" />
              Quay lại đăng nhập
            </Button>
          </div>
        </form>
      </div>
    );
  }

  // Standard Username / Password sign-in form
  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="block w-full space-y-5"
      >
        <div className="text-center space-y-1 pb-3">
          <h1 className="text-2xl font-semibold tracking-tight">Đăng Nhập</h1>
          <p className="text-sm text-muted-foreground">
            Nhập thông tin xác thực của bạn để truy cập tài khoản
          </p>
        </div>

        {errorMessage && (
          <Alert
            variant="destructive"
            appearance="light"
            onClose={() => setErrorMessage(null)}
          >
            <AlertIcon>
              <AlertCircle />
            </AlertIcon>
            <AlertTitle>{errorMessage}</AlertTitle>
          </Alert>
        )}

        <FormField
          control={form.control}
          name="identifier"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email hoặc tên đăng nhập</FormLabel>
              <FormControl>
                <Input
                  placeholder="Nhập email hoặc tên đăng nhập"
                  type="text"
                  autoComplete="username"
                  autoFocus
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <div className="flex justify-between items-center gap-2.5">
                <FormLabel>Mật Khẩu</FormLabel>
              </div>
              <div className="relative">
                <Input
                  placeholder="Nhập mật khẩu..."
                  type={passwordVisible ? 'text' : 'password'}
                  autoComplete="current-password"
                  {...field}
                />
                <Button
                  type="button"
                  variant="ghost"
                  mode="icon"
                  onClick={() => setPasswordVisible(!passwordVisible)}
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                >
                  {passwordVisible ? (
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

        <FormField
          control={form.control}
          name="rememberMe"
          render={({ field }) => (
            <FormItem className="flex flex-col space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <FormLabel className="text-sm font-normal cursor-pointer">
                    Ghi nhớ tài khoản
                  </FormLabel>
                </div>
              </div>
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" disabled={isProcessing}>
          {isProcessing ? (
            <span className="flex items-center gap-2">
              <LoaderCircleIcon className="h-4 w-4 animate-spin" /> Signing
              in...
            </span>
          ) : (
            'Đăng Nhập'
          )}
        </Button>
      </form>
    </Form>
  );
}
