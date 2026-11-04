import { AuthRouting } from '@/auth/auth-routing';
import { OnboardingGuard } from '@/auth/components/onboarding-guard';
import { RequireAuth } from '@/auth/require-auth';
import { ErrorRouting } from '@/errors/error-routing';
import { Demo1Layout } from '@/layouts/demo1/layout';
import { AttendancePage, MyAttendancePage } from '@/pages/attendance_record/attendance';
import { ShiftsPage } from '@/pages/attendance_record/shifts';
import { ViolationsPage, MyViolationsPage } from '@/pages/attendance_record/violations';
import {
  CollaboratorOrdersPage,
  CustomerOrdersPage,
  SubjectsPage,
} from '@/pages/coursera';
import { ShopCustomersPage } from '@/pages/customers';
import { Dashboards } from '@/pages/dashboards';
import {
  InventoryIdentitiesPage,
  InventoryItemsPage,
  InventoryProductsPage,
} from '@/pages/inventory';
import { MenuPage } from '@/pages/menu';
import { PayrollPage } from '@/pages/payroll';
import {
  GptAccountDetailPage,
  ProductManagementPage,
} from '@/pages/product-management';
import { RolesPage } from '@/pages/roles';
import { SalaryConfigPage } from '@/pages/salaries';
import { UserProfilePage } from '@/pages/user_profile';
import { UsersPage } from '@/pages/users';
import { AccountsPage } from '@/pages/users/accounts-page';
import { ServicesPage } from '@/pages/services/services-page';
import { Navigate, Route, Routes } from 'react-router';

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
            {/* COURSERA PAGES */}
            <Route path="/coursera/subjects" element={<SubjectsPage />} />
            <Route
              path="/coursera/customers"
              element={<CustomerOrdersPage />}
            />
            <Route
              path="/coursera/customer-orders"
              element={<Navigate to="/coursera/customers" replace />}
            />
            <Route
              path="/coursera/collaborator-orders"
              element={<CollaboratorOrdersPage />}
            />
            <Route
              path="/coursera/collaborators"
              element={
                <Navigate
                  to="/coursera/collaborator-orders?tab=collaborators"
                  replace
                />
              }
            />
            <Route
              path="/collaborators"
              element={
                <Navigate
                  to="/coursera/collaborator-orders?tab=collaborators"
                  replace
                />
              }
            />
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
            {/* SHOP CUSTOMERS (KHÁCH HÀNG) — not the Coursera customers */}
            <Route path="/customers" element={<ShopCustomersPage />} />
            {/* MENU MANAGEMENT PAGE */}
            <Route path="/settings/menus" element={<MenuPage />} />
            {/* USERS & COLLABORATORS MANAGEMENT (NHÂN SỰ) */}
            <Route path="/users" element={<UsersPage />} />
            <Route path="/accounts" element={<AccountsPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/manage" element={<Navigate to="/services" replace />} />
            <Route
              path="/users/list"
              element={<Navigate to="/users" replace />}
            />
            <Route
              path="/users/new"
              element={<Navigate to="/users" replace />}
            />
            {/* ATTENDANCE (CHẤM CÔNG & DUYỆT CA) */}
            <Route path="/attendance/me" element={<MyAttendancePage />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route
              path="/attendance/approvals"
              element={<Navigate to="/attendance?tab=approvals" replace />}
            />
            {/* ATTENDANCE PERIODS (KỲ TÍNH LƯƠNG - REDIRECT TO SALARY CONFIG) */}
            <Route
              path="/attendance/periods"
              element={<Navigate to="/salaries/config/periods" replace />}
            />
            <Route
              path="/periods"
              element={<Navigate to="/salaries/config/periods" replace />}
            />
            {/* VIOLATIONS (VI PHẠM & TIỀN PHẠT) */}
            <Route path="/violations/me" element={<MyViolationsPage />} />
            <Route path="/violations" element={<ViolationsPage />} />
            <Route
              path="/attendance/violations"
              element={<Navigate to="/violations/me" replace />}
            />
            {/* SHIFTS (CA LÀM VIỆC) */}
            <Route path="/shifts" element={<ShiftsPage />} />
            <Route
              path="/attendance/shifts"
              element={<Navigate to="/shifts" replace />}
            />
            {/* ROLES & PERMISSIONS PAGE */}
            <Route path="/roles" element={<RolesPage />} />
            {/* SALARIES CONFIG (CẤU HÌNH LƯƠNG) */}
            <Route path="/salaries/config" element={<SalaryConfigPage />} />
            <Route path="/salaries/config/" element={<SalaryConfigPage />} />
            <Route
              path="/salaries/config/periods"
              element={<SalaryConfigPage defaultTab="periods" />}
            />
            <Route
              path="/salaries/config/attendance-bonuses"
              element={<SalaryConfigPage defaultTab="attendance-bonuses" />}
            />
            <Route
              path="/salaries/config/shift-rates"
              element={<SalaryConfigPage defaultTab="shift-rates" />}
            />
            <Route
              path="/salaries/config/allowances"
              element={<SalaryConfigPage defaultTab="allowances" />}
            />
            {/* PAYROLL (BẢNG LƯƠNG TOÀN CÔNG TY) */}
            <Route path="/payroll" element={<PayrollPage />} />
            {/* BACKWARD COMPATIBILITY REDIRECTS FOR /payroll/config/* */}
            <Route
              path="/payroll/config/salaries"
              element={<Navigate to="/salaries/config/shift-rates" replace />}
            />
            <Route
              path="/payroll/config/base"
              element={<Navigate to="/salaries/config/shift-rates" replace />}
            />
            <Route
              path="/payroll/config/shift-rates"
              element={<Navigate to="/salaries/config/shift-rates" replace />}
            />
            <Route
              path="/payroll/config/allowances"
              element={<Navigate to="/salaries/config/allowances" replace />}
            />
            <Route
              path="/payroll/config"
              element={<Navigate to="/salaries/config/shift-rates" replace />}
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
