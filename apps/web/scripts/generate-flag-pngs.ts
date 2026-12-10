// Rasterises every flag to PNG, beside the SVGs react-flagpack copied in.
//
// The site draws its flags as SVG and needs nothing here. The PNGs are for the
// game mod: its Scaleform UI cannot draw SVG, so the mod ships its flags as
// PNGs rasterised at build time (`tools/flags/build.mjs` in unicum.gg-mod) and
// fetches `/flags/s/<CODE>.png` from us only as a fallback, for a flag missing
// from the client. That URL used to answer 404, since `public/flags` held SVGs
// alone.
//
// Every SVG gets a PNG twin, in every size and under every name Flagpack ships
// (alpha-2, alpha-3, numeric, subdivisions), so the two formats are the same
// set of URLs and nobody has to know which codes have one. Each size is drawn
// at Flagpack's own dimensions, with the corner radius scaled from the small
// one. The small size is what the mod fetches and must match its own build
// exactly (same package, 16x12, the rating badge's 2px radius), so a fetched
// flag cannot be told apart from a shipped one: change one side and change the
// other.
//
// Gitignored like the SVGs, and run after react-flagpack (`pnpm run flags`, on
// postinstall and in the Dockerfile), so it has to exist before `postbuild`
// copies public/ into the standalone tree.
//
//   pnpm --filter @unicum.gg/web run flags
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const webRoot = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const FLAGS_DIR = join(webRoot, "public", "flags");

/** Flagpack's own dimensions per size; the radius is the mod's 2px at `s`, scaled. */
const SIZES = [
  { dir: "s", width: 16, height: 12, radius: 2 },
  { dir: "m", width: 20, height: 15, radius: 2.5 },
  { dir: "l", width: 32, height: 24, radius: 4 },
] as const;

/** How many flags are rasterised at once: sharp works off the main thread. */
const CONCURRENCY = 16;

async function rasterise(size: (typeof SIZES)[number], dir: string, file: string) {
  const { width, height, radius } = size;
  const corners = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
      `<rect width="${width}" height="${height}" rx="${radius}" fill="#fff"/></svg>`,
  );
  const flag = await sharp(join(dir, file), { density: 384 })
    .resize(width, height, { fit: "fill" })
    .ensureAlpha()
    .toBuffer();
  await sharp(flag)
    .composite([{ input: corners, blend: "dest-in" }])
    .png({ compressionLevel: 9 })
    .toFile(join(dir, file.replace(/\.svg$/, ".png")));
}

async function main() {
  for (const size of SIZES) {
    const dir = join(FLAGS_DIR, size.dir);
    const files = readdirSync(dir).filter((file) => file.endsWith(".svg"));
    if (files.length === 0) {
      throw new Error(`[flags] no SVG flags under ${dir}, run react-flagpack first`);
    }

    const queue = [...files];
    await Promise.all(
      Array.from({ length: CONCURRENCY }, async () => {
        for (let file = queue.shift(); file; file = queue.shift()) {
          await rasterise(size, dir, file);
        }
      }),
    );

    console.log(`[flags] ${files.length} PNG flags -> ${dir}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
