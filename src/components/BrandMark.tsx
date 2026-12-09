import Image from "next/image";
import { brandMark, DEFAULT_BRAND_MARK } from "@/lib/brand-mark";

export function BrandMark({ src, preload }: { src: string; preload?: boolean }) {
  if (src !== DEFAULT_BRAND_MARK && src !== "/brand/ms-mark.png") {
    return <Image src={src} alt="" width={96} height={58} preload={preload} />;
  }

  return (
    <svg className="brand-symbol" viewBox={brandMark.viewBox} aria-hidden="true" focusable="false">
      <path className="brand-backplate" d={brandMark.strokes[0].d} fill={brandMark.background} />
      {brandMark.strokes.map(({ d, width, opacity }) => (
        <path
          key={d}
          data-brand-stroke
          d={d}
          fill="none"
          stroke={brandMark.gold}
          strokeWidth={width}
          strokeOpacity={opacity}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
