import { useEffect, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ArrowBigUpDash,
  ArrowLeft,
  Clock,
  Eye,
  EyeOff,
  LoaderCircleIcon,
  Lock,
  LogIn,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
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
import { parseApiError } from '@/lib/api-error';
import { getSigninSchema, SigninSchemaType } from '../forms/signin-schema';

const REMEMBERED_IDENTIFIER_KEY = 'hrmss_remembered_identifier';

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith('/') || rawNext.startsWith('//')) {
    return '/';
  }
  return rawNext;
}

function getRememberedIdentifier(): string {
  try {
    return localStorage.getItem(REMEMBERED_IDENTIFIER_KEY) || '';
  } catch {
    return '';
  }
}

export function SignInPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, login2fa } = useAuth();
  const rememberedIdentifier = getRememberedIdentifier();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRateLimited, setIsRateLimited] = useState(false);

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
      identifier: rememberedIdentifier,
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
      setIsRateLimited(false);

      const normalizedIdentifier = values.identifier.trim();

      // Save or clear remembered identifier (never stores password)
      try {
        if (values.rememberMe) {
          localStorage.setItem(REMEMBERED_IDENTIFIER_KEY, normalizedIdentifier);
        } else {
          localStorage.removeItem(REMEMBERED_IDENTIFIER_KEY);
        }
      } catch {
        // Ignore storage errors
      }

      // Sign in using Auth Context
      const result = await login(normalizedIdentifier, values.password, 'web');

      // Check if 2FA is required before touching accessToken
      if (result && 'twoFactorRequired' in result && result.twoFactorRequired) {
        setTwoFactorChallenge({
          challengeToken: result.challengeToken,
          expiresInSeconds: result.expiresInSeconds || 300,
        });
        setTwoFactorCode('');
        return;
      }

      // If 2FA not required, navigate to safe 'next' destination or default dashboard
      navigate(getSafeNextPath(searchParams.get('next')), { replace: true });
    } catch (err: any) {
      if (err?.message === 'CUSTOMER_ROLE_BLOCKED') {
        navigate('/error/404', { replace: true });
        return;
      }

      console.error('Sign-in error:', err);

      const status = err?.response?.status;
      const data = err?.response?.data;
      const parsed = parseApiError(err);

      if (status === 401) {
        setErrorMessage('Email hoặc mật khẩu không đúng');
      } else if (status === 403) {
        const code = data?.code;
        if (code === 'ACCOUNT_LOCKED') {
          setErrorMessage('Tài khoản đã bị khóa, vui lòng liên hệ quản trị viên.');
        } else if (code === 'ACCOUNT_INACTIVE') {
          setErrorMessage('Tài khoản đã ngừng hoạt động, vui lòng liên hệ quản trị viên.');
        } else {
          setErrorMessage(parsed.message || 'Từ chối truy cập vào tài khoản này.');
        }
      } else if (status === 429 || data?.code === 'LOGIN_RATE_LIMIT') {
        setIsRateLimited(true);
        setErrorMessage(
          'Quá nhiều yêu cầu đăng nhập sai. Vui lòng thử lại sau vài phút hoặc đặt lại mật khẩu để đăng nhập ngay.',
        );
      } else if (status >= 500) {
        setErrorMessage('Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.');
      } else {
        setErrorMessage(parsed.message || 'Đăng nhập thất bại. Vui lòng thử lại.');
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
      setIsRateLimited(false);

      // Submit 2FA code (TOTP 6 digits or 10-character recovery code)
      await login2fa(twoFactorChallenge.challengeToken, twoFactorCode.trim());

      // If successful, navigate to safe destination
      navigate(getSafeNextPath(searchParams.get('next')), { replace: true });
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
        const parsed = parseApiError(err);
        setErrorMessage(parsed.message || 'Xác thực không thành công. Vui lòng thử lại.');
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
        <div
          className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs transition-colors ${
            twoFactorSecondsLeft <= 30
              ? 'border-destructive/30 bg-destructive/10 text-destructive'
              : twoFactorSecondsLeft <= 60
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                : 'border-border/60 bg-muted/40 text-muted-foreground'
          }`}
        >
          <Clock className="size-3.5 shrink-0" />
          <span>Phiên xác thực hết hạn sau:</span>
          <span className="font-mono text-xs font-semibold">
            {formatCountdown(twoFactorSecondsLeft)}
          </span>
        </div>

        {errorMessage && (
          <Alert
            variant="destructive"
            appearance="light"
            onClose={() => {
              setErrorMessage(null);
              setIsRateLimited(false);
            }}
          >
            <AlertIcon>
              <AlertCircle />
            </AlertIcon>
            <AlertTitle className="flex flex-col gap-1.5">
              <span>{errorMessage}</span>
              {isRateLimited && (
                <Link
                  to="/auth/reset-password"
                  className="text-xs font-semibold underline underline-offset-2 text-destructive hover:opacity-80 w-fit"
                >
                  Quên mật khẩu? Đặt lại để đăng nhập ngay →
                </Link>
              )}
            </AlertTitle>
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
              className="h-11 text-center font-mono tracking-widest text-base"
              disabled={isProcessing}
            />
            <p className="text-xs text-muted-foreground">
              Nhận cả mã 6 số hoặc mã khôi phục (dạng ABCD-EFGHJK). Cho phép dán trực tiếp.
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            <Button
              type="submit"
              className="h-10 w-full font-medium"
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
              className="h-10 w-full gap-1.5 cursor-pointer"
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
        <div className="text-center space-y-1.5 pb-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Đăng nhập
          </h1>
          <p className="text-sm text-muted-foreground">
            Dành cho quản trị viên, điều phối viên và nhân sự HRMSS
          </p>
        </div>

        {errorMessage && (
          <Alert
            variant="destructive"
            appearance="light"
            onClose={() => {
              setErrorMessage(null);
              setIsRateLimited(false);
            }}
          >
            <AlertIcon>
              <AlertCircle />
            </AlertIcon>
            <AlertTitle className="flex flex-col gap-1.5">
              <span>{errorMessage}</span>
              {isRateLimited && (
                <Link
                  to="/auth/reset-password"
                  className="text-xs font-semibold underline underline-offset-2 text-destructive hover:opacity-80 w-fit"
                >
                  Quên mật khẩu? Đặt lại để đăng nhập ngay →
                </Link>
              )}
            </AlertTitle>
          </Alert>
        )}

        <FormField
          control={form.control}
          name="identifier"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email hoặc tên đăng nhập</FormLabel>
              <FormControl>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/70" />
                  <Input
                    placeholder="Nhập email hoặc tên đăng nhập"
                    type="text"
                    autoComplete="username"
                    autoFocus={!rememberedIdentifier}
                    disabled={isProcessing}
                    className="h-10 ps-9"
                    {...field}
                    onChange={(e) => {
                      if (errorMessage) setErrorMessage(null);
                      field.onChange(e);
                    }}
                  />
                </div>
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
                <FormLabel>Mật khẩu</FormLabel>
                {capsLockOn && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                    <ArrowBigUpDash className="size-3" />
                    Caps Lock đang bật
                  </span>
                )}
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/70" />
                <Input
                  placeholder="Nhập mật khẩu"
                  type={passwordVisible ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoFocus={Boolean(rememberedIdentifier)}
                  disabled={isProcessing}
                  className="h-10 ps-9 pe-10"
                  {...field}
                  onChange={(e) => {
                    if (errorMessage) setErrorMessage(null);
                    field.onChange(e);
                  }}
                  onKeyUp={(e) => setCapsLockOn(e.getModifierState('CapsLock'))}
                  onBlur={(e) => {
                    setCapsLockOn(false);
                    field.onBlur();
                    void e;
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  mode="icon"
                  tabIndex={-1}
                  title={passwordVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  onClick={() => setPasswordVisible(!passwordVisible)}
                  className="absolute right-0 top-0 h-full px-3 py-2 text-muted-foreground hover:bg-transparent hover:text-foreground"
                >
                  {passwordVisible ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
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
                      disabled={isProcessing}
                    />
                  </FormControl>
                  <FormLabel className="text-sm font-normal text-muted-foreground cursor-pointer hover:text-foreground">
                    Ghi nhớ tên đăng nhập
                  </FormLabel>
                </div>
              </div>
            </FormItem>
          )}
        />

        <Button
          type="submit"
          className="h-10 w-full font-medium shadow-xs"
          disabled={isProcessing}
        >
          {isProcessing ? (
            <span className="flex items-center gap-2">
              <LoaderCircleIcon className="h-4 w-4 animate-spin" /> Đang đăng nhập...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <LogIn className="size-4" />
              Đăng nhập
            </span>
          )}
        </Button>

        <p className="pt-1 text-center text-xs text-muted-foreground">
          Quên mật khẩu hoặc cần cấp tài khoản? Liên hệ quản trị viên hệ thống.
        </p>
      </form>
    </Form>
  );
}
