import Image, { type ImageProps } from "next/image";

type Props = Omit<ImageProps, "fill" | "sizes" | "width" | "height"> & { px: number };

/**
 * A small fixed-size portrait that fills its positioned box, like `fill`.
 * `fill` with a pixel `sizes` makes Next list every configured width (about 20) in srcset; on a page with
 * 200 portraits that was most of the HTML. A fixed width lists only the 1x and 2x files.
 */
export default function Thumb({ px, style, alt, ...rest }: Props) {
  return (
    <Image
      {...rest}
      alt={alt}
      width={px}
      height={px}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", color: "transparent", ...style }}
    />
  );
}
