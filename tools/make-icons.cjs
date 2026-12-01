// アプリのアイコン（icon-192.png・icon-512.png）を作る。紺の地に白い紙、2本の線と、線を越える棒と「G1」の字（重賞の格付け審査会）。
// 使い方: node tools/make-icons.cjs（qa/ の playwright を使う）
const path = require("path");
const { chromium } = require(path.join(__dirname, "..", "qa", "node_modules", "playwright"));
(async () => {
  const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  for (const s of [192, 512]) {
    const p = await b.newPage({ viewport: { width: s, height: s } });
    await p.setContent(`<body style="margin:0"><svg width="${s}" height="${s}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect width="100" height="100" fill="#123554"/>
      <rect x="14" y="14" width="72" height="72" rx="10" fill="#fffdf7"/>
      <line x1="20" y1="34" x2="80" y2="34" stroke="#b23a24" stroke-width="3" stroke-dasharray="5 3"/><line x1="20" y1="54" x2="80" y2="54" stroke="#1f4f7a" stroke-width="3" stroke-dasharray="5 3"/>
      <rect x="28" y="44" width="14" height="38" fill="#1f4f7a"/><rect x="58" y="26" width="14" height="56" fill="#9a6b0c"/>
      <text x="65" y="22" font-size="14" font-weight="900" text-anchor="middle" fill="#123554" font-family="sans-serif">G1</text></svg></body>`);
    await p.screenshot({ path: path.join(__dirname, "..", `icon-${s}.png`), clip: { x: 0, y: 0, width: s, height: s } });
  }
  await b.close();
})();
