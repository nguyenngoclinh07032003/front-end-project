import type { CategoryListItem } from '@/schemas/service-category.schemas';

/**
 * Danh mục loại dịch vụ dự phòng chuẩn Lucide khi API chưa có dữ liệu hoặc offline.
 */
export const FALLBACK_SERVICE_CATEGORIES: CategoryListItem[] = [
  {
    category_id: 'cat_may_lanh',
    category_name: 'Máy lạnh',
    icon: 'air-vent',
    type_icon: 'may-lanh',
    color_icon: '#2563eb',
    is_active: true,
  },
  {
    category_id: 'cat_tu_lanh',
    category_name: 'Tủ lạnh',
    icon: 'refrigerator',
    type_icon: 'tu-lanh',
    color_icon: '#0284c7',
    is_active: true,
  },
  {
    category_id: 'cat_may_giat',
    category_name: 'Máy giặt',
    icon: 'washing-machine',
    type_icon: 'may-giat',
    color_icon: '#0d9488',
    is_active: true,
  },
  {
    category_id: 'cat_binh_nong_lanh',
    category_name: 'Bình nóng lạnh',
    icon: 'flame',
    type_icon: 'flame',
    color_icon: '#ea580c',
    is_active: true,
  },
  {
    category_id: 'cat_tivi',
    category_name: 'Tivi',
    icon: 'tv',
    type_icon: 'tv',
    color_icon: '#7c3aed',
    is_active: true,
  },
  {
    category_id: 'cat_quat',
    category_name: 'Quạt điện',
    icon: 'fan',
    type_icon: 'fan',
    color_icon: '#16a34a',
    is_active: true,
  },
  {
    category_id: 'cat_bep_tu',
    category_name: 'Bếp từ - Lò vi sóng',
    icon: 'plug',
    type_icon: 'plug',
    color_icon: '#d97706',
    is_active: true,
  },
  {
    category_id: 'cat_dien_nuoc',
    category_name: 'Điện nước gia dụng',
    icon: 'droplets',
    type_icon: 'droplets',
    color_icon: '#0891b2',
    is_active: true,
  },
];

/**
 * Kiểm tra xem một chuỗi chuyên môn (specialty) có khớp với một Loại dịch vụ (category) hay không.
 * Hỗ trợ cả tên danh mục chuẩn và các giá trị preset/legacy cũ.
 */
export function isSpecialtyMatchingCategory(
  specialty: string | null | undefined,
  category: { category_id?: string | number | null; category_name?: string | null } | null | undefined,
): boolean {
  if (!specialty || !category) return false;
  const spec = specialty.trim().toLowerCase();
  const catName = (category.category_name || '').trim().toLowerCase();
  const catId = category.category_id != null ? String(category.category_id).trim().toLowerCase() : '';

  if (!spec) return false;

  // 1. Khớp chính xác ID hoặc Tên
  if (catId && spec === catId) return true;
  if (catName && spec === catName) return true;

  // 2. Khớp chuỗi con hai chiều khi độ dài >= 2
  if (catName.length >= 2 && spec.length >= 2) {
    if (spec.includes(catName) || catName.includes(spec)) {
      return true;
    }
  }

  // 3. Mapping từ khóa đồng nghĩa cho các thiết bị điện máy / gia dụng
  const synonymMap: Record<string, string[]> = {
    'máy lạnh': ['điều hòa', 'may lanh', 'dieu hoa', 'air-vent', 'air_conditioner'],
    'tủ lạnh': ['tủ đông', 'tu lanh', 'tu dong', 'refrigerator'],
    'máy giặt': ['máy sấy', 'may giat', 'may say', 'washing-machine', 'washing_machine'],
    'bình nóng lạnh': ['máy nước nóng', 'binh nong lanh', 'water-heater'],
    'tivi': ['tv', 'ti vi', 'truyền hình'],
    'quạt': ['quạt điện', 'quạt máy', 'fan'],
    'bếp từ': ['bếp từ - lò vi sóng', 'lò vi sóng', 'bếp điện'],
    'điện nước': ['điện nước gia dụng', 'hệ thống điện nước'],
  };

  for (const [key, aliases] of Object.entries(synonymMap)) {
    const isCategoryThis = catName.includes(key) || aliases.some((a) => catName.includes(a));
    const isSpecThis = spec.includes(key) || aliases.some((a) => spec.includes(a));
    if (isCategoryThis && isSpecThis) {
      return true;
    }
  }

  return false;
}

/**
 * Tìm Loại dịch vụ khớp nhất cho một chuỗi chuyên môn từ danh sách danh mục đã có.
 */
export function findMatchingCategory(
  specialty: string,
  categories: CategoryListItem[],
): CategoryListItem | null {
  if (!specialty || !categories || categories.length === 0) return null;
  return categories.find((cat) => isSpecialtyMatchingCategory(specialty, cat)) || null;
}
