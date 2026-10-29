import HomePage from './pages/HomePage';
import ServicesPage from './pages/ServicesPage';
import BlogPage from './pages/BlogPage';
import AboutPage from './pages/AboutPage';
import DownloadPage from './pages/DownloadPage';
import ProfilePage from './pages/ProfilePage';
import { useEffect } from 'react';

export default function App() {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const isServices = pathname === '/dich-vu';
  const isBlog = pathname === '/blog';
  const isAbout = pathname === '/ve-chung-toi';
  const isDownload = pathname === '/tai-ung-dung';
  const isLogin = pathname === '/dang-nhap';
  const isProfile = pathname === '/profile' || pathname === '/tai-khoan' || pathname === '/thong-tin-ca-nhan';

  useEffect(() => {
    document.title = isProfile
      ? 'Thông tin của tôi — HRMSS Minh Đức'
      : isLogin
      ? 'Đăng nhập — HRMSS Minh Đức'
      : isDownload
      ? 'Tải Ứng dụng Di động — HRMSS Minh Đức'
      : isAbout
      ? 'Về chúng tôi — HRMSS Minh Đức'
      : isBlog
      ? 'Blog & Cẩm nang Kỹ thuật — HRMSS Minh Đức'
      : isServices
      ? 'Danh mục Dịch vụ — HRMSS Minh Đức'
      : 'HRMSS — Cơ Điện Lạnh Minh Đức';
  }, [isServices, isBlog, isAbout, isDownload, isLogin, isProfile]);

  return isProfile ? (
    <ProfilePage />
  ) : isDownload ? (
    <DownloadPage />
  ) : isAbout ? (
    <AboutPage />
  ) : isBlog ? (
    <BlogPage />
  ) : isServices ? (
    <ServicesPage />
  ) : (
    <HomePage />
  );
}
