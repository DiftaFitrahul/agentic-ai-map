"use client";

import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, type ReactNode, type RefObject } from "react";

/** A column on wide screens; on phones a drawer behind a menu button (native popover). */
export function Sidebar({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  return (
    <>
      <button
        type="button"
        popoverTarget="sidebar"
        aria-label="Open menu"
        className="m-2 justify-self-start rounded-lg border px-3 py-1 text-lg md:hidden"
      >
        ☰
      </button>
      <nav
        ref={ref}
        id="sidebar"
        popover="auto"
        aria-label={label}
        className="inset-y-0 left-0 m-0 h-dvh w-64 max-w-[80vw] overflow-y-auto border-r bg-background p-3 text-foreground backdrop:bg-black/40 md:static md:block md:w-auto md:max-w-none"
      >
        {children}
      </nav>
      {/* The pathname is request data, so it must sit inside Suspense. */}
      <Suspense>
        <CloseOnNavigate drawer={ref} />
      </Suspense>
    </>
  );
}

/** The layout stays mounted across navigations, so the drawer must be closed by hand. */
function CloseOnNavigate({ drawer }: { drawer: RefObject<HTMLElement | null> }) {
  const pathname = usePathname();
  useEffect(() => {
    if (drawer.current?.matches(":popover-open")) drawer.current.hidePopover();
  }, [pathname, drawer]);
  return null;
}
