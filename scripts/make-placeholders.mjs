// رسوم أصلية لكل عصر تظهر إلى أن تُرفع صورة المعلم من لوحة التحكم
import { mkdirSync, writeFileSync } from "node:fs";

// نجوم ثابتة المواضع
const stars = Array.from({ length: 36 }, (_, i) => {
  const x = (i * 137) % 800;
  const y = (i * 71) % 190;
  return `<circle cx="${x}" cy="${y}" r="${i % 5 === 0 ? 2.2 : 1.2}" fill="#fff" opacity="${0.35 + (i % 4) * 0.15}"/>`;
}).join("");

const water = `<path d="M0 390q50-14 100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0v110H0z" fill="#123456"/>
<path d="M0 430q50-12 100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0v70H0z" fill="#0d2743"/>
<g stroke="#e9c767" stroke-width="3" stroke-linecap="round" opacity=".55"><path d="M330 412h140M356 446h88M376 474h48"/></g>`;

const scenes = {
  pharaonic: {
    sky: ["#14233f", "#7b4a3a", "#e3a54a"],
    art: `<path d="M110 392L290 150l180 242z" fill="#c8933a"/><path d="M290 150l180 242H320z" fill="#9c6a24"/>
<path d="M390 392l130-176 130 176z" fill="#b98532"/><path d="M520 216l130 176H540z" fill="#8a5c1f"/>
<path d="M600 392l66-90 66 90z" fill="#a8762b"/>`,
  },
  greco_roman: {
    sky: ["#1c1a3a", "#5b4270", "#e29a72"],
    art: `<g fill="#e7d9bd"><path d="M190 150h420l-20-34-190-42-190 42z"/><rect x="200" y="150" width="400" height="26"/>
${[220, 298, 376, 454, 532].map((x) => `<rect x="${x}" y="176" width="48" height="194"/><rect x="${x - 8}" y="176" width="64" height="16"/><path d="M${x + 14} 194v170M${x + 34} 194v170" stroke="#b7a37f" stroke-width="4"/>`).join("")}
<rect x="180" y="368" width="440" height="26"/></g>`,
  },
  coptic: {
    sky: ["#101c36", "#4a3552", "#cf7b4f"],
    art: `<path d="M0 392l150-190 90 90 120-180 150 190 80-90 210 180z" fill="#6d3a32"/>
<g fill="#d9b98a"><rect x="250" y="272" width="300" height="122"/><path d="M330 272a70 70 0 01140 0z"/><rect x="560" y="212" width="54" height="182"/><path d="M560 212l27-40 27 40z"/></g>
<g fill="#5a2f27"><path d="M380 394v-56a20 20 0 0140 0v56z"/><path d="M270 330v-18a12 12 0 0124 0v18zM506 330v-18a12 12 0 0124 0v18zM576 260v-18a11 11 0 0122 0v18z"/></g>
<path d="M400 160v44M386 174h28" stroke="#f4e3b2" stroke-width="7"/>`,
  },
  islamic: {
    sky: ["#0b1f33", "#145a56", "#d8a84a"],
    art: `<g fill="#f0e2c0"><rect x="220" y="276" width="330" height="118"/><path d="M300 276c-20-70 40-96 80-136 40 40 100 66 80 136z"/>
<rect x="566" y="150" width="38" height="244"/><rect x="556" y="210" width="58" height="12"/><rect x="556" y="290" width="58" height="12"/><path d="M566 150c0-26 19-30 19-52 0 22 19 26 19 52z"/>
<rect x="170" y="200" width="34" height="194"/><rect x="162" y="252" width="50" height="11"/><path d="M170 200c0-22 17-28 17-46 0 18 17 24 17 46z"/></g>
<g fill="#16514d">${[248, 312, 436, 500].map((x) => `<path d="M${x} 394v-58q18-34 36 0v58z"/>`).join("")}<path d="M370 394v-76q30-50 60 0v76z"/></g>
<path d="M380 118a14 14 0 1014 20 18 18 0 01-14-20z" fill="#e9c767"/>`,
  },
  traditional_craft: {
    sky: ["#241a33", "#8a3f33", "#e0904a"],
    art: `<g fill="#c4683a"><path d="M340 160h120v18c0 26 70 52 70 122 0 62-54 92-130 92s-130-30-130-92c0-70 70-96 70-122z"/><path d="M150 392c-54-20-50-100 6-124v-24h54v24c56 24 60 104 6 124z"/><path d="M590 392c-40-16-44-82 2-102l-6-30h64l-6 30c46 20 42 86 2 102z"/></g>
<g fill="none" stroke="#f4e3b2" stroke-width="7" stroke-linejoin="round"><path d="M284 280l29-22 29 22 29-22 29 22 29-22 29 22 29-22 29 22"/><path d="M290 326h220"/><path d="M340 176h120M140 320h86M582 328h76"/></g>`,
  },
  modern: {
    sky: ["#122038", "#3d5a74", "#e6a86a"],
    art: `<g fill="#eadcc0"><rect x="180" y="250" width="440" height="144"/><path d="M330 250c0-70 30-104 70-112 40 8 70 42 70 112z"/><rect x="396" y="100" width="8" height="42"/></g>
<g fill="#35495c">${[215, 280, 488, 553].map((x) => `<path d="M${x} 340v-40q16-26 32 0v40z"/>`).join("")}<path d="M365 394v-70q35-46 70 0v70z"/></g>`,
  },
  nature: {
    sky: ["#10283a", "#2d6f74", "#f0b568"],
    art: `<path d="M0 394l170-190 100 120 90-90 190 160z" fill="#8a5a3c"/><path d="M360 394l170-150 130 90 140-60v120z" fill="#a9704a"/>
<path d="M640 396q-14-90 6-170" stroke="#5c3b1e" stroke-width="14" fill="none"/><path d="M646 228q-70-50-110 8q55-18 110-8q-30-66-92-54q60 8 92 54q14-74 78-72q-54 24-78 72q52-44 102-8q-62-6-102 8z" fill="#1d6b4f"/>`,
  },
  jewish: {
    sky: ["#141d3c", "#4b4a70", "#d99a6c"],
    art: `<g fill="none" stroke="#f4e3b2" stroke-width="14" stroke-linecap="round"><path d="M400 150v220M340 378h120"/><path d="M250 176v44q0 90 150 90t150-90v-44M300 176v44q0 62 100 62t100-62v-44M350 176v44q0 34 50 34t50-34v-44"/></g>`,
  },
};

mkdirSync("public/images/landmarks", { recursive: true });
for (const [era, { sky, art }] of Object.entries(scenes)) {
  writeFileSync(
    `public/images/landmarks/${era}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".55" stop-color="${sky[1]}"/><stop offset=".8" stop-color="${sky[2]}"/></linearGradient>
<radialGradient id="g"><stop offset="0" stop-color="#ffe9ae" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9ae" stop-opacity="0"/></radialGradient></defs>
<rect width="800" height="500" fill="url(#s)"/>${stars}
<circle cx="640" cy="130" r="110" fill="url(#g)"/><circle cx="640" cy="130" r="38" fill="#ffe9ae"/>
${art}
${water}
</svg>
`,
  );
}
