import { Link } from 'react-router';
import { SidebarMenu } from './sidebar-menu';

export function Sidebar() {
  return (
    <aside className="sidebar fixed top-0 bottom-0 start-0 z-20 hidden lg:flex flex-col border-r border-border bg-background">
      {/* Sidebar Header / Brand */}
      <div className="sidebar-header flex items-center justify-between border-b border-border px-5 h-[70px] shrink-0">
        <Link to="/" className="flex items-center gap-2.5">
          {/* Default Full Logo (khi Sidebar mở rộng) */}
          <div className="default-logo flex items-center gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}media/app/LogoHRMSS.png`}
              alt="Logo HRMSS"
              className="h-14 w-auto max-w-full shrink-0 object-contain dark:hidden"
            />
            <img
              src={`${import.meta.env.BASE_URL}media/app/logoHRMSS_dark.png`}
              alt="Logo HRMSS"
              className="h-14 w-auto max-w-full shrink-0 object-contain hidden dark:block"
            />
          </div>

          {/* Small Logo / Favicon (khi bấm Collapse Sidebar) */}
          <div className="small-logo items-center justify-center">
            <img
              src={`${import.meta.env.BASE_URL}media/app/favicon-48.png`}
              alt="Logo HRMSS"
              className="size-9 shrink-0 object-contain"
            />
          </div>
        </Link>
      </div>

      {/* Sidebar Menu - Scrollable */}
      <div className="flex grow flex-col overflow-y-auto px-5 py-5 kt-scrollable-y">
        <SidebarMenu />
      </div>
    </aside>
  );
}
