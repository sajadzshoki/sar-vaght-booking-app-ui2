import { useCallback, useState } from "react";
import { cn } from "@/utils/cn";

interface PhotoProps {
  src: string;
  alt?: string;
  /** The box: size or aspect ratio, radius, position. The image always fills it. */
  className?: string;
  /** Extra classes for the image itself (parallax). */
  imageClassName?: string;
  /** Above the fold or part of a shared transition: load at once and skip the fade-in. */
  eager?: boolean;
}

/**
 * A photo in a box that never changes size: the box holds a soft placeholder,
 * the image fades in over it when it has loaded. No layout shift.
 */
export function Photo({ src, alt = "", className, imageClassName, eager = false }: PhotoProps) {
  const [loaded, setLoaded] = useState(eager);
  // Cached images are complete before React can attach onLoad.
  const checkComplete = useCallback((node: HTMLImageElement | null) => {
    if (node?.complete) setLoaded(true);
  }, []);

  return (
    <span className={cn("block overflow-hidden bg-gradient-placeholder", className)}>
      <img
        ref={checkComplete}
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding={eager ? "sync" : "async"}
        onLoad={() => setLoaded(true)}
        className={cn("size-full object-cover transition-motion", !loaded && "opacity-0", imageClassName)}
      />
    </span>
  );
}
