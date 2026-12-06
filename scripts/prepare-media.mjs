import sharp from "sharp";
import ffmpeg from "ffmpeg-static";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
mkdirSync("public/media", { recursive: true });
// Crop only the surrounding whitespace; preserve the supplied logo artwork and colours.
await sharp("public/media/herbie-original.png")
  .extract({ left: 285, top: 215, width: 980, height: 550 })
  .resize({ width: 420 })
  .webp({ quality: 95 })
  .toFile("public/media/herbie-logo.webp");
for (const name of [
  "botanical",
  "leaves",
  "kit",
  "microgreens",
  "monstera",
  "seed",
]) {
  const frame = execFileSync(
    ffmpeg,
    [
      "-y",
      "-ss",
      "2",
      "-i",
      `public/media/${name}.mp4`,
      "-frames:v",
      "1",
      "-vf",
      "scale=1440:-2",
      "-f",
      "image2pipe",
      "-vcodec",
      "png",
      "pipe:1",
    ],
    { maxBuffer: 20 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] },
  );
  await sharp(frame).webp({ quality: 86 }).toFile(`public/media/${name}.webp`);
}
// Purpose-built, clearly illustrative seed-pack and tray placeholders.
const seed = (name, subtitle, color) =>
  `<svg width="900" height="1000" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="b" x2="1" y2="1"><stop stop-color="#eee9da"/><stop offset="1" stop-color="#dedacb"/></linearGradient><filter id="s"><feDropShadow dx="5" dy="18" stdDeviation="18" flood-opacity=".12"/></filter></defs><rect width="900" height="1000" fill="url(#b)"/><g transform="translate(220,130) rotate(-5 220 340)" filter="url(#s)"><rect width="460" height="690" rx="5" fill="#faf9ef"/><rect y="20" width="460" height="9" fill="#d7d2c0"/><text x="230" y="120" font-family="Georgia" font-size="32" text-anchor="middle" fill="#183010">HERBIE</text><text x="230" y="158" font-family="Arial" font-size="10" letter-spacing="4" text-anchor="middle" fill="#688028">A LITTLE FRESH START</text><g transform="translate(230 320)"><path d="M0 95 Q-8 10 0 -55" fill="none" stroke="#688028" stroke-width="6"/><path d="M0 30 C-120 20 -100 -80 -20 -42 Q10 -5 0 30" fill="${color}"/><path d="M0 -5 C10 -100 115 -115 95 -25 Q65 28 0 -5" fill="#688028"/></g><text x="230" y="525" font-family="Georgia" font-size="32" text-anchor="middle" fill="#183010">${name}</text><text x="230" y="563" font-family="Arial" font-size="14" text-anchor="middle" fill="#66705b">${subtitle}</text><text x="230" y="640" font-family="Arial" font-size="10" letter-spacing="2" text-anchor="middle" fill="#688028">ILLUSTRATIVE PACKAGING</text></g></svg>`;
for (const [id, name, sub, color] of [
  ["sunflower", "Sunflower", "MICROGREENS SEEDS · 50 G", "#526b29"],
  ["radish", "Radish", "MICROGREENS SEEDS · 30 G", "#824951"],
  ["basil", "Basil", "HERB SEEDS · 5 G", "#365f36"],
])
  await sharp(Buffer.from(seed(name, sub, color)))
    .webp({ quality: 90 })
    .toFile(`public/media/${id}.webp`);
const tray = `<svg width="900" height="1000" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="b" x2="1" y2="1"><stop stop-color="#e9e6da"/><stop offset="1" stop-color="#d3d6c7"/></linearGradient><filter id="s"><feDropShadow dx="0" dy="28" stdDeviation="20" flood-opacity=".15"/></filter></defs><rect width="900" height="1000" fill="url(#b)"/><g filter="url(#s)" transform="translate(100 260)"><path d="M30 170 510 40 690 190 220 350Z" fill="#3a4534"/><path d="M30 170 220 350 235 460 60 290Z" fill="#283225"/><path d="M220 350 690 190 650 305 235 460Z" fill="#46533c"/><path d="M60 177 510 65 650 190 224 320Z" fill="#20291c"/><path d="M80 185 510 85 625 185 227 300Z" fill="#30392a"/></g><text x="450" y="870" font-family="Arial" font-size="13" letter-spacing="3" text-anchor="middle" fill="#68705c">ILLUSTRATIVE PRODUCT IMAGE</text></svg>`;
await sharp(Buffer.from(tray))
  .webp({ quality: 90 })
  .toFile("public/media/tray.webp");
console.log("Media prepared. Original logo retained untouched.");
