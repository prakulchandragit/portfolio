(function () {
  var bar = document.getElementById("scroll-bar");
  var lb = document.getElementById("lightbox");
  var lbImg = document.getElementById("lb-img");
  var lbCap = document.getElementById("lb-cap");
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

  // ---------- Scroll progress hairline ----------
  function updBar() {
    if (!bar) return;
    var h = document.documentElement.scrollHeight - innerHeight;
    var p = h > 0 ? Math.max(0, Math.min(1, scrollY / h)) : 0;
    bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
  }
  addEventListener("scroll", updBar, { passive: true });
  addEventListener("resize", updBar, { passive: true });
  updBar();

  // ---------- Active navbar link scroll-spy ----------
  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll('header nav.links a[href^="#"]'),
  );
  var spyTargets = navLinks
    .map(function (a) {
      var id = a.getAttribute("href").slice(1);
      return { a: a, el: document.getElementById(id) };
    })
    .filter(function (x) {
      return !!x.el;
    });

  function setActive(id) {
    navLinks.forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("href") === "#" + id);
    });
  }
  if ("IntersectionObserver" in window && spyTargets.length) {
    var visMap = {};
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          visMap[en.target.id] = en.isIntersecting ? en.intersectionRatio : 0;
        });
        var best = null,
          bestR = 0;
        spyTargets.forEach(function (x) {
          var r = visMap[x.el.id] || 0;
          if (r > bestR) {
            bestR = r;
            best = x.el.id;
          }
        });
        if (best) setActive(best);
      },
      { threshold: [0.15, 0.35, 0.6], rootMargin: "-15% 0px -35% 0px" },
    );
    spyTargets.forEach(function (x) {
      spy.observe(x.el);
    });
  }
  setActive("work");

  // ---------- Back to top buttons ----------
  document.querySelectorAll("[data-scroll-top]").forEach(function (el) {
    el.addEventListener("click", function () {
      if (window.__smoothScrollTo) window.__smoothScrollTo(0);
      else window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  // ---------- Lightbox for Album & Photography ----------
  var lbList = [],
    lbIdx = 0;

  function renderLb() {
    if (!lbList.length) return;
    var item = lbList[lbIdx];
    lbImg.src = item.src;
    lbImg.alt = item.caption || "";
    lbCap.textContent = item.caption || "";
    lbCount.textContent =
      String(lbIdx + 1).padStart(2, "0") +
      " / " +
      String(lbList.length).padStart(2, "0");
    // Preload neighbors for instant switching
    var nextItem = lbList[(lbIdx + 1) % lbList.length];
    var prevItem = lbList[(lbIdx - 1 + lbList.length) % lbList.length];
    [nextItem, prevItem].forEach(function (it) {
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
    lb.classList.add("open");
    lb.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
  }

  function closeLb() {
    if (!lb) return;
    lb.classList.remove("open");
    lb.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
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
        "<p>That same idea powers the hero wheel on this site—rendering real Three.js meshes to an offscreen canvas and sampling luminance into live ASCII characters whenever you click a shape.</p>",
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
    rd.classList.add("open");
    rd.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
  }

  function closeReader() {
    if (!rd) return;
    rd.classList.remove("open");
    rd.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-post]");
    if (!btn) return;
    e.preventDefault();
    openReader(btn.dataset.post);
  });
  if (rdClose) rdClose.addEventListener("click", closeReader);
  if (rd) {
    rd.addEventListener("click", function (e) {
      if (e.target === rd) closeReader();
    });
  }

  // ---------- Copy GitHub handle button ----------
  document.querySelectorAll("[data-copy]").forEach(function (el) {
    el.addEventListener("click", function () {
      var val = el.dataset.copy;
      var orig = el.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(function () {
          el.textContent = "Copied!";
          setTimeout(function () { el.textContent = orig; }, 1600);
        }).catch(function () {});
      }
    });
  });

  // ---------- Global keyboard shortcuts for modals ----------
  addEventListener("keydown", function (e) {
    if (lb && lb.classList.contains("open")) {
      if (e.key === "Escape") closeLb();
      else if (e.key === "ArrowRight") stepLb(1);
      else if (e.key === "ArrowLeft") stepLb(-1);
    } else if (rd && rd.classList.contains("open")) {
      if (e.key === "Escape") closeReader();
    }
  });
})();
