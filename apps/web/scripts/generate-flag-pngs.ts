// Rasterises the small flags to PNG, beside the SVGs react-flagpack copied in.
//
// The site draws its flags as SVG and needs nothing here. The PNGs are for the
// game mod: its Scaleform UI cannot draw SVG, so the mod ships its flags as
// PNGs rasterised at build time (`tools/flags/build.mjs` in unicum.gg-mod) and
// fetches `/flags/s/<CODE>.png` from us only as a fallback, for a flag missing
// from the client. That URL used to answer 404, since `public/flags` held SVGs
// alone.
//
// The output matches the mod's own build exactly, so a fallback flag cannot be
// told apart from a shipped one: the same package, the same codes (alpha-2 plus
// subdivisions like GB-UKM, never the alpha-3 and numeric copies of the same
// images), 16x12, and the rating badge's 2px corner radius. Change one side and
// change the other.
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
const FLAGS_DIR = join(webRoot, "public", "flags", "s");

const NAME = /^([A-Z]{2}(?:-[A-Z]{3})?)\.svg$/;
const WIDTH = 16;
const HEIGHT = 12;
const RADIUS = 2;

const CORNERS = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">` +
    `<rect width="${WIDTH}" height="${HEIGHT}" rx="${RADIUS}" fill="#fff"/></svg>`,
);

async function main() {
  const codes = readdirSync(FLAGS_DIR)
    .map((file) => NAME.exec(file)?.[1])
    .filter((code): code is string => code !== undefined);

  if (codes.length === 0) {
    throw new Error(`[flags] no SVG flags under ${FLAGS_DIR}, run react-flagpack first`);
  }

  for (const code of codes) {
    const flag = await sharp(join(FLAGS_DIR, `${code}.svg`), { density: 384 })
      .resize(WIDTH, HEIGHT, { fit: "fill" })
      .ensureAlpha()
      .toBuffer();
    await sharp(flag)
      .composite([{ input: CORNERS, blend: "dest-in" }])
      .png({ compressionLevel: 9 })
      .toFile(join(FLAGS_DIR, `${code}.png`));
  }

  console.log(`[flags] ${codes.length} PNG flags -> ${FLAGS_DIR}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
