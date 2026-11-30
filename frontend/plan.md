# HRMSS MASTER IMPLEMENTATION PLAN & PROJECT AUDIT
> **Hệ thống Quản lý Dịch vụ Kỹ thuật & Bảo hành Tại nhà (Home Repair & Maintenance Service System)**  
> **Cập nhật lần cuối:** 28/11/2026 | **Phiên bản:** v9.5.0 | **Nhánh Git:** `duy/admin`  
> **Backend Production API:** `https://server.hrmss.cyou/api/v1`

---

## I. TỔNG QUAN TÌNH TRẠNG DỰ ÁN HIỆN TẠI (SYSTEM HEALTH CHECK)

### 1. Thông số Kỹ thuật & Kiểm thử
- **Môi trường:** Node.js v24, Vite v7.3.8, React 18, TypeScript 5.x, Tailwind CSS v4.
- **Quản lý trạng thái & dữ liệu:** TanStack Query v5 (React Query), Zod Schema Validation, Axios HTTP Client.
- **Kết quả Kiểm tra Mã nguồn (Code Quality Check - 28/11/2026):**
  - **TypeScript Compiler (`npx tsc -b --noEmit`):** `0 errors` (Hoàn toàn sạch lỗi type).
  - **Unit & Integration Test Suite (`npx tsx --test tests/*.test.ts`):** `119/119 tests passing` (100% pass, 0 fail).
  - **Trạng thái Git:** Sạch, đồng bộ với nhánh remote `origin/duy/admin`.

### 2. Tiến độ Backend & Đồng bộ API
- **Phía Backend Server (`server.hrmss.cyou`):**
  - Đã hoàn tất 3 phần cập nhật quan trọng (Phần 31, 32, 33): *(A) Đội thợ (Lead & Support)*, *(B) Lịch ca NVVP & Ngày lễ*, *(C) Bảo hành kép (Vật tư công ty & Mua ngoài)*.
  - Hiện tại Backend đang chuẩn bị release các endpoint mới lên VPS.
- **Phía Frontend Web Admin:**
  - Đã tích hợp sẵn Types, Zod Schemas, Error Handling tương thích 100% với Backend mới mà không gây xung đột (zero regression).

---

## II. MA TRẬN HIỆN TRẠNG 24 PHÂN HỆ NGHIỆP VỤ (MODULE STATUS MATRIX)

| STT | Phân hệ (Module) | Đường dẫn Route | Tình trạng Frontend | Tương thích Backend | Ghi chú nghiệp vụ |
| :---: | :--- | :--- | :---: | :---: | :--- |
| 1 | **Dashboard** | `/` | 🟢 Hoàn thành | 🟢 Đang chạy | Thống kê doanh thu, đơn hàng, KPI kỹ thuật viên. |
| 2 | **Quản lý Đơn hàng (Orders)** | `/orders` | 🟢 Hoàn thành | 🟢 Đang chạy | Xem danh sách, tạo hotline, chi tiết đơn, hủy đơn, phân công, báo giá. |
| 3 | **Biên bản Nghiệm thu (Acceptance)** | `/orders` (Modal) | 🟢 Hoàn thành | 🟢 Đang chạy | Ký nhận bàn giao, kiểm tra an toàn, kích hoạt bảo hành tự động. |
| 4 | **Thanh toán & PayOS** | `/payments` | 🟢 Hoàn thành | 🟢 Đang chạy | Hỗ trợ PayOS (QR online) và Tiền mặt (Cash), kiểm tra biên lai chuyển khoản. |
| 5 | **Công nợ Phải thu (Receivables)** | `/receivables` | 🟢 Hoàn thành | 🟢 Đang chạy | Theo dõi tiền mặt thợ giữ, phiếu nộp tiền về công ty, đối soát. |
| 6 | **Quản lý Bảo hành (Warranties)** | `/warranties` | 🟢 Hoàn thành | 🟢 Đang chạy | Sổ bảo hành dịch vụ, theo dõi thời hạn còn lại, điều kiện bảo hành. |
| 7 | **Bảo hành Vật tư (Material Warranty)**| `/orders` (Tab Báo giá) | 🟢 Hoàn thành UI | 🟡 Chờ BE Deploy | Đổi linh kiện bảo hành (`replace`), Hủy bảo hành (`void`). |
| 8 | **Đội thợ (Lead & Support)** | `/technicians/dispatch` | 🟢 Hoàn thành UI | 🟡 Chờ BE Deploy | Điều phối thợ chính kèm thợ phụ cho ca sửa chữa lớn. |
| 9 | **Quản lý Kỹ thuật viên (Technicians)**| `/technicians` | 🟢 Hoàn thành | 🟢 Đang chạy | Danh sách thợ, phân loại Worker Type, chuyên môn (Specialties). |
| 10 | **Bản đồ Điều phối KTV (Map Dispatch)**| `/technicians/dispatch` | 🟢 Hoàn thành | 🟢 Đang chạy | Bản đồ Leaflet, gợi ý thợ theo khoảng cách GPS & tải công việc. |
| 11 | **Danh mục Dịch vụ (Services)** | `/services` | 🟢 Hoàn thành | 🟢 Đang chạy | Danh mục cha/con, giá dịch vụ, thời gian bảo hành tiêu chuẩn. |
| 12 | **Danh mục Chuyên môn (Specialties)**| `/services/categories` | 🟢 Hoàn thành | 🟢 Đang chạy | Phân quyền kỹ năng thợ, định mức sửa chữa. |
| 13 | **Khách hàng (Customers)** | `/customers` | 🟢 Hoàn thành | 🟢 Đang chạy | Hồ sơ khách hàng, lịch sử đơn hàng, địa chỉ, số điện thoại. |
| 14 | **Chấm công Công ty (Attendance)** | `/attendance/records` | 🟢 Hoàn thành | 🟢 Đang chạy | Lưới chấm công toàn nhân viên, duyệt/từ chối ca chấm công. |
| 15 | **Chấm công Cá nhân (My Attendance)** | `/attendance/me` | 🟢 Hoàn thành | 🟢 Đang chạy | KTV / Nhân viên tự check-in / check-out và xem bảng công. |
| 16 | **Định nghĩa Ca làm việc (Shifts)** | `/attendance/shifts` | 🟢 Hoàn thành | 🟢 Đang chạy | Tạo, sửa, đóng ca làm việc (Sáng, Chiều, Tối). |
| 17 | **Kỳ tính công / lương (Periods)** | `/attendance/periods` | 🟢 Hoàn thành | 🟢 Đang chạy | Mở kỳ công tháng, chốt kỳ, tính tổng giờ làm. |
| 18 | **Lịch làm việc Đội nhóm (Schedule)** | `/schedule` | 🟢 Hoàn thành | 🟢 Đang chạy | Trục thời gian 24h phân ca, xem lịch KTV trực nhật. |
| 19 | **Lịch Nghỉ lễ (Holiday Calendar)** | `/attendance/holidays` | 🟡 Đã có Schemas | 🟡 Chờ BE Deploy | Chặn book lịch ngày lễ, cờ `allow_non_working_day`. |
| 20 | **Nghỉ phép Nhân viên (Leave)** | `/attendance/leave` | 🟡 Đã có Schemas | 🟡 Chờ BE Deploy | Đăng ký nghỉ ca, duyệt phép có lương (tối đa 3 ca/tháng). |
| 21 | **Sổ Vi phạm & Kỷ luật (Violations)** | `/attendance/violations`| 🟢 Hoàn thành | 🟢 Đang chạy | Ghi nhận đi trễ, không check-in GPS, vi phạm an toàn, phạt tiền. |
| 22 | **Trung tâm Thông báo (Notifications)** | Menu Bell / Popover | 🟢 Hoàn thành | 🟢 Đang chạy | Đọc, đánh dấu đã đọc, xóa thông báo điều phối realtime. |
| 23 | **Phân quyền & Vai trò (RBAC / Roles)**| `/roles` & Menu động | 🟢 Hoàn thành | 🟢 Đang chạy | Phân quyền Manager, Office Staff, Technician; Menu động fallback. |
| 24 | **Nhật ký Hoạt động (Activity Logs)** | `/activity-logs` | 🟢 Hoàn thành | 🟢 Đang chạy | Audit trail các thao tác nhạy cảm trên hệ thống. |

---

## III. ĐÁNH GIÁ 20 TÍNH NĂNG NHÂN SỰ & CHẤM CÔNG (HR & ATTENDANCE AUDIT)

| STT | Tên chức năng (English) | Trạng thái Triển khai | Vị trí Mã nguồn (Code & Route) | Tình trạng Backend |
| :---: | :--- | :---: | :--- | :---: |
| 1 | **View Own Work Schedule** | 🟢 Đã xong | `src/pages/schedule/team-schedule-page.tsx` (`GET /office/shifts/schedule`) | Đang chạy |
| 2 | **Record Attendance Check-in/Check-out** | 🟢 Đã xong | `src/pages/attendance_record/attendance/api/attendance.api.ts` (`POST /attendance/check-in`) | Đang chạy |
| 3 | **View Own Attendance** | 🟢 Đã xong | `src/pages/attendance_record/attendance/api/attendance.api.ts` (`GET /attendance/me`) | Đang chạy |
| 4 | **View Company Attendance** | 🟢 Đã xong | `src/pages/attendance_record/attendance/api/attendance.api.ts` (`GET /attendance`) | Đang chạy |
| 5 | **Record Manual Attendance** | 🟢 Đã xong | `src/pages/attendance_record/attendance/api/attendance.api.ts` (`POST /attendance`) | Đang chạy |
| 6 | **Correct Attendance Entry** | 🟢 Đã xong | `src/pages/attendance_record/attendance/api/attendance.api.ts` (`PATCH /attendance/:id`) | Đang chạy |
| 7 | **Approve/Reject Attendance Entry** | 🟢 Đã xong | `attendance.api.ts` (`POST /attendance/:id/shifts/:entryId/approve`, `reject`) | Đang chạy |
| 8 | **View Work Shift Definitions** | 🟢 Đã xong | `src/pages/attendance_record/shifts/api/shifts.api.ts` (`GET /shifts`) | Đang chạy |
| 9 | **Create/Update/Deactivate Work Shift**| 🟢 Đã xong | `shifts.api.ts` (`POST /shifts`, `PATCH /shifts/:id`, `DELETE /shifts/:id`) | Đang chạy |
| 10 | **View Attendance Periods** | 🟢 Đã xong | `src/pages/attendance_record/attendance_periods/api/attendance-periods.api.ts` (`GET /attendance/periods`) | Đang chạy |
| 11 | **Create/Update/Close Attendance Period** | 🟢 Đã xong | `attendance-periods.api.ts` (`POST /attendance/periods`, `PATCH`, `DELETE`) | Đang chạy |
| 12 | **View Holiday Calendar** | 🟡 Chờ BE Deploy | Đã có Type & Schema trong `KE-HOACH-TRIEN-KHAI-BACKEND-23-11-2026.md` (`GET /attendance/holidays`) | Chờ deploy VPS |
| 13 | **Add/Update/Delete Holiday** | 🟡 Chờ BE Deploy | Đã cấu hình mã lỗi `HOLIDAY_EXISTS`, `HOLIDAY_NOT_FOUND` trong `api-error.ts` | Chờ deploy VPS |
| 14 | **Record Employee Leave** | 🟡 Chờ BE Deploy | Đã cấu hình mã lỗi `LEAVE_DUPLICATE`, `ON_LEAVE`, `LEAVE_NOT_ACTIVE` | Chờ deploy VPS |
| 15 | **Cancel Employee Leave** | 🟡 Chờ BE Deploy | Đã chuẩn bị hook gọi `DELETE /attendance/schedule/leave/:id` | Chờ deploy VPS |
| 16 | **View Employee Violation Records** | 🟢 Đã xong | `src/pages/attendance_record/violations/api/violations.api.ts` (`GET /violations`) | Đang chạy |
| 17 | **Create/Update/Delete Violation Record**| 🟢 Đã xong | `violations.api.ts` (`POST /violations`, `PATCH /violations/:id`, `DELETE /violations/:id`) | Đang chạy |
| 18 | **View Own Notifications** | 🟢 Đã xong | `src/services/notifications.api.ts` & `src/hooks/use-notifications.ts` (`GET /notifications`) | Đang chạy |
| 19 | **Mark Notifications as Read** | 🟢 Đã xong | `notifications.api.ts` (`PATCH /notifications/:id/read`, `read-all`) | Đang chạy |
| 20 | **Remove Notifications** | 🟢 Đã xong | `notifications.api.ts` (`DELETE /notifications/:id`, `read`) | Đang chạy |

---

## IV. LỘ TRÌNH KẾ HOẠCH HÀNH ĐỘNG TIẾP THEO (ACTION ROADMAP)

```
[SPRINT 1: HOÀN THIỆN NỘI BỘ FE] ──▶ [SPRINT 2: TÍCH HỢP ENDPOINT BE MỚI] ──▶ [SPRINT 3: BẢO VỆ KLTN & ĐÓNG GÓI]
• Đã fix zero-error TypeScript        • Tích hợp API Holiday Calendar            • Chuẩn hóa Activity Diagram & Draw.io
• 119/119 Unit test đạt chuẩn         • Tích hợp API Leave Request               • Báo cáo nghiệm thu chức năng
• Giao diện Bảo hành 2 giai đoạn     • Tích hợp API Replace/Void Material       • Docker image & deploy Nginx
```

### Sprint 1: Tối ưu UI/UX & Khóa logic Bảo hành (ĐÃ HOÀN THÀNH)
1. **Bảo hành 2 giai đoạn (Dịch vụ & Vật tư):**
   - Đã tách bạch Sổ bảo hành Dịch vụ (`WarrantiesPage`) và Bảo hành Linh kiện thay thế (`MaterialWarrantyDialog`).
   - Đã tính toán chính xác ngày hết hạn: Dịch vụ hết hạn trước thì hết bảo hành nhân công; Linh kiện còn hạn thì vẫn được bảo hành vật tư.
2. **Nghiệm thu & Thanh toán:**
   - Biên bản nghiệm thu điện tử tự động tính kích hoạt bảo hành song song.
   - Hỗ trợ thanh toán linh hoạt: QR PayOS và Tiền mặt bàn giao KTV.

### Sprint 2: Kích hoạt Endpoint mới khi Backend deploy (KẾ HOẠCH CHỜ BE)
1. **Lịch ca & Ngày lễ:**
   - Kích hoạt trang UI Quản lý Ngày lễ `/attendance/holidays`.
   - Bổ sung nút "Đăng ký nghỉ ca" trong Lịch công tác `/schedule`.
2. **Đội thợ (Team Dispatch):**
   - Mở rộng popup phân công KTV: Chọn Thợ chính (`LEAD`) và Thợ phụ (`SUPPORT`) theo chuyên môn hỗ trợ.
3. **Thao tác Bảo hành vật tư:**
   - Kết nối nút `Đổi linh kiện bảo hành` $\rightarrow$ `POST /material-warranties/:id/replace`.
   - Kết nối nút `Hủy bảo hành` $\rightarrow$ `POST /material-warranties/:id/void`.

### Sprint 3: Đồng bộ Tài liệu Đồ án Khóa Luận Tốt Nghiệp (KLTN)
1. **Khắc phục mâu thuẫn GPS Tracking:**
   - Đồng bộ giữa **Table 5-3 (EX-01: Excluded Continuous GPS Tracking)** và **Sơ đồ Activity Diagram**:
     - Cập nhật bước đầu của KTV từ *"Xuất phát & Chia sẻ vị trí GPS (15s)"* thành **"Bấm Xuất phát & Cập nhật trạng thái Đang di chuyển (Depart & Update En Route Status)"**.
     - Giữ nguyên bước *"Check-in GPS tại nhà khách (≤ 200m)"* $\rightarrow$ Hoàn toàn khớp với **Table 5-2 (LM-02)**.
2. **Bàn giao File Thiết kế:**
   - Cung cấp file `ACTIVITY-DIAGRAM-REPAIR-WORKFLOW.drawio` và mã nguồn PlantUML chuẩn tiếng Anh cho báo cáo khóa luận.

---

## V. HƯỚNG DẪN KIỂM ĐỊNH & VẬN HÀNH (RUNBOOK & QUALITY GATES)

### 1. Các lệnh kiểm tra tiêu chuẩn (Quality Commands)
- **Kiểm tra Type toàn bộ dự án:**
  ```powershell
  npx tsc -b --noEmit
  ```
- **Chạy toàn bộ 119 Unit & Integration Tests:**
  ```powershell
  npx tsx --test tests/*.test.ts
  ```
- **Khởi chạy môi trường phát triển (Dev Server):**
  ```powershell
  npm run dev
  ```
- **Đóng gói Docker Production:**
  ```powershell
  npm run docker:build
  npm run docker:deploy
  ```

### 2. Tiêu chí Hoàn thành (Definition of Done - DoD)
- Mọi PR hoặc tính năng mới phải đảm bảo:
  1. Không có lỗi TypeScript (`tsc -b` pass).
  2. Không làm gãy các test case hiện có (119 test passing).
  3. Xử lý đầy đủ 4 trạng thái mạng: Loading skeleton, Empty data state, Error toast thông báo tiếng Việt, và Retry handler.
