(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var bar = document.getElementById("scroll-bar");
  var lb = document.getElementById("lightbox");
  var lbImg = document.getElementById("lb-img");
  var lbCap = document.getElementById("lb-cap");
  var lbMeta = document.getElementById("lb-meta");
  var lbCount = document.getElementById("lb-count");
  var lbPrev = document.getElementById("lb-prev");
  var lbNext = document.getElementById("lb-next");
  var lbClose = document.getElementById("lb-close");

  var rd = document.getElementById("reader");
  var rdTag = document.getElementById("rd-tag");
  var rdDate = document.getElementById("rd-date");
  var rdTime = document.getElementById("rd-time");
  var rdTitle = document.getElementById("rd-title");
  var rdBody = document.getElementById("rd-body");
  var rdClose = document.getElementById("rd-close");

  var cs = document.getElementById("case-study");
  var csClose = document.getElementById("cs-close");
  var dl = document.getElementById("donut-lab");
  var dlClose = document.getElementById("dl-close");

  // ---------- Scroll progress hairline + accurate Scroll-Spy ----------
  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll('header nav.links a[href^="#"]'),
  );
  var spyTargets = navLinks
    .map(function (a) {
      var id = a.getAttribute("href").slice(1);
      return { id: id, a: a, el: document.getElementById(id) };
    })
    .filter(function (x) {
      return !!x.el;
    });

  function updScrollUI() {
    var h = document.documentElement.scrollHeight - innerHeight;
    if (bar) {
      var p = h > 0 ? Math.max(0, Math.min(1, scrollY / h)) : 0;
      bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    }
    // Accurate section spy based on viewport upper-third trigger line
    var line = scrollY + Math.min(innerHeight * 0.32, 220);
    var active = spyTargets.length ? spyTargets[0].id : "work";
    if (scrollY >= h - 4 && spyTargets.length) {
      active = spyTargets[spyTargets.length - 1].id;
    } else {
      for (var i = 0; i < spyTargets.length; i++) {
        var top = spyTargets[i].el.getBoundingClientRect().top + scrollY;
        if (top <= line) active = spyTargets[i].id;
      }
    }
    navLinks.forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("href") === "#" + active);
    });
  }
  addEventListener("scroll", updScrollUI, { passive: true });
  addEventListener("resize", updScrollUI, { passive: true });
  updScrollUI();

  // ---------- Back to top buttons ----------
  document.querySelectorAll("[data-scroll-top]").forEach(function (el) {
    el.addEventListener("click", function () {
      if (window.__smoothScrollTo) window.__smoothScrollTo(0);
      else window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
    });
  });

  // ---------- Shared accessible modal focus trap & return-focus ----------
  var lastFocused = null;
  var activeModal = null;

  function focusables(container) {
    return Array.prototype.slice.call(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ),
    ).filter(function (el) {
      return el.offsetParent !== null;
    });
  }

  function showModal(el) {
    if (!el) return;
    lastFocused = document.activeElement;
    activeModal = el;
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    var fs = focusables(el);
    if (fs.length) setTimeout(function () { fs[0].focus(); }, 30);
  }

  function hideModal(el) {
    if (!el) return;
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    if (activeModal === el) activeModal = null;
    if (lastFocused && lastFocused.focus) {
      lastFocused.focus();
      lastFocused = null;
    }
  }

  // ---------- Lightbox (with touch-swipe + dimensions readout) ----------
  var lbList = [],
    lbIdx = 0;

  function renderLb() {
    if (!lbList.length) return;
    var item = lbList[lbIdx];
    lbImg.src = item.src;
    lbImg.alt = item.caption || "";
    lbCap.textContent = item.caption || "";
    if (lbMeta) lbMeta.textContent = item.meta || "";
    lbCount.textContent =
      String(lbIdx + 1).padStart(2, "0") +
      " / " +
      String(lbList.length).padStart(2, "0");
    [
      lbList[(lbIdx + 1) % lbList.length],
      lbList[(lbIdx - 1 + lbList.length) % lbList.length],
    ].forEach(function (it) {
      if (it) {
        var pre = new Image();
        pre.src = it.src;
      }
    });
  }

  function openLb(group, idx) {
    var srcMap = window.__portfolioPhotos || {};
    lbList = srcMap[group] || [];
    if (!lbList.length || !lb) return;
    lbIdx = (idx + lbList.length) % lbList.length;
    renderLb();
    showModal(lb);
  }

  function closeLb() {
    hideModal(lb);
    if (lbImg) lbImg.removeAttribute("src");
  }

  function stepLb(d) {
    if (!lbList.length) return;
    lbIdx = (lbIdx + d + lbList.length) % lbList.length;
    renderLb();
  }

  document.addEventListener("click", function (e) {
    var ph = e.target.closest && e.target.closest(".ph.has[data-group]");
    if (!ph) return;
    openLb(ph.dataset.group, +ph.dataset.idx || 0);
  });
  if (lbPrev) lbPrev.addEventListener("click", function () { stepLb(-1); });
  if (lbNext) lbNext.addEventListener("click", function () { stepLb(1); });
  if (lbClose) lbClose.addEventListener("click", closeLb);
  if (lb) {
    lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLb();
    });
    // Touch swipe left / right inside lightbox
    var swX = null,
      swY = null;
    lb.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button")) return;
      swX = e.clientX;
      swY = e.clientY;
    });
    lb.addEventListener("pointerup", function (e) {
      if (swX === null) return;
      var dx = e.clientX - swX;
      var dy = e.clientY - swY;
      swX = null;
      swY = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        stepLb(dx < 0 ? 1 : -1);
      }
    });
  }

  // ---------- Photography Filter Tabs ----------
  var filterBar = document.getElementById("photo-filters");
  if (filterBar) {
    filterBar.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("button[data-filter]");
      if (!b) return;
      filterBar.querySelectorAll("button").forEach(function (btn) {
        var on = btn === b;
        btn.classList.toggle("on", on);
        btn.setAttribute("aria-pressed", String(on));
      });
      if (window.__filterPhotos) window.__filterPhotos(b.dataset.filter);
    });
  }

  // ---------- Blog Reader modal ----------
  var POSTS = {
    donut: {
      tag: "Graphics & Math",
      date: "29 September 2026",
      time: "3 min read",
      title: "How ASCII Donuts Really Work",
      html: [
        "<p>That spinning donut on the loader screen is pure trigonometry—no 3D engine, no textures, just a character grid and a single dot product per pixel.</p>",
        "<h3>1. Trace a circle, then sweep it</h3>",
        "<p>A torus starts as a circle of radius <code>R1</code> offset from the origin by <code>R2</code>. Spin one angle (<code>theta</code>) around the tube and another (<code>phi</code>) around the center axis, and you get every 3D point on the donut's surface.</p>",
        "<h3>2. Project with a z-buffer</h3>",
        "<p>Divide <code>x</code> and <code>y</code> by depth <code>z</code> to map 3D points onto 2D screen columns and rows. Keep an array of the closest depth (<code>1 / z</code>) per character cell so the back side never overwrites the front.</p>",
        "<h3>3. Shade with a luminance ramp</h3>",
        "<p>Take the dot product of each surface normal against a fixed light vector. Negative values sit in shadow; positive values index straight into an ordered character ramp from dimmest to densest:</p>",
        "<pre><code>const ramp = '.,-~:;=!*#$@';\nconst ch = ramp[Math.min(ramp.length - 1, Math.floor(lum * ramp.length))];</code></pre>",
        "<p>Want to experiment live? Open <strong>ASCII Donut Lab</strong> straight from Project 02 on the hero wheel.</p>",
      ].join(""),
    },
    fieldnotes: {
      tag: "Local AI",
      date: "10 October 2026",
      time: "4 min read",
      title: "Running Gemma 4 Vision Offline With Uncertainty Guardrails",
      html: [
        "<p>While building <strong>Fieldnotes</strong>, I wanted photo identification that works on trails with zero signal and never uploads personal photos to the cloud. Running <code>gemma4:e4b</code> locally through Ollama solved both problems—and immediately exposed a harder one: small vision models love sounding certain when they are guessing.</p>",
        "<h3>Don't trust the prompt alone</h3>",
        "<p>Asking a model to hedge helps, but code-enforced guardrails are what keep output honest. In <code>src/services/ai/schema.js</code>, every model response is validated after it arrives:</p>",
        "<ul>",
        "<li>Responses must match a strict JSON schema or get rejected for retry.</li>",
        "<li>Likelihoods are capped to three qualitative bands (<code>unlikely</code>, <code>possible</code>, <code>probable</code>)—never <em>certain</em>, and absolute words like \"definitely\" are stripped.</li>",
        "<li><code>probable</code> requires a usable photo, at least three visible features, and no equally likely rival.</li>",
        "<li>Species names require at least two cited visual features, and plants/fungi always carry a safety notice.</li>",
        "</ul>",
        "<p>Open weights make this kind of local, auditable, privacy-first app practical on an everyday laptop.</p>",
      ].join(""),
    },
    droplet: {
      tag: "UI & Motion",
      date: "26 December 2026",
      time: "3 min read",
      title: "A Morphing Water-Droplet Theme Switch With View Transitions",
      html: [
        "<p>A standard dark/light toggle snaps instantaneously. On this portfolio, clicking the toggle turns the button itself into a falling liquid teardrop that splashes across the page and ripples into the new theme.</p>",
        "<h3>Two layers working in lockstep</h3>",
        "<ul>",
        "<li><strong>Fall phase (canvas + cloned DOM button):</strong> a fixed-position clone detaches from the glass socket, morphs from rounded square to teardrop (<code>3% 50% 50% 50%</code> rotated <code>45deg</code>), stretches along a liquid neck strand, and accelerates to the center of the viewport.</li>",
        "<li><strong>Ripple phase (View Transitions + SVG filter):</strong> right on impact, <code>startViewTransition()</code> snapshots the page while a pre-baked radial normal map drives <code>feDisplacementMap</code> and concentric glossy wave crests directly over <code>::view-transition-image-pair(root)</code>.</li>",
        "</ul>",
        "<h3>Two gotchas worth knowing</h3>",
        "<p>First, composite a neutral <code>#808080</code> <code>feFlood</code> behind the displacement map so areas outside the growing wave rectangle stay completely undistorted. Second, initialize <code>t0</code> lazily inside the first <code>requestAnimationFrame</code> callback—because Chromium's frame timestamp can be slightly earlier than <code>performance.now()</code>, which would otherwise produce negative progress on frame 1.</p>",
      ].join(""),
    },
  };

  function openReader(id) {
    var post = POSTS[id];
    if (!post || !rd) return;
    rdTag.textContent = post.tag;
    rdDate.textContent = post.date;
    rdTime.textContent = post.time;
    rdTitle.textContent = post.title;
    rdBody.innerHTML = post.html;
    showModal(rd);
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-post]");
    if (!btn) return;
    e.preventDefault();
    openReader(btn.dataset.post);
  });
  if (rdClose) rdClose.addEventListener("click", function () { hideModal(rd); });
  if (rd) rd.addEventListener("click", function (e) { if (e.target === rd) hideModal(rd); });

  // ---------- Fieldnotes Case Study modal ----------
  window.__openCaseStudy = function () {
    if (cs) showModal(cs);
  };
  if (csClose) csClose.addEventListener("click", function () { hideModal(cs); });
  if (cs) {
    cs.addEventListener("click", function (e) {
      if (e.target === cs) hideModal(cs);
    });
  }

  // ---------- Live Interactive ASCII Donut Lab ----------
  var dlRaf = 0,
    dlRunning = false,
    dlA = 1.1,
    dlB = 0.5,
    dlLast = null;
  var dlOut = document.getElementById("dl-out");
  var dlSpeed = document.getElementById("dl-speed");
  var dlLight = document.getElementById("dl-light");
  var dlRamp = document.getElementById("dl-ramp");
  var dlToggle = document.getElementById("dl-toggle");
  var dlPaused = reduce;

  function renderDonutLab(A, B) {
    if (!dlOut) return;
    var COLS = 56,
      ROWS = 24,
      K1 = (COLS * 5 * 3) / (8 * 3),
      ramp = (dlRamp && dlRamp.value) || ".,-~:;=!*#$@",
      lAng = ((dlLight ? +dlLight.value : 0) * Math.PI) / 180,
      lx = Math.sin(lAng),
      ly = Math.cos(lAng),
      out = new Array(COLS * ROWS).fill(" "),
      zb = new Float32Array(COLS * ROWS),
      sA = Math.sin(A),
      cA = Math.cos(A),
      sB = Math.sin(B),
      cB = Math.cos(B);
    for (var th = 0; th < 6.2832; th += 0.08) {
      var ct = Math.cos(th),
        st = Math.sin(th),
        cx = 2 + ct,
        cy = st;
      for (var ph = 0; ph < 6.2832; ph += 0.032) {
        var cp = Math.cos(ph),
          sp = Math.sin(ph),
          x = cx * (cB * cp + sA * sB * sp) - cy * cA * sB,
          y = cx * (sB * cp - sA * cB * sp) + cy * cA * cB,
          z = 5 + cA * cx * sp + cy * sA,
          ooz = 1 / z,
          xp = (COLS / 2 + K1 * ooz * x) | 0,
          yp = (ROWS / 2 - K1 * ooz * y * 0.5) | 0;
        var nx = ct * (cB * cp + sA * sB * sp) - st * cA * sB,
          ny = ct * (sB * cp - sA * cB * sp) + st * cA * cB,
          nz = cA * ct * sp + st * sA,
          L = nx * (lx * 0.7) + ny * (ly * 0.7) - nz * 0.7;
        if (L > 0 && xp >= 0 && xp < COLS && yp >= 0 && yp < ROWS) {
          var idx = yp * COLS + xp;
          if (ooz > zb[idx]) {
            zb[idx] = ooz;
            var ci = Math.min(ramp.length - 1, Math.max(0, Math.floor(L * ramp.length)));
            out[idx] = ramp[ci];
          }
        }
      }
    }
    var s = "";
    for (var r = 0; r < ROWS; r++) s += out.slice(r * COLS, (r + 1) * COLS).join("") + "\n";
    dlOut.textContent = s;
  }

  function dlTick(t) {
    if (!dlRunning) return;
    if (dlLast === null) dlLast = t;
    var dt = Math.min(Math.max(0, (t - dlLast) / 1000), 0.05);
    dlLast = t;
    var spd = dlSpeed ? +dlSpeed.value : 1;
    if (!dlPaused) {
      dlA += dt * 1.1 * spd;
      dlB += dt * 0.65 * spd;
    }
    renderDonutLab(dlA, dlB);
    dlRaf = requestAnimationFrame(dlTick);
  }

  function openDonutLab() {
    if (!dl) return;
    showModal(dl);
    dlRunning = true;
    dlLast = null;
    if (dlToggle) dlToggle.textContent = dlPaused ? "Resume" : "Pause";
    renderDonutLab(dlA, dlB);
    dlRaf = requestAnimationFrame(dlTick);
  }
  function closeDonutLab() {
    dlRunning = false;
    cancelAnimationFrame(dlRaf);
    hideModal(dl);
  }
  window.__openDonutLab = openDonutLab;
  if (dlClose) dlClose.addEventListener("click", closeDonutLab);
  if (dl) dl.addEventListener("click", function (e) { if (e.target === dl) closeDonutLab(); });
  if (dlToggle) {
    dlToggle.addEventListener("click", function () {
      dlPaused = !dlPaused;
      dlToggle.textContent = dlPaused ? "Resume" : "Pause";
    });
  }
  [dlLight, dlRamp].forEach(function (inp) {
    if (inp) inp.addEventListener("input", function () { renderDonutLab(dlA, dlB); });
  });

  // ---------- Copy link button ----------
  document.querySelectorAll("[data-copy]").forEach(function (el) {
    el.addEventListener("click", function () {
      var val = el.dataset.copy;
      var orig = el.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(val)
          .then(function () {
            el.textContent = "Copied!";
            setTimeout(function () { el.textContent = orig; }, 1600);
          })
          .catch(function () {});
      }
    });
  });

  // ---------- Global keyboard shortcuts + Focus Trap ----------
  addEventListener("keydown", function (e) {
    if (!activeModal) return;
    if (e.key === "Escape") {
      if (activeModal === lb) closeLb();
      else if (activeModal === dl) closeDonutLab();
      else hideModal(activeModal);
      return;
    }
    if (activeModal === lb) {
      if (e.key === "ArrowRight") stepLb(1);
      else if (e.key === "ArrowLeft") stepLb(-1);
    }
    if (e.key === "Tab") {
      var fs = focusables(activeModal);
      if (!fs.length) return;
      var first = fs[0],
        last = fs[fs.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // ---------- Scroll-reveal entrance animations ----------
  var revEls = document.querySelectorAll(
    "main section .lbl, main section .big, .about-grid, .post, .contact-card",
  );
  if (!reduce && "IntersectionObserver" in window) {
    revEls.forEach(function (el) { el.classList.add("reveal"); });
    var revObs = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            obs.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
    );
    revEls.forEach(function (el) { revObs.observe(el); });
  }

  // ---------- Subtle desktop optical cursor reticle ----------
  var finePtr = matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (finePtr && !reduce) {
    var curEl = document.createElement("div");
    curEl.id = "opt-cursor";
    curEl.setAttribute("aria-hidden", "true");
    document.body.appendChild(curEl);
    var cx = -100,
      cy = -100,
      tx = -100,
      ty = -100,
      cShown = false;
    addEventListener(
      "pointermove",
      function (e) {
        tx = e.clientX;
        ty = e.clientY;
        if (!cShown) {
          cShown = true;
          curEl.style.opacity = "1";
        }
        var interactive = e.target.closest && e.target.closest("a, button, .ph.has, #evac");
        curEl.classList.toggle("hover", !!interactive);
      },
      { passive: true },
    );
    document.addEventListener("pointerleave", function () {
      curEl.style.opacity = "0";
      cShown = false;
    });
    (function curLoop() {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      curEl.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";
      requestAnimationFrame(curLoop);
    })();
  }
})();
