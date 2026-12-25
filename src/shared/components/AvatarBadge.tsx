import { getInitials } from '../utils/courseTheme';

interface AvatarBadgeProps {
  name: string;
  bg?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-6 h-6 text-[11px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-xs',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

export function AvatarBadge({ name, bg = '#fde68a', size = 'md', className = '' }: AvatarBadgeProps) {
  return (
    <span
      style={{ backgroundColor: bg }}
      className={`inline-flex items-center justify-center rounded-full font-semibold text-zinc-900 shrink-0 select-none ${SIZE_MAP[size]} ${className}`}
      aria-label={name}
      title={name}
    >
      {getInitials(name)}
    </span>
  );
}
