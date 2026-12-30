import type { ReactNode } from 'react';
import { AppSwitcher } from '@/components/shared/AppSwitcher';
import { MobileDrawer } from '@/components/shared/MobileDrawer';
import { SidebarContent } from '@/components/shared/AppSidebar';
import { UserMenu } from '@/components/shared/UserMenu';
import { RoleBadge } from '@/components/shared/StatusBadge';
import type { AuthUser } from '@/types/auth';

interface SuiteShellProps {
  user: AuthUser;
  children: ReactNode;
}

export function SuiteShell({ user, children }: SuiteShellProps) {
  return (
    <div className="suite-shell">
      <aside className="suite-sidebar">
        <SidebarContent user={user} />
      </aside>

      <div className="suite-main">
        <header className="suite-topbar">
          <div className="flex min-w-0 items-center gap-2.5">
            <MobileDrawer user={user} />
            <AppSwitcher />
            <div className="hidden h-5 w-px bg-border sm:block" aria-hidden="true" />
            <span className="hidden truncate text-sm font-medium text-slate-700 sm:inline">
              {user.tenantName}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block">
              <RoleBadge role={user.role} />
            </div>
            <UserMenu user={user} />
          </div>
        </header>

        <main id="main-content" className="suite-content">
          {children}
        </main>
      </div>
    </div>
  );
}
