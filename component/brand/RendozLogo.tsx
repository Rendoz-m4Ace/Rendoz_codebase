import Link from 'next/link';
import Image from 'next/image';

/**
 * on-dark  → white text logo  → used on dark navy / dark backgrounds
 * on-light → navy text logo   → used on white / light backgrounds
 */
type LogoVariant = 'on-dark' | 'on-light';

interface RendozLogoProps {
  href?: string;
  variant?: LogoVariant;
  className?: string;
  /** Override rendered width in px (height scales proportionally). Default: 120 */
  width?: number;
}

export default function RendozLogo({
  href = '/',
  variant = 'on-light',
  className = '',
  width = 120,
}: RendozLogoProps) {
  // Dark background  → white-text logo
  // Light background → navy-text logo
  const src = variant === 'on-dark'
    ? '/logo on navy.png'
    : '/logo on light.png';

  // Keep the original aspect ratio (the images are wider than tall)
  const height = Math.round(width * 0.29);

  const mark = (
    <div className={`inline-flex items-center ${className}`}>
      <Image
        src={src}
        alt="Rendoz"
        width={width}
        height={height}
        className="object-contain"
        priority
      />
    </div>
  );

  if (!href) return mark;

  return (
    <Link href={href} className="inline-flex items-center min-h-11" aria-label="Rendoz home">
      {mark}
    </Link>
  );
}
