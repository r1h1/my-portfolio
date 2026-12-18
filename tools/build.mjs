// Genera los archivos publicados: index.html, 404.html y 500.html minificados (desde src/),
// y css/styles.min.css, js/data.min.js, js/main.min.js. Uso: node tools/build.mjs
// Se edita SIEMPRE src/*.html, css/styles.css y js/*.js; nunca los archivos generados.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const root = new URL("..", import.meta.url).pathname;
const esb = (inp, out) => execFileSync("npx", ["-y", "esbuild@0.24.2", inp, "--minify", "--target=chrome58", "--log-level=warning", "--outfile=" + out], { cwd: root, stdio: "inherit" });
esb("css/styles.css", "css/styles.min.css");
esb("js/data.js", "js/data.min.js");
esb("js/main.js", "js/main.min.js");
for (const f of ["index.html", "404.html", "500.html"]) {
  const src = readFileSync(root + "src/" + f, "utf8");
  const min = src
    .replace(/<!--(?!\[)[\s\S]*?-->/g, "")
    .split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
  writeFileSync(root + f, min + "\n");
  console.log(f, src.length, "→", min.length, "bytes");
}
