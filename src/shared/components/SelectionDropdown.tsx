import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, type LucideIcon } from 'lucide-react';


interface DropdownItem {
  id: string;
  name: string;
  detail?: string;
  icon?: LucideIcon;
}

export function SelectionDropdown({
  items,
  value,
  onChange,
  label,
  showLabel = true,
  placeholder = 'Belum ada pilihan',
  neutral = false,
  icon,
  variant = 'field',
  inline = false,
}: {
  items: DropdownItem[];
  value: string;
  onChange: (value: string) => void;
  label: string;
  showLabel?: boolean;
  placeholder?: string;
  neutral?: boolean;
  icon?: LucideIcon | null;
  variant?: 'field' | 'filter';
  inline?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const keyboardOpen = useRef(false);
  const options = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const selected = items.find((item) => item.id === value) ?? items[0];
  const disabled = items.length === 0;
  const TriggerIcon = icon === null ? null : (icon ?? selected?.icon ?? null);

  useEffect(() => {
    if (!open) return;
    if (keyboardOpen.current) {
      options.current[Math.max(0, items.findIndex((item) => item.id === value))]?.focus({ preventScroll: true });
      keyboardOpen.current = false;
    }
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    const frame = window.requestAnimationFrame(() => {
      if (window.innerWidth < 768) {
        listRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      window.cancelAnimationFrame(frame);
    };
  }, [open, value]);

  return (
    <div ref={root} className="relative w-full min-w-0"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <span id={`${id}-label`} className={showLabel ? "block mb-2 text-sm font-medium text-zinc-700" : "sr-only"}>{label}</span>
      <button ref={trigger} type="button" aria-haspopup="listbox" aria-expanded={open} disabled={disabled}
        aria-controls={id} aria-labelledby={`${id}-label ${id}-value`}
        onClick={(event) => { keyboardOpen.current = event.detail === 0; setOpen((value) => !value); }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); keyboardOpen.current = true; if (open) options.current[Math.max(0, items.findIndex((item) => item.id === value))]?.focus({ preventScroll: true }); else setOpen(true); }
          if (event.key === 'Escape') { event.preventDefault(); setOpen(false); }
        }}
        title={selected?.name ?? placeholder}
        className={`motion-press-subtle w-full min-h-12 flex items-center gap-3 rounded-2xl border px-4 py-3 text-left cursor-pointer hover:border-zinc-300 disabled:cursor-not-allowed disabled:opacity-60 ${
          open
            ? 'border-brand bg-white'
            : variant === 'filter' && !neutral && !disabled
              ? 'border-brand/40 bg-brand/[0.06]'
              : 'border-zinc-200 bg-zinc-50'
        }`}>
        {TriggerIcon && <TriggerIcon className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />}
        <span id={`${id}-value`} className="min-w-0 flex-1 break-words text-sm font-medium text-zinc-900">{selected?.name ?? placeholder}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 ease-[var(--ease-out)] ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
        <div ref={listRef} id={id} role="listbox" aria-labelledby={`${id}-label`} aria-hidden={!open}
          data-open={open}
          className={`${open ? 'relative' : 'hidden'} ${inline ? 'border-zinc-300 bg-white' : 'md:block md:absolute md:top-full md:left-0 md:right-0 lg-popover'} z-50 mt-2 max-h-72 overflow-y-auto overscroll-contain scroll-mb-[calc(7.5rem+env(safe-area-inset-bottom))] rounded-2xl border p-1.5 motion-dropdown`}
          onKeyDown={(event) => {
            const index = options.current.indexOf(event.target as HTMLButtonElement);
            let next = index;
            if (event.key === 'ArrowDown') next = (index + 1) % items.length;
            else if (event.key === 'ArrowUp') next = (index - 1 + items.length) % items.length;
            else if (event.key === 'Home') next = 0;
            else if (event.key === 'End') next = items.length - 1;
            else if (event.key === 'Escape') { event.preventDefault(); setOpen(false); trigger.current?.focus(); return; }
            else return;
            event.preventDefault();
            options.current[next]?.focus();
          }}>
          {items.map((item, index) => {
            const Icon = item.icon;
            return (
            <button key={item.id} ref={(node) => { options.current[index] = node; }} type="button"
              role="option" aria-selected={item.id === value} tabIndex={-1}
              onClick={() => { onChange(item.id); setOpen(false); trigger.current?.focus(); }}
              className={`motion-press-subtle min-h-11 w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left cursor-pointer focus-visible:-outline-offset-2 ${item.id === value ? 'bg-brand/[0.08] text-zinc-950' : 'text-zinc-800 hover:bg-zinc-900/[0.05]'}`}>
              {Icon && <Icon className="w-4 h-4 shrink-0 text-zinc-500" aria-hidden="true" />}
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium break-words">{item.name}</span>
                {item.detail && <span className="block text-xs text-zinc-700 mt-0.5 break-words">{item.detail}</span>}
              </span>
              {item.id === value && <Check className="w-4 h-4 shrink-0 text-brand motion-pop-in" aria-hidden="true" />}
            </button>
          ); })}
        </div>
    </div>
  );
}
