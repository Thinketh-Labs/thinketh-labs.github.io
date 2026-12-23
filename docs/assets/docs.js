// Page behaviour: navigation marker, "on this page" tracking, search, theme, enlarged screenshots.
(function () {
  "use strict";
  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // ── Left navigation ──
  var side = el("side");
  function fades() { side.classList.toggle("can-up", side.scrollTop > 2); side.classList.toggle("can-down", side.scrollTop + side.clientHeight < side.scrollHeight - 2); }
  function placeMarker() {
    var a = el("nav").querySelector("a.on"), ind = el("ind");
    if (!a || !a.offsetParent) return;
    ind.style.opacity = 1; ind.style.height = a.offsetHeight + "px";
    ind.style.transform = "translateY(" + (a.getBoundingClientRect().top - el("navwrap").getBoundingClientRect().top) + "px)";
    fades();
  }
  function showCurrent() { var a = el("nav").querySelector("a.on"); if (a) side.scrollTop = Math.max(0, a.getBoundingClientRect().top - side.getBoundingClientRect().top + side.scrollTop - side.clientHeight / 2); placeMarker(); }
  side.addEventListener("scroll", fades, { passive: true });
  window.addEventListener("resize", placeMarker);
  showCurrent();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeMarker);
  function setMenu(open) { side.classList.toggle("open", open); el("menu-btn").setAttribute("aria-expanded", open); if (open) showCurrent(); }
  el("menu-btn").addEventListener("click", function () { setMenu(!side.classList.contains("open")); });

  // ── On this page ──
  var heads = [].slice.call(document.querySelectorAll("#art h2")), links = [].slice.call(document.querySelectorAll("#toc a")), ticking = false;
  function spy() {
    ticking = false; var cur = null;
    heads.forEach(function (h) { if (h.getBoundingClientRect().top <= 120) cur = h.id; });
    links.forEach(function (a) { a.classList.toggle("now", a.getAttribute("href") === "#" + cur); });
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
  spy();
  links.forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });

  // ── Theme: follow the system, light, dark ──
  var root = document.documentElement, THEMES = ["auto", "light", "dark"];
  el("theme-btn").addEventListener("click", function () {
    var next = THEMES[(THEMES.indexOf(root.getAttribute("data-theme") || "auto") + 1) % 3];
    if (next === "auto") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", next);
    this.title = "Theme: " + next;
    try { localStorage.setItem("think-theme", next); } catch (e) { /* private window: resets next visit */ }
  });

  // ── Enlarged screenshots ──
  var zoom = el("zoom");
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".shot button");
    if (b) { var i = b.querySelector("img"), z = zoom.querySelector("img"); z.src = i.src; z.alt = i.alt; zoom.showModal(); }
  });
  zoom.addEventListener("click", function () { zoom.close(); });

  // ── Search ──
  var pal = el("pal"), q = el("pal-q"), list = el("pal-list"), items = [], sel = 0, back = null, timer = null;
  function score(p, words) {
    var t = p.t.toLowerCase(), s = p.s.toLowerCase(), total = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i], n = t === w ? 60 : t.indexOf(w) === 0 ? 40 : t.indexOf(w) > 0 ? 25 : s.indexOf(w) >= 0 ? 10 : p.b.indexOf(w) >= 0 ? 3 : 0;
      if (!n) return 0; total += n;
    }
    return total;
  }
  function draw() {
    var words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean), all = window.DOCS_INDEX || [];
    items = words.length ? all.map(function (p) { return { p: p, n: score(p, words) }; }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; }).map(function (x) { return x.p; }).slice(0, 9) : all.slice(0, 9);
    sel = 0;
    list.innerHTML = items.length ? items.map(function (p, i) { return '<li role="option" data-i="' + i + '" aria-selected="' + (i === 0) + '"' + (i ? "" : ' class="sel"') + '><span><span class="t">' + esc(p.t) + '</span><span class="s">' + esc(p.s) + '</span></span><span class="mono">' + esc(p.g) + "</span></li>"; }).join("") : '<li class="none">No page matches “' + esc(q.value) + "”.</li>";
  }
  function mark(i) { sel = i; [].forEach.call(list.children, function (li, k) { li.classList.toggle("sel", k === i); li.setAttribute("aria-selected", k === i); }); }
  function move(d) { if (items.length) { mark((sel + d + items.length) % items.length); list.children[sel].scrollIntoView({ block: "nearest" }); } }
  function open() {
    clearTimeout(timer); back = document.activeElement; pal.classList.add("vis"); pal.setAttribute("aria-hidden", "false"); q.value = ""; draw();
    var card = el("pal-card"), b = el("search-btn").getBoundingClientRect(), c = card.getBoundingClientRect();
    card.style.transformOrigin = (b.left + b.width / 2 - c.left) + "px " + (b.top + b.height / 2 - c.top) + "px";
    void card.offsetWidth; pal.classList.add("open"); q.focus();
  }
  function close() { pal.classList.remove("open"); pal.setAttribute("aria-hidden", "true"); timer = setTimeout(function () { pal.classList.remove("vis"); }, 300); if (back && back.focus) back.focus(); }
  function go(i) { if (items[i]) location.href = items[i].u; }
  el("search-btn").addEventListener("click", open);
  el("pal-scrim").addEventListener("click", close);
  q.addEventListener("input", draw);
  list.addEventListener("mousemove", function (e) { var li = e.target.closest("li[data-i]"); if (li && +li.dataset.i !== sel) mark(+li.dataset.i); });
  list.addEventListener("click", function (e) { var li = e.target.closest("li[data-i]"); if (li) go(+li.dataset.i); });
  document.addEventListener("keydown", function (e) {
    var isOpen = pal.classList.contains("open");
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (isOpen) close(); else open(); return; }
    if (!isOpen) {
      if (e.key === "/" && !/^(input|textarea)$/i.test(e.target.tagName || "")) { e.preventDefault(); open(); }
      else if (e.key === "Escape") setMenu(false);
      return;
    }
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter") { e.preventDefault(); go(sel); }
    else if (e.key === "Tab") e.preventDefault(); // the dialog has one control, so focus stays in it
  });
})();
