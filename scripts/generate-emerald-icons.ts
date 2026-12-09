import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { iconShapes } from "./emerald-icon-shapes";

const material = (shape: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="-7 -7 78 78">
<defs>
 <linearGradient id="face" x1="12%" y1="0%" x2="78%" y2="100%"><stop stop-color="#ddfff0"/><stop offset=".09" stop-color="#8cf5c4"/><stop offset=".24" stop-color="#36c995"/><stop offset=".44" stop-color="#0e9a6a"/><stop offset=".68" stop-color="#006a47"/><stop offset=".88" stop-color="#00452e"/><stop offset="1" stop-color="#16a375"/></linearGradient>
 <linearGradient id="rim" x1="0%" y1="0%" x2="100%" y2="100%"><stop stop-color="#f0fff8"/><stop offset=".22" stop-color="#b5ffdb"/><stop offset=".45" stop-color="#45e6a6"/><stop offset=".68" stop-color="#00774d"/><stop offset=".85" stop-color="#003c28"/><stop offset="1" stop-color="#6ee6af"/></linearGradient>
 <linearGradient id="side" x1="0%" y1="0%" x2="100%" y2="100%"><stop stop-color="#149c6d"/><stop offset=".55" stop-color="#006041"/><stop offset="1" stop-color="#002d1d"/></linearGradient>
 <radialGradient id="recess"><stop stop-color="#003d2b"/><stop offset="1" stop-color="#126f55"/></radialGradient>
 <filter id="shadow" x="-30%" y="-30%" width="160%" height="180%"><feGaussianBlur stdDeviation="1.1"/></filter>
 <linearGradient id="shine" x1="0%" y1="0%" x2="15%" y2="100%"><stop stop-color="#f3fff8" stop-opacity=".88"/><stop offset=".22" stop-color="#bcffdf" stop-opacity=".62"/><stop offset=".48" stop-color="#a0ffcf" stop-opacity="0"/><stop offset="1" stop-color="#a0ffcf" stop-opacity="0"/></linearGradient>
</defs>
<style>.detail{fill:none;stroke:#00432c;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}.cut{fill:url(#recess);stroke:#72d9b4;stroke-width:1.2}</style>
<g transform="translate(1.6 4)" fill="#003d2b" stroke="#003d2b" stroke-width="3.3" opacity=".24" filter="url(#shadow)">${shape}</g>
<g transform="translate(1.25 2.75)" fill="url(#side)" stroke="#003d2b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${shape}</g>
<g fill="url(#face)" stroke="#004a31" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">${shape}</g>
<g fill="none" stroke="url(#rim)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" transform="translate(-.35 -.55)" opacity=".98">${shape.replace(/class="(?:cut|detail)"/g,"fill='none' stroke='none'")}</g>
<g fill="none" stroke="url(#shine)" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round" transform="translate(-.65 -.9)">${shape.replace(/class="(?:cut|detail)"/g,"fill='none' stroke='none'")}</g>
</svg>`;

export async function generateEmeraldIcons(root = process.cwd()) {
  const dir = path.join(root, "public/assets/icons-emerald-v2");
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
