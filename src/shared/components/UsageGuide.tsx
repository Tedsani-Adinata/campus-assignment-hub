import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import type { Role } from '../types/models';
import { dismissGuide, hasDismissedGuide, USAGE_GUIDES, type UsageGuideSlide } from '../utils/usageGuide';

function SlideImage({ slide }: { slide: UsageGuideSlide }) {
  const [full, setFull] = useState(false);
  const { x, y, width, height, label } = slide.focus;


  return (
    <figure>
      <div
        className="relative mx-auto aspect-[8/5] w-full max-w-[70.4dvh] overflow-hidden rounded-2xl bg-white ring-1 ring-zinc-950/10 shadow-[0_12px_30px_-16px_rgba(13,21,38,0.28)]"
      >
        <img
          src={full ? slide.image : `/guide/focus/${slide.id}.png`}
          alt={full ? slide.alt : label}
          className="block h-full w-full object-contain"
          width={1024}
          height={640}
        />
        {full && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute rounded-lg ring-2 ring-white/95 shadow-[0_0_0_100vmax_rgba(9,9,11,0.46),0_0_0_4px_rgba(255,255,255,0.22)]"
            style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%` }}
          />
        )}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/55"
        />
      </div>
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-x-2 text-sm">
        <span className="font-medium text-zinc-700">Fokus: {label}</span>
        <button type="button" onClick={() => setFull(!full)} className="min-h-11 cursor-pointer rounded-md px-2 text-left font-semibold text-brand hover:underline">
          {full ? 'Perbesar area fokus' : 'Lihat gambar utuh'}
        </button>
      </figcaption>
    </figure>
  );
}

export function UsageGuideModal({ role, onClose }: { role: Role; onClose: () => void }) {
  const { roleLabel, slides, action } = USAGE_GUIDES[role];
  const [index, setIndex] = useState(0);
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const slide = slides[index];
  const last = slides.length - 1;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const overflow = document.documentElement.style.overflow;
    dialog.showModal();
    closeRef.current?.focus({ preventScroll: true });
    document.documentElement.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.documentElement.style.overflow = overflow;
    };
  }, []);

  const close = () => {
    dialogRef.current?.close();
    onClose();
  };

  const move = (step: number) => {
    setIndex((current) => Math.max(0, Math.min(last, current + step)));
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  };

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        move(event.key === 'ArrowLeft' ? -1 : 1);
      }}
      className="lg-panel fixed inset-0 m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-[52rem] overflow-hidden rounded-[24px] border border-white/70 p-0 text-zinc-900 open:flex open:flex-col backdrop:bg-zinc-950/40 sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100%-2rem)]"
    >
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-zinc-500/20 px-4 py-3 sm:px-6">
        <div aria-live="polite" aria-atomic="true" className="min-w-0">
          <p className="text-xs font-semibold text-brand">Panduan {roleLabel} · {index + 1} dari {slides.length}</p>
          <h2 id={titleId} className="mt-1 text-lg font-semibold leading-tight sm:text-xl">{slide.title}</h2>
        </div>
        <button ref={closeRef} type="button" onClick={close} aria-label="Tutup panduan" className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/70 text-zinc-800 hover:bg-white">
          <X aria-hidden="true" className="size-5" />
        </button>
      </header>

      <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
        <SlideImage key={slide.id} slide={slide} />
        <p className="mt-2 text-sm leading-relaxed text-zinc-800">{slide.summary}</p>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-800">
          {slide.controls.map(({ label, detail }) => (
            <li key={label}><strong className="font-semibold text-zinc-950">{label}:</strong> {detail}</li>
          ))}
        </ul>
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-1 border-t border-zinc-500/20 px-3 py-2 sm:px-6">
        <button type="button" onClick={close} className="min-h-11 cursor-pointer rounded-lg px-2 text-sm font-semibold text-zinc-700 hover:underline">{index === last ? 'Selesai' : 'Lewati'}</button>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          <button type="button" aria-disabled={index === 0} onClick={() => move(-1)} className="min-h-11 cursor-pointer rounded-xl border border-zinc-500/30 bg-white/75 px-3 text-sm font-semibold text-zinc-900 hover:bg-white aria-disabled:cursor-default aria-disabled:text-zinc-500">
            Kembali
          </button>
          {index === last ? (
            <Link to={action.to} onClick={close} className="inline-flex min-h-11 items-center rounded-xl bg-brand px-3 py-2 text-sm font-semibold text-white hover:bg-[#164694]">
              {action.label}
            </Link>
          ) : (
            <button type="button" onClick={() => move(1)} className="min-h-11 cursor-pointer rounded-xl bg-brand px-3 text-sm font-semibold text-white hover:bg-[#164694]">
              Berikutnya
            </button>
          )}
        </div>
      </footer>
    </dialog>,
    document.body,
  );
}

export function DashboardUsageGuide({ userId, role }: { userId: string; role: Role }) {
  const [open, setOpen] = useState(() => !hasDismissedGuide(userId));
  if (!open) return null;

  return <UsageGuideModal role={role} onClose={() => {
    dismissGuide(userId);
    setOpen(false);
    document.querySelector('main')?.focus({ preventScroll: true });
  }} />;
}
