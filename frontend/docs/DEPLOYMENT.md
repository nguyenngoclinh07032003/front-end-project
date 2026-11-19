# Triển khai HRMSS Frontend với infrastructure dùng chung

## Kết quả khảo sát source

Workspace được khảo sát là `HRMSS_FEv2/frontend`. Thư mục cha chỉ có Git và frontend;
không tìm thấy thư mục `infra` trong workspace hoặc các đường dẫn lân cận đã kiểm tra.
Vì vậy cấu hình Caddy tích hợp là **mẫu**, chưa phải thay đổi trên VPS.
Network `web` được lấy từ cấu hình infrastructure do người dùng cung cấp;
chưa thể kiểm tra trạng thái network trên VPS từ máy này.

| Thành phần | Source/cấu hình thực tế | Triển khai |
| --- | --- | --- |
| UI | React 19, TypeScript 5.9, React Router 7, Tailwind 4 | SPA ở root domain |
| Bundler | Vite 7; entry `index.html` → `src/main.tsx` → `src/App.tsx` | Build thành `dist/` |
| Dependencies | npm, `package-lock.json` v3; `.npmrc` dùng `legacy-peer-deps=true` | `npm ci` trong build stage |
| Build runtime | Vite/plugin-react đã cài yêu cầu Node `^20.19.0 || >=22.12.0` | Image Node 24 Alpine |
| HTTP runtime | Static assets; không có server Node production trong source | Nginx unprivileged, cổng nội bộ 8080 |
| API/auth | Axios đọc `VITE_API_URL`; Bearer token RAM, refresh qua HttpOnly cookie | Backend remote, trình duyệt gọi trực tiếp |
| Database/Redis/worker/scheduler | Không có service hoặc entrypoint tương ứng trong repository này | Không tạo container, volume hoặc migration |
| Development | `npm run dev`, Vite cổng 5174 | Không chạy trong production |

Các dependency Supabase/Auth0 và script tạo user/debug Supabase là phần có sẵn;
`src/App.tsx` hiện dùng `AuthProvider` gọi backend HRMSS. Không chạy các script tạo
user, script auth test hoặc migration khi build/start container.

Khi khảo sát, Dockerfile và thư mục `docker/` cũ không còn tồn tại, nhưng package
script vẫn trỏ tới `docker/docker-compose.yml`. Bản triển khai mới dùng Compose
ở root frontend; không tạo thêm Compose hay container cho backend.

`npm run build` dùng `tsc -b && vite build`. Cần `-b` vì `tsconfig.json` là cấu hình
project references; `tsc` đơn lẻ tại root không kiểm tra đầy đủ hai project con.

## Kiến trúc mạng

```text
Internet → Caddy sẵn có (80/443) → external network web
                                      ↓ Docker DNS
                            hrmss-frontend-web:8080
                                      ↓
                              static files dist/

Browser → VITE_API_URL → backend sẵn có
```

Nginx trong image là **static file server**; không có `proxy_pass`, TLS hoặc
proxy API. Caddy infrastructure vẫn là reverse proxy/TLS duy nhất. Compose
frontend không có `ports`, `container_name`, socket Docker hoặc volume dữ liệu.
Alias riêng là `hrmss-frontend-web`, tránh dùng alias chung như `web`/`frontend`.

Container chạy UID/GID `101:101`, root filesystem read-only; PID và temporary
files nằm trong tmpfs `/tmp`. Static assets nằm tại `/usr/share/nginx/html` trong
image. Không có dữ liệu nghiệp vụ cần persistence trong frontend. Certificate
và cấu hình của Caddy tiếp tục ở các volume **caddy_data/caddy_config của infra**;
không tạo lại hoặc tác động các volume đó.

Healthcheck gọi `/healthz` trên 127.0.0.1:8080 mỗi 30 giây; chỉ kiểm tra static
server, không đại diện cho backend/database. Container nhận SIGQUIT để graceful
shutdown trong tối đa 30 giây. Restart policy `unless-stopped`; log quay vòng
10 MB × 3 file. Không dùng `depends_on` cho backend ở project khác.

## Biến môi trường

Copy `.env.production.example` thành `.env.production`, rồi chỉnh cấu hình.
File này bị Git/Docker build context loại trừ. Không copy file `.env` phát triển
vào container; Compose truyền từng build argument được cho phép.

| Biến | Ý nghĩa |
| --- | --- |
| `VITE_API_URL` | Bắt buộc; URL HTTP(S) tuyệt đối của API, gồm prefix `/api/v1` nếu backend dùng prefix này |
| `VITE_APP_NAME` | Tên hiển thị, mặc định HRMSS |
| `VITE_APP_VERSION` | Phiên bản hiển thị; mặc định theo package hiện tại 9.5.0 |
| `HRMSS_FRONTEND_IMAGE` | Tag image riêng cho mỗi release để rollback |
| `NODE_IMAGE`, `STATIC_SERVER_IMAGE` | Base images; có thể thay bằng image@sha256:digest đã kiểm tra để pin release |
| `FRONTEND_MEMORY_LIMIT`, `FRONTEND_CPU_LIMIT` | Giới hạn runtime; mặc định 256m và 1 CPU |

Mọi `VITE_*` là dữ liệu **công khai**, được nhúng vào JavaScript lúc build.
Không dùng secret, mật khẩu, private key hoặc Supabase service-role key trong
các biến này. Đổi cấu hình `VITE_*` phải build và recreate image; restart đơn
thuần hoặc đặt environment runtime không đổi bundle.

Backend phải cho phép Origin HTTPS của frontend với credentials phù hợp, và
cookie refresh phải có Domain/Path/SameSite/Secure phù hợp mô hình domain thực tế.
Không thêm CORS ở cả Caddy và backend cùng lúc. Không cần CORS ở static server.

## Triển khai trên VPS (Linux)

Chạy từ thư mục **frontend có Dockerfile và docker-compose.yml**; không giả định
thư mục checkout trên VPS giống đường dẫn Windows.

```bash
cp .env.production.example .env.production
# Chỉnh .env.production: API URL, tên app, image tag của release.
docker network inspect web
docker compose --env-file .env.production config --quiet
docker compose --env-file .env.production build --pull
docker compose --env-file .env.production up -d --no-build --wait --wait-timeout 120
docker compose --env-file .env.production ps
docker compose --env-file .env.production logs --tail 100 hrmss-frontend
```

Nếu `web` không tồn tại, **dừng triển khai** và kiểm tra infrastructure. Project
này không chạy `docker network create`: network external phải được provision
một lần bởi infrastructure. Không chạy `down` hoặc prune cho toàn VPS.

Các script `npm run docker:config`, `docker:build`, `docker:deploy`, `docker:logs`
đã trỏ tới Compose mới. Script `docker:clean` cũ với global image/builder prune
được bỏ vì có thể ảnh hưởng cache/image của project khác trên VPS.

## Tích hợp vào Caddy hiện có

Chưa biết domain frontend và Caddyfile thực tế. Dùng file
`docker/caddy-site.Caddyfile.example` làm block để **merge**, không thay toàn bộ
Caddyfile. Thay `frontend.example.com` bằng domain được xác nhận:

```caddyfile
frontend.example.com {
    encode zstd gzip
    reverse_proxy hrmss-frontend-web:8080
}
```

Nếu infra đã tổ chức `import` các file site, đặt block vào vị trí theo quy ước
đó. Kiểm tra không trùng hostname với project khác. Caddy và frontend phải cùng
tham gia external network `web`; không đổi IP container hoặc public cổng 8080.

Sau khi cập nhật Caddyfile, chạy từ thư mục **infra thực tế**:

```bash
docker compose exec -T caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
```

Giữ nguyên ports, volumes và các site khác trong infra. Không chạy thêm Caddy.
DNS domain frontend phải trỏ về VPS trước khi kiểm tra cấp chứng chỉ HTTPS.

## Kiểm chứng sau deploy

Chạy lệnh đầu trong thư mục frontend, lệnh thứ hai trong thư mục infra:

```bash
docker compose --env-file .env.production exec -T hrmss-frontend nginx -t
docker compose exec -T caddy wget -qO- http://hrmss-frontend-web:8080/healthz
```

Sau đó kiểm tra `https://DOMAIN_FRONTEND/healthz`, mở `/accounts`, `/services`,
F5 ở route con, tải JS/CSS và đăng nhập/refresh cookie với backend. Healthcheck
healthy không bảo đảm CORS, tài khoản, quyền hoặc backend đã hoạt động.
`/assets/missing.js` phải trả 404; `/index.html` không được cache, còn assets
Vite có hash được cache dài hạn. Build tại root domain; chưa cấu hình subpath.

Không chạy migration khi deploy frontend. Repository không quản lý dữ liệu DB.
`docker compose down` của frontend không xóa network external hoặc volume infra;
không thêm `-v` vào các thao tác trên infrastructure.

## Rollback

Giữ image release trước. Từ thư mục frontend, ví dụ tag cũ là `release-000`:

```bash
HRMSS_FRONTEND_IMAGE=hrmss-frontend:release-000 \
  docker compose --env-file .env.production up -d --no-build --pull never --wait
```

Rollback dùng đúng bundle/env đã được build vào image cũ. Không prune image của
release trước khi kiểm chứng release mới; không thay cấu hình hoặc restart các
project khác.

## Phạm vi kiểm tra

Đã chạy thành công `docker compose --env-file .env.production.example config`,
kiểm tra cấu hình không public port và không tạo network/volume mới; Compose
từ chối `VITE_API_URL` rỗng. `npm run build` (gồm `tsc -b`) đã đạt; Vite còn cảnh
báo bundle JavaScript lớn, chưa phải lỗi build. Hai tag base image đã được kiểm
tra bằng `docker manifest inspect` mà không cần Docker Engine.

Máy soạn cấu hình có Docker CLI/Compose, nhưng Docker Desktop Linux Engine không
chạy. Có thể kiểm tra Compose resolve và build frontend; chưa thể xác nhận
image build, `nginx -t`, runtime tmpfs, DNS network, TLS hoặc trạng thái VPS từ
máy này. Caddyfile thực tế và domain vẫn cần được cung cấp để xác minh tích hợp.

Nguồn cấu hình base image: [Node official image](https://github.com/nodejs/docker-node),
[Nginx unprivileged](https://github.com/nginx/docker-nginx-unprivileged).

Menu không cần build flag: GET `/menu` trả 404/501 thì dùng menu dự phòng đã lọc quyền. Lỗi khác không đổi nguồn; refetch kiểm tra lại API theo cache của TanStack Query.
