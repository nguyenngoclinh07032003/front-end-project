import { lazy, Suspense } from 'react';
import { AuthRouting } from '@/auth/auth-routing';
import { OnboardingGuard } from '@/auth/components/onboarding-guard';
import { RequirePermission } from '@/auth/components/require-permission';
import { RequireAuth } from '@/auth/require-auth';
import { ScreenLoader } from '@/components/common/screen-loader';
import { ErrorRouting } from '@/errors/error-routing';
import { Demo1Layout } from '@/layouts/demo1/layout';
import { Navigate, Route, Routes } from 'react-router';
import { PERMISSIONS } from '@/config/permissions';

const AttendancePage = lazy(() =>
  import('@/pages/attendance_record/attendance').then((m) => ({ default: m.AttendancePage })),
);
const MyAttendancePage = lazy(() =>
  import('@/pages/attendance_record/attendance').then((m) => ({ default: m.MyAttendancePage })),
);
const SalaryConfigPage = lazy(() =>
  import('@/pages/salaries').then((m) => ({ default: m.SalaryConfigPage })),
);
const PayrollPage = lazy(() =>
  import('@/pages/payroll').then((m) => ({ default: m.PayrollPage })),
);
const ShopCustomersPage = lazy(() =>
  import('@/pages/customers').then((m) => ({ default: m.ShopCustomersPage })),
);
const AdminCustomersPage = lazy(() =>
  import('@/pages/customers/admin-customers-page').then((m) => ({ default: m.AdminCustomersPage })),
);
const Dashboards = lazy(() =>
  import('@/pages/dashboards').then((m) => ({ default: m.Dashboards })),
);
const InventoryIdentitiesPage = lazy(() =>
  import('@/pages/inventory').then((m) => ({ default: m.InventoryIdentitiesPage })),
);
const InventoryItemsPage = lazy(() =>
  import('@/pages/inventory').then((m) => ({ default: m.InventoryItemsPage })),
);
const InventoryProductsPage = lazy(() =>
  import('@/pages/inventory').then((m) => ({ default: m.InventoryProductsPage })),
);
const MenuPage = lazy(() =>
  import('@/pages/menu').then((m) => ({ default: m.MenuPage })),
);
const GptAccountDetailPage = lazy(() =>
  import('@/pages/product-management').then((m) => ({ default: m.GptAccountDetailPage })),
);
const ProductManagementPage = lazy(() =>
  import('@/pages/product-management').then((m) => ({ default: m.ProductManagementPage })),
);
const RolesPage = lazy(() =>
  import('@/pages/roles').then((m) => ({ default: m.RolesPage })),
);
const ServicesPage = lazy(() =>
  import('@/pages/services/services-page').then((m) => ({ default: m.ServicesPage })),
);
const TechniciansDispatchPage = lazy(() =>
  import('@/pages/technicians').then((m) => ({ default: m.TechniciansDispatchPage })),
);
const TeamSchedulePage = lazy(() =>
  import('@/pages/schedule').then((m) => ({ default: m.TeamSchedulePage })),
);
const OrdersPage = lazy(() =>
  import('@/pages/orders/orders-page').then((m) => ({ default: m.OrdersPage })),
);
const WarrantiesPage = lazy(() =>
  import('@/pages/warranties/warranties-page').then((m) => ({ default: m.WarrantiesPage })),
);
const ReportsPage = lazy(() =>
  import('@/pages/reports').then((m) => ({ default: m.ReportsPage })),
);
const ActivityLogsPage = lazy(() =>
  import('@/pages/activity-logs').then((m) => ({ default: m.ActivityLogsPage })),
);
const PaymentsPage = lazy(() =>
  import('@/pages/payments').then((m) => ({ default: m.PaymentsPage })),
);
const UserProfilePage = lazy(() =>
  import('@/pages/user_profile').then((m) => ({ default: m.UserProfilePage })),
);
const UsersPage = lazy(() =>
  import('@/pages/users').then((m) => ({ default: m.UsersPage })),
);

export function AppRoutingSetup() {
  return (
    <Suspense fallback={<ScreenLoader />}>
      <Routes>
      <Route element={<RequireAuth />}>
        {/* Onboarding page redirects to dashboard where modal is displayed */}
        <Route path="/auth/onboarding" element={<Navigate to="/" replace />} />

        {/* Protected routes wrapped in OnboardingGuard */}
        <Route element={<OnboardingGuard />}>
          <Route element={<Demo1Layout />}>
            <Route index element={<Dashboards />} />
            <Route path="/" element={<Dashboards />} />
            {/* INVENTORY PAGES (KHO HÀNG) */}
            <Route
              path="/inventory"
              element={<Navigate to="/inventory/items" replace />}
            />
            <Route
              path="/inventory/items"
              element={<InventoryItemsPage mode="all" />}
            />
            <Route
              path="/inventory/expiring"
              element={<InventoryItemsPage mode="expiring" />}
            />
            <Route
              path="/inventory/identities"
              element={<InventoryIdentitiesPage />}
            />
            <Route
              path="/inventory/products"
              element={<InventoryProductsPage />}
            />
            {/* QUẢN LÝ MẶT HÀNG — standalone, NOT part of Kho hàng */}
            <Route
              path="/product-management"
              element={<ProductManagementPage />}
            />
            <Route
              path="/product-management/:productCode"
              element={<ProductManagementPage />}
            />
            <Route
              path="/product-management/gp/:id"
              element={<GptAccountDetailPage />}
            />
            <Route
              path="/product-management/GP/:id"
              element={<GptAccountDetailPage />}
            />
            {/* Old URLs (menu rows / bookmarks) → new page */}
            <Route
              path="/inventory/gpt-plus"
              element={<Navigate to="/product-management/gp" replace />}
            />
            <Route
              path="/inventory/sales/*"
              element={<Navigate to="/product-management" replace />}
            />
            {/* HRMSS ADMIN ROUTES */}
            <Route
              path="/admin/employees"
              element={
                <RequirePermission code={PERMISSIONS.USER_READ_ALL}>
                  <UsersPage />
                </RequirePermission>
              }
            />
            <Route
              path="/admin/customers"
              element={
                <RequirePermission code={PERMISSIONS.CUSTOMER_READ}>
                  <AdminCustomersPage />
                </RequirePermission>
              }
            />
            <Route
              path="/admin/services"
              element={
                <RequirePermission
                  anyOf={[
                    PERMISSIONS.SERVICE_READ,
                    PERMISSIONS.SERVICE_MANAGE,
                    PERMISSIONS.CATEGORY_READ,
                    PERMISSIONS.CATEGORY_MANAGE,
                  ]}
                >
                  <ServicesPage />
                </RequirePermission>
              }
            />
            <Route
              path="/admin/service-categories"
              element={
                <RequirePermission
                  anyOf={[
                    PERMISSIONS.CATEGORY_READ,
                    PERMISSIONS.CATEGORY_MANAGE,
                  ]}
                >
                  <ServicesPage defaultTab="categories" />
                </RequirePermission>
              }
            />
            <Route
              path="/admin/roles"
              element={
                <RequirePermission code={PERMISSIONS.ROLE_READ}>
                  <RolesPage />
                </RequirePermission>
              }
            />
            <Route
              path="/admin/menus"
              element={
                <RequirePermission code={PERMISSIONS.MENU_MANAGE}>
                  <MenuPage />
                </RequirePermission>
              }
            />
            <Route
              path="/admin/activity-logs"
              element={
                <RequirePermission code={PERMISSIONS.ACCOUNT_READ}>
                  <ActivityLogsPage />
                </RequirePermission>
              }
            />
            <Route path="/activity-logs" element={<Navigate to="/admin/activity-logs" replace />} />
            <Route path="/admin/logs" element={<Navigate to="/admin/activity-logs" replace />} />
            <Route
              path="/admin/technicians"
              element={
                <RequirePermission code={PERMISSIONS.REQUEST_MANAGE}>
                  <TechniciansDispatchPage />
                </RequirePermission>
              }
            />
            <Route
              path="/technicians"
              element={<Navigate to="/admin/technicians" replace />}
            />
            {/* TEAM SCHEDULE & SHIFTS (LỊCH ĐỘI THỢ & CA TRỰC - SUC-038) */}
            <Route
              path="/admin/schedule"
              element={
                <RequirePermission
                  anyOf={[
                    PERMISSIONS.REQUEST_READ_ALL,
                    PERMISSIONS.REQUEST_MANAGE,
                  ]}
                >
                  <TeamSchedulePage />
                </RequirePermission>
              }
            />
            <Route path="/schedule" element={<Navigate to="/admin/schedule" replace />} />
            <Route path="/admin/shifts" element={<Navigate to="/admin/schedule" replace />} />
            <Route path="/shifts" element={<Navigate to="/admin/schedule" replace />} />
            {/* ORDERS MANAGEMENT (QUẢN LÝ ĐƠN DỊCH VỤ - SUC-022 -> SUC-026 - CHỈ DÀNH CHO OFFICE STAFF) */}
            <Route
              path="/admin/orders"
              element={
                <RequirePermission code={PERMISSIONS.REQUEST_READ_ALL}>
                  <OrdersPage />
                </RequirePermission>
              }
            />
            <Route path="/orders" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/admin/requests" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/requests" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/admin/service-requests" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/service-requests" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/admin/office/requests" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/office/requests" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/admin/office-requests" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/office-requests" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/admin/service-orders" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/service-orders" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/services/orders" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/admin/services/orders" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/services/requests" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/admin/services/requests" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/admin/orders/list" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/orders/list" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/admin/yeu-cau-dich-vu" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/yeu-cau-dich-vu" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/admin/don-hang" element={<Navigate to="/admin/orders" replace />} />
            <Route path="/don-hang" element={<Navigate to="/admin/orders" replace />} />

            {/* WARRANTY MANAGEMENT (QUẢN LÝ BẢO HÀNH) */}
            <Route
              path="/admin/warranties"
              element={
                <RequirePermission code={PERMISSIONS.REQUEST_MANAGE}>
                  <WarrantiesPage />
                </RequirePermission>
              }
            />
            <Route
              path="/warranties"
              element={
                <RequirePermission code={PERMISSIONS.REQUEST_MANAGE}>
                  <WarrantiesPage />
                </RequirePermission>
              }
            />
            <Route path="/bao-hanh" element={<Navigate to="/warranties" replace />} />
            <Route path="/admin/bao-hanh" element={<Navigate to="/admin/warranties" replace />} />

            {/* REPORTS (BÁO CÁO VẬN HÀNH MANAGER) */}
            <Route
              path="/admin/reports"
              element={
                <RequirePermission code={PERMISSIONS.REPORT_READ}>
                  <ReportsPage />
                </RequirePermission>
              }
            />
            <Route path="/reports" element={<Navigate to="/admin/reports" replace />} />
            <Route path="/admin/reports/summary" element={<Navigate to="/admin/reports" replace />} />

            {/* PAYMENTS MANAGEMENT (QUẢN LÝ THANH TOÁN: BÀN GIAO TIỀN MẶT & CÔNG NỢ) */}
            <Route
              path="/admin/payments"
              element={
                <RequirePermission code={PERMISSIONS.REQUEST_READ_ALL}>
                  <PaymentsPage />
                </RequirePermission>
              }
            />
            <Route path="/payments" element={<Navigate to="/admin/payments" replace />} />
            <Route path="/thanh-toan" element={<Navigate to="/admin/payments" replace />} />
            <Route path="/admin/thanh-toan" element={<Navigate to="/admin/payments" replace />} />

            {/* CASH HANDOVERS (BÀN GIAO TIỀN MẶT THỢ THU - ĐIỀU HƯỚNG SANG TAB QUẢN LÝ THANH TOÁN) */}
            <Route
              path="/admin/handovers"
              element={<Navigate to="/admin/payments?tab=handovers" replace />}
            />
            <Route path="/handovers" element={<Navigate to="/admin/payments?tab=handovers" replace />} />
            <Route path="/admin/cash-handovers" element={<Navigate to="/admin/payments?tab=handovers" replace />} />

            {/* RECEIVABLES MANAGEMENT (QUẢN LÝ CÔNG NỢ - ĐIỀU HƯỚNG SANG TAB QUẢN LÝ THANH TOÁN) */}
            <Route
              path="/admin/receivables"
              element={<Navigate to="/admin/payments?tab=receivables" replace />}
            />
            <Route path="/receivables" element={<Navigate to="/admin/payments?tab=receivables" replace />} />
            <Route path="/cong-no" element={<Navigate to="/admin/payments?tab=receivables" replace />} />
            <Route path="/admin/cong-no" element={<Navigate to="/admin/payments?tab=receivables" replace />} />

            {/* SHOP CUSTOMERS (KHÁCH HÀNG CỬA HÀNG) */}
            <Route path="/customers" element={<ShopCustomersPage />} />

            {/* BACKWARD COMPATIBILITY REDIRECTS FOR LEGACY PATHS */}
            <Route
              path="/settings/menus"
              element={<Navigate to="/admin/menus" replace />}
            />
            <Route
              path="/users"
              element={<Navigate to="/admin/employees" replace />}
            />
            <Route
              path="/accounts"
              element={<Navigate to="/admin/customers" replace />}
            />
            <Route
              path="/services"
              element={<Navigate to="/admin/services" replace />}
            />
            <Route
              path="/service-categories"
              element={<Navigate to="/admin/service-categories" replace />}
            />
            <Route
              path="/services/manage"
              element={<Navigate to="/admin/services" replace />}
            />
            <Route
              path="/users/list"
              element={<Navigate to="/admin/employees" replace />}
            />
            <Route
              path="/users/new"
              element={<Navigate to="/admin/employees" replace />}
            />
            <Route
              path="/roles"
              element={<Navigate to="/admin/roles" replace />}
            />

            {/* ATTENDANCE (CHẤM CÔNG & DUYỆT CA) */}
            <Route path="/attendance/me" element={<MyAttendancePage />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route
              path="/attendance/approvals"
              element={<Navigate to="/attendance?tab=approvals" replace />}
            />
            {/* SHIFTS (CA LÀM VIỆC VĂN PHÒNG - REDIRECT TO ATTENDANCE TAB) */}
            <Route
              path="/attendance/shifts"
              element={<Navigate to="/attendance?tab=shifts" replace />}
            />
            <Route
              path="/attendance/shift-templates"
              element={<Navigate to="/attendance?tab=shifts" replace />}
            />
            <Route
              path="/shifts"
              element={<Navigate to="/attendance?tab=shifts" replace />}
            />

            {/* ATTENDANCE PERIODS (KỲ TÍNH LƯƠNG - REDIRECT TO SALARY CONFIG) */}
            <Route
              path="/attendance/periods"
              element={<Navigate to="/salaries/config" replace />}
            />
            <Route
              path="/periods"
              element={<Navigate to="/salaries/config" replace />}
            />

            {/* VIOLATIONS (VI PHẠM & TIỀN PHẠT - REDIRECT TO ATTENDANCE TAB) */}
            <Route
              path="/violations"
              element={<Navigate to="/attendance?tab=violations" replace />}
            />
            <Route
              path="/violations/me"
              element={<Navigate to="/attendance?tab=violations" replace />}
            />
            <Route
              path="/attendance/violations"
              element={<Navigate to="/attendance?tab=violations" replace />}
            />

            {/* SALARIES CONFIG (CẤU HÌNH LƯƠNG) */}
            <Route
              path="/salaries/config/*"
              element={
                <RequirePermission code={PERMISSIONS.SALARY_CONFIG_READ}>
                  <SalaryConfigPage />
                </RequirePermission>
              }
            />
            <Route
              path="/salaries/config"
              element={
                <RequirePermission code={PERMISSIONS.SALARY_CONFIG_READ}>
                  <SalaryConfigPage />
                </RequirePermission>
              }
            />
            <Route
              path="/salaries"
              element={<Navigate to="/salaries/config" replace />}
            />

            {/* PAYROLL (BẢNG LƯƠNG TOÀN CÔNG TY) */}
            <Route
              path="/payroll"
              element={
                <RequirePermission code={PERMISSIONS.PAYROLL_READ}>
                  <PayrollPage />
                </RequirePermission>
              }
            />
            <Route
              path="/payroll/*"
              element={
                <RequirePermission code={PERMISSIONS.PAYROLL_READ}>
                  <PayrollPage />
                </RequirePermission>
              }
            />
            {/* USER PROFILE ROUTES */}
            <Route
              path="/account"
              element={<Navigate to="/account/profile" replace />}
            />
            <Route
              path="/account/profile"
              element={<UserProfilePage mode="my_profile" />}
            />
            <Route
              path="/account/home/user-profile"
              element={<Navigate to="/account/profile" replace />}
            />
            <Route
              path="/public-profile/profiles/default"
              element={<Navigate to="/account/profile" replace />}
            />
            <Route
              path="/users/:id/profile"
              element={<UserProfilePage mode="admin" />}
            />
          </Route>
        </Route>
      </Route>
      <Route path="error/*" element={<ErrorRouting />} />
      <Route path="auth/*" element={<AuthRouting />} />
      <Route path="*" element={<Navigate to="/error/404" />} />
      </Routes>
    </Suspense>
  );
}
