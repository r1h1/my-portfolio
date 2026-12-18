# Daniel Rivas — Portafolio

Portafolio personal: **Software Engineering · QA Automation · AI Engineering**.

- HTML, CSS y JavaScript vanilla, sin dependencias ni build.
- Bilingüe (ES/EN) con detección automática del idioma del navegador.
- Imágenes WebP con respaldo JPEG, carga diferida y CSP estricta.
- Listo para Netlify (`_headers`, `netlify.toml`, páginas `404.html` y `500.html`).

## Editar y publicar

- Se edita `src/*.html`, `css/styles.css` y `js/*.js`.
- Antes de subir: `node tools/build.mjs` (genera `index.html`, `404.html`, `500.html`, `*.min.css` y `*.min.js`) y sube el `?v=N` en `src/index.html`.

## Ver localmente

```bash
python3 -m http.server 8765
# abre http://localhost:8765
```

## Contacto

- LinkedIn: https://www.linkedin.com/in/drivash/
- GitHub: https://github.com/r1h1
