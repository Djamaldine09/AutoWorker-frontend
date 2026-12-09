interface BrandLogoProps {
  className?: string;
  transparent?: boolean;
}

export function BrandLogo({ className = 'size-10', transparent = false }: BrandLogoProps) {
  return (
    <img
      src={import.meta.env.BASE_URL + (transparent ? 'autoworker-logo-transparent.svg' : 'autoworker-logo.svg')}
      alt=""
      width={148}
      height={transparent ? 76 : 148}
      className={`shrink-0 object-contain ${transparent ? '' : 'rounded-[3px] bg-black'} ${className}`}
    />
  );
}
