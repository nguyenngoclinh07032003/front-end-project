import { useState, useEffect } from 'react';
import Icon from './Icon';
import LoginModal from './LoginModal';
import { getStoredUser, logoutUser } from '../services/auth';
import type { UserProfile } from '../services/auth';

const navigation = [
  ["Trang chủ", "/"],
  ["Dịch vụ", "/dich-vu"],
  ["Blog", "/blog"],
  ["Về chúng tôi", "/ve-chung-toi"],
  ["Quản trị", "/admin"],
];

function Brand({ dark = false }) {
  return (
    <a className="brand" href="/" aria-label="HRMSS — về trang chủ">
      <img
        className="brand-logo"
        src={dark ? "/logoHRMSS_dark.png" : "/LogoHRMSS.png"}
        alt="HRMSS — Cơ Điện Lạnh Minh Đức"
      />
    </a>
  );
}

export default function SiteHeader({ activePath = '/' }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => getStoredUser());
  const [isLoginOpen, setIsLoginOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname === '/dang-nhap' || window.location.search.includes('login=true');
    }
    return false;
  });

  useEffect(() => {
    const handleAuthChange = () => {
      setCurrentUser(getStoredUser());
    };
    window.addEventListener('hrmss_auth_change', handleAuthChange);
    return () => window.removeEventListener('hrmss_auth_change', handleAuthChange);
  }, []);

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Điều hướng chính">
            {navigation.map(([label, href]) => (
              <a
                key={href}
                href={href}
                aria-current={href === activePath ? "page" : undefined}
                className={href === activePath || (href === '/admin' && activePath.startsWith('/admin')) ? "active" : ""}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <a
              className="button button-primary header-download"
              href="/tai-ung-dung"
              aria-label="Tải ứng dụng HRMSS"
              aria-current={activePath === '/tai-ung-dung' ? 'page' : undefined}
            >
              <Icon name="download" />
              <span>Tải ứng dụng</span>
            </a>

            {/* Button Đăng nhập hoặc Thông tin tài khoản */}
            {currentUser ? (
              <a
                href="/profile"
                className="header-login-btn"
                style={{
                  background: '#eff6ff',
                  color: '#2563eb',
                  border: '1px solid #bfdbfe',
                  boxShadow: 'none',
                }}
                aria-label="Trang tài khoản cá nhân"
              >
                <Icon name="person" />
                <span>{currentUser.phone || 'Tài khoản'}</span>
              </a>
            ) : (
              <button
                type="button"
                className="header-login-btn"
                onClick={() => setIsLoginOpen(true)}
                aria-label="Đăng nhập tài khoản"
              >
                <Icon name="person" />
                <span>Đăng nhập</span>
              </button>
            )}

            <button
              className="menu-toggle"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <Icon name={menuOpen ? "close" : "menu"} />
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="mobile-nav"
            className="mobile-nav container"
            aria-label="Điều hướng trên điện thoại"
          >
            {navigation.map(([label, href]) => (
              <a
                key={href}
                href={href}
                aria-current={href === activePath ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </a>
            ))}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '14px' }}>
              <a
                className="button button-primary header-download"
                href="/tai-ung-dung"
                onClick={() => setMenuOpen(false)}
              >
                <Icon name="download" />
                <span>Tải ứng dụng</span>
              </a>

              {currentUser ? (
                <>
                  <a
                    href="/profile"
                    className="mobile-login-btn"
                    style={{ background: '#2563eb', color: '#ffffff' }}
                    onClick={() => setMenuOpen(false)}
                  >
                    <Icon name="badge" />
                    <span>Thông tin tài khoản ({currentUser.phone})</span>
                  </a>
                  <button
                    type="button"
                    className="mobile-login-btn"
                    style={{ background: '#fef2f2', color: '#ef4444' }}
                    onClick={() => {
                      setMenuOpen(false);
                      logoutUser();
                      window.location.href = '/';
                    }}
                  >
                    <Icon name="logout" />
                    <span>Đăng xuất</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="mobile-login-btn"
                  onClick={() => {
                    setMenuOpen(false);
                    setIsLoginOpen(true);
                  }}
                >
                  <Icon name="person" />
                  <span>Đăng nhập</span>
                </button>
              )}
            </div>
          </nav>
        )}
      </header>

      {/* Cửa sổ Modal Đăng nhập */}
      <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
    </>
  );
}
