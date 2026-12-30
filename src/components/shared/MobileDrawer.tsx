'use client';

import { useRef, useState } from 'react';
import { HiOutlineBars3, HiOutlineXMark } from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import type { AuthUser } from '@/types/auth';
import { SidebarContent } from './AppSidebar';

export function MobileDrawer({ user }: { user: AuthUser }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const openDrawer = () => {
    dialogRef.current?.showModal();
    setIsOpen(true);
  };

  const closeDrawer = () => {
    dialogRef.current?.close();
    setIsOpen(false);
  };

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        aria-label="Open navigation menu"
        aria-expanded={isOpen}
        aria-controls="suite-mobile-drawer"
        onClick={openDrawer}
      >
        <HiOutlineBars3 className="h-5 w-5" />
      </Button>

      <dialog
        ref={dialogRef}
        id="suite-mobile-drawer"
        aria-label="Suite navigation drawer"
        className="mobile-drawer"
        onClose={() => setIsOpen(false)}
        onClick={(e) => {
          if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
            closeDrawer();
          }
        }}
      >
        <div ref={sheetRef} className="mobile-drawer-sheet relative">
          <button
            type="button"
            autoFocus
            onClick={closeDrawer}
            aria-label="Close navigation menu"
            className="absolute right-3 top-3.5 flex h-8 w-8 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <HiOutlineXMark className="h-5 w-5" />
          </button>
          <SidebarContent user={user} onNavigate={closeDrawer} />
        </div>
      </dialog>
    </>
  );
}
