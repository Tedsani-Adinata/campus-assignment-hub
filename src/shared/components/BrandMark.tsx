interface BrandEmblemProps {
  className?: string;
}

export function BrandEmblem({ className = 'w-8 h-8' }: BrandEmblemProps) {
  return (
    <span
      aria-hidden="true"
      className={`${className} rounded-full bg-brand inline-flex items-center justify-center shrink-0`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-[18px] h-[18px]"
      >
        <path
          d="M10.4 5.2h3.2l5.6 13.4h-3.15L12 8.75 7.95 18.6H4.8l5.6-13.4Z"
          fill="#ffffff"
        />
        <circle cx="12" cy="16.7" r="2.05" fill="#74b4da" />
      </svg>
    </span>
  );
}
