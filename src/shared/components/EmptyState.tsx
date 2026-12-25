import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="lg-panel rounded-[28px] p-6 sm:p-10 text-center flex flex-col items-center justify-center in-[section]:bg-transparent in-[section]:[backdrop-filter:none] in-[section]:shadow-none in-[section]:rounded-none in-[section]:p-6">
      <h3 className="text-base font-semibold text-zinc-900">{title}</h3>
      <p className="text-sm text-zinc-500 max-w-sm mt-1 leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
