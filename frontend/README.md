# HRMSS Frontend

Frontend SPA của HRMSS dùng React 19, TypeScript, Vite 7 và Tailwind CSS 4.
Ứng dụng gọi backend HRMSS qua Axios; backend/database không nằm trong repository này.

## Phát triển

Dùng Node.js 24 và npm. Cài theo lockfile, giữ cấu hình `.npmrc`:

```bash
npm ci
cp .env.example .env
```

Điền `VITE_API_URL` bằng URL backend thực tế, gồm prefix API nếu có, rồi chạy:

```bash
npm run dev
```

Vite dev server cấu hình cổng 5174. `VITE_APP_NAME` và `VITE_APP_VERSION` là cấu hình công khai của browser. Không đặt secret
trong biến có tiền tố `VITE_`.

## Build

```bash
npm run build
```

Lệnh này kiểm tra TypeScript project references rồi build ra `dist/`.
`npm run preview` chỉ dùng kiểm tra build ở máy phát triển, không dùng để serve production.

## Production: Docker + Caddy infrastructure sẵn có

Xem [hướng dẫn và phân tích triển khai](docs/DEPLOYMENT.md).

- Multi-stage Dockerfile: Node build → Nginx static server non-root.
- Compose: `docker-compose.yml`, project `hrmss-frontend`.
- Chỉ cổng nội bộ 8080, external network `web`, alias `hrmss-frontend-web`.
- Caddy đang có trong `infra` xử lý HTTPS và reverse proxy.
- Health endpoint: `/healthz`.
- File mẫu production: `.env.production.example`.
- Site block để merge vào Caddy: `docker/caddy-site.Caddyfile.example`.

Sau khi cấu hình `.env.production` và kiểm tra network `web` đã tồn tại:

```bash
npm run docker:config
npm run docker:deploy
```

Không tạo thêm Caddy, không publish port frontend, không chạy migration hay
script tạo tài khoản khi start container. Các script Supabase/demo cũ chỉ là
tiện ích của template, không thuộc luồng triển khai HRMSS.

Menu tự gọi GET `/menu` sau đăng nhập. Chỉ HTTP 404/501 sử dụng menu dự phòng đã lọc quyền; danh sách rỗng và lỗi khác không kích hoạt fallback.
