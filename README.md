# HRMSS Frontend

React 19, TypeScript, Vite 6 and Tailwind CSS 4 frontend for Cơ Điện Lạnh Minh Đức.

## Run locally

Install Node.js 24 or newer. The npm project and all dependencies are managed inside `frontend` (no root workspace). Run from the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Open the Local URL printed by Vite (normally http://localhost:5173). If that port is occupied, Vite automatically selects the next available port. Run `npm run build` for TypeScript validation and a production build in `frontend/dist`; `npm run preview` serves that build locally.

## Pages

- `/`: homepage
- `/dich-vu`: searchable service catalog
- `/blog`: article previews
- `/ve-chung-toi`: company information
- `/tai-ung-dung`: app download information
- `/dang-nhap`: homepage with login dialog
- `/profile`, `/tai-khoan`, `/thong-tin-ca-nhan`: account availability notice

## Current integration limits

This checkout contains only the frontend. Real authentication and OTP delivery require a backend.

## DEMO AUTH — temporary development login

`frontend/.env.development` enables `VITE_ENABLE_DEMO_AUTH=true`. Restart Vite after changing it. Demo authentication additionally requires `import.meta.env.DEV`, so production builds cannot enable demo sessions.

- Customer: enter a valid Vietnamese mobile number, then OTP `123456` (no SMS is sent).
- Technician: `technician@demo.test` / `Demo123!`.
- Successful login opens `/profile`. Profile edits persist locally; logout clears the demo session. Orders, addresses and vouchers shown there are sample data.
- Set `VITE_ENABLE_DEMO_AUTH=false` in `frontend/.env.development.local` to disable demo login locally.

To remove: search for `DEMO AUTH`, replace the adapters in `frontend/src/services/auth.ts` and demo branches in `LoginModal.tsx` / `ProfilePage.tsx` with API/session handling, then delete `frontend/src/services/demoAuth.ts`, the development env flag and its `.gitignore` exception. Replace profile sample data with API responses. Demo localStorage uses the separate key `hrmss_demo_user_profile`; it is never proof of server authorization.

Catalog, articles and download information use local data in `frontend/src/data`. Booking and consultation features do not submit backend requests. Official app distribution links remain pending.

The development proxy forwards `/api` to http://localhost:5000 if a separate API is running. For separately hosted APIs, configure `VITE_API_URL` before building. Production hosts must serve `index.html` for application routes.

Tailwind is loaded through `@tailwindcss/vite`; shared styles are in `frontend/src/styles`. External fonts, icons and some images require network access.
