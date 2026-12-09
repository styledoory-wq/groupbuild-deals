import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { iconShapes } from "./emerald-icon-shapes";

const material = (shape: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="-7 -7 78 78">
<defs>
 <linearGradient id="face" x1="8%" y1="0%" x2="88%" y2="100%"><stop stop-color="#fffdf5"/><stop offset=".22" stop-color="#efe9db"/><stop offset=".47" stop-color="#cfc8b6"/><stop offset=".62" stop-color="#f5efe2"/><stop offset=".85" stop-color="#b0a994"/><stop offset="1" stop-color="#e7ddc7"/></linearGradient>
 <linearGradient id="rim" x1="0%" y1="0%" x2="100%" y2="100%"><stop stop-color="#d7e4d6"/><stop offset=".22" stop-color="#648776"/><stop offset=".43" stop-color="#244f40"/><stop offset=".64" stop-color="#163b30"/><stop offset=".85" stop-color="#af9258"/><stop offset="1" stop-color="#e9d6ae"/></linearGradient>
 <linearGradient id="side" x1="0%" y1="0%" x2="100%" y2="100%"><stop stop-color="#648575"/><stop offset=".55" stop-color="#284b3e"/><stop offset="1" stop-color="#19332a"/></linearGradient>
 <radialGradient id="recess"><stop stop-color="#243c31"/><stop offset="1" stop-color="#597462"/></radialGradient>
 <filter id="shadow" x="-30%" y="-30%" width="160%" height="180%"><feGaussianBlur stdDeviation="1.1"/></filter>
 <linearGradient id="shine" x1="0%" y1="0%" x2="15%" y2="100%"><stop stop-color="#fffdf4" stop-opacity=".76"/><stop offset=".22" stop-color="#fff5dd" stop-opacity=".44"/><stop offset=".48" stop-color="#eee0ba" stop-opacity="0"/><stop offset="1" stop-color="#eee0ba" stop-opacity="0"/></linearGradient>
</defs>
<style>.detail{fill:none;stroke:#254638;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}.cut{fill:url(#recess);stroke:#72d9b4;stroke-width:1.2}</style>
<g transform="translate(1.6 4)" fill="#243c31" stroke="#243c31" stroke-width="3.3" opacity=".24" filter="url(#shadow)">${shape}</g>
<g transform="translate(1.25 2.75)" fill="url(#side)" stroke="#243c31" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${shape}</g>
<g fill="url(#face)" stroke="#244b3c" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${shape}</g>
<g fill="none" stroke="url(#rim)" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" transform="translate(-.35 -.55)" opacity=".98">${shape.replace(/class="(?:cut|detail)"/g,"fill='none' stroke='none'")}</g>
<g fill="none" stroke="url(#shine)" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round" transform="translate(-.65 -.9)">${shape.replace(/class="(?:cut|detail)"/g,"fill='none' stroke='none'")}</g>
</svg>`;

export async function generateEmeraldIcons(root = process.cwd()) {
  const dir = path.join(root, "public/assets/icons-champagne-v3");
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
