"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const NAV_START_EVENT = "nichot:nav-start";
const PREFETCH_COOLDOWN_MS = 30_000;
const MAX_PREFETCH_CACHE = 120;
const SAFETY_RESET_MS = 8_000;

export function dispatchNavigationStart(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(NAV_START_EVENT));
}

export function resolveInternalNavTarget(
  anchor: HTMLAnchorElement,
  currentLocationPath: string
): string | null {
  const rawHref = anchor.getAttribute("href");
  if (!rawHref) return null;
  if (
    rawHref.startsWith("#") ||
    rawHref.startsWith("mailto:") ||
    rawHref.startsWith("tel:") ||
    rawHref.startsWith("javascript:")
  ) {
    return null;
  }
  if (anchor.target && anchor.target !== "_self") return null;
  if (anchor.hasAttribute("download")) return null;

  try {
    const base =
      typeof window !== "undefined" ? window.location.origin : "https://www.nichot.com";
    const parsed = new URL(rawHref, base);
    if (parsed.origin !== base) return null;

    const targetPath = `${parsed.pathname}${parsed.search}`;
    if (
      parsed.pathname.startsWith("/api/") ||
      parsed.pathname === "/admin" ||
      parsed.pathname.startsWith("/admin/") ||
      parsed.pathname === "/en/admin" ||
      parsed.pathname.startsWith("/en/admin/")
    ) {
      return null;
    }

    if (targetPath === currentLocationPath) {
      return null;
    }

    return targetPath;
  } catch {
    return null;
  }
}

function NavigationFeedbackTracker() {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const searchString = searchParams?.toString() ?? "";
  const currentLocationPath = searchString ? `${pathname}?${searchString}` : pathname;

  const [isNavigating, setIsNavigating] = useState(false);
  const prefetchedAtRef = useRef<Map<string, number>>(new Map());
  const safetyTimerRef = useRef<number | null>(null);
  const currentPathRef = useRef(currentLocationPath);

  useEffect(() => {
    currentPathRef.current = currentLocationPath;
  }, [currentLocationPath]);

  const startNavigation = useCallback(() => {
    setIsNavigating(true);
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
    }
    safetyTimerRef.current = window.setTimeout(() => {
      setIsNavigating(false);
      safetyTimerRef.current = null;
    }, SAFETY_RESET_MS);
  }, []);

  // Reset immediately once the new route has committed
  useEffect(() => {
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    const raf = window.requestAnimationFrame(() => {
      setIsNavigating(false);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [currentLocationPath]);

  useEffect(() => {
    const warmTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      if (!(anchor instanceof HTMLAnchorElement)) return;

      const href = resolveInternalNavTarget(anchor, currentPathRef.current);
      if (!href) return;

      const now = Date.now();
      const cache = prefetchedAtRef.current;
      const lastPrefetched = cache.get(href);
      if (lastPrefetched && now - lastPrefetched < PREFETCH_COOLDOWN_MS) {
        return;
      }

      if (cache.size >= MAX_PREFETCH_CACHE) {
        const oldestKey = cache.keys().next().value;
        if (oldestKey) cache.delete(oldestKey);
      }
      cache.set(href, now);
      router.prefetch?.(href);
    };

    const handlePointerEnter = (event: Event) => warmTarget(event.target);
    const handleFocusIn = (event: Event) => warmTarget(event.target);
    const handleTouchStart = (event: Event) => warmTarget(event.target);

    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest("a");
      if (!(anchor instanceof HTMLAnchorElement)) return;

      const href = resolveInternalNavTarget(anchor, currentPathRef.current);
      if (!href) return;

      startNavigation();
    };

    const handleCustomNavStart = () => startNavigation();

    document.addEventListener("pointerenter", handlePointerEnter, {
      capture: true,
      passive: true,
    });
    document.addEventListener("focusin", handleFocusIn, {
      capture: true,
      passive: true,
    });
    document.addEventListener("touchstart", handleTouchStart, {
      capture: true,
      passive: true,
    });
    document.addEventListener("click", handleClick, { capture: true });
    window.addEventListener(NAV_START_EVENT, handleCustomNavStart);

    return () => {
      document.removeEventListener("pointerenter", handlePointerEnter, { capture: true });
      document.removeEventListener("focusin", handleFocusIn, { capture: true });
      document.removeEventListener("touchstart", handleTouchStart, { capture: true });
      document.removeEventListener("click", handleClick, { capture: true });
      window.removeEventListener(NAV_START_EVENT, handleCustomNavStart);
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
      }
    };
  }, [router, startNavigation]);

  if (!isNavigating) {
    return null;
  }

  return (
    <div
      role="progressbar"
      aria-busy="true"
      aria-label="Loading page"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] overflow-hidden bg-slate-200/40"
    >
      <div className="nichot-progress-bar h-full w-full bg-gradient-to-r from-[#0D9488] via-[#1D4ED8] to-[#D97706]" />
    </div>
  );
}

export function NavigationFeedback() {
  return (
    <Suspense fallback={null}>
      <NavigationFeedbackTracker />
    </Suspense>
  );
}
