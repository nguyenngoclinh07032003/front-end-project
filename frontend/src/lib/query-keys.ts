/**
 * Query Key Factory — single source of truth for every TanStack Query cache key.
 *
 * Rules:
 * - Never hand-write query keys in components; always use `queryKeys.<resource>`.
 * - Every key starts with the resource root, so `invalidateQueries({ queryKey: queryKeys.x.all })`
 *   refreshes every list/detail/option of that resource.
 * - Shared lookup data (e.g. roles, positions) lives under ITS OWN resource root,
 *   not under the screen that happens to use it.
 */

type Params = object;

const createResourceKeys = <TRoot extends string>(root: TRoot) => ({
  all: [root] as const,
  lists: () => [root, 'list'] as const,
  list: (params: Params = {}) => [root, 'list', params] as const,
  details: () => [root, 'detail'] as const,
  detail: (id: number | string) => [root, 'detail', String(id)] as const,
  /** Lightweight list for dropdowns / filters */
  options: (params?: Params) => (params ? ([root, 'options', params] as const) : ([root, 'options'] as const)),
});

export const queryKeys = {
  services: {
    ...createResourceKeys('services'),
    images: (id: number | string) => ['services', 'detail', String(id), 'images'] as const,
  },
  serviceCategories: createResourceKeys('service-categories'),
  customers: createResourceKeys('customers'), // GET /admin/accounts?role=CUSTOMER
  accounts: createResourceKeys('accounts'),
  users: {
    ...createResourceKeys('users'),
    /** Current user's own profile (GET /users/me) */
    me: () => ['users', 'me'] as const,
    /** Next employee code suggestion (GET /users/next-employee-code) */
    nextEmployeeCode: () => ['users', 'next-employee-code'] as const,
    /** Technician specialties (GET /admin/technicians/:id/specialties) */
    specialties: (id: number | string) => ['users', 'specialties', String(id)] as const,
  },
  /** Per-account security data of the logged-in user */
  auth: {
    all: ['auth'] as const,
    me: () => ['auth', 'me'] as const,
    sessions: () => ['auth', 'sessions'] as const,
    twoFactor: () => ['auth', '2fa'] as const,
  },
  roles: {
    ...createResourceKeys('roles'),
    permissions: () => ['roles', 'permissions'] as const,
  },
  positions: createResourceKeys('positions'),
  menus: {
    ...createResourceKeys('menus'),
    /** Per-user sidebar menu (GET /menu) */
    sidebar: (userId: number | string, endpoint: string) =>
      ['menus', 'sidebar', userId, endpoint] as const,
  },

  // Attendance
  shifts: createResourceKeys('shifts'),
  attendance: {
    ...createResourceKeys('attendance'),
    today: () => ['attendance', 'today'] as const,
    me: (from?: string, to?: string) => ['attendance', 'me', { from, to }] as const,
    records: (params: Params = {}) => ['attendance', 'records', params] as const,
    shiftTemplates: () => ['attendance', 'shift-templates'] as const,
  },
  shiftTemplates: createResourceKeys('shift-templates'),
  attendancePeriods: createResourceKeys('attendance-periods'),
  violations: createResourceKeys('violations'),

  // Salary configuration
  allowances: createResourceKeys('allowances'),
  attendanceBonuses: createResourceKeys('attendance-bonuses'),
  shiftRates: createResourceKeys('shift-rates'),
  payroll: createResourceKeys('payroll'),

  // Inventory (Kho hàng)
  inventoryProducts: createResourceKeys('inventory-products'),
  inventoryIdentities: createResourceKeys('inventory-identities'),
  inventoryItems: {
    ...createResourceKeys('inventory-items'),
    nextCode: (productId: number) =>
      ['inventory-items', 'next-code', productId] as const,
  },
  gptTypes: createResourceKeys('gpt-types'),
  gptAccounts: createResourceKeys('gpt-accounts'),

  // Shop customers (/customers).
  shopCustomers: createResourceKeys('shop-customers'),

  // Office Orders (Yêu cầu dịch vụ)
  officeOrders: {
    ...createResourceKeys('office-orders'),
    candidates: (id: number | string) =>
      ['office-orders', 'candidates', String(id)] as const,
    receipt: (id: number | string) =>
      ['office-orders', 'receipt', String(id)] as const,
    /** GET /office/requests/:id/assignments (lịch sử phân công thợ) */
    assignments: (id: number | string) =>
      ['office-orders', 'assignments', String(id)] as const,
  },

  // Dispatch (Điều phối KTV)
  dispatch: {
    ...createResourceKeys('dispatch'),
    technicians: () => ['dispatch', 'technicians'] as const,
    appointments: () => ['dispatch', 'appointments'] as const,
  },

  // Dispatch Settings (Cấu hình tự động bắn đơn)
  dispatchSettings: {
    all: ['dispatch-settings'] as const,
  },
} as const;
