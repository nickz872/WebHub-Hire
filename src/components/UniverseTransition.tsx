"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { createUniverse } from "@/lib/universe";

type Route = "/" | "/find-work" | "/hire-talent";
type Origin = { x: number; y: number };
type Navigate = (route: Route, origin: Origin) => void;
const Navigation = createContext<Navigate | null>(null);

export function UniverseTransition({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof createUniverse> | null>(null);
  const busy = useRef(false);
  const pendingFocus = useRef(false);

  useEffect(() => {
    if (!canvas.current) return;
    const instance = createUniverse(canvas.current);
    engine.current = instance;
    return () => { instance.dispose(); engine.current = null; };
  }, []);

  useEffect(() => {
    if (pendingFocus.current) {
      pendingFocus.current = false;
      window.scrollTo(0, 0);
      document.getElementById("main-content")?.focus({ preventScroll: true });
    }
  }, [pathname]);

  const navigate = useCallback<Navigate>((route, origin) => {
    if (busy.current || route === pathname) return;
    const commit = () => {
      pendingFocus.current = true;
      router.push(route, { scroll: false });
    };
    if (!engine.current) { commit(); return; }
    busy.current = true;
    const main = document.getElementById("main-content");
    main?.setAttribute("aria-busy", "true");
    void engine.current.play({ reverse: route === "/", origin, commit }).finally(() => {
      busy.current = false;
      main?.removeAttribute("aria-busy");
    });
  }, [pathname, router]);

  return (
    <Navigation.Provider value={navigate}>
      {children}
      <canvas ref={canvas} id="universe-transition" aria-hidden="true" hidden />
    </Navigation.Provider>
  );
}

type TransitionLinkProps = Omit<ComponentProps<typeof Link>, "href" | "onClick" | "onNavigate"> & {
  href: Route;
  currentPage?: boolean;
};

export function TransitionLink({ href, currentPage, ...props }: TransitionLinkProps) {
  const navigate = useContext(Navigation);
  const pathname = usePathname();
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!navigate || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || props.target === "_blank") return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    navigate(href, { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 });
  }
  return <Link {...props} href={href} onClick={handleClick} aria-current={currentPage && pathname === href ? "page" : undefined} />;
}
