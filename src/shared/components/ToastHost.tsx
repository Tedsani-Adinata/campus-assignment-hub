import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import { useLiquidGlass } from '../hooks/useLiquidGlass';
import type { ToastItem } from '../types/models';

interface RenderToast {
  toast: ToastItem;
  state: 'entering' | 'open' | 'exiting';
}

const EXIT_MS = 230;
const SWIPE_X_THRESHOLD = 72;
const SWIPE_Y_THRESHOLD = 36;
const VELOCITY_THRESHOLD = 0.11;

function rubberband(overshoot: number, dimension: number = 48, constant: number = 0.45): number {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

function ToastCard({
  item,
  onDismiss,
}: {
  item: RenderToast;
  onDismiss: (id: string) => void;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const glassRef = useLiquidGlass<HTMLDivElement>({
    refract: true,
    sheen: true,
    bezel: 20,
    strength: 26,
    blur: 3,
    chroma: 2.2,
  });
  const setCardRefs = (node: HTMLDivElement | null) => {
    cardRef.current = node;
    glassRef.current = node;
  };
  const dragState = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    startTime: number;
    dx: number;
    dy: number;
    dragging: boolean;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    startTime: 0,
    dx: 0,
    dy: 0,
    dragging: false,
  });

  const iconMap = {
    success: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />,
    error: <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />,
    warning: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />,
    info: <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />,
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (item.state === 'exiting') return;
    if ((e.target as HTMLElement).closest('button')) return;
    if (dragState.current.pointerId !== null) return; // Multi-touch protection

    dragState.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      dx: 0,
      dy: 0,
      dragging: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragState.current;
    if (drag.pointerId !== e.pointerId || !cardRef.current) return;

    const rawDx = e.clientX - drag.startX;
    const rawDy = e.clientY - drag.startY;
    if (!drag.dragging && Math.hypot(rawDx, rawDy) < 6) return;

    drag.dragging = true;
    // Allow right swipe freely, gently damp left/upward drag (rubber-banding)
    const dx = rawDx >= 0 ? rawDx : rubberband(rawDx, 56, 0.35);
    const dy = rawDy >= 0 ? rawDy : rubberband(rawDy, 40, 0.35);
    drag.dx = dx;
    drag.dy = dy;

    const el = cardRef.current;
    el.dataset.dragging = 'true';
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    const progress = Math.min(1, Math.max(Math.abs(dx) / 140, Math.max(0, dy) / 80));
    el.style.opacity = String(Math.max(0.35, 1 - progress * 0.65));
  };

  const finishDrag = (e: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const drag = dragState.current;
    if (drag.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const elapsed = Math.max(1, Date.now() - drag.startTime);
    const vx = drag.dx / elapsed;
    const vy = drag.dy / elapsed;
    const shouldDismiss =
      !cancelled &&
      drag.dragging &&
      (drag.dx >= SWIPE_X_THRESHOLD ||
        drag.dy >= SWIPE_Y_THRESHOLD ||
        vx > VELOCITY_THRESHOLD ||
        vy > VELOCITY_THRESHOLD);

    const el = cardRef.current;
    dragState.current.pointerId = null;
    dragState.current.dragging = false;

    if (el) {
      delete el.dataset.dragging;
      el.style.transform = '';
      el.style.opacity = '';
    }

    if (shouldDismiss) {
      onDismiss(item.toast.id);
    }
  };

  return (
    <div
      ref={setCardRefs}
      data-state={item.state}
      data-glass-scheme="dark"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishDrag(e, false)}
      onPointerCancel={(e) => finishDrag(e, true)}
      className="pointer-events-auto motion-toast lg-chrome-dark lg-sheen text-white rounded-2xl px-4 py-3.5 flex items-start gap-3"
    >
      <div className="relative z-[3] shrink-0 mt-0.5">{iconMap[item.toast.variant]}</div>
      <div className="relative z-[3] flex-1 min-w-0">
        <p className="text-sm font-semibold leading-snug">{item.toast.title}</p>
        {item.toast.description && (
          <p className="text-xs text-zinc-100/90 mt-0.5 leading-relaxed">
            {item.toast.description}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(item.toast.id)}
        className="lg-press-icon relative z-[3] shrink-0 w-11 h-11 -my-2 -mr-2 flex items-center justify-center text-zinc-200 hover:text-white cursor-pointer"
        aria-label="Tutup notifikasi"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function ToastHost() {
  const toasts = useAkademikaStore((s) => s.toasts);
  const isAuthenticated = useAkademikaStore((s) => Boolean(s.currentUserId));
  const dismissToast = useAkademikaStore((s) => s.dismissToast);
  const [rendered, setRendered] = useState<RenderToast[]>([]);

  useEffect(() => {
    setRendered((prev) => {
      const storeIds = new Set(toasts.map((t) => t.id));
      const next: RenderToast[] = [];

      // Keep existing rendered items; transition removed ones to 'exiting'
      for (const entry of prev) {
        if (storeIds.has(entry.toast.id)) {
          next.push({ toast: entry.toast, state: entry.state === 'exiting' ? 'open' : entry.state });
        } else {
          next.push({ toast: entry.toast, state: 'exiting' });
        }
      }

      // Append newly added toasts in 'entering' state (fallback for browsers without @starting-style)
      const prevIds = new Set(prev.map((e) => e.toast.id));
      for (const toast of toasts) {
        if (!prevIds.has(toast.id)) {
          next.push({ toast, state: 'entering' });
        }
      }

      return next;
    });
  }, [toasts]);

  // Promote 'entering' toasts to 'open' on the next animation frame for interruptible CSS transition
  useEffect(() => {
    if (!rendered.some((r) => r.state === 'entering')) return;
    const frame = window.requestAnimationFrame(() => {
      setRendered((prev) =>
        prev.map((entry) => (entry.state === 'entering' ? { ...entry, state: 'open' } : entry)),
      );
    });
    return () => window.cancelAnimationFrame(frame);
  }, [rendered]);

  // Remove 'exiting' toasts after symmetric exit animation completes
  useEffect(() => {
    const exitingIds = rendered.filter((r) => r.state === 'exiting').map((r) => r.toast.id);
    if (exitingIds.length === 0) return;

    const timer = window.setTimeout(() => {
      const drop = new Set(exitingIds);
      setRendered((prev) => prev.filter((entry) => !drop.has(entry.toast.id)));
    }, EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [rendered]);

  if (rendered.length === 0) return null;

  return (
    <div
      className={`fixed inset-x-3 md:left-auto md:right-5 md:w-full z-50 flex flex-col gap-2.5 max-w-sm mx-auto md:mx-0 pointer-events-none ${
        isAuthenticated
          ? 'bottom-[calc(7.25rem+env(safe-area-inset-bottom))] md:bottom-5'
          : 'bottom-5'
      }`}
      aria-live="polite"
    >
      {rendered.map((entry) => (
        <ToastCard key={entry.toast.id} item={entry} onDismiss={dismissToast} />
      ))}
    </div>
  );
}
