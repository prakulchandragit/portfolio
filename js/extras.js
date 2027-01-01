(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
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

  // ---------- Accurate Scroll-Spy ----------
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

  // ---------- Generalized Case Study modal (Fieldnotes & Kinetic Type) ----------
  var CASE_STUDIES = {
    fieldnotes: {
      meta: ["Case Study", "Offline-First PWA", "Open Source"],
      title: "Fieldnotes",
      html: [
        '<div class="cs-grid">',
        '<div class="cs-stat"><span>Model</span><strong>Gemma 4 E4B (Ollama)</strong></div>',
        '<div class="cs-stat"><span>Stack</span><strong>React 18 &middot; Vite 5</strong></div>',
        '<div class="cs-stat"><span>Privacy</span><strong>Zero cloud uploads</strong></div>',
        '<div class="cs-stat"><span>Tests</span><strong>guardrails.test.mjs</strong></div>',
        '</div>',
        '<h3>The problem</h3>',
        '<p>Trails rarely have cell signal, personal photos should stay on-device, and small vision-language models frequently sound confident when guessing look-alike species.</p>',
        '<h3>How it works</h3>',
        '<ul>',
        '<li><strong>Observe:</strong> capture or select a photo, add a short note, and answer up to three plain-language questions.</li>',
        '<li><strong>Analyze locally:</strong> sends the image to <code>gemma4:e4b</code> running on Ollama via Vite&rsquo;s <code>/ollama</code> proxy&mdash;no external API keys or cloud calls.</li>',
        '<li><strong>Code-enforced guardrails:</strong> <code>src/services/ai/schema.js</code> enforces strict JSON output, caps likelihoods to <code>unlikely</code> / <code>possible</code> / <code>probable</code> (never <em>certain</em>), strips absolute claims, requires visible features for species names, and adds standing plant/fungi safety notices.</li>',
        '<li><strong>Offline journal:</strong> quests and entries persist on-device; the service worker deliberately never caches Ollama responses.</li>',
        '</ul>',
        '<p><a class="btn-solid" href="https://github.com/prakulchandragit/fieldnotes" target="_blank" rel="noopener noreferrer">View Repo on GitHub &rarr;</a></p>',
        '<p class="cs-todo"><strong>Owner TODO:</strong> add screenshots/GIF, your role, and real-world test results (what you photographed, latency, and hardware) from the README&rsquo;s Real-world test section.</p>',
      ].join(""),
    },
    kinetic: {
      meta: ["Case Study", "Typography & Vector Engine", "Open Source"],
      title: "Kinetic Type Poster Generator",
      html: [
        '<div class="cs-grid">',
        '<div class="cs-stat"><span>Engine</span><strong>opentype.js &middot; Pure TS</strong></div>',
        '<div class="cs-stat"><span>Stack</span><strong>React 19 &middot; Vite 8 &middot; Tailwind 4</strong></div>',
        '<div class="cs-stat"><span>State</span><strong>Zustand + URL Hash (#k=)</strong></div>',
        '<div class="cs-stat"><span>Export</span><strong>A3 300 DPI PNG &middot; SVG</strong></div>',
        '</div>',
        '<h3>Core architecture</h3>',
        '<p>Everything renders from a single pure-TypeScript, DOM-free <code>Scene</code> pipeline&mdash;zero backend, zero login, and exact parity between live Canvas preview, PNG raster export, and vector SVG output:</p>',
        '<pre><code>text &rarr; glyph outlines (opentype.js) &rarr; arc-length resampling &rarr; effects &rarr; Scene\n  &boxvr;&rarr; Canvas 2D renderer (1&times; / 2&times; / 4&times; &amp; A3 300 DPI PNG)\n  &boxur;&rarr; SVG serializer (pure &lt;path&gt; geometry, zero &lt;text&gt;, zero font deps)</code></pre>',
        '<h3>Highlights</h3>',
        '<ul>',
        '<li><strong>Combinable effects:</strong> Wave, Distortion (bulge/pinch, twist, seeded fBM noise warp, slice/glitch), 3D Extrusion with normal-based shading, and pure-path ASCII fill using Space Mono Bold outlines.</li>',
        '<li><strong>Editorial typography:</strong> 6 bundled OFL static TTF display fonts (Syne ExtraBold, Anton, Archivo Black, Abril Fatface, Unbounded Black, Space Mono Bold) with auto-fit, tracking, and leading.</li>',
        '<li><strong>Exact colour &amp; determinism:</strong> Solid/linear/radial gradients in poster pixel coordinates, 8 curated palettes, <code>mulberry32</code> seeded randomness, and shareable <code>#k=</code> URL hash state.</li>',
        '<li><strong>Smooth UX:</strong> Interactive quality throttling while dragging sliders and seamless 360&deg; looping preview mode.</li>',
        '</ul>',
        '<p><a class="btn-solid" href="https://github.com/prakulchandragit/kinetic-type-poster" target="_blank" rel="noopener noreferrer">View Repo on GitHub &rarr;</a></p>',
        '<p class="cs-todo"><strong>Owner TODO:</strong> add a live Netlify demo URL and poster sample screenshots/GIFs if you deploy it.</p>',
      ].join(""),
    },
  };

  window.__openCaseStudy = function (key) {
    var data = CASE_STUDIES[key || "fieldnotes"];
    if (!cs || !data) return;
    var metaEl = cs.querySelector(".reader-meta");
    var titleEl = cs.querySelector("#cs-title");
    var bodyEl = cs.querySelector(".reader-body");
    if (metaEl) {
      metaEl.innerHTML =
        '<span class="rm-tag">' + data.meta[0] + '</span>' +
        '<span>' + data.meta[1] + '</span>' +
        '<span>' + data.meta[2] + '</span>';
    }
    if (titleEl) titleEl.textContent = data.title;
    if (bodyEl) bodyEl.innerHTML = data.html;
    showModal(cs);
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

  // ---------- 05 / Log: Curved 3D Optical Coverflow Carousel ----------
  var LOG_GAMES = [
    { cat: "game", title: "ROB RUN", status: "playing", sub: "Kefir \u00b7 2026", img: "images/log/robrun.webp", wide: true },
    { cat: "game", title: "Elden Ring: Shadow of the Erdtree", status: "playing", sub: "FromSoftware \u00b7 DLC", img: "images/log/elden-dlc.webp" },
    { cat: "game", title: "Valorant", status: "playing", sub: "Riot Games", img: "images/log/valorant.webp" },
    { cat: "game", title: "Death Stranding 2: On the Beach", status: "playing", sub: "Kojima Productions", img: "images/log/death-stranding-2.webp" },
    { cat: "game", title: "Grand Theft Auto VI", status: "upcoming", sub: "Rockstar Games", img: "images/log/gta6.webp" },
    { cat: "game", title: "The Last of Us", status: "played", sub: "Naughty Dog", img: "images/log/tlou.webp" },
    { cat: "game", title: "Control", status: "played", sub: "Remedy Entertainment", img: "images/log/control.webp" },
    { cat: "game", title: "Far Cry Primal", status: "played", sub: "Ubisoft", img: "images/log/farcry-primal.webp" },
    { cat: "game", title: "Sekiro: Shadows Die Twice", status: "played", sub: "FromSoftware", img: "images/log/sekiro.webp" },
    { cat: "game", title: "Cyberpunk 2077", status: "played", sub: "CD Projekt Red", img: "images/log/cyberpunk.webp" },
    { cat: "game", title: "Marvel\u2019s Spider-Man Remastered", status: "played", sub: "Insomniac Games", img: "images/log/spiderman.webp" },
    { cat: "game", title: "Death Stranding", status: "played", sub: "Kojima Productions", img: "images/log/death-stranding-1.webp" },
    { cat: "game", title: "Counter-Strike: Global Offensive", status: "played", sub: "Valve", img: "images/log/csgo.webp" },
    { cat: "game", title: "Counter-Strike 1.6", status: "played", sub: "Valve \u00b7 Classic", img: "images/log/cs16.webp" },
  ];
  var LOG_WATCH = [
    { cat: "movie", title: "Arrival", sub: "2016 \u00b7 Denis Villeneuve", img: "images/log/arrival.webp" },
    { cat: "movie", title: "Dune: Part One", sub: "2021 \u00b7 Denis Villeneuve", img: "images/log/dune1.webp" },
    { cat: "movie", title: "Dune: Part Two", sub: "2024 \u00b7 Denis Villeneuve", img: "images/log/dune2.webp" },
    { cat: "movie", title: "Dune: Part Three", sub: "2026 \u00b7 Denis Villeneuve", img: "images/log/dune3.webp" },
    { cat: "movie", title: "Coherence", sub: "2013 \u00b7 James Ward Byrkit", img: "images/log/coherence.webp" },
    { cat: "movie", title: "Prisoners", sub: "2013 \u00b7 Denis Villeneuve", img: "images/log/prisoners.webp" },
    { cat: "movie", title: "Backrooms", sub: "2026 \u00b7 Kane Parsons \u00b7 A24", img: "images/log/backrooms.webp" },
    { cat: "movie", title: "The Odyssey", sub: "2026 \u00b7 Christopher Nolan", img: "images/log/odyssey.webp" },
    { cat: "movie", title: "Obsession", sub: "2025/26 \u00b7 Curry Barker", img: "images/log/obsession.webp" },
    { cat: "anime", title: "The End of Evangelion", mal: "10/10", sub: "10/10 \u00b7 Completed", img: "images/log/eoe.webp" },
    { cat: "anime", title: "Fate/stay night: UBW S2", mal: "10/10", sub: "10/10 \u00b7 Completed", img: "images/log/fate-ubw.webp", wide: true },
    { cat: "anime", title: "Smoking Behind the Supermarket", mal: "10/10", sub: "10/10 \u00b7 Watching", img: "images/log/super-smoking.webp" },
    { cat: "anime", title: "Attack on Titan", mal: "9/10", sub: "9/10 \u00b7 Completed", img: "images/log/aot.webp" },
    { cat: "anime", title: "Neon Genesis Evangelion", mal: "9/10", sub: "9/10 \u00b7 Completed", img: "images/log/eva.webp" },
    { cat: "anime", title: "Cyberpunk: Edgerunners", mal: "9/10", sub: "9/10 \u00b7 Completed", img: "images/log/edgerunners.webp" },
    { cat: "anime", title: "Assassination Classroom", mal: "9/10", sub: "9/10 \u00b7 S1 & S2 Completed", img: "images/log/ansatsu.webp" },
    { cat: "anime", title: "Your Lie in April", mal: "9/10", sub: "9/10 \u00b7 Completed", img: "images/log/your-lie.webp" },
    { cat: "anime", title: "Komi Can\u2019t Communicate", mal: "9/10", sub: "9/10 \u00b7 S1 & S2 Completed", img: "images/log/komi.webp" },
    { cat: "anime", title: "Chainsaw Man", sub: "Anime \u00b7 Completed", img: "images/log/chainsaw-man.webp" },
    { cat: "anime", title: "Solo Leveling", sub: "Anime \u00b7 S1 & S2 Completed", img: "images/log/solo-leveling.webp" },
    { cat: "anime", title: "Zom 100: Bucket List of the Dead", sub: "Anime \u00b7 Completed", img: "images/log/zom100.webp" },
    { cat: "anime", title: "Frieren: Beyond Journey\u2019s End", sub: "Anime \u00b7 Completed", img: "images/log/frieren.webp" },
    { cat: "anime", title: "Jujutsu Kaisen", sub: "Anime \u00b7 Completed", img: "images/log/jjk.webp" },
    { cat: "anime", title: "Demon Slayer", sub: "Anime \u00b7 Completed", img: "images/log/demon-slayer.webp" },
    { cat: "anime", title: "Your Name.", sub: "Anime Movie \u00b7 Completed", img: "images/log/your-name.webp" },
    { cat: "anime", title: "Bocchi the Rock!", sub: "Anime \u00b7 Completed", img: "images/log/bocchi.webp" },
    { cat: "anime", title: "Dandadan", sub: "Anime \u00b7 Completed", img: "images/log/dandadan.webp" },
    { cat: "anime", title: "Spy \u00d7 Family", sub: "Anime \u00b7 Completed", img: "images/log/spy-family.webp" },
    { cat: "anime", title: "Tokyo Ghoul", mal: "7/10", sub: "7/10 \u00b7 Completed", img: "images/log/tokyo-ghoul.webp" },
    { cat: "anime", title: "Mob Psycho 100", sub: "Anime \u00b7 Watching (5/12)", img: "images/log/mob-psycho.webp" },
    { cat: "anime", title: "Gintama", sub: "Anime \u00b7 Watching (18/201)", img: "images/log/gintama.webp" },
    { cat: "anime", title: "Kill la Kill", sub: "Anime \u00b7 Watching (3/24)", img: "images/log/kill-la-kill.webp" },
  ];
  var LOG_ALL = LOG_GAMES.concat(LOG_WATCH);

  var deckShell = document.getElementById("log-deck");
  var deckStage = document.getElementById("deck-stage");
  var deckBadge = document.getElementById("deck-badge");
  var deckTitle = document.getElementById("deck-title");
  var deckSub = document.getElementById("deck-sub");
  var deckCount = document.getElementById("deck-count");
  var deckPrev = document.getElementById("deck-prev");
  var deckNext = document.getElementById("deck-next");
  var logFilters = document.getElementById("log-filters");

  function escHtml(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function deckBadgeHtml(item) {
    if (item.cat === "game") {
      if (item.status === "playing") return '<span class="poster-badge is-playing"><i aria-hidden="true"></i>Playing Now</span>';
      if (item.status === "upcoming") return '<span class="poster-badge is-upcoming">Upcoming</span>';
      return '<span class="poster-badge">Previously Played</span>';
    }
    if (item.mal === "10/10" || item.mal === "9/10") {
      return '<span class="poster-badge is-playing">&#9733; ' + escHtml(item.mal) + " &middot; Anime</span>";
    }
    if (item.cat === "anime") return '<span class="poster-badge is-upcoming">Anime</span>';
    return '<span class="poster-badge">Movie</span>';
  }

  var dkItems = [],
    dkCards = [],
    dkCur = 0,
    dkTarget = 0,
    dkActiveIdx = -1,
    dkRaf = 0,
    dkDragging = false,
    dkDragStartX = 0,
    dkDragStartTarget = 0,
    dkMoved = false;

  function dkClamp(v) {
    return Math.max(0, Math.min(Math.max(0, dkItems.length - 1), v));
  }

  function updateDeckHud(idx) {
    if (!dkItems.length) return;
    var item = dkItems[idx];
    if (deckBadge) deckBadge.innerHTML = deckBadgeHtml(item);
    if (deckTitle) deckTitle.textContent = item.title;
    if (deckSub) deckSub.textContent = item.sub;
    if (deckCount) {
      deckCount.textContent =
        String(idx + 1).padStart(2, "0") + " / " + String(dkItems.length).padStart(2, "0");
    }
  }

  function layoutDeck() {
    var n = dkCards.length;
    if (!n) return;
    var sw = (deckStage && deckStage.clientWidth) || innerWidth;
    var narrow = sw < 560;
    var spacing = narrow ? Math.max(106, sw * 0.3) : Math.min(162, sw * 0.21);
    var maxShown = narrow ? 2 : 3;
    var center = Math.round(dkCur);
    if (center !== dkActiveIdx) {
      dkActiveIdx = center;
      updateDeckHud(center);
    }

    for (var i = 0; i < n; i++) {
      var d = i - dkCur;
      var ad = Math.abs(d);
      var card = dkCards[i];
      if (ad > maxShown + 0.6) {
        card.style.opacity = "0";
        card.style.pointerEvents = "none";
        card.style.visibility = "hidden";
        continue;
      }
      card.style.visibility = "visible";
      card.style.pointerEvents = "auto";
      var sign = d < 0 ? -1 : 1;
      // Smooth non-linear curved rail: center pops forward, neighbors fan backward in 3D
      var x = d * spacing - sign * Math.pow(Math.min(ad, 3), 1.32) * (narrow ? 12 : 16);
      var z = ad < 0.01 ? 76 : 76 - Math.min(ad, 3.2) * (narrow ? 68 : 84);
      var ry = -Math.max(-44, Math.min(44, d * (narrow ? 24 : 26)));
      var sc = ad < 1 ? 1.04 - ad * 0.2 : Math.max(0.56, 0.84 - (ad - 1) * 0.12);
      var op = ad < 0.5 ? 1 : Math.max(0.18, 1 - Math.pow((ad - 0.3) / (maxShown + 0.4), 1.15));
      var br = ad < 0.25 ? 1 : Math.max(0.42, 0.86 - ad * 0.14);

      if (reduce) {
        ry = 0;
        z = -ad * 20;
      }

      card.style.transform =
        "translate3d(-50%, -50%, 0) translate3d(" +
        x.toFixed(1) +
        "px, 0px, " +
        z.toFixed(1) +
        "px) rotateY(" +
        ry.toFixed(2) +
        "deg) scale(" +
        sc.toFixed(3) +
        ")";
      card.style.opacity = op.toFixed(3);
      card.style.filter = "brightness(" + br.toFixed(2) + ")";
      card.style.zIndex = String(100 - Math.round(ad * 10));
      card.classList.toggle("is-center", i === center);
    }
  }

  function startDeckAnim() {
    if (dkRaf) return;
    function step() {
      var diff = dkTarget - dkCur;
      if (reduce || Math.abs(diff) < 0.004) {
        dkCur = dkTarget;
        layoutDeck();
        dkRaf = 0;
        return;
      }
      dkCur += diff * 0.14;
      layoutDeck();
      dkRaf = requestAnimationFrame(step);
    }
    dkRaf = requestAnimationFrame(step);
  }

  function goDeck(idx) {
    dkTarget = dkClamp(Math.round(idx));
    startDeckAnim();
  }

  function renderDeck(mode) {
    if (!deckStage) return;
    dkItems =
      mode === "games"
        ? LOG_GAMES
        : mode === "playing"
          ? LOG_GAMES.filter(function (g) { return g.status === "playing"; })
          : mode === "movies"
            ? LOG_WATCH.filter(function (w) { return w.cat === "movie"; })
            : mode === "anime"
              ? LOG_WATCH.filter(function (w) { return w.cat === "anime"; })
              : LOG_ALL;

    deckStage.innerHTML = "";
    dkCards = dkItems.map(function (item, idx) {
      var el = document.createElement("div");
      el.className = "deck-card" + (item.wide ? " is-wide" : "");
      if (item.wide) el.style.setProperty("--bg-img", "url('../" + item.img + "')");
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", item.title);
      el.innerHTML =
        '<img src="' + escHtml(item.img) + '" alt="' + escHtml(item.title) + ' poster" loading="lazy" decoding="async" />';
      el.addEventListener("click", function () {
        if (dkMoved) return;
        goDeck(idx);
      });
      deckStage.appendChild(el);
      return el;
    });

    dkCur = 0;
    dkTarget = 0;
    dkActiveIdx = -1;
    layoutDeck();
    updateDeckHud(0);
  }

  if (deckStage) {
    renderDeck("all");

    // Drag / swipe momentum
    deckStage.addEventListener("pointerdown", function (e) {
      dkDragging = true;
      dkMoved = false;
      dkDragStartX = e.clientX;
      dkDragStartTarget = dkTarget;
      deckStage.classList.add("dragging");
      if (deckStage.setPointerCapture) {
        try { deckStage.setPointerCapture(e.pointerId); } catch (err) {}
      }
    });
    deckStage.addEventListener("pointermove", function (e) {
      if (!dkDragging) return;
      var dx = e.clientX - dkDragStartX;
      if (Math.abs(dx) > 6) dkMoved = true;
      var pxPerCard = innerWidth < 640 ? 128 : 175;
      dkTarget = dkClamp(dkDragStartTarget - dx / pxPerCard);
      dkCur += (dkTarget - dkCur) * 0.45;
      layoutDeck();
    });
    function endDeckDrag() {
      if (!dkDragging) return;
      dkDragging = false;
      deckStage.classList.remove("dragging");
      dkTarget = dkClamp(Math.round(dkTarget));
      startDeckAnim();
      setTimeout(function () { dkMoved = false; }, 60);
    }
    deckStage.addEventListener("pointerup", endDeckDrag);
    deckStage.addEventListener("pointercancel", endDeckDrag);

    // Horizontal trackpad / mouse-wheel swipe turns the 3D rail smoothly
    deckStage.addEventListener(
      "wheel",
      function (e) {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();
        dkTarget = dkClamp(dkTarget + e.deltaX * 0.008);
        startDeckAnim();
        clearTimeout(deckStage.__snapT);
        deckStage.__snapT = setTimeout(function () {
          dkTarget = dkClamp(Math.round(dkTarget));
          startDeckAnim();
        }, 140);
      },
      { passive: false },
    );
  }

  if (deckPrev) deckPrev.addEventListener("click", function () { goDeck(dkTarget - 1); });
  if (deckNext) deckNext.addEventListener("click", function () { goDeck(dkTarget + 1); });

  if (deckShell) {
    deckShell.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goDeck(dkTarget - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goDeck(dkTarget + 1);
      }
    });
  }

  var steamWidget = document.getElementById("steam-widget");
  var steamLoaded = false;

  function renderSteam(data) {
    if (!steamWidget) return;
    if (!data || data.error) {
      steamWidget.innerHTML =
        '<div class="sr-head">' +
        '<span class="sr-signal"><i aria-hidden="true"></i>Steam</span>' +
        '<span class="sr-meta">Offline</span>' +
        "</div>" +
        '<div class="sr-note"><strong>Signal unavailable.</strong> ' +
        escHtml((data && data.error) || "Could not reach Steam right now.") +
        "</div>";
      return;
    }
    if (!data.configured) {
      steamWidget.innerHTML =
        '<div class="sr-head">' +
        '<span class="sr-signal"><i aria-hidden="true"></i>Steam</span>' +
        '<span class="sr-meta">Unconfigured</span>' +
        "</div>" +
        '<div class="sr-note">Add <code>STEAM_API_KEY</code> and <code>STEAM_ID</code> in Netlify env vars to stream live activity.</div>';
      return;
    }

    var p = data.profile || {};
    var np = data.nowPlaying;
    var recent = (data.recentGames || []).slice(0, np ? 3 : 4);
    var stateCls = np ? " is-ingame" : p.stateCode > 0 ? " is-online" : "";
    var signalTxt = np ? "In-Game" : p.state || "Offline";

    var html =
      '<div class="sr-head">' +
      '<span class="sr-signal' + stateCls + '"><i aria-hidden="true"></i>Steam &middot; ' + escHtml(signalTxt) + "</span>" +
      (p.url
        ? '<a class="sr-meta" href="' + escHtml(p.url) + '" target="_blank" rel="noopener noreferrer">Profile &#8599;</a>'
        : '<span class="sr-meta">Live</span>') +
      "</div>";

    html +=
      '<a class="sr-profile" href="' + escHtml(p.url || "#") + '" target="_blank" rel="noopener noreferrer">' +
      (p.avatar ? '<img class="sr-avatar" src="' + escHtml(p.avatar) + '" alt="' + escHtml(p.name) + ' Steam avatar" loading="lazy" />' : "") +
      '<div style="min-width:0">' +
      '<div class="sr-name">' + escHtml(p.name || "Steam") + "</div>" +
      '<div class="sr-sub">' + (np ? "Playing live" : escHtml(p.state || "Offline")) + "</div>" +
      "</div></a>";

    if (np) {
      html +=
        '<a class="sr-now" href="https://store.steampowered.com/app/' +
        encodeURIComponent(np.appid) +
        '/" target="_blank" rel="noopener noreferrer">' +
        '<img src="' + escHtml(np.header) + '" alt="' + escHtml(np.name) + '" />' +
        '<div class="sr-now-body">' +
        '<div class="sr-now-kicker">&#9679; Now Playing</div>' +
        '<div class="sr-now-title">' + escHtml(np.name) + "</div>" +
        "</div></a>";
    } else {
      html +=
        '<div class="sr-idle">Not currently in-game &mdash; latest sessions below.</div>';
    }

    if (recent.length) {
      html +=
        '<div class="sr-recent-wrap">' +
        '<div class="sr-recent-lbl">Recently Played &middot; 2W</div>' +
        '<div class="sr-recent">' +
        recent
          .map(function (g) {
            return (
              '<a class="sr-row" href="https://store.steampowered.com/app/' +
              encodeURIComponent(g.appid) +
              '/" target="_blank" rel="noopener noreferrer">' +
              '<img src="' + escHtml(g.header) + '" alt="" loading="lazy" />' +
              '<span class="sr-row-name">' + escHtml(g.name) + "</span>" +
              '<span class="sr-row-hrs">' + escHtml(g.hours2Weeks) + "h</span>" +
              "</a>"
            );
          })
          .join("") +
        "</div></div>";
    }

    steamWidget.innerHTML = html;
  }

  function loadSteam() {
    if (!steamWidget || steamLoaded) return;
    steamLoaded = true;
    fetch("/.netlify/functions/steam")
      .then(function (r) {
        if (!r.ok) throw new Error("not-deployed");
        return r.json();
      })
      .then(renderSteam)
      .catch(function () {
        steamWidget.innerHTML =
          '<div class="sr-head">' +
          '<span class="sr-signal is-online"><i aria-hidden="true"></i>Steam</span>' +
          '<span class="sr-meta">Local</span>' +
          "</div>" +
          '<div class="sr-note"><strong>Live on prakul.tech</strong><br/>' +
          "Shows live game status, avatar &amp; recent playtime once served by Netlify Functions.</div>";
      });
  }

  if (steamWidget) {
    if ("IntersectionObserver" in window) {
      var steamObs = new IntersectionObserver(
        function (entries, obs) {
          entries.forEach(function (en) {
            if (en.isIntersecting) {
              loadSteam();
              obs.unobserve(en.target);
            }
          });
        },
        { rootMargin: "200px 0px" },
      );
      steamObs.observe(steamWidget);
    } else {
      loadSteam();
    }
  }

  if (logFilters) {
    logFilters.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("button[data-log]");
      if (!b) return;
      logFilters.querySelectorAll("button").forEach(function (btn) {
        var on = btn === b;
        btn.classList.toggle("on", on);
        btn.setAttribute("aria-pressed", String(on));
      });
      renderDeck(b.dataset.log);
    });
  }

  addEventListener("resize", layoutDeck, { passive: true });

  // ---------- Scroll-reveal entrance animations ----------
  var revEls = document.querySelectorAll(
    "main section .lbl, main section .big, .about-grid, .post, .deck-shell, .steam-rail, .contact-card",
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
