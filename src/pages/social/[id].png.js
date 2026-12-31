import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import sharp from "sharp";
import episodes from "../../data/episodes.json";
import { snapshot } from "../../lib/snapshot";
import { initial } from "../../lib/model";
import {
  socialCardSvg,
  COVER_SIZE,
  COVER_RADIUS,
  COVER_X,
  COVER_Y,
} from "../../lib/socialCard";

export function getStaticPaths() {
  return episodes.map((episode) => ({
    params: { id: episode.id },
    props: { episode },
  }));
}

let coverBufferPromise;
function getCoverBuffer() {
  if (!coverBufferPromise) {
    const mask = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${COVER_SIZE}" height="${COVER_SIZE}"><rect width="${COVER_SIZE}" height="${COVER_SIZE}" rx="${COVER_RADIUS}" fill="#fff"/></svg>`,
    );
    coverBufferPromise = readFile(
      resolve(process.cwd(), "public/assets/cover.jpg"),
    ).then((raw) =>
      sharp(raw)
        .resize(COVER_SIZE, COVER_SIZE, { fit: "cover" })
        .composite([{ input: mask, blend: "dest-in" }])
        .png()
        .toBuffer(),
    );
  }
  return coverBufferPromise;
}

export async function GET({ props: { episode } }) {
  const site = (await snapshot) || initial;
  const { bgSvg, sealSvg } = socialCardSvg(episode, site);
  const cover = await getCoverBuffer();
  const png = await sharp(Buffer.from(bgSvg))
    .composite([
      { input: cover, left: COVER_X, top: COVER_Y },
      { input: Buffer.from(sealSvg), left: 0, top: 0 },
    ])
    .png()
    .toBuffer();

  return new Response(png, {
    headers: { "Content-Type": "image/png" },
  });
}
