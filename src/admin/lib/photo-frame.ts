import sharp, { type Sharp, type SharpOptions } from 'sharp';

/** How much of the square the product fills along its longest side, so every photo shows it at the same size. */
const FILL = 0.88;
/** How far a pixel must differ from the background (0-255) to count as part of the product. */
const THRESHOLD = 24;
/** A separate cluster with less than this share of the product's pixels is dust, not product. */
const MIN_SHARE = 0.005;

/** Stretches of a row or column that hold product pixels, with how many each holds. */
function clusters(counts: number[]) {
  const found: { start: number; end: number; pixels: number }[] = [];
  counts.forEach((count, i) => {
    const last = found.at(-1);
    if (count === 0) return;
    if (last && last.end === i - 1) {
      last.end = i;
      last.pixels += count;
    } else {
      found.push({ start: i, end: i, pixels: count });
    }
  });
  return found;
}

/** The span covering every cluster big enough to be product, so a stray speck does not widen the crop. */
function span(counts: number[], total: number) {
  const kept = clusters(counts).filter((c) => c.pixels >= total * MIN_SHARE);
  return { start: kept[0].start, end: kept.at(-1)!.end };
}

/**
 * Crops the empty border around the product, then centers it on a square canvas of the photo's own
 * background (transparent for cut-outs). Tall drawers and wide tables then look the same size in any frame.
 */
export async function framePhoto(original: Buffer, options?: SharpOptions): Promise<Sharp> {
  // rotate() turns phone photos upright before anything is measured
  const { data, info } = await sharp(original, options).rotate().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const [bgR, bgG, bgB, bgA] = data;

  const columns = new Array<number>(width).fill(0);
  const rows = new Array<number>(height).fill(0);
  let total = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const alpha = data[i + 3];
      const differs = Math.abs(alpha - bgA) > THRESHOLD || (alpha > THRESHOLD && bgA > THRESHOLD && Math.max(
        Math.abs(data[i] - bgR), Math.abs(data[i + 1] - bgG), Math.abs(data[i + 2] - bgB),
      ) > THRESHOLD);
      if (differs) {
        columns[x]++;
        rows[y]++;
        total++;
      }
    }
  }

  const image = sharp(data, { raw: info });
  // A plain one-color image has nothing to crop to
  const x = total ? span(columns, total) : { start: 0, end: width - 1 };
  const y = total ? span(rows, total) : { start: 0, end: height - 1 };
  const cropWidth = x.end - x.start + 1;
  const cropHeight = y.end - y.start + 1;
  const cropped = await image.extract({ left: x.start, top: y.start, width: cropWidth, height: cropHeight }).toBuffer();

  const side = Math.ceil(Math.max(cropWidth, cropHeight) / FILL);
  const left = Math.floor((side - cropWidth) / 2);
  const top = Math.floor((side - cropHeight) / 2);
  // Finished as pixels first: sharp always pads after resizing, so a later resize() would come out far too large
  const square = await sharp(cropped, { raw: { width: cropWidth, height: cropHeight, channels: 4 } }).extend({
    left, right: side - cropWidth - left, top, bottom: side - cropHeight - top,
    background: { r: bgR, g: bgG, b: bgB, alpha: bgA / 255 },
  }).toBuffer();
  return sharp(square, { raw: { width: side, height: side, channels: 4 } });
}
