// After `expo export -p web`: make the build work well on GitHub Pages and as an iPhone home-screen app.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2] ?? "dist";
const base = process.env.EXPO_BASE_URL ?? "";
const file = join(dir, "index.html");
let html = readFileSync(file, "utf8");
const head = `
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="StockSense">
<meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)">
<link rel="apple-touch-icon" href="${base}/apple-touch-icon.png">
<link rel="manifest" href="${base}/manifest.json">`;
html = html.replace("</head>", `${head}\n</head>`);
writeFileSync(file, html);
// any deep link (e.g. /stock/NVDA) still opens the app
copyFileSync(file, join(dir, "404.html"));
// GitHub Pages must not run Jekyll, or the _expo folder is skipped
writeFileSync(join(dir, ".nojekyll"), "");
copyFileSync("assets/icon.png", join(dir, "apple-touch-icon.png"));
writeFileSync(
  join(dir, "manifest.json"),
  JSON.stringify({
    name: "StockSense AI",
    short_name: "StockSense",
    start_url: `${base}/`,
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#000000",
    icons: [{ src: `${base}/apple-touch-icon.png`, sizes: "1024x1024", type: "image/png" }],
  }),
);
console.log("Pages build ready in", dir);
