import type { Service } from '../types/content';
// Content and image references from the Stitch service catalog design.
export const applianceServices: Service[] = [
  {
    "id": "may-giat-long-dung",
    "category": "laundry",
    "title": "Máy Giặt Lồng Đứng",
    "description": "Sửa chữa rung lắc mạnh, không cấp nước/xả nước, kẹt mâm giặt, hỏng phao áp lực nước, vệ sinh tháo lồng tẩy cặn bẩn chuyên sâu.",
    "image": "https://lh3.googleusercontent.com/aida-public/AB6AXuDLOzGkXiU_WNvGDv4dNw4Y9mUCuKTdYRdh7eqO3pf74bq0qHK61XuLJzj8ELI6XORHdlntyNBp4HzwcN2XL5EH7b3fLPPXzbStmc82DS-Q-g8aTn-HZflFv9gy_ZCaZEjPC9Ki26YtUVanah-iioQyyvPR0jxMzWCXvISmK9MBdju5oEs-GZWl-KQsmLatQTsn9Dfw0atVuWNVCflI8Ny9AH7xQoPO33ycMTlxBAxVNInu6w7ViqjUjg",
    "badge": "Lồng đứng (Top-load)",
    "checks": [
      "Thay thế 4 ty thụt giảm chấn chống văng",
      "Bảo dưỡng cốt trục và hộp số đảo chiều",
      "Tẩy cặn sinh học bằng dung dịch hữu cơ"
    ],
    "warranty": "06 Tháng"
  },
  {
    "id": "tu-lanh",
    "category": "refrigeration",
    "title": "Tủ Lạnh & Tủ Đông",
    "description": "Khắc phục tủ không đông đá, ngăn mát kém lạnh, đóng tuyết dày, hỏng block, hở gioăng cửa, rò rỉ gas và cân chỉnh cảm biến nhiệt.",
    "image": "https://lh3.googleusercontent.com/aida-public/AB6AXuBsCHBoCZxY-KHwTzvZkrylGnGAqcLwl7jkACNKTFiNLuuRoTTMf5ctwlqO-paM8pYjr-v_LGxE9vEBWsRZ-XFttf4cWq6YYo_yF0K0FkJVZwXhLUD7RUyICgf2tZ6TQNiQl_wFxkPMHfkPu-I26v0Yh5Vw-7dyiVkPFzsKFzNMQZ8uHeX5vmXGIz_YttjiladDZYlXOGfzcobwl9FfkiVMcUAXBwEvHmi9H1ysPq4RWWYp3-ydsUeKWw",
    "badge": "Side-by-Side & Inverter",
    "checks": [
      "Đo cảm biến điện trở âm (Sò lạnh / Cầu chì nhiệt)",
      "Kiểm tra dòng khởi động máy nén (Block Inverter)",
      "Cân chỉnh và hàn ép lại gioăng từ cao su mép cửa"
    ],
    "warranty": "06 - 12 Tháng"
  },
  {
    "id": "may-giat-long-ngang",
    "category": "laundry",
    "title": "Máy Giặt / Sấy Lồng Ngang",
    "description": "Sửa lỗi bo mạch điều khiển inverter, hỏng bạc đạn lồng giặt, không vắt khô, rách gioăng cửa cao su, vệ sinh lồng giặt diệt khuẩn 99.9%.",
    "image": "https://lh3.googleusercontent.com/aida-public/AB6AXuBSk2NmiS7NCaS2xCzmkN2PmrLrUwvw0hvPeikb31D3VZkUi_ES_jeOJfi_quw1EWcwNdg0c5wkI77emB_6j50Fv5-xYyXO_6Td9OENMFfMR5rqh5Cdfao-FTCIY7bxIRbKJxq6dvinHf_H-Hq6U7C_biAHX6q1HxOQ4rmQbdJLJzODa07-s73JHyj9DYj4MSji5tTnJ_sjyEiJtP86XvnGKw-Uq5UxSMpm4lRRffWQ4YYF5wiSaqND3g",
    "badge": "Lồng ngang (Front-load)",
    "checks": [
      "Ép lại phớt chặn nước và vòng bi bạc đạn SKF",
      "Chẩn đoán mã lỗi giao tiếp IC công suất bo mạch",
      "Tẩy ố mốc gioăng lồng giặt bằng dung dịch trung tính"
    ],
    "warranty": "06 Tháng"
  },
  {
    "id": "binh-nong-lanh",
    "category": "water",
    "title": "Bình Nóng Lạnh",
    "description": "Sửa bình không nóng, rò rỉ điện/cháy rơ-le nhiệt, thay thanh magie chống đóng cặn ăn mòn bình, kiểm tra rơle chống giật ELCB an toàn tuyệt đối.",
    "image": "https://lh3.googleusercontent.com/aida-public/AB6AXuBv_PbcEAKxoZmUcoUQoiyjCWJXn_1R6xJO2ZnJMdBICv0FrR4sE1MlqFg8dx6qu7qkC-mHDwjCCNiGz8fc9Zz3tDd3g2Avz_-ShOw5MBjD6vJSjci4T0NGCf6GmXVvNHqxJ44_AFq764X8qREdGsYzDtX4XmR2-bB2N6zWsCPodik73FeOWSd7g18cYLtVqgZsvey_UBM8K4iDxSi2kAmWOYzVkh0j4i_7rFyHC9LST73QHs-zOH3C1A",
    "badge": "An Toàn Điện Tuyệt Đối",
    "checks": [
      "Test dòng rò rơ-le ELCB với ngưỡng ngắt 15mA",
      "Thay thanh Magie bọc chống oxi hóa ruột bình",
      "Súc rửa cặn vôi sợi đốt gia nhiệt incoloy 800"
    ],
    "warranty": "12 Tháng"
  },
  {
    "id": "may-loc-nuoc",
    "category": "water",
    "title": "Máy Lọc Nước RO & Nano",
    "description": "Sửa máy bơm không chạy, nước thải chảy liên tục, thay lõi lọc thô 1-2-3 và màng RO chính hãng, kiểm tra chỉ số TDS nước đầu ra đạt chuẩn uống trực tiếp.",
    "image": "https://lh3.googleusercontent.com/aida-public/AB6AXuCs-iETa6PUPGbOOdbFn733s202tZTmXPSQAoVOWgmeNFs0uw8pVigZIDoOTppdfaEwcJ4qgseftTbXwE2CnkgEpjPITDtoTwCzofR0hnzNo6B1VXITeb1iRYxTNetkfrU0cGBnUvYlYutTxVrCs_OMMpGFov-5P8kEh629qCUDi9NFpFzQPQ8KsOBTKgSvOXPM32pxead2IykKwscHPQR-XL6EexEN_4Mg7pwaTrAg6j5lW00aIVvOtQ",
    "badge": "Chuẩn Nước Uống Trực Tiếp",
    "checks": [
      "Thay thế bộ lõi lọc thô PP 5 micron, Than hoạt tính OCB",
      "Đo chỉ số TDS tinh khiết (ppm) tại vòi vặn",
      "Xử lý tắc van cơ một chiều & kiểm tra bình áp"
    ],
    "warranty": "06 Tháng"
  },
  {
    "id": "may-say",
    "category": "laundry",
    "title": "Máy Sấy Quần Áo",
    "description": "Khắc phục máy sấy không nóng, đứt dây curoa quay lồng, hỏng cảm biến độ ẩm, vệ sinh lưới lọc xơ vải và bảo dưỡng quạt đối lưu nhiệt.",
    "image": "https://lh3.googleusercontent.com/aida-public/AB6AXuC0fATGJbqdXl_EGyw1FPI0AoBtcugPrKdicvTbhh9mr8g1Q9hYm7P8dJYmQz3N5gFHbDr4byo1nqFIVYoWyAxaZz1OJaKWOFKar8pPBy8RCQcn-ZRFVTwnGUgSCr5SIiqSkrnLLZVjp0SKXq-r9OezYu-3AwcdMjXFiCLC05bk5_RPnh6YE0fGF_fT30V_3rHS5jKucyGukKY1jQLgs9uO4ZLHlnDMhAW7JiGMc38y62hiRH6sRJ_SVg",
    "badge": "Thông Hơi & Bơm Nhiệt (Heatpump)",
    "checks": [
      "Đo kiểm trở thanh nhiệt mai xo & cảm biến rơle nhiệt",
      "Thay thế dây curoa truyền động bánh tì chịu nhiệt",
      "Hút sạch bụi xơ vải bám kẹt buồng gió tuần hoàn"
    ],
    "warranty": "06 Tháng"
  }
];

export const pricingRows = [
  [
    "Vệ sinh bảo dưỡng máy lạnh treo tường",
    "Xịt áp lực 2 dàn, thông máng thoát nước, kiểm tra ampe",
    "30 ngày chảy nước",
    "180.000₫ – 250.000₫"
  ],
  [
    "Nạp gas bổ sung điều hòa (R32 / R410A)",
    "Hút chân không, nạp gas bằng cân điện tử chính xác",
    "06 Tháng",
    "250.000₫ – 450.000₫"
  ],
  [
    "Vệ sinh tháo lồng giặt diệt khuẩn",
    "Tháo rời lồng giặt trục xoay, xịt áp lực cặn canxi đáy thùng",
    "Lồng giặt vận hành êm",
    "350.000₫ – 550.000₫"
  ],
  [
    "Bảo dưỡng thay thanh Magie bình nóng lạnh",
    "Súc xả bùn đáy bình, thay thanh magie chuẩn nhà máy, đo ELCB",
    "12 Tháng",
    "280.000₫ – 380.000₫"
  ],
  [
    "Bộ 3 lõi lọc thô 1-2-3 máy lọc nước",
    "Lõi lọc chính hãng dập nổi thương hiệu, vệ sinh cốc lọc",
    "03 Tháng",
    "200.000₫ – 300.000₫"
  ]
];

export const airConditionerImage = "https://lh3.googleusercontent.com/aida-public/AB6AXuDPTkRIEqHbEsGcuYX0DAzJyiYlOiL-qVnv3drZGHRwSe6O738P5jXdS7Rgkiso9rph9O5Hdw1ryqonRlYhnQO0d96cW-m1XrWnNhzRCI3aCPUEPhQy4eafG4gXMYz4YOeCZi1QL2QmaOjHnjA4zLaqeUKPP5PtkO0AIhJg52KuSYNDxTBAn_PASgiccehVbbqL9qwPfptcV0KKJz7hBsjwn-2YIUzHUTRO3q5c4EVkJ1ubJz-9bklQhA";

export const serviceCategories = [
  { id: 'all', label: 'Tất cả dịch vụ', icon: 'apps' },
  { id: 'air', label: 'Điều hòa & Không khí', icon: 'ac_unit' },
  { id: 'laundry', label: 'Thiết bị giặt sấy', icon: 'local_laundry_service' },
  { id: 'refrigeration', label: 'Thiết bị làm lạnh', icon: 'kitchen' },
  { id: 'water', label: 'Nước nóng & Lọc nước', icon: 'water_drop' },
];

export const airConditioner: Service = {
  id: 'dieu-hoa', category: 'air', title: 'Điều hòa dân dụng & Multi / Inverter',
  description: 'Sửa chữa lỗi không mát, rò rỉ nước, nạp gas R32 và R410A, vệ sinh dàn nóng lạnh chuyên sâu, khử mùi nấm mốc và lập hồ sơ bảo dưỡng định kỳ.',
  checks: ['Kém lạnh, mất lạnh hoặc đóng tuyết đường ống', 'Chảy nước dàn lạnh làm ướt tường và sàn nhà', 'Dàn nóng kêu to, rung lắc mạnh', 'Báo lỗi đèn timer, lỗi bo mạch inverter', 'Hết gas, rò rỉ rắc co ống đồng'],
  warranty: '06 – 12 tháng',
};

export function normalizeSearch(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
}

export function matchesService(service: Service, category: string, query: string): boolean {
  const text = [service.title, service.description, ...service.checks].join(' ');
  return (category === 'all' || service.category === category) && normalizeSearch(text).includes(normalizeSearch(query));
}
