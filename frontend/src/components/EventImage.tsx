import { useEffect, useState } from "react";

type EventImageProps = Readonly<{
  src: string;
  alt: string;
  className?: string;
}>;

const FALLBACK_IMAGE = "/event-placeholder.svg";

export function EventImage({ src, alt, className }: EventImageProps) {
  const [imageSrc, setImageSrc] = useState(src);

  useEffect(() => {
    setImageSrc(src);
  }, [src]);

  return (
    <img
      className={className}
      src={imageSrc}
      alt={alt}
      loading="lazy"
      onError={() => setImageSrc(FALLBACK_IMAGE)}
    />
  );
}
