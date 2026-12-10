interface AdipLogoProps {
  className?: string;
}

export function AdipLogo({ className = 'h-10 w-10' }: AdipLogoProps) {
  return (
    <img
      src="/favicon.svg"
      alt="ADIP Logo"
      className={`rounded-xl shadow-sm ${className}`}
    />
  );
}
