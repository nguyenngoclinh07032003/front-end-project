import { useState, useEffect, useRef } from 'react';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import Icon from '../components/Icon';
import { getStoredUser, setStoredUser, logoutUser } from '../services/auth';
import type { UserProfile } from '../services/auth';
import '../styles/profile.css';

export default function ProfilePage() {
  const [currentUser, setCurrentUser] = useState<UserProfile>(() => {
    return (
      getStoredUser() || {
        name: 'Cn Công Ty Tnhh Tm Acs Việt Nam Tại Hà Nội',
        phone: '0986003022',
        email: 'khachhang.acs@gmail.com',
        gender: 'male',
        birthday: '08/10/1982',
        points: 0,
        companyName: 'Cn Công Ty Tnhh Tm Acs Việt Nam Tại Hà Nội',
      }
    );
  });

  const [activeMenu, setActiveMenu] = useState<'info' | 'orders' | 'vouchers'>('info');
  const [activeSubTab, setActiveSubTab] = useState<'personal' | 'address'>('personal');

  // Form State
  const [gender, setGender] = useState<'male' | 'female'>(currentUser.gender || 'male');
  const [name, setName] = useState(currentUser.name || '');
  const [email, setEmail] = useState(currentUser.email || '');
  const [birthday, setBirthday] = useState(currentUser.birthday || '08/10/1982');

  // Errors state
  const [nameError, setNameError] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Calendar State
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [calYear, setCalYear] = useState(1982);
  const [calMonth, setCalMonth] = useState(9); // 0-indexed, 9 = October
  const [calDay, setCalDay] = useState(8);

  const calendarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (calendarRef.current && !calendarRef.current.contains(e.target as Node)) {
        setIsCalendarOpen(false);
      }
    };
    if (isCalendarOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isCalendarOpen]);

  const handleUpdateProfile = () => {
    let hasError = false;
    if (!name.trim()) {
      setNameError(true);
      hasError = true;
    } else {
      setNameError(false);
    }

    if (!email.trim() || !email.includes('@')) {
      setEmailError(true);
      hasError = true;
    } else {
      setEmailError(false);
    }

    if (hasError) return;

    const updated: UserProfile = {
      ...currentUser,
      name,
      email,
      gender,
      birthday,
      companyName: name,
    };
    setCurrentUser(updated);
    setStoredUser(updated);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleSelectDay = (day: number) => {
    setCalDay(day);
    const formatted = `${String(day).padStart(2, '0')}/${String(calMonth + 1).padStart(2, '0')}/${calYear}`;
    setBirthday(formatted);
    setIsCalendarOpen(false);
  };

  const handleLogout = () => {
    logoutUser();
    window.location.href = '/';
  };

  return (
    <>
      <SiteHeader activePath="/profile" />

      <main className="profile-page-wrapper">
        <div className="profile-container">
          {/* ========================================================= */}
          {/* LEFT SIDEBAR (Matching Exact Screenshot) */}
          {/* ========================================================= */}
          <aside className="profile-sidebar">
            {/* Top Blue Card */}
            <div className="profile-blue-card">
              <h1 className="profile-user-company">
                {currentUser.companyName || currentUser.name || 'Khách hàng'}
              </h1>
              <div className="profile-user-phone">{currentUser.phone}</div>

              {/* Inner White Box */}
              <div className="profile-points-box">
                <div className="profile-points-title">
                  Tổng điểm tích lũy: <strong>{currentUser.points ?? 0} điểm</strong>
                </div>

                <div className="profile-vip-tag">
                  Tải app <span role="img" aria-label="runner">🏃</span> Quà Tặng VIP
                </div>

                <div className="profile-vip-content">
                  <div className="profile-vip-text-wrap">
                    <p className="profile-vip-text">
                      Tích & sử dụng điểm cho khách hàng thân thiết. Sản phẩm của tập đoàn MWG.
                    </p>
                    <a className="profile-vip-learn-more" href="/tai-ung-dung">
                      Tìm hiểu thêm
                    </a>
                  </div>

                  {/* QR Code SVG */}
                  <div className="profile-qr-wrapper">
                    <svg viewBox="0 0 100 100" fill="currentColor">
                      <path d="M0 0h32v32H0V0zm4 4v24h24V4H4zm4 4h16v16H8V8zM68 0h32v32H68V0zm4 4v24h24V4H72zm4 4h16v16H76V8zM0 68h32v32H0V68zm4 4v24h24V72H4zm4 4h16v16H8V76zM40 8h8v8h-8V8zm12 0h8v8h-8V8zm-12 12h8v8h-8v-8zm12 12h8v8h-8v-8zm8-12h8v8h-8v-8zm-8 24h8v8h-8v-8zm16 8h8v8h-8v-8zm-8 8h8v8h-8v-8zm16 8h8v8h-8v-8zm-24 0h8v8h-8v-8zm32-16h8v8h-8v-8zm-40 8h8v8h-8v-8zm24 16h8v8h-8v-8z" />
                    </svg>
                  </div>
                </div>

                {/* App store buttons */}
                <div className="profile-app-badges">
                  <a className="profile-store-btn" href="/tai-ung-dung" target="_blank" rel="noreferrer">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.64-.78 1.08-1.86.96-2.95-1 .04-2.13.66-2.77 1.41-.57.65-1.06 1.74-.93 2.8 1.11.09 2.1-.53 2.74-1.26z"/>
                    </svg>
                    <div className="profile-store-btn-text">
                      <span>Download on the</span>
                      <strong>App Store</strong>
                    </div>
                  </a>

                  <a className="profile-store-btn" href="/tai-ung-dung" target="_blank" rel="noreferrer">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M3.609 1.814L13.792 12 3.61 22.186a1.996 1.996 0 0 1-.61-1.428V3.242c0-.555.226-1.058.609-1.428zm11.603 11.604l2.584 2.584-12.012 6.936 9.428-9.52zm0-2.836l-9.428-9.52 12.012 6.936-2.584 2.584zm1.418 1.418l2.973-1.716c.928-.536.928-1.408 0-1.944l-2.973-1.716-1.414 1.414 1.414 1.414 1.414 2.548z"/>
                    </svg>
                    <div className="profile-store-btn-text">
                      <span>GET IT ON</span>
                      <strong>Google Play</strong>
                    </div>
                  </a>
                </div>
              </div>
            </div>

            {/* Sidebar Navigation Card */}
            <div className="profile-menu-card">
              <button
                type="button"
                className={`profile-menu-item ${activeMenu === 'orders' ? 'active' : ''}`}
                onClick={() => setActiveMenu('orders')}
              >
                <div className="menu-icon-box green">
                  <Icon name="receipt_long" />
                </div>
                <span>Đơn hàng đã mua</span>
              </button>

              <button
                type="button"
                className={`profile-menu-item ${activeMenu === 'vouchers' ? 'active' : ''}`}
                onClick={() => setActiveMenu('vouchers')}
              >
                <div className="menu-icon-box purple">
                  <Icon name="percent" />
                </div>
                <span>Kho voucher</span>
              </button>

              <button
                type="button"
                className={`profile-menu-item ${activeMenu === 'info' ? 'active' : ''}`}
                onClick={() => setActiveMenu('info')}
              >
                <div className="menu-icon-box blue">
                  <Icon name="badge" />
                </div>
                <span>Thông tin của tôi</span>
              </button>

              <button
                type="button"
                className="profile-logout-btn"
                onClick={handleLogout}
              >
                <Icon name="logout" />
                <span>Đăng xuất</span>
              </button>
            </div>
          </aside>

          {/* ========================================================= */}
          {/* RIGHT MAIN CONTENT (Exact Match with Screenshot) */}
          {/* ========================================================= */}
          <section className="profile-main-card">
            {activeMenu === 'info' ? (
              <>
                <h2 className="profile-main-title">Thông tin của tôi</h2>

                {/* Sub-tabs: Thông tin cá nhân & Sổ địa chỉ */}
                <div className="profile-top-tabs">
                  <button
                    type="button"
                    className={`profile-tab-btn ${activeSubTab === 'personal' ? 'active' : ''}`}
                    onClick={() => setActiveSubTab('personal')}
                  >
                    Thông tin cá nhân
                  </button>
                  <button
                    type="button"
                    className={`profile-tab-btn ${activeSubTab === 'address' ? 'active' : ''}`}
                    onClick={() => setActiveSubTab('address')}
                  >
                    Sổ địa chỉ
                  </button>
                </div>

                {activeSubTab === 'personal' ? (
                  <div>
                    {/* Gender Salutation Radios */}
                    <div className="profile-gender-group">
                      <label className="profile-radio-label">
                        <input
                          type="radio"
                          name="gender"
                          value="male"
                          checked={gender === 'male'}
                          onChange={() => setGender('male')}
                        />
                        <span>Anh</span>
                      </label>

                      <label className="profile-radio-label">
                        <input
                          type="radio"
                          name="gender"
                          value="female"
                          checked={gender === 'female'}
                          onChange={() => setGender('female')}
                        />
                        <span>Chị</span>
                      </label>
                    </div>

                    {/* Form Grid */}
                    <div className="profile-form-grid">
                      {/* 1. Họ tên */}
                      <div className="notched-input-wrapper">
                        <div className={`notched-input-box ${nameError ? 'error' : ''}`}>
                          <span className="notched-label">Họ tên</span>
                          <input
                            type="text"
                            className="notched-input"
                            value={name}
                            onChange={(e) => {
                              setName(e.target.value);
                              if (nameError) setNameError(false);
                            }}
                            placeholder="Nhập họ tên"
                          />
                        </div>
                        {nameError && (
                          <span className="field-error-text">Vui lòng nhập họ tên</span>
                        )}
                      </div>

                      {/* 2. Số điện thoại (Disabled) */}
                      <div className="notched-input-wrapper">
                        <div className="notched-input-box disabled">
                          <span className="notched-label">Số điện thoại</span>
                          <input
                            type="text"
                            className="notched-input"
                            value={currentUser.phone}
                            disabled
                          />
                        </div>
                      </div>

                      {/* 3. Ngày sinh (With Custom Datepicker) */}
                      <div className="notched-input-wrapper" ref={calendarRef}>
                        <div
                          className="notched-input-box"
                          style={{ cursor: 'pointer' }}
                          onClick={() => setIsCalendarOpen(!isCalendarOpen)}
                        >
                          <span className="notched-label">Ngày sinh</span>
                          <input
                            type="text"
                            className="notched-input"
                            value={birthday}
                            readOnly
                            style={{ cursor: 'pointer', color: '#2563eb', fontWeight: 600 }}
                          />
                          <button
                            type="button"
                            className="notched-icon-btn"
                            aria-label="Chọn ngày sinh"
                          >
                            <Icon name="calendar_today" />
                          </button>
                        </div>

                        {/* Dropdown Calendar Matching Image Exactly */}
                        {isCalendarOpen && (
                          <div className="calendar-dropdown">
                            <div className="calendar-header">
                              <button
                                type="button"
                                className="calendar-nav-arrow"
                                onClick={() => {
                                  if (calMonth === 0) {
                                    setCalMonth(11);
                                    setCalYear(calYear - 1);
                                  } else {
                                    setCalMonth(calMonth - 1);
                                  }
                                }}
                              >
                                &lt;
                              </button>

                              <div className="calendar-title-pills">
                                <span className="calendar-pill">Tháng {calMonth + 1}</span>
                                <span className="calendar-pill">{calYear}</span>
                              </div>

                              <button
                                type="button"
                                className="calendar-nav-arrow"
                                onClick={() => {
                                  if (calMonth === 11) {
                                    setCalMonth(0);
                                    setCalYear(calYear + 1);
                                  } else {
                                    setCalMonth(calMonth + 1);
                                  }
                                }}
                              >
                                &gt;
                              </button>
                            </div>

                            <div className="calendar-weekdays">
                              <span>Su</span>
                              <span>Mo</span>
                              <span>Tu</span>
                              <span>We</span>
                              <span>Th</span>
                              <span>Fr</span>
                              <span>Sa</span>
                            </div>

                            {/* Days Grid */}
                            <div className="calendar-days-grid">
                              {/* Prev month fill days (e.g. 26..30) */}
                              <span className="calendar-day-cell other-month">26</span>
                              <span className="calendar-day-cell other-month">27</span>
                              <span className="calendar-day-cell other-month">28</span>
                              <span className="calendar-day-cell other-month">29</span>
                              <span className="calendar-day-cell other-month">30</span>

                              {/* Month days 1 to 31 */}
                              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                                <button
                                  type="button"
                                  key={d}
                                  className={`calendar-day-cell ${d === calDay ? 'selected' : ''}`}
                                  onClick={() => handleSelectDay(d)}
                                >
                                  {d}
                                </button>
                              ))}

                              {/* Next month fill days (1..6) */}
                              <span className="calendar-day-cell other-month">1</span>
                              <span className="calendar-day-cell other-month">2</span>
                              <span className="calendar-day-cell other-month">3</span>
                              <span className="calendar-day-cell other-month">4</span>
                              <span className="calendar-day-cell other-month">5</span>
                              <span className="calendar-day-cell other-month">6</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 4. Email */}
                      <div className="notched-input-wrapper">
                        <div className={`notched-input-box ${emailError ? 'error' : ''}`}>
                          <span className="notched-label">Email</span>
                          <input
                            type="email"
                            className="notched-input"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              if (emailError) setEmailError(false);
                            }}
                            placeholder="Nhập email"
                          />
                        </div>
                        {emailError && (
                          <span className="field-error-text">Vui lòng nhập email</span>
                        )}
                      </div>
                    </div>

                    {/* Submit Button */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <button
                        type="button"
                        className="profile-update-btn active"
                        onClick={handleUpdateProfile}
                      >
                        Cập nhật
                      </button>
                      {saveSuccess && (
                        <span style={{ color: '#16a34a', fontSize: '14px', fontWeight: 600 }}>
                          ✓ Cập nhật thông tin thành công!
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Sổ địa chỉ Tab */
                  <div className="address-tab-content">
                    <div className="address-list">
                      <div className="address-card">
                        <div>
                          <div className="address-title">Địa chỉ mặc định (Văn phòng)</div>
                          <div className="address-desc">
                            Tầng 5, Tòa nhà ACS, Quận Cầu Giấy, Hà Nội
                          </div>
                        </div>
                        <span style={{ color: '#2563eb', fontSize: '13px', fontWeight: 600 }}>
                          Mặc định
                        </span>
                      </div>
                      <div className="address-card">
                        <div>
                          <div className="address-title">Địa chỉ nhà riêng</div>
                          <div className="address-desc">
                            Số 12, Ngõ 45 Kim Mã, Quận Ba Đình, Hà Nội
                          </div>
                        </div>
                        <button
                          type="button"
                          style={{
                            background: 'transparent',
                            border: '1px solid #cbd5e1',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            cursor: 'pointer',
                          }}
                        >
                          Chỉnh sửa
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : activeMenu === 'orders' ? (
              /* Đơn hàng đã mua */
              <div>
                <h2 className="profile-main-title">Đơn hàng / Dịch vụ đã đặt</h2>
                <div className="address-list">
                  <div className="address-card">
                    <div>
                      <div className="address-title">Bảo dưỡng Máy Giặt Lồng Đứng Inverter</div>
                      <div className="address-desc">
                        Mã đơn: #MD-2026-0891 • Kỹ thuật viên: Trần Đình Nam • Ngày hoàn tất: 22/10/2026
                      </div>
                    </div>
                    <span style={{ color: '#16a34a', fontWeight: 700, fontSize: '13px' }}>
                      Đã hoàn tất
                    </span>
                  </div>
                  <div className="address-card">
                    <div>
                      <div className="address-title">Nạp gas & Khắc phục rò rỉ Tủ Lạnh Side-by-Side</div>
                      <div className="address-desc">
                        Mã đơn: #MD-2026-0642 • Bảo hành đến: 25/04/2027
                      </div>
                    </div>
                    <span style={{ color: '#2563eb', fontWeight: 700, fontSize: '13px' }}>
                      Đang bảo hành
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              /* Kho voucher */
              <div>
                <h2 className="profile-main-title">Kho voucher & Ưu đãi của tôi</h2>
                <div className="address-list">
                  <div className="address-card">
                    <div>
                      <div className="address-title" style={{ color: '#9333ea' }}>
                        Giảm 50.000đ dịch vụ bảo dưỡng máy giặt & điều hòa
                      </div>
                      <div className="address-desc">
                        Áp dụng cho đơn dịch vụ từ 300.000đ • HSD: 30/11/2026
                      </div>
                    </div>
                    <button
                      type="button"
                      style={{
                        background: '#9333ea',
                        color: 'white',
                        border: 'none',
                        padding: '8px 16px',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                      onClick={() => (window.location.href = '/dich-vu')}
                    >
                      Dùng ngay
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
