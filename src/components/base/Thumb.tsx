import { cn } from "@/utils/cn";
import { Photo } from "./Photo";

interface ThumbProps {
  src: string;
  size?: "sm" | "md";
}

/** Small decorative square photo for list rows. Radius sm = row radius lg minus row padding. */
export function Thumb({ src, size = "md" }: ThumbProps) {
  return <Photo src={src} className={cn("shrink-0 rounded-sm", size === "sm" ? "size-12" : "size-14")} />;
}
