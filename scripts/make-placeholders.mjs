// صور مؤقتة أصلية (شمس وأمواج النيل) بلون لكل عصر
import { mkdirSync, writeFileSync } from "node:fs";

const colors = {
  pharaonic: "#b7862c",
  greco_roman: "#7a5c8e",
  coptic: "#8c3b2e",
  islamic: "#1f6f5c",
  traditional_craft: "#a4552d",
};

mkdirSync("public/images/landmarks", { recursive: true });
for (const [era, color] of Object.entries(colors)) {
  writeFileSync(
    `public/images/landmarks/${era}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
  <rect width="800" height="500" fill="${color}"/>
  <circle cx="400" cy="190" r="80" fill="#f4e3b2"/>
  <path d="M0 340q100-40 200 0t200 0t200 0t200 0v160H0z" fill="#123b57"/>
  <path d="M0 400q100-30 200 0t200 0t200 0t200 0v100H0z" fill="#1c5478"/>
</svg>
`,
  );
}
