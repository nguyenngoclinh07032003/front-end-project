import { AuthRouting } from '@/auth/auth-routing';
import { OnboardingGuard } from '@/auth/components/onboarding-guard';
import { RequirePermission } from '@/auth/components/require-permission';
import { RequireAuth } from '@/auth/require-auth';
import { ErrorRouting } from '@/errors/error-routing';
import { Demo1Layout } from '@/layouts/demo1/layout';
import {
  AttendancePage,
  MyAttendancePage,
} from '@/pages/attendance_record/attendance';
import { ShiftTemplatesPage } from '@/pages/attendance_record/shift_templates';
import { ComingSoonPage } from '@/pages/coming-soon';
import { ShopCustomersPage } from '@/pages/customers';
import { AdminCustomersPage } from '@/pages/customers/admin-customers-page';
import { Dashboards } from '@/pages/dashboards';
import {
  InventoryIdentitiesPage,
  InventoryItemsPage,
  InventoryProductsPage,
} from '@/pages/inventory';
import { MenuPage } from '@/pages/menu';
import {
  GptAccountDetailPage,
  ProductManagementPage,
} from '@/pages/product-management';
import { RolesPage } from '@/pages/roles';
import { ServicesPage } from '@/pages/services/services-page';
import { TechniciansDispatchPage } from '@/pages/technicians';
import { TeamSchedulePage } from '@/pages/schedule';
import { OrdersPage } from '@/pages/orders/orders-page';
import { ReportsPage } from '@/pages/reports';
import { ActivityLogsPage } from '@/pages/activity-logs';
import { HandoversPage } from '@/pages/handovers';
import { UserProfilePage } from '@/pages/user_profile';
import { UsersPage } from '@/pages/users';
import { Navigate, Route, Routes } from 'react-router';
import { PERMISSIONS } from '@/config/permissions';

export function AppRoutingSetup() {
  return (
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

            {/* CASH HANDOVERS (BÀN GIAO TIỀN MẶT THỢ THU - RP3 UC-10 - CHỈ DÀNH CHO OFFICE STAFF) */}
            <Route
              path="/admin/handovers"
              element={
                <RequirePermission code={PERMISSIONS.REQUEST_READ_ALL}>
                  <HandoversPage />
                </RequirePermission>
              }
            />
            <Route path="/handovers" element={<Navigate to="/admin/handovers" replace />} />
            <Route path="/admin/cash-handovers" element={<Navigate to="/admin/handovers" replace />} />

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
            {/* SHIFT TEMPLATES (CA MẪU VĂN PHÒNG) */}
            <Route
              path="/attendance/shift-templates"
              element={<ShiftTemplatesPage />}
            />
            <Route
              path="/attendance/shifts"
              element={<Navigate to="/attendance/shift-templates" replace />}
            />
            <Route
              path="/shifts"
              element={<Navigate to="/attendance/shift-templates" replace />}
            />

            {/* ATTENDANCE PERIODS (KỲ TÍNH LƯƠNG - COMING SOON) */}
            <Route
              path="/attendance/periods"
              element={
                <ComingSoonPage
                  title="Kỳ tính lương"
                  description="Tính năng kỳ tính lương và chốt công đang được phát triển theo lộ trình backend."
                />
              }
            />
            <Route
              path="/periods"
              element={
                <ComingSoonPage
                  title="Kỳ tính lương"
                  description="Tính năng kỳ tính lương và chốt công đang được phát triển theo lộ trình backend."
                />
              }
            />

            {/* VIOLATIONS (VI PHẠM & TIỀN PHẠT - COMING SOON) */}
            <Route
              path="/violations/me"
              element={
                <ComingSoonPage
                  title="Vi phạm cá nhân"
                  description="Tính năng theo dõi vi phạm đang được phát triển theo lộ trình backend."
                />
              }
            />
            <Route
              path="/violations"
              element={
                <ComingSoonPage
                  title="Quản lý vi phạm"
                  description="Tính năng theo dõi vi phạm đang được phát triển theo lộ trình backend."
                />
              }
            />
            <Route
              path="/attendance/violations"
              element={
                <ComingSoonPage
                  title="Quản lý vi phạm"
                  description="Tính năng theo dõi vi phạm đang được phát triển theo lộ trình backend."
                />
              }
            />

            {/* SALARIES CONFIG (CẤU HÌNH LƯƠNG - COMING SOON) */}
            {/* TODO(payroll): bật lại khi có docs/FE_HANDOFF_PAYROLL.md */}
            <Route
              path="/salaries/config/*"
              element={
                <ComingSoonPage
                  title="Cấu hình lương"
                  description="Hệ thống chính sách và cấu hình lương đang được xây dựng theo hợp đồng backend HRMSS mới."
                />
              }
            />
            <Route
              path="/salaries/config"
              element={
                <ComingSoonPage
                  title="Cấu hình lương"
                  description="Hệ thống chính sách và cấu hình lương đang được xây dựng theo hợp đồng backend HRMSS mới."
                />
              }
            />

            {/* PAYROLL (BẢNG LƯƠNG TOÀN CÔNG TY - COMING SOON) */}
            {/* TODO(payroll): bật lại khi có docs/FE_HANDOFF_PAYROLL.md */}
            <Route
              path="/payroll"
              element={
                <ComingSoonPage
                  title="Bảng tính lương"
                  description="Tính năng tính và chốt bảng lương đang được xây dựng theo hợp đồng backend HRMSS mới."
                />
              }
            />
            <Route
              path="/payroll/*"
              element={
                <ComingSoonPage
                  title="Bảng tính lương"
                  description="Tính năng tính và chốt bảng lương đang được xây dựng theo hợp đồng backend HRMSS mới."
                />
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
  );
}
