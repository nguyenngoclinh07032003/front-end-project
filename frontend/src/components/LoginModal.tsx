import { useState, useEffect, useRef } from 'react';
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import Icon from './Icon';
// DEMO AUTH: Xóa import này và các nhánh demo khi tích hợp API xác thực thật.
import { DEMO_AUTH_ENABLED, DEMO_OTP, DEMO_STAFF_EMAIL, DEMO_STAFF_PASSWORD, loginDemoCustomer, loginDemoStaff } from '../services/demoAuth';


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

  // Đưa con trỏ vào ô nhập khi mở cửa sổ
  useEffect(() => {
    if (isOpen) {
      setStep('phone');
      setOtp(['', '', '', '', '', '']);
      setStaffPassword('');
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

  // Đếm ngược thời gian gửi lại mã OTP
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (step === 'otp' && countdown > 0) {
      timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [step, countdown]);

  // Đóng cửa sổ khi nhấn phím Escape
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
    const phoneRegex = /^(?:0[35789][0-9]{8}|84[35789][0-9]{8})$/;

    if (!cleanPhone) {
      setError('Vui lòng nhập số điện thoại');
      return;
    }

    if (!phoneRegex.test(cleanPhone)) {
      setError('Số điện thoại không hợp lệ (Vui lòng nhập 10 chữ số)');
      return;
    }

    // DEMO AUTH: Thay bằng API yêu cầu gửi mã OTP thật.
    if (!DEMO_AUTH_ENABLED) {
      setError('Đăng nhập bằng OTP chưa khả dụng. Hệ thống xác thực chưa được kết nối.');
      return;
    }
    setPhoneNumber(cleanPhone);
    setOtp(['', '', '', '', '', '']);
    setError('');
    setCountdown(60);
    setStep('otp');
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    if (value.length > 1) {
      value = value.slice(-1);
    }
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Tự động chuyển sang ô nhập tiếp theo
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

    // DEMO AUTH: Thay bằng API xác nhận OTP và phiên đăng nhập thật từ máy chủ.
    try {
      loginDemoCustomer(phoneNumber, fullOtp);
      window.location.assign('/profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đăng nhập demo.');
    }
  };

  const handleStaffSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!staffEmail || !staffPassword) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu');
      return;
    }

    // DEMO AUTH: Thay bằng API đăng nhập nhân viên thật.
    try {
      loginDemoStaff(staffEmail, staffPassword);
      window.location.assign('/profile');
    } catch (err) {
      setError(DEMO_AUTH_ENABLED && err instanceof Error ? err.message : 'Đăng nhập nội bộ chưa khả dụng.');
    }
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
        {/* Nút đóng cửa sổ */}
        <button
          type="button"
          className="login-modal-close"
          onClick={onClose}
          aria-label="Đóng cửa sổ đăng nhập"
        >
          <Icon name="close" />
        </button>

        {/* Tiêu đề */}
        <h2 id="login-modal-title" className="login-modal-title">
          {step === 'staff' ? 'Đăng nhập nội bộ' : 'Đăng nhập'}
        </h2>

        {/* DEMO AUTH: Xóa thông báo tài khoản thử nghiệm sau khi tích hợp API thật. */}
        {DEMO_AUTH_ENABLED && (
          <p role="status" style={{ padding: '12px', background: '#fff7ed', color: '#9a3412', borderRadius: '8px', fontSize: '13px', overflowWrap: 'anywhere' }}>
            <strong>ĐĂNG NHẬP DEMO — không gửi SMS</strong><br />
            {step === 'staff' ? `Email: ${DEMO_STAFF_EMAIL} · Mật khẩu: ${DEMO_STAFF_PASSWORD}` : `OTP demo: ${DEMO_OTP}`}
          </p>
        )}

        {loginSuccess ? (
          <div className="login-success-state">
            <Icon name="check_circle" className="text-emerald-500 text-5xl mb-3" />
            <p className="login-success-text">{loginSuccess}</p>
          </div>
        ) : step === 'phone' ? (
          /* Bước 1: Nhập số điện thoại */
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
          /* Bước 2: Xác nhận mã OTP */
          <form onSubmit={handleOtpSubmit} className="login-form">
            <p className="login-otp-description">
              Mã OTP demo cho số <strong>{phoneNumber}</strong> (không gửi SMS)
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
                  aria-label={`Chữ số OTP ${i + 1}`}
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
                    setOtp(['', '', '', '', '', '']);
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
          /* Bước 3: Đăng nhập nhân viên hoặc kỹ thuật viên */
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
