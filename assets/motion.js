/* AgriQL site motion: header state, scroll progress, mobile menu, staggered reveals,
   count-up figures, animated bars, pointer glow and animated FAQ panels.
   Content is complete without this script; it only adds movement.
   Everything is skipped when the reader asks for reduced motion. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  ready(function () {
    var header = document.querySelector(".site-header");
    var bar = document.querySelector(".progress span");

    /* Header shadow and scroll progress. */
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY || 0;
        if (header) header.classList.toggle("scrolled", y > 8);
        if (bar) {
          var max = document.documentElement.scrollHeight - window.innerHeight;
          bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max) : 0) + ")";
        }
        ticking = false;
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();

    /* Mobile menu. */
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.getElementById("site-nav");
    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        var open = toggle.getAttribute("aria-expanded") !== "true";
        toggle.setAttribute("aria-expanded", String(open));
        root.classList.toggle("nav-open", open);
      });
      nav.addEventListener("click", function (e) {
        if (e.target.closest("a")) {
          toggle.setAttribute("aria-expanded", "false");
          root.classList.remove("nav-open");
        }
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && root.classList.contains("nav-open")) {
          toggle.setAttribute("aria-expanded", "false");
          root.classList.remove("nav-open");
          toggle.focus();
        }
      });
    }

    /* Hero headline: words rise one after another. */
    var h1 = document.querySelector(".hero h1");
    if (h1 && !reduce && h1.children.length === 0) {
      var words = h1.textContent.trim().split(/\s+/);
      h1.setAttribute("aria-label", h1.textContent.trim());
      h1.textContent = "";
      words.forEach(function (w, i) {
        var outer = document.createElement("span");
        outer.className = "w";
        outer.setAttribute("aria-hidden", "true");
        var inner = document.createElement("span");
        inner.textContent = w;
        inner.style.setProperty("--i", i);
        outer.appendChild(inner);
        h1.appendChild(outer);
        if (i < words.length - 1) h1.appendChild(document.createTextNode(" "));
      });
      requestAnimationFrame(function () { h1.classList.add("split-in"); });
    }

    /* Count-up figures. */
    function format(v, decimals) {
      return v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    }
    function countUp(el) {
      if (el.dataset.counted) return;
      el.dataset.counted = "1";
      var target = parseFloat(el.dataset.count);
      var decimals = parseInt(el.dataset.decimals || "0", 10);
      if (reduce || !isFinite(target)) { el.textContent = format(target, decimals); return; }
      var start = performance.now(), dur = 1100;
      function step(now) {
        var t = Math.min(1, (now - start) / dur);
        var e = 1 - Math.pow(1 - t, 3);
        el.textContent = format(target * e, decimals);
        if (t < 1) requestAnimationFrame(step);
        else el.textContent = format(target, decimals);
      }
      requestAnimationFrame(step);
    }

    /* Staggered reveal on scroll. */
    var groups = [
      ".band article",
      ".metric-grid .metric",
      ".quantities article",
      ".cards .card",
      ".doc-cards .doc-card",
      ".faq details",
      ".docs-main > h1, .docs-main > h2, .docs-main > p, .docs-main > ul, .docs-main > .note, .docs-main > .scroll, .docs-main > figure, .docs-main > pre",
      ".ledger tbody tr",
      ".footer-grid > div",
      ".explain > h2, .explain > p, .metrics-head > *, .section-title",
      ".topo-panel, .study-side > *, .study-note > *, .lab-grid > *"
    ];
    var targets = [];
    groups.forEach(function (sel) {
      var list = Array.prototype.slice.call(document.querySelectorAll(sel));
      var parents = new Map();
      list.forEach(function (el) {
        if (el.classList.contains("rv")) return;
        var p = el.parentElement;
        var n = parents.get(p) || 0;
        parents.set(p, n + 1);
        el.classList.add("rv");
        el.style.setProperty("--d", Math.min(n, 8) * 70 + "ms");
        targets.push(el);
      });
    });

    function reveal(el) {
      el.classList.add("in");
      el.querySelectorAll("[data-count]").forEach(countUp);
      if (el.matches("[data-count]")) countUp(el);
    }

    var bars = Array.prototype.slice.call(document.querySelectorAll(".bars"));
    var counters = Array.prototype.slice.call(document.querySelectorAll("[data-count]"));

    if (reduce || !("IntersectionObserver" in window)) {
      targets.forEach(reveal);
      bars.forEach(function (b) { b.classList.add("in"); });
      counters.forEach(countUp);
    } else {
      root.classList.add("motion");
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var el = en.target;
          if (el.classList.contains("bars")) {
            el.classList.add("in");
            el.querySelectorAll("[data-count]").forEach(countUp);
          } else if (el.classList.contains("rv")) {
            reveal(el);
          } else if (el.hasAttribute("data-count")) {
            countUp(el);
          }
          io.unobserve(el);
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
      targets.forEach(function (el) { io.observe(el); });
      bars.forEach(function (el) { io.observe(el); });
      counters.forEach(function (el) { if (!el.closest(".rv, .bars")) io.observe(el); });
    }

    /* Pointer glow on cards. */
    if (!reduce && window.matchMedia("(hover: hover)").matches) {
      document.querySelectorAll(".card, .doc-card, .metric, .band article").forEach(function (el) {
        el.addEventListener("pointermove", function (e) {
          var r = el.getBoundingClientRect();
          el.style.setProperty("--mx", (e.clientX - r.left) + "px");
          el.style.setProperty("--my", (e.clientY - r.top) + "px");
        });
      });
    }

    /* Animated FAQ panels. */
    if (!reduce && Element.prototype.animate) {
      document.querySelectorAll(".faq details").forEach(function (d) {
        var summary = d.querySelector("summary");
        if (!summary) return;
        summary.addEventListener("click", function (e) {
          e.preventDefault();
          var start = d.offsetHeight;
          if (d.open) {
            var end = summary.offsetHeight + parseFloat(getComputedStyle(d).paddingTop) + parseFloat(getComputedStyle(d).paddingBottom);
            var a = d.animate({ height: [start + "px", end + "px"] }, { duration: 260, easing: "cubic-bezier(.2,.7,.2,1)" });
            a.onfinish = function () { d.open = false; };
          } else {
            d.open = true;
            var full = d.offsetHeight;
            d.animate({ height: [start + "px", full + "px"] }, { duration: 320, easing: "cubic-bezier(.2,.7,.2,1)" });
          }
        });
      });
    }

    /* Hero illustration: pause when off screen or when motion is reduced. */
    var svg = document.querySelector(".field-live");
    if (svg && svg.pauseAnimations) {
      if (reduce) svg.pauseAnimations();
      else if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) {
          en.forEach(function (x) { x.isIntersecting ? svg.unpauseAnimations() : svg.pauseAnimations(); });
        }).observe(svg);
      }
    }
  });
})();
