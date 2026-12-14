/* Matalog — site behaviour. No dependencies. */
(function () {
  "use strict";

  // Contact details live here once, so the WhatsApp links stay in step with the page copy.
  var WHATSAPP = "971521398486";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Navigation: solid background once the page moves ---------- */
  var nav = document.querySelector("[data-nav]");
  var intro = document.querySelector("[data-intro]");

  function updateNav() {
    if (!nav) return;
    var threshold = intro ? intro.offsetHeight - window.innerHeight * 1.05 : 24;
    nav.classList.toggle("is-solid", window.scrollY > threshold);
  }

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector(".nav__toggle");
  var menu = document.getElementById("menu");
  if (toggle && menu) {
    var setMenu = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Close" : "Menu";
      menu.hidden = !open;
      document.body.style.overflow = open ? "hidden" : "";
      if (nav) nav.classList.toggle("is-menu", open);
    };
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !menu.hidden) {
        setMenu(false);
        toggle.focus();
      }
    });
  }

  /* ---------- Product enquiry links: prefill WhatsApp with the product name ---------- */
  document.querySelectorAll("[data-enquire]").forEach(function (a) {
    var item = a.getAttribute("data-enquire");
    var text = item
      ? "Hello Matalog, I would like a price for the " + item + "."
      : "Hello Matalog, I would like a quote.";
    a.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(text);
    a.target = "_blank";
    a.rel = "noopener";
  });

  /* ---------- Catalogue filters ---------- */
  /* Category buttons, plus an optional material or finish passed from the
     Materials page as ?m=key (matched against each product's data-mat). */
  var MATERIALS = {
    hpl: "compact HPL",
    steel: "stainless steel",
    frame: "aluminium and steel frames",
    rope: "rope and glass",
    wood: "wood",
    stone: "stone",
    colour: "solid colour"
  };
  var filterBar = document.querySelector("[data-filters]");
  if (filterBar) {
    var products = Array.prototype.slice.call(document.querySelectorAll("[data-cat]"));
    var counter = document.querySelector("[data-count]");
    var buttons = Array.prototype.slice.call(filterBar.querySelectorAll("button"));
    var params = new URLSearchParams(window.location.search);
    var mat = params.get("m");
    if (!Object.prototype.hasOwnProperty.call(MATERIALS, mat)) mat = null;
    var cat = "all";

    var hasToken = function (el, attr, key) {
      return (el.getAttribute(attr) || "").split(" ").indexOf(key) > -1;
    };
    var matches = function (p, c) {
      return (!mat || hasToken(p, "data-mat", mat)) && (c === "all" || hasToken(p, "data-cat", c));
    };

    var apply = function () {
      var shown = 0;
      products.forEach(function (p) {
        var ok = matches(p, cat);
        p.hidden = !ok;
        if (ok) shown++;
      });
      buttons.forEach(function (b) {
        var c = b.getAttribute("data-filter");
        var n = products.filter(function (p) { return matches(p, c); }).length;
        b.querySelector("sup").textContent = n;
        b.hidden = c !== "all" && n === 0;
        b.setAttribute("aria-pressed", String(c === cat));
      });
      if (counter) counter.textContent = shown + (shown === 1 ? " piece" : " pieces");
    };

    buttons.forEach(function (btn) {
      btn.appendChild(document.createElement("sup"));
      btn.addEventListener("click", function () {
        cat = btn.getAttribute("data-filter");
        apply();
        var top = filterBar.getBoundingClientRect().top + window.scrollY - 72;
        if (window.scrollY > top) window.scrollTo({ top: top, behavior: reduceMotion.matches ? "auto" : "smooth" });
      });
    });

    if (mat) {
      var note = document.createElement("p");
      note.className = "filter-note";
      note.innerHTML = '<span>Showing pieces in <b></b></span><a class="link" href="">Show all pieces</a><a class="link" href="materials.html">All materials</a>';
      note.querySelector("b").textContent = MATERIALS[mat];
      note.querySelector('a[href=""]').addEventListener("click", function (e) {
        e.preventDefault();
        mat = null;
        cat = "all";
        history.replaceState(null, "", window.location.pathname);
        note.parentNode.removeChild(note);
        apply();
      });
      filterBar.parentNode.insertBefore(note, filterBar.nextSibling);
    }
    apply();
  }

  /* ---------- Landing intro: louvers turn open as you scroll ---------- */
  if (intro) {
    if (reduceMotion.matches) {
      root.classList.add("intro-static");
    } else {
      runIntro();
    }
  }

  function runIntro() {
    var stage = intro.querySelector(".intro__stage");
    var louverWrap = intro.querySelector(".intro__louvers");
    var louvers = [];
    var count = 0;
    var ticking = false;
    var last = -1;

    document.body.classList.add("is-intro");

    function build() {
      var n = window.innerWidth < 640 ? 6 : window.innerWidth < 1100 ? 9 : 12;
      if (n === count) return;
      count = n;
      louverWrap.innerHTML = "";
      louvers = [];
      for (var i = 0; i < n; i++) {
        var el = document.createElement("span");
        el.className = "louver";
        louverWrap.appendChild(el);
        louvers.push(el);
      }
      last = -1;
    }

    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function seg(p, a, b) { return clamp((p - a) / (b - a)); }
    function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
    function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

    function render() {
      ticking = false;
      var total = intro.offsetHeight - window.innerHeight;
      var p = total > 0 ? clamp(-intro.getBoundingClientRect().top / total) : 1;
      if (Math.abs(p - last) < 0.0005) return;
      last = p;

      var s = stage.style;
      s.setProperty("--cue-o", (1 - seg(p, 0, 0.05)).toFixed(3));
      s.setProperty("--tag-o", (1 - seg(p, 0.02, 0.14)).toFixed(3));
      s.setProperty("--track", (0.32 + easeOut(seg(p, 0, 0.36)) * 0.2).toFixed(4) + "em");
      s.setProperty("--mark-o", (1 - easeOut(seg(p, 0.2, 0.42))).toFixed(3));
      s.setProperty("--mark-s", (1 - seg(p, 0.18, 0.45) * 0.05).toFixed(4));

      // Each louver starts a little after its left neighbour, like a row of fins on one actuator.
      var spread = 0.22;
      for (var i = 0; i < louvers.length; i++) {
        var start = 0.1 + (louvers.length > 1 ? (i / (louvers.length - 1)) * spread : 0);
        var t = easeInOut(seg(p, start, start + 0.26));
        var angle = t * 90;
        louvers[i].style.setProperty("--a", angle.toFixed(2));
        louvers[i].style.setProperty("--lit", Math.sin((angle * Math.PI) / 180).toFixed(3));
      }

      s.setProperty("--scene-scale", (1.2 - 0.2 * easeOut(seg(p, 0.08, 0.78))).toFixed(4));

      var c = easeOut(seg(p, 0.62, 0.8));
      s.setProperty("--copy-o", c.toFixed(3));
      s.setProperty("--copy-y", ((1 - c) * 28).toFixed(1));
      s.setProperty("--copy-v", c > 0.01 ? "visible" : "hidden");

      document.body.classList.toggle("is-intro", p < 0.5);
      updateNav();
    }

    function request() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(render);
      }
    }

    build();
    render();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", function () { build(); request(); });

    // If someone switches reduced motion on mid-visit, drop straight to the still hero.
    reduceMotion.addEventListener && reduceMotion.addEventListener("change", function (e) {
      if (e.matches) {
        root.classList.add("intro-static");
        document.body.classList.remove("is-intro");
        stage.removeAttribute("style");
      }
    });
  }

  updateNav();
  window.addEventListener("scroll", updateNav, { passive: true });
  window.addEventListener("resize", updateNav);
})();
