# HRMSS

Starter structure for the HRMSS project with a React + TypeScript + Vite frontend, an Express API, and a PostgreSQL schema entry point.

## Frontend styling

Tailwind CSS 4 is integrated through `@tailwindcss/vite`. Its entry point is `frontend/src/styles/tailwind.css`, imported before the existing global CSS. Preflight is intentionally omitted to preserve the existing base styles. No Tailwind v3 configuration or `init -p` command is needed.

Use utility classes directly in JSX, for example `className="flex gap-4 rounded-xl bg-primary p-6 text-white"`. Brand colors are available as `primary`, `secondary`, `navy`, `surface`, `muted`, and `tinted`. Existing unlayered custom CSS takes precedence when it sets the same property on an element. Restart the Vite development server after installing or changing plugins.


## Requirements

- Node.js 24 or newer
- PostgreSQL 14 or newer

## Setup

1. Install frontend dependencies:

   ```powershell
   cd D:\KLTN_FA26\HRMSS\frontend
   npm install
   ```

2. In a separate terminal, install backend dependencies, copy the environment example, and set the PostgreSQL connection values in `backend/.env`:

   ```powershell
   cd D:\KLTN_FA26\HRMSS\backend
   npm install
   Copy-Item .env.example .env
   ```
3. Create an empty PostgreSQL database and apply the schema (adjust the user if needed):

   ```bash
   createdb -U postgres hrmss
   psql -U postgres -d hrmss -v ON_ERROR_STOP=1 -f D:/KLTN_FA26/HRMSS/database/schema.postgresql.sql
   ```

   The script creates 25 tables, constraints, initial roles, and automatic updated_at triggers in one transaction. The original MySQL schema in database/Database/ is retained as a reference; use database/schema.postgresql.sql for this backend.
4. Start the frontend from its own directory:

   ```powershell
   cd D:\KLTN_FA26\HRMSS\frontend
   npm run dev
   ```

5. Start the backend in a separate terminal from its own directory:

   ```powershell
   cd D:\KLTN_FA26\HRMSS\backend
   npm run dev
   ```

The Vite development server runs at `http://localhost:5173`; the API runs at `http://localhost:5000`. Check `http://localhost:5000/api/health` to verify the API.

Press `Ctrl + C` in the corresponding terminal to stop either application.

## Frontend structure

- `frontend/src/components/`: reusable UI, including API status.
- `frontend/src/pages/`: page components.
- `frontend/src/services/`: API requests.
- `frontend/src/styles/`: shared styles.
- `frontend/src/App.tsx`: application shell.
- `frontend/vite.config.ts`: React plugin and development API proxy.

The public homepage follows the Stitch design for Cơ Điện Lạnh Minh Đức: service categories, a tracking app mockup, benefits, the service process, app features, and blog previews. It works without the backend. Navigation scrolls to homepage sections; the mobile menu supports smaller screens. App store buttons display a release-pending notice, and blog buttons open preview dialogs until full articles are available. Fonts, icons, and article images load from external Google URLs.

The health endpoint checks the API process, not PostgreSQL connectivity.

## Production build

Build and preview from the frontend directory:

```powershell
cd D:\KLTN_FA26\HRMSS\frontend
npm run build
npm run preview
```

The build output is in `frontend/dist`.

For a separately hosted API, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL` before building. For same-origin hosting, configure the host to route `/api` to Express. Vite's API proxy applies only during development. Frontend environment variables are public; store database credentials only in the backend environment.

## Service catalog

Open `/dich-vu` (for example, `http://localhost:5173/dich-vu`) to browse the service catalog based on the Stitch design. The page includes seven services, category filters, Vietnamese search with or without accents, service detail dialogs, and a reference pricing table. It shares the header, footer, and contact widget with the homepage. Catalog content is stored in `frontend/src/data/services.ts`; it does not require the API. Booking actions offer a call to the configured contact number; online appointment submission is not implemented yet.

Production hosting must serve `frontend/dist/index.html` for application routes such as `/dich-vu`.

## Blog & technical handbook

Open `/blog` to view the Stitch-based blog, with a featured article, category filters, accent-insensitive keyword search, reading-time sorting, and pagination over the available previews. Article buttons on the homepage open the corresponding preview at `/blog?article=<id>`. Article data is in `frontend/src/data/blog.ts`.

Full article bodies are not yet available; dialogs clearly identify the preview content. The sidebar consultation form prepares a local summary and offers the configured hotline. It does not send or store a request. No backend is required for this page.

## About Us

The About Us page is available at `/ve-chung-toi`, with the company story, HRMSS introduction, core values, capabilities, company information, and contact actions. It reuses the shared navigation and branding. Content is in `frontend/src/data/about.ts`. The tax/business registration identifier remains pending until official company details are supplied; unconfirmed statistics and certification claims from the design are not displayed.

## Mobile app download

Open `/tai-ung-dung` for the Stitch-based Customer and Technician download page, interactive app previews, installation guide, and FAQ. Official distribution links are configured in `frontend/src/data/download.ts`. Until official release URLs or a real QR image are provided, the page displays pending-release messages; it does not provide fake downloads or a simulated scannable QR code. No internal accounts or permissions are issued by this page.

## Backend database access

The backend exports a pg.Pool from backend/config/database.js. Use parameterized queries such as `const { rows } = await pool.query("SELECT * FROM role WHERE role_code = $1", [roleCode])`. PostgreSQL uses $1, $2, etc. for parameters; pg returns a result object containing rows. BIGINT and NUMERIC values are returned as strings by default to preserve precision.

## TypeScript frontend

All React components use `.tsx`; frontend data, API helpers, and Vite configuration use `.ts`. Strict checking is enabled with `allowJs: false`. No JSX/JavaScript source files remain in the frontend. Build output in `frontend/dist` is still JavaScript for the browser. The Express backend remains JavaScript.

Run from `frontend`:

```powershell
npm.cmd run typecheck
npm.cmd run build
```

The build runs TypeScript checking before Vite. Shared service, article, and preview types are in `frontend/src/types/content.ts`.
