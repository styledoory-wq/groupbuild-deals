import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

// Optimize original generated images without altering their composition.
// Input: [{ name, src }] with absolute original paths; original files are kept.
const input = process.argv[2];
if (!input) throw new Error("Pass the path to an image manifest.");
const assets = JSON.parse(await fs.readFile(input, "utf8"));
const destination = "public/assets/catalog-realistic";
await fs.mkdir(destination, { recursive: true });
for (const { name, src } of assets) {
  if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`Invalid asset name: ${name}`);
  await sharp(src).resize(640, 640, { fit: "inside", withoutEnlargement: true }).webp({ quality: 83, effort: 5 }).toFile(path.join(destination, `${name}.webp`));
  await sharp(src).resize(320, 320, { fit: "inside", withoutEnlargement: true }).webp({ quality: 79, effort: 5 }).toFile(path.join(destination, `${name}-320.webp`));
  console.log(`${name}: saved responsive WebP assets`);
}
