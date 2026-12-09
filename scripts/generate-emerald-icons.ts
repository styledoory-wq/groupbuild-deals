import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { iconShapes } from "./emerald-icon-shapes";

const material = (shape: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="-7 -7 78 78">
<defs>
 <linearGradient id="face" x1="0" y1="0" x2=".85" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#c1f9df"/><stop offset=".15" stop-color="#65c9a5"/><stop offset=".37" stop-color="#168e6b"/><stop offset=".7" stop-color="#08785d"/><stop offset="1" stop-color="#00432c"/></linearGradient>
 <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d0ffe8"/><stop offset=".45" stop-color="#46b995"/><stop offset="1" stop-color="#00432c"/></linearGradient>
 <linearGradient id="side" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#168e6b"/><stop offset="1" stop-color="#003d2b"/></linearGradient>
 <radialGradient id="recess"><stop stop-color="#003d2b"/><stop offset="1" stop-color="#126f55"/></radialGradient>
 <filter id="shadow" x="-30%" y="-30%" width="160%" height="180%"><feGaussianBlur stdDeviation="1.1"/></filter>
</defs>
<style>.detail{fill:none;stroke:#00432c;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}.cut{fill:url(#recess);stroke:#72d9b4;stroke-width:1.2}</style>
<g transform="translate(1.6 4)" fill="#003d2b" stroke="#003d2b" stroke-width="3.3" opacity=".24" filter="url(#shadow)">${shape}</g>
<g transform="translate(1.25 2.75)" fill="url(#side)" stroke="#003d2b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${shape}</g>
<g fill="url(#face)" stroke="#00513f" stroke-width="3.0" stroke-linecap="round" stroke-linejoin="round">${shape}</g>
<g fill="none" stroke="url(#rim)" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" transform="translate(-.35 -.55)" opacity=".88">${shape.replace(/class="(?:cut|detail)"/g,"fill='none' stroke='none'")}</g>
</svg>`;

export async function generateEmeraldIcons(root = process.cwd()) {
  const dir = path.join(root, "public/assets/icons-emerald-v1");
  await fs.mkdir(dir, { recursive: true });
  const fingerprint = createHash("sha256").update(JSON.stringify(iconShapes)).update(material.toString()).digest("hex");
  const stamp = path.join(dir, ".fingerprint");
  const files = Object.keys(iconShapes).map(name => path.join(dir, name + ".webp"));
  const ready = await fs.readFile(stamp,"utf8").catch(()=> "") === fingerprint &&
    (await Promise.all(files.map(file=>fs.access(file).then(()=>true,()=>false)))).every(Boolean);
  if (ready) return;
  // Render in small batches to keep build memory bounded. All icons have true alpha.
  const entries = Object.entries(iconShapes);
  for (let i=0;i<entries.length;i+=8) {
    await Promise.all(entries.slice(i,i+8).map(async ([name,shape])=>{
      await sharp(Buffer.from(material(shape))).resize(256,256).webp({ quality: 90, alphaQuality: 100 }).toFile(path.join(dir,name+".webp"));
    }));
  }
  await fs.writeFile(stamp,fingerprint);
}
