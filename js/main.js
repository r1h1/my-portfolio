/* Daniel Rivas — Portafolio. ES5, sin dependencias. Compatible con Chromium 64+ (2018). */
(function () {
  "use strict";

  var D = window.DR;
  if (!D) return;
  var C = D.contact;
  var lang = "es";
  var LANG_KEY = "dr-lang-v2";
  var root = document.documentElement;
  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var hasIO = "IntersectionObserver" in window;

  /* ---------- Utilidades ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function t(key) { var d = D.i18n[lang]; return (d && d[key] != null) ? d[key] : (D.i18n.es[key] || key); }
  function L(v) { return v && typeof v === "object" && !Array.isArray(v) ? (v[lang] != null ? v[lang] : v.es) : v; }
  // Solo se permiten URLs seguras: evita `javascript:`, `data:` y similares aunque el contenido cambie.
  function safeUrl(u) {
    u = String(u == null ? "" : u).trim();
    return /^(https:\/\/|mailto:|#|assets\/)/i.test(u) ? u : "#top";
  }
  function icon(id) { return '<svg class="ic" aria-hidden="true"><use href="#i-' + esc(id) + '"/></svg>'; }
  function ext(href, inner, cls) {
    return '<a class="' + esc(cls || "link") + '" href="' + esc(safeUrl(href)) + '" target="_blank" rel="noopener noreferrer">' + inner + "</a>";
  }
  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
    return null;
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function waLink(topic) {
    return "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(t("wa.msg") + " " + (topic || t("wa.general")));
  }
  function mailLink() { return "mailto:" + C.email + "?subject=" + encodeURIComponent(t("mail.subject")); }
  function onMQ(mq, fn) { if (mq.addEventListener) mq.addEventListener("change", fn); else if (mq.addListener) mq.addListener(fn); }

  /* ---------- Reveal al hacer scroll ---------- */
  var revealIO = null;
  if (hasIO && !reduceMotion) {
    revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting || en.intersectionRatio > 0) { en.target.classList.add("is-in"); revealIO.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  }
  function observeReveal(ctx) {
    $$("[data-reveal]:not(.is-in)", ctx).forEach(function (el) {
      if (revealIO) revealIO.observe(el); else el.classList.add("is-in");
    });
  }
  // Escalonado dentro de una lista renderizada
  function stagger(container, step) {
    $$("[data-reveal]", container).forEach(function (el, i) { el.style.transitionDelay = Math.min(i * (step || 70), 420) + "ms"; });
  }

  /* ---------- i18n ---------- */
  function applyStatic() {
    root.lang = lang;
    $$("[data-i18n]").forEach(function (el) { el.textContent = t(el.getAttribute("data-i18n")); });
    $$("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(",").forEach(function (pair) {
        var p = pair.split(":"); el.setAttribute(p[0].trim(), t(p[1].trim()));
      });
    });
    document.title = t("meta.title");
    var md = $('meta[name="description"]'); if (md) md.setAttribute("content", t("meta.desc"));
    var og = $('meta[property="og:description"]'); if (og) og.setAttribute("content", t("meta.desc"));
    var ol = $('meta[property="og:locale"]'); if (ol) ol.setAttribute("content", lang === "es" ? "es_GT" : "en_US");
    $$("[data-lang]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang)); });
    $("#wa-main").href = safeUrl(waLink());
    $("#mail-main").href = safeUrl(mailLink());
    $("#pipe-cta").href = safeUrl(waLink("qa-claude-pipeline"));
    var dc = $("#dev-cta"); if (dc) dc.href = safeUrl(waLink("dev-claude-pipeline"));
    var hw = $("#hero-wa"); if (hw) hw.href = safeUrl(waLink());
  }

  // Idioma del navegador/dispositivo: español si alguno de sus idiomas preferidos es «es-*»; si no, inglés.
  function detectLang() {
    // Primero el idioma principal del navegador; luego el resto de su lista de preferencia.
    var list = [navigator.language || navigator.userLanguage || ""].concat(navigator.languages ? Array.prototype.slice.call(navigator.languages) : []);
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i] || "").toLowerCase();
      if (code.indexOf("es") === 0) return "es";
      if (code.indexOf("en") === 0) return "en";
    }
    return "en";
  }

  function setLang(l, save) {
    lang = l === "en" ? "en" : "es";
    if (save) store(LANG_KEY, lang);
    applyStatic();
    renderAll(true);
  }

  /* ---------- Render ---------- */
  // Precio de un paquete: quetzales y su equivalente en dólares (redondeado a 5). Todo sale de D.pricing.
  function fmtNum(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function priceOf(key) {
    var q = D.pricing[key]; if (!q) return null;
    return { q: "Q" + fmtNum(q), usd: (lang === "en" ? "$" : "US$") + fmtNum(Math.round(q / D.pricing.usdRate / 5) * 5) };
  }
  // Dólares arriba (grande) y quetzales abajo (pequeño), igual que en la página de MiniByte Studios.
  function priceHtml(label, pr, unit, cls) {
    unit = unit || "";
    return '<p class="price' + (cls ? " " + cls : "") + '"><span class="price-from">' + esc(label) + '</span><strong>' + esc(pr.usd + unit) + '</strong><span class="price-q">' + esc(pr.q + unit) + "</span></p>";
  }
  function waPkg(title) {
    return "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(t("wa.pkg") + title + t("wa.pkgEnd"));
  }

  function renderServices() {
    var box = $("#services-grid");
    box.innerHTML = D.services.map(function (s) {
      var pr = priceOf(s.price), title = L(s.title);
      if (s.featured) {
        var mo = priceOf(s.monthly), ar = priceOf(s.area);
        return '<article class="card service pkg pkg-featured" id="pkg-' + esc(s.id) + '" data-reveal>' +
          '<div class="pkg-feat-main">' +
            '<p class="kicker kicker-accent">' + esc(t("services.featured")) + "</p>" +
            "<h3>" + esc(title) + "</h3>" +
            '<p class="service-desc">' + esc(L(s.desc)) + "</p>" +
            '<div class="feat-prices">' +
              (pr ? priceHtml(t("services.pilot"), pr) : "") +
              (ar ? priceHtml(t("services.area"), ar) : "") +
              (mo ? priceHtml(t("services.monthly"), mo, " " + t("services.month"), "price-mo") : "") +
            "</div>" +
            (s.time ? '<p class="pkg-time">' + icon("clock") + "<span>" + esc(L(s.time)) + "</span></p>" : "") +
            '<p class="pkg-diag">' + esc(t("services.diag")) + "</p>" +
            '<a class="pkg-sol" href="#pipeline">' + icon("nodes") + "<span>" + esc(t("sol.link")) + ": qa-claude-pipeline · dev-claude-pipeline</span></a>" +
            ext(waPkg(title), icon("whatsapp") + "<span>" + esc(t("services.cta")) + "</span>", "btn btn-primary pkg-cta") +
          "</div>" +
          '<div class="pkg-feat-list"><h4 class="h-label">' + esc(t("services.cases")) + "</h4>" +
            '<ul class="ticks">' + L(s.items).map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>" +
          "</div>" +
          "</article>";
      }
      return '<article class="card service pkg" id="pkg-' + esc(s.id) + '" data-reveal>' +
        '<span class="service-ic">' + icon(s.icon) + "</span>" +
        "<h3>" + esc(title) + "</h3>" +
        '<p class="service-desc">' + esc(L(s.desc)) + "</p>" +
        (pr ? priceHtml(t("services.from"), pr) : "") +
        '<ul class="ticks">' + L(s.items).map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>" +
        (s.time ? '<p class="pkg-time">' + icon("clock") + "<span>" + esc(t("services.time")) + ": " + esc(L(s.time)) + "</span></p>" : "") +
        ext(waPkg(title), icon("whatsapp") + "<span>" + esc(t("services.cta")) + "</span>", "btn btn-primary btn-sm pkg-cta") +
        "</article>";
    }).join("");
    stagger(box);
  }

  function renderProcess() {
    var box = $("#process-list"); if (!box) return;
    box.innerHTML = D.process.map(function (p, i) {
      return '<li class="card step" data-reveal><span class="step-n">' + pad2(i + 1) + "</span>" +
        "<h3>" + esc(L(p.title)) + "</h3><p>" + esc(L(p.desc)) + "</p>" +
        (p.out ? '<p class="step-out">' + esc(L(p.out)) + "</p>" : "") + "</li>";
    }).join("");
    stagger(box);
    var terms = $("#process-terms");
    if (terms && D.terms) terms.innerHTML = L(D.terms).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
  }

  function renderFaq() {
    var box = $("#faq-list"); if (!box) return;
    box.innerHTML = D.faq.map(function (f) {
      return '<details class="faq-item"><summary><span>' + esc(L(f.q)) + "</span>" + icon("plus") + "</summary>" +
        "<p>" + esc(L(f.a)) + "</p></details>";
    }).join("");
  }

  var flowTimer = null, flowIdx = -1, flowVisible = false;
  function renderPipeline() {
    var P = D.pipeline;
    $("#pipe-flow").innerHTML = P.phases.map(function (p, i) {
      return '<li class="flow-step"><span class="flow-n">' + pad2(i + 1) + '</span><span class="flow-t">' + esc(L(p)) + "</span></li>";
    }).join("");
    $("#pipe-diff").innerHTML = L(P.diff).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
    $("#pipe-for").innerHTML = L(P.for).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
    $("#pipe-steps").innerHTML = L(P.steps).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
    paintFlow();
  }
  function paintFlow() {
    var steps = $$("#pipe-flow .flow-step"), n = steps.length;
    var idx = reduceMotion ? n : flowIdx;
    steps.forEach(function (el, i) {
      el.classList.toggle("is-done", i < idx);
      el.classList.toggle("is-active", i === idx);
    });
    $(".flow-human").classList.toggle("is-active", idx >= n);
    var pct = n ? Math.max(0, Math.min(idx, n)) / n * 100 : 0;
    $("#flow-fill").style.transform = "scaleX(" + (pct / 100) + ")";
    $("#flow-fill").style.webkitTransform = "scaleX(" + (pct / 100) + ")";
  }
  function tickFlow() {
    var n = D.pipeline.phases.length;
    flowIdx = flowIdx >= n + 2 ? -1 : flowIdx + 1;   // pausa breve al final antes de reiniciar
    paintFlow();
  }
  function initFlow() {
    if (reduceMotion) { paintFlow(); return; }
    function start() { if (!flowTimer) flowTimer = setInterval(tickFlow, 1400); }
    function stop() { clearInterval(flowTimer); flowTimer = null; }
    if (hasIO) {
      new IntersectionObserver(function (en) {
        flowVisible = en[0].isIntersecting;
        if (flowVisible && !document.hidden) start(); else stop();
      }, { threshold: 0.25 }).observe($(".pipe"));
    } else { start(); }
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else if (flowVisible) start(); });
  }

  // <picture> con WebP (Chrome, Brave, Opera, Firefox, Safari 14+) y JPEG de respaldo; el navegador
  // elige el ancho según la pantalla. Siempre diferida: las capturas están bajo el pliegue.
  function srcset(base, widths, ext) {
    return widths.map(function (w) { return esc(safeUrl(base + "-" + w + "." + ext)) + " " + w + "w"; }).join(", ");
  }
  function pic(base, widths, sizes, alt, w, h) {
    var last = widths[widths.length - 1];
    return "<picture>" +
      '<source type="image/webp" srcset="' + srcset(base, widths, "webp") + '" sizes="' + esc(sizes) + '">' +
      '<img src="' + esc(safeUrl(base + "-" + last + ".jpg")) + '" srcset="' + srcset(base, widths, "jpg") + '" sizes="' + esc(sizes) +
      '" alt="' + esc(alt) + '" width="' + w + '" height="' + h + '" loading="lazy" decoding="async">' +
      "</picture>";
  }
  var SIZES_CARD = "(min-width: 1024px) 370px, (min-width: 600px) 46vw, 92vw";
  var SIZES_CASE = "(min-width: 1200px) 600px, (min-width: 768px) 50vw, 92vw";
  function shot(base, alt, cls, sizes) {
    return '<figure class="shot ' + esc(cls || "") + '"><div class="shot-bar" aria-hidden="true"><i></i><i></i><i></i></div>' +
      '<div class="shot-img">' + pic(base, [640, 1280], sizes || SIZES_CARD, alt, 1280, 800) + "</div></figure>";
  }
  function stackList(arr) {
    return '<ul class="stack-tags">' + arr.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>";
  }

  function renderProjects() {
    var feat = D.projects.filter(function (p) { return p.featured; })[0];
    var rest = D.projects.filter(function (p) { return !p.featured && !p.minor; });
    var minor = D.projects.filter(function (p) { return p.minor; });

    if (feat) {
      var name = L(feat.name);
      $("#projects-featured").innerHTML =
        '<article class="case" id="p-' + esc(feat.id) + '" data-reveal>' +
          '<div class="case-visual">' +
            shot(feat.img, t("projects.shot") + " " + name, "shot-dark shot-main", SIZES_CASE) +
            '<figure class="phone" aria-hidden="true">' + pic(feat.imgMobile.replace(/-300$/, ""), [300], "150px", "", 300, 649) + "</figure>" +
          "</div>" +
          '<div class="case-body">' +
            '<p class="badge badge-accent">' + esc(t("projects.case")) + "</p>" +
            "<h3>" + esc(name) + "</h3>" +
            '<p class="case-kind">' + esc(L(feat.kind)) + " · " + esc(feat.period) + "</p>" +
            '<ul class="case-stats">' + feat.stats.map(function (st) {
              return '<li><span class="ic-wrap">' + icon(st.ic || "users") + '</span><strong>' + esc(st.label) + "</strong><span>" + esc(t(st.key)) + "</span></li>";
            }).join("") + "</ul>" +
            '<p class="case-desc">' + esc(L(feat.desc)) + "</p>" +
            '<ul class="ticks">' + L(feat.highlights).map(function (h) { return "<li>" + esc(h) + "</li>"; }).join("") + "</ul>" +
            stackList(feat.stack) +
            '<div class="case-foot">' + (feat.live ? ext(feat.live, "<span>" + esc(t("projects.live")) + "</span>" + icon("external"), "btn btn-primary") : "") +
            ext(feat.repo, icon("github") + "<span>" + esc(t("projects.repo")) + "</span>", feat.live ? "btn btn-ghost" : "btn btn-primary") +
            '<span class="tiny">' + esc(t("projects.statsNote")) + "</span></div>" +
          "</div>" +
        "</article>";
    }

    var grid = $("#projects-grid");
    grid.innerHTML = rest.map(function (p) {
      var name = L(p.name);
      var visual = p.img ? shot(L(p.img), t("projects.shot") + " " + name, p.imgContain ? "shot-contain" : "")
        : '<div class="project-ph" aria-hidden="true">' + icon(p.icon || "code") + '<span class="ph-name">' + esc(L(p.tagline) || name) + "</span>" +
          (p.platforms ? '<span class="ph-plat">' + esc(L(p.platforms)) + "</span>" : "") + "</div>";
      var foot = p.repo ? ext(p.repo, icon("github") + "<span>" + esc(t("projects.repo")) + "</span>", "btn btn-ghost btn-sm")
        : '<span class="tiny lock-note">' + icon("lock") + "<span>" + esc(t(p.personal ? "projects.personal" : "projects.privateOwn")) + "</span></span>";
      var hl = p.highlights ? '<ul class="ticks project-ticks">' + L(p.highlights).map(function (h) { return "<li>" + esc(h) + "</li>"; }).join("") + "</ul>" : "";
      return '<article class="card project" id="p-' + esc(p.id) + '" data-reveal>' +
        visual +
        '<div class="project-body">' +
          '<div class="project-head"><h3>' + esc(name) + '</h3><span class="date-pill">' + esc(p.period) + "</span></div>" +
          '<p class="project-kind">' + esc(L(p.kind)) + "</p>" +
          "<p>" + esc(L(p.desc)) + "</p>" + hl +
          stackList(p.stack) +
          '<div class="project-foot">' + foot + "</div>" +
        "</div></article>";
    }).join("");
    stagger(grid, 90);
    var mbox = $("#projects-minor");
    if (mbox) mbox.innerHTML = minor.map(function (p) {
      return "<li>" + ext(p.repo, "<span>" + esc(L(p.name)) + "</span>" + icon("external"), "link") + '<span class="muted small"> · ' + esc(L(p.kind)) + "</span></li>";
    }).join("");
  }

  function renderExperience() {
    var box = $("#exp-list");
    box.innerHTML = D.experience.map(function (e, i) {
      var flag = e.parallel ? '<span class="badge">' + esc(t("exp.parallel")) + "</span>"
        : (e.current ? '<span class="badge badge-accent">' + esc(t("exp.current")) + "</span>" : "");
      return '<article class="card exp' + (e.parallel ? " exp-parallel" : "") + '" id="exp-' + i + '" data-reveal>' +
        '<div class="exp-head"><div class="exp-title"><h3>' + esc(L(e.company)) + '</h3><p class="exp-role">' + esc(e.role) + "</p></div>" +
        '<span class="date-pill">' + esc(L(e.period)) + "</span></div>" +
        '<p class="exp-meta"><span>' + esc(L(e.meta)) + "</span>" + flag + "</p>" +
        '<ul class="dots">' + L(e.points).map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" +
        stackList(e.tags) + "</article>";
    }).join("");
    stagger(box);
  }

  function renderSkills() {
    $("#skills-grid").innerHTML = D.skills.map(function (g) {
      return '<div class="skill-row"><h3>' + esc(L(g.area)) + "</h3>" + stackList(L(g.items)) + "</div>";
    }).join("");
    $("#awards-list").innerHTML = D.awards.map(function (a) {
      return '<li><div><strong>' + esc(L(a.title)) + '</strong><span class="muted small">' + esc(L(a.org)) + "</span></div>" +
        (a.period ? '<span class="date-pill">' + esc(a.period) + "</span>" : "") + "</li>";
    }).join("");
  }

  function renderContact() {
    var items = [
      { ic: "linkedin", label: "linkedin.com/in/drivash", href: C.linkedin, ext: true },
      { ic: "github", label: "github.com/r1h1", href: C.github, ext: true },
      { ic: "mail", label: C.email, href: mailLink() },
      { ic: "download", label: t("contact.cv"), href: C.cv, download: true }
    ];
    var html = items.map(function (i) {
      var inner = icon(i.ic) + "<span>" + esc(i.label) + "</span>";
      if (i.ext) return "<li>" + ext(i.href, inner, "contact-chip") + "</li>";
      return '<li><a class="contact-chip" href="' + esc(safeUrl(i.href)) + '"' + (i.download ? ' download="Daniel-Rivas-CV.pdf"' : "") + ">" + inner + "</a></li>";
    }).join("");
    html += '<li><span class="contact-chip is-static">' + icon("pin") + "<span>" + esc(t("contact.location")) + "</span></span></li>";
    $("#contact-chips").innerHTML = html;
  }

  /* ---------- Menú móvil ---------- */
  function initMenu() {
    var btn = $(".menu-btn"), nav = $("#nav"), bar = $("#bar");
    function set(open) {
      btn.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("open", open);
      bar.classList.toggle("is-open", open);
      btn.querySelector("use").setAttribute("href", open ? "#i-x" : "#i-menu");
    }
    btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") { set(false); btn.focus(); }
    });
    if (window.matchMedia) onMQ(window.matchMedia("(min-width: 1024px)"), function (m) { if (m.matches) set(false); });
  }

  /* ---------- Arranque ---------- */
  function renderAll(isUpdate) {
    renderServices(); renderPipeline(); renderProjects(); renderProcess(); renderExperience(); renderFaq();
    renderSkills(); renderContact();
    if (isUpdate) { $$("[data-reveal]").forEach(function (el) { el.classList.add("is-in"); }); }
    else observeReveal(document);
  }

  function init() {
    root.classList.remove("no-js");
    root.classList.add("js");
    if (reduceMotion) root.classList.add("reduce-motion");
    try { localStorage.removeItem("dr-lang"); } catch (e) {}   // elección de versiones anteriores: se descarta
    var saved = store(LANG_KEY), urlLang = null;
    try { urlLang = new URL(location.href).searchParams.get("lang"); } catch (e) {}
    lang = (urlLang === "en" || urlLang === "es") ? urlLang
      : (saved === "en" || saved === "es") ? saved
      : detectLang();

    $$("[data-lang]").forEach(function (b) {
      b.addEventListener("click", function () { setLang(b.getAttribute("data-lang"), true); });
    });
    initMenu();
    applyStatic(); renderAll(false);
    initFlow();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
