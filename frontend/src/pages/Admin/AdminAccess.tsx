import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import AdminPage from './AdminPage';
import { loginAdmin, restoreAdminSession } from '../../services/adminAuth';
import { ApiError } from '../../services/httpClient';
import './adminLogin.css';

export default function AdminAccess() {
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    restoreAdminSession()
      .then(() => { if (!cancelled) setReady(true); })
      .catch(err => {
        // Chỉ bỏ qua khi chưa có phiên; các lỗi quyền, dữ liệu và kết nối cần hiển thị rõ.
        if (!cancelled && !(err instanceof ApiError && err.status === 401)) {
          setError(err instanceof Error ? err.message : 'Không thể kiểm tra phiên đăng nhập.');
        }
      })
      .finally(() => { if (!cancelled) setChecking(false); });
    return () => { cancelled = true; };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError('');
    try {
      await loginAdmin(identifier, password);
      setPassword('');
      window.history.replaceState(null, '', '/admin');
      setReady(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể kết nối máy chủ. Vui lòng thử lại.');
    } finally {
      setPending(false);
    }
  }

  if (ready) return <AdminPage />;
  return (
    <main className="admin-access">
      <section className="admin-access-card" aria-labelledby="admin-login-title">
        <a href="/" className="admin-access-brand">HRMSS · MINH ĐỨC</a>
        <h1 id="admin-login-title">Đăng nhập quản trị</h1>
        {checking ? <p role="status">Đang kiểm tra phiên đăng nhập…</p> : (
          <form onSubmit={submit}>
            <p>Sử dụng tài khoản quản trị được cấp bởi hệ thống.</p>
            <label htmlFor="admin-identifier">Tên đăng nhập hoặc email</label>
            <input id="admin-identifier" autoComplete="username" required value={identifier}
              onChange={e => setIdentifier(e.target.value)} disabled={pending} />
            <label htmlFor="admin-password">Mật khẩu</label>
            <input id="admin-password" type="password" autoComplete="current-password" required value={password}
              onChange={e => setPassword(e.target.value)} disabled={pending} />
            {error && <p className="admin-access-error" role="alert">{error}</p>}
            <button type="submit" disabled={pending || !identifier.trim() || !password}>
              {pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
            </button>
          </form>
        )}
        <a href="/">← Về trang chủ</a>
      </section>
    </main>
  );
}
