export function BrandLogo({ className = 'size-10 rounded-xl' }: { className?: string }) {
  return <img src={import.meta.env.BASE_URL + 'autoworker-logo.svg'} alt="" width={148} height={148} className={`shrink-0 object-contain bg-black ${className}`} />;
}
