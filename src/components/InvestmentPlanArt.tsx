import cryptoArt from '@/assets/bg-crypto-gold.jpg';
import { useSiteFileSrc } from '@/lib/uploads';

export function InvestmentPlanArt({ image, logo, asset, admin = false }: { image: string | null; logo: string | null; asset: string; admin?: boolean }) {
 const imageSrc = useSiteFileSrc(image, admin);
 const logoSrc = useSiteFileSrc(logo, admin);
 return <div className="relative aspect-[16/7] overflow-hidden border-b border-border bg-muted">
  <img src={imageSrc ?? cryptoArt} alt="" className="h-full w-full object-cover" loading="lazy" />
  {logoSrc && <img src={logoSrc} alt={asset} className="absolute bottom-3 start-3 size-12 rounded-md border border-border bg-card object-contain p-1" loading="lazy" />}
 </div>;
}