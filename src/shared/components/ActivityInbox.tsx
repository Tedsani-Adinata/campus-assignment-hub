import { TaskContextLink as Link } from './TaskContextLink';
import { Bell, ChevronRight } from 'lucide-react';
import { AvatarBadge } from './AvatarBadge';

export interface ActivityInboxItem {
  id: string;
  title: string;
  subtitle: string;
  body: string;
  avatarName: string;
  avatarBg?: string;
  meta: string;
  linkTo: string;
}

interface ActivityInboxProps {
  title: string;
  items: ActivityInboxItem[];
  emptyText: string;
  viewAllTo?: string;
  viewAllLabel?: string;
  embedded?: boolean;
}

export function ActivityInbox({
  title,
  items,
  emptyText,
  viewAllTo,
  viewAllLabel = 'Lihat semua',
  embedded = false,
}: ActivityInboxProps) {
  const content = (
    <>
      {!embedded && (
        <div className="flex items-center justify-between gap-2 mb-5">
          <h3 className="text-base font-semibold text-zinc-900">{title}</h3>
          {viewAllTo && (
            <Link
              to={viewAllTo}
              className="motion-press-subtle group text-sm font-medium text-zinc-600 hover:text-zinc-950 inline-flex items-center gap-1 min-h-11 sm:min-h-0 py-1 sm:py-0"
            >
              {viewAllLabel}
              <ChevronRight className="w-4 h-4 motion-arrow-glide" />
            </Link>
          )}
        </div>
      )}

      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4">
          <Bell className="w-5 h-5 text-zinc-400 mb-2" />
          <p className="text-sm text-zinc-500">{emptyText}</p>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-zinc-100 flex-1">
          {items.slice(0, 4).map((item) => (
            <div
              key={item.id}
              className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3"
            >
              <AvatarBadge name={item.avatarName} bg={item.avatarBg} size="md" />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <h4 className="text-sm font-semibold text-zinc-900 break-words sm:truncate">{item.title}</h4>
                  <span className="text-xs shrink-0 font-medium tabular-nums text-zinc-500">
                    {item.meta}
                  </span>
                </div>
                <p className="text-sm mt-0.5 truncate text-zinc-500">
                  {item.subtitle}
                </p>
                <p className="text-sm mt-1 leading-relaxed line-clamp-2 text-zinc-600">
                  {item.body}
                </p>
                <div className="mt-2">
                  <Link
                    to={item.linkTo}
                    className="motion-press-subtle group inline-flex items-center gap-1 text-sm font-medium text-zinc-800 hover:text-brand min-h-11 sm:min-h-0 py-1 sm:py-0"
                  >
                    <span>Buka detail</span>
                    <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-brand motion-arrow-glide" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {embedded && viewAllTo && (
        <div className="mt-4 pt-3 border-t border-zinc-100 flex justify-end">
          <Link
            to={viewAllTo}
            className="motion-press-subtle group text-sm font-medium text-zinc-700 hover:text-brand inline-flex items-center gap-1 min-h-11 sm:min-h-0 py-1 sm:py-0"
          >
            <span>{viewAllLabel}</span>
            <ChevronRight className="w-4 h-4 motion-arrow-glide" />
          </Link>
        </div>
      )}
    </>
  );

  if (embedded) {
    return <div className="pt-4 mt-4 border-t border-zinc-100 flex flex-col">{content}</div>;
  }

  return <section className="lg-panel rounded-[28px] p-4 sm:p-6 flex flex-col">{content}</section>;
}
