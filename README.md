# HRMSS Frontend

React 19, TypeScript, Vite 6 and Tailwind CSS 4 frontend for Cơ Điện Lạnh Minh Đức.

## Run locally

Install Node.js 24 or newer, then run from the repository root:

```powershell
npm install
npm run dev
```

Open http://localhost:5173. Run `npm run build` for TypeScript validation and a production build in `frontend/dist`; `npm run preview` serves that build locally.

## Pages

- `/`: homepage
- `/dich-vu`: searchable service catalog
- `/blog`: article previews
- `/ve-chung-toi`: company information
- `/tai-ung-dung`: app download information
- `/dang-nhap`: homepage with login dialog
- `/profile`, `/tai-khoan`, `/thong-tin-ca-nhan`: account availability notice

## Current integration limits

This checkout contains only the frontend. Authentication and OTP delivery are unavailable until a backend is integrated; login forms display availability messages and never create authenticated users or staff roles. Previously cached local profiles are not treated as sessions. The profile editor remains as an unmounted preview component for future integration.

Catalog, articles and download information use local data in `frontend/src/data`. Booking and consultation features do not submit backend requests. Official app distribution links remain pending.

The development proxy forwards `/api` to http://localhost:5000 if a separate API is running. For separately hosted APIs, configure `VITE_API_URL` before building. Production hosts must serve `index.html` for application routes.

Tailwind is loaded through `@tailwindcss/vite`; shared styles are in `frontend/src/styles`. External fonts, icons and some images require network access.
