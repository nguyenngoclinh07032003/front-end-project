import assert from 'node:assert/strict';
import test from 'node:test';
import { filterMenuByAccess } from '../src/lib/menu-access';
import { serviceAccess } from '../src/lib/service-access';

const access = (permissions: string[]) =>
  serviceAccess((code) => permissions.includes(code));

for (const role of ['TECHNICIAN', 'OFFICE_STAFF']) {
  test(`${role}: read permissions expose both catalogues without write capabilities`, () => {
    assert.deepEqual(access(['service.read', 'category.read']), {
      canReadServices: true,
      canReadCategories: true,
      canManageServices: false,
      canManageCategories: false,
    });
  });
}

test('existing managers retain read access without requiring newly seeded grants', () => {
  assert.deepEqual(access(['service.manage', 'category.manage']), {
    canReadServices: true,
    canReadCategories: true,
    canManageServices: true,
    canManageCategories: true,
  });
});

test('category-only access does not grant service access', () => {
  assert.equal(access(['category.read']).canReadCategories, true);
  assert.equal(access(['category.read']).canReadServices, false);
});

test('service-only reader is not a category manager', () => {
  assert.equal(access(['service.read']).canReadServices, true);
  assert.equal(access(['service.read']).canReadCategories, false);
  assert.equal(access(['service.read']).canManageCategories, false);
});

test('unrelated permissions grant no catalogue access', () => {
  assert.deepEqual(access(['user.read.all']), {
    canReadServices: false,
    canReadCategories: false,
    canManageServices: false,
    canManageCategories: false,
  });
});

const menu = [
  { key: 'service_catalog', title: 'Danh mục Dịch vụ', path: '/services' },
  {
    key: 'service_categories',
    title: 'Loại dịch vụ',
    path: '/admin/service-categories',
  },
];

test('local menu access follows read permissions rather than Manager/Admin names', () => {
  const items = filterMenuByAccess(menu, {
    isAdmin: false,
    isManager: false,
    can: (code) => ['service.read', 'category.read'].includes(code),
  });
  assert.equal(items.length, 2);
});

test('role names alone do not bypass missing catalogue capabilities', () => {
  assert.equal(
    filterMenuByAccess(menu, {
      isAdmin: true,
      isManager: true,
      can: () => false,
    }).length,
    0,
  );
});
