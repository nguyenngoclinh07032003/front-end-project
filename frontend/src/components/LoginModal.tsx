import { useState, useEffect, useRef } from 'react';
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import Icon from './Icon';
import { loginUserWithPhone, setStoredUser } from '../services/auth';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [error, setError] = useState('');
  const [step, setStep] = useState<'phone' | 'otp' | 'staff'>('phone');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(60);
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [loginSuccess, setLoginSuccess] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setError('');
      setLoginSuccess(null);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Countdown for OTP
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (step === 'otp' && countdown > 0) {
      timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [step, countdown]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePhoneSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanPhone = phoneNumber.replace(/\s+/g, '');
    const phoneRegex = /(84|0[3|5|7|8|9])+([0-9]{8})\b/;

    if (!cleanPhone) {
      setError('Vui lòng nhập số điện thoại');
      return;
    }

    if (!phoneRegex.test(cleanPhone)) {
      setError('Số điện thoại không hợp lệ (Vui lòng nhập 10 chữ số)');
      return;
    }

    setError('');
    setStep('otp');
    setCountdown(60);
    setOtp(['', '', '', '', '', '']);
    setTimeout(() => {
      otpInputsRef.current[0]?.focus();
    }, 100);
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) {
      value = value.slice(-1);
    }
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto move to next input
    if (value && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  const handleOtpSubmit = (e: FormEvent) => {
    e.preventDefault();
    const fullOtp = otp.join('');
    if (fullOtp.length < 6) {
      setError('Vui lòng nhập đủ 6 chữ số mã xác thực');
      return;
    }

    // Login user and store profile
    loginUserWithPhone(phoneNumber);
    setError('');
    setLoginSuccess(`Đăng nhập thành công với số điện thoại ${phoneNumber}!`);
    setTimeout(() => {
      onClose();
      setStep('phone');
      setPhoneNumber('');
      setLoginSuccess(null);
      window.location.href = '/profile';
    }, 1000);
  };

  const handleStaffSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!staffEmail || !staffPassword) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu');
      return;
    }

    setStoredUser({
      name: staffEmail.split('@')[0],
      phone: '0986003022',
      email: staffEmail,
      gender: 'male',
      birthday: '01/01/1990',
      points: 50,
      role: 'TECHNICIAN',
    });

    setError('');
    setLoginSuccess(`Đăng nhập thành công với tài khoản nhân viên ${staffEmail}!`);
    setTimeout(() => {
      onClose();
      setStep('phone');
      setStaffEmail('');
      setStaffPassword('');
      setLoginSuccess(null);
      window.location.href = '/profile';
    }, 1000);
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="login-modal-card">
        {/* Close Button */}
        <button
          type="button"
          className="login-modal-close"
          onClick={onClose}
          aria-label="Đóng cửa sổ đăng nhập"
        >
          <Icon name="close" />
        </button>

        {/* Header */}
        <h2 id="login-modal-title" className="login-modal-title">
          {step === 'staff' ? 'Đăng nhập nội bộ' : 'Đăng nhập'}
        </h2>

        {loginSuccess ? (
          <div className="login-success-state">
            <Icon name="check_circle" className="text-emerald-500 text-5xl mb-3" />
            <p className="login-success-text">{loginSuccess}</p>
          </div>
        ) : step === 'phone' ? (
          /* STEP 1: Phone input exactly like Image 2 */
          <form onSubmit={handlePhoneSubmit} className="login-form">
            <div className={`login-input-group ${error ? 'has-error' : ''}`}>
              <Icon name="smartphone" className="login-input-icon" />
              <input
                ref={inputRef}
                type="tel"
                className="login-input-field"
                placeholder="Nhập số điện thoại mua hàng"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  if (error) setError('');
                }}
                maxLength={12}
                autoComplete="tel"
              />
            </div>

            {error && <p className="login-error-msg">{error}</p>}

            <button type="submit" className="login-submit-btn">
              TIẾP TỤC
            </button>

            <div className="login-modal-footer">
              <button
                type="button"
                className="login-switch-mode-btn"
                onClick={() => {
                  setStep('staff');
                  setError('');
                }}
              >
                <Icon name="badge" className="text-base" />
                <span>Nhân viên / Kỹ thuật viên đăng nhập tại đây</span>
              </button>
            </div>
          </form>
        ) : step === 'otp' ? (
          /* STEP 2: OTP Verification */
          <form onSubmit={handleOtpSubmit} className="login-form">
            <p className="login-otp-description">
              Mã xác thực đã được gửi tới số <strong>{phoneNumber}</strong>
            </p>

            <div className="otp-inputs-grid">
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    otpInputsRef.current[i] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  className="otp-digit-input"
                  value={digit}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(i, e)}
                />
              ))}
            </div>

            {error && <p className="login-error-msg">{error}</p>}

            <button type="submit" className="login-submit-btn">
              XÁC NHẬN
            </button>

            <div className="login-otp-actions">
              {countdown > 0 ? (
                <span className="otp-countdown">Gửi lại mã sau ({countdown}s)</span>
              ) : (
                <button
                  type="button"
                  className="otp-resend-btn"
                  onClick={() => {
                    setCountdown(60);
                    setError('');
                  }}
                >
                  Gửi lại mã OTP
                </button>
              )}
              <button
                type="button"
                className="otp-change-phone-btn"
                onClick={() => {
                  setStep('phone');
                  setError('');
                }}
              >
                Đổi số điện thoại khác
              </button>
            </div>
          </form>
        ) : (
          /* STEP 3: Staff Login (Technician, Admin, Manager, Office Staff) */
          <form onSubmit={handleStaffSubmit} className="login-form">
            <div className="login-input-group">
              <Icon name="mail" className="login-input-icon" />
              <input
                type="email"
                className="login-input-field"
                placeholder="Email nhân viên / kỹ thuật"
                value={staffEmail}
                onChange={(e) => {
                  setStaffEmail(e.target.value);
                  if (error) setError('');
                }}
              />
            </div>

            <div className="login-input-group mt-3">
              <Icon name="lock" className="login-input-icon" />
              <input
                type="password"
                className="login-input-field"
                placeholder="Mật khẩu"
                value={staffPassword}
                onChange={(e) => {
                  setStaffPassword(e.target.value);
                  if (error) setError('');
                }}
              />
            </div>

            {error && <p className="login-error-msg">{error}</p>}

            <button type="submit" className="login-submit-btn">
              ĐĂNG NHẬP HỆ THỐNG
            </button>

            <div className="login-modal-footer">
              <button
                type="button"
                className="login-switch-mode-btn"
                onClick={() => {
                  setStep('phone');
                  setError('');
                }}
              >
                <Icon name="arrow_back" className="text-base" />
                <span>Quay lại đăng nhập khách hàng</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
