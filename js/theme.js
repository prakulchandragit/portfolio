(function () {
  var root = document.documentElement,
    btn = document.getElementById("theme-toggle"),
    tools = btn ? btn.closest(".tools") : null,
    reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var filterEl = document.getElementById("water-ripple"),
    dispImg = document.getElementById("wr-disp-img"),
    dispMap = document.getElementById("wr-disp"),
    crestImg = document.getElementById("wr-crest-img"),
    crestAlpha = document.getElementById("wr-crest-alpha");

  var XLINK = "http://www.w3.org/1999/xlink";
  var CREST_U = 0.72; // normalized radius (0..1) of the leading water wave crest in our generated maps
  var busy = false;
  var maps = null;

  // Live canvas for the liquid neck strand, trailing micro-droplets, and fallback ripple
  var fx = document.createElement("canvas");
  fx.id = "water-fx";
  fx.setAttribute("aria-hidden", "true");
  document.body.appendChild(fx);
  var ctx = fx.getContext("2d");

  function cur() {
    return root.dataset.theme === "light" ? "light" : "dark";
  }

  function label() {
    var light = cur() === "light";
    btn.setAttribute(
      "aria-label",
      light ? "Switch to dark mode" : "Switch to light mode",
    );
    btn.setAttribute("aria-pressed", String(light));
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = light ? "#eef0f8" : "#05030d";
  }

  function apply(next) {
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch (e) {}
    if (window.__heroTheme) window.__heroTheme(next); // shader + ASCII colour
    if (window.__aboutTheme) window.__aboutTheme(next); // About 3D wireframe colour
    label();
  }

  function easeOutCubic(t) {
    var c = Math.max(0, Math.min(1, t));
    return 1 - Math.pow(1 - c, 3);
  }

  function easeInOutCubic(t) {
    var c = Math.max(0, Math.min(1, t));
    return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function sizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    fx.width = Math.max(1, Math.round(innerWidth * dpr));
    fx.height = Math.max(1, Math.round(innerHeight * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function syncFilterBounds() {
    if (!filterEl) return;
    filterEl.setAttribute("x", "0");
    filterEl.setAttribute("y", "0");
    filterEl.setAttribute("width", String(innerWidth));
    filterEl.setAttribute("height", String(innerHeight));
  }

  function setHref(el, url) {
    if (!el) return;
    el.setAttribute("href", url);
    el.setAttributeNS(XLINK, "xlink:href", url);
  }

  // Build radial concentric wave normal map + glossy specular crest overlay once
  function buildMaps() {
    if (maps) return maps;
    var S = 512,
      half = S / 2;
    var rings = [
      { u: CREST_U, w: 0.052, amp: 1.0 },
      { u: 0.56, w: 0.048, amp: 0.64 },
      { u: 0.42, w: 0.043, amp: 0.38 },
      { u: 0.29, w: 0.038, amp: 0.2 },
    ];

    var dCanvas = document.createElement("canvas");
    dCanvas.width = S;
    dCanvas.height = S;
    var dCtx = dCanvas.getContext("2d");
    var dData = dCtx.createImageData(S, S);
    var dd = dData.data;

    var cCanvas = document.createElement("canvas");
    cCanvas.width = S;
    cCanvas.height = S;
    var cCtx = cCanvas.getContext("2d");
    var cData = cCtx.createImageData(S, S);
    var cd = cData.data;

    // Upper-left light direction for realistic 3D liquid specular highlights
    var lx = -0.6,
      ly = -0.8;

    for (var y = 0; y < S; y++) {
      var dy = (y + 0.5 - half) / half;
      for (var x = 0; x < S; x++) {
        var dx = (x + 0.5 - half) / half;
        var u = Math.hypot(dx, dy);
        var idx = (y * S + x) * 4;

        if (u < 0.0001 || u > 0.99) {
          dd[idx] = 128;
          dd[idx + 1] = 128;
          dd[idx + 2] = 128;
          dd[idx + 3] = 255;
          continue;
        }

        var nx = dx / u,
          ny = dy / u;
        var slope = 0;
        var highlight = 0;
        var trough = 0;
        var rim = 0;

        for (var i = 0; i < rings.length; i++) {
          var rg = rings[i];
          var d = (u - rg.u) / rg.w;
          if (Math.abs(d) > 3.2) continue;
          var env = Math.exp(-d * d);
          // Smooth wave derivative: pulls inward on one side and pushes outward on the other
          slope += -Math.sin(d * 2.15) * env * rg.amp;
          // Crisp glossy crest highlight along the wave peak
          var peak = Math.exp(-Math.pow((u - rg.u) / (rg.w * 0.28), 2));
          rim += peak * rg.amp;
          // Subtle shaded trough right behind the crest for liquid depth
          var tr = Math.exp(-Math.pow((u - (rg.u - rg.w * 0.55)) / (rg.w * 0.38), 2));
          trough += tr * rg.amp;
          var dir = nx * lx + ny * ly;
          highlight += peak * (0.55 + 0.45 * Math.max(0, dir)) * rg.amp;
        }

        // Gentle circular edge fade so displacement stays strictly neutral at map border
        var edge = u > 0.88 ? Math.max(0, 1 - (u - 0.88) / 0.1) : 1;
        slope = Math.max(-1, Math.min(1, slope * edge));

        dd[idx] = Math.round(128 + nx * slope * 127);
        dd[idx + 1] = Math.round(128 + ny * slope * 127);
        dd[idx + 2] = 128;
        dd[idx + 3] = 255;

        // Specular crest RGB + alpha (subtle icy-blue / violet glass water sheen)
        var lightA = Math.min(1, highlight * 0.88 + rim * 0.18) * edge;
        var darkA = Math.min(1, trough * 0.24) * edge;
        var totalA = lightA + darkA * (1 - lightA);

        if (totalA > 0.002) {
          var lw = lightA / totalA;
          var cr = lerp(12, 232, lw);
          var cg = lerp(10, 240, lw);
          var cb = lerp(34, 255, lw);
          var tint = Math.min(1, rim * 0.55) * edge * (0.5 - 0.5 * (nx * lx + ny * ly));
          cr = lerp(cr, 186, tint * 0.45);
          cg = lerp(cg, 152, tint * 0.45);
          cb = lerp(cb, 255, tint * 0.45);

          cd[idx] = Math.round(cr);
          cd[idx + 1] = Math.round(cg);
          cd[idx + 2] = Math.round(cb);
          cd[idx + 3] = Math.round(Math.min(1, totalA) * 255);
        }
      }
    }

    dCtx.putImageData(dData, 0, 0);
    cCtx.putImageData(cData, 0, 0);

    maps = {
      disp: dCanvas.toDataURL("image/png"),
      crest: cCanvas.toDataURL("image/png"),
    };
    setHref(dispImg, maps.disp);
    setHref(crestImg, maps.crest);
    return maps;
  }

  function updateRippleFilter(cx, cy, radius, dispScale, crestOpacity) {
    if (!dispMap || !dispImg || !crestImg || !crestAlpha) return;
    var halfSize = Math.max(36, radius / CREST_U);
    var x = (cx - halfSize).toFixed(1);
    var y = (cy - halfSize).toFixed(1);
    var sz = (halfSize * 2).toFixed(1);

    dispImg.setAttribute("x", x);
    dispImg.setAttribute("y", y);
    dispImg.setAttribute("width", sz);
    dispImg.setAttribute("height", sz);

    crestImg.setAttribute("x", x);
    crestImg.setAttribute("y", y);
    crestImg.setAttribute("width", sz);
    crestImg.setAttribute("height", sz);

    dispMap.setAttribute("scale", dispScale.toFixed(1));
    crestAlpha.setAttribute(
      "values",
      "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 " +
        Math.max(0, Math.min(1, crestOpacity)).toFixed(3) +
        " 0",
    );
  }

  function resetFilter() {
    updateRippleFilter(innerWidth / 2, innerHeight / 2, 0, 0, 0);
    root.classList.remove("water-vt");
    root.style.removeProperty("--r");
  }

  // Create a fixed-position visual copy of the toggle button that literally morphs into a teardrop and falls
  function createDropButton(b, toDark) {
    var el = document.createElement("div");
    el.className = "drop-btn " + (toDark ? "to-dark" : "to-light");
    el.setAttribute("aria-hidden", "true");
    el.style.left = b.left + "px";
    el.style.top = b.top + "px";
    el.style.width = b.width + "px";
    el.style.height = b.height + "px";

    var body = document.createElement("span");
    body.className = "drop-body";
    el.appendChild(body);

    // Clone the actual active SVG icons inside #theme-toggle so the button itself visibly falls
    btn.querySelectorAll("svg").forEach(function (svg) {
      el.appendChild(svg.cloneNode(true));
    });

    document.body.appendChild(el);
    return { el: el, body: body, svgs: el.querySelectorAll("svg") };
  }

  function drawNeck(sx, syTop, x, y, w, alpha, toDark) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(sx - w, syTop);
    ctx.quadraticCurveTo(lerp(sx, x, 0.5) - w * 0.25, lerp(syTop, y, 0.55), x - w * 0.45, y);
    ctx.lineTo(x + w * 0.45, y);
    ctx.quadraticCurveTo(lerp(sx, x, 0.5) + w * 0.25, lerp(syTop, y, 0.55), sx + w, syTop);
    ctx.closePath();
    var ng = ctx.createLinearGradient(sx, syTop, x, y);
    if (toDark) {
      ng.addColorStop(0, "rgba(155, 130, 255, 0.22)");
      ng.addColorStop(1, "rgba(18, 12, 42, 0.92)");
    } else {
      ng.addColorStop(0, "rgba(255, 255, 255, 0.35)");
      ng.addColorStop(1, "rgba(218, 228, 255, 0.95)");
    }
    ctx.fillStyle = ng;
    ctx.fill();
    ctx.restore();
  }

  // Phase 1: The toggle button itself morphs into a glossy teardrop, stretches free, and falls to impact
  function playButtonDrop(b, sx, sy, ix, iy, toDark, onImpact) {
    sizeCanvas();
    fx.style.display = "block";
    if (tools) tools.classList.add("empty");

    var drop = createDropButton(b, toDark);
    var t0 = null;
    var MORPH = 180; // ms button softens into a teardrop and pulls down slightly
    var FALL = 410; // ms gravity fall to impact point
    var TOTAL = MORPH + FALL;
    var cleaned = false;

    function cleanupDrop() {
      if (cleaned) return;
      cleaned = true;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      fx.style.display = "none";
      if (drop.el.parentNode) drop.el.parentNode.removeChild(drop.el);
    }

    function dropPos(p) {
      var u = Math.max(0, Math.min(1, p));
      var px = lerp(sx, ix, easeOutCubic(u * 0.92 + 0.08 * u));
      var py = lerp(sy + 18, iy, u * u); // gravity acceleration
      return { x: px, y: py };
    }

    function applyBodyStyle(m, toDarkMode) {
      // Morph rounded square (6px) -> teardrop pointing upward tail (3% 50% 50% 50% rotated 45deg)
      var tl = lerp(14, 3, m);
      var rest = lerp(14, 50, m);
      drop.body.style.borderRadius =
        tl.toFixed(1) + "% " + rest.toFixed(1) + "% " + rest.toFixed(1) + "% " + rest.toFixed(1) + "%";
      drop.body.style.transform = "rotate(" + (45 * m).toFixed(2) + "deg)";
      drop.body.style.setProperty("--gloss", (m * 0.95).toFixed(3));

      if (toDarkMode) {
        drop.body.style.background =
          "radial-gradient(circle at 36% 32%, rgba(165, 140, 255, " +
          (0.18 + 0.72 * m).toFixed(2) +
          "), rgba(32, 22, 74, " +
          (0.86 + 0.1 * m).toFixed(2) +
          ") 55%, rgba(8, 5, 22, 0.98) 100%)";
        drop.body.style.borderColor = "rgba(195, 178, 255, " + (0.18 + 0.6 * m).toFixed(2) + ")";
        drop.body.style.boxShadow =
          "0 10px 30px rgba(0, 0, 0, 0.45), 0 0 " +
          (14 + 22 * m).toFixed(0) +
          "px rgba(130, 95, 255, " +
          (0.2 + 0.42 * m).toFixed(2) +
          "), inset 0 -4px 12px rgba(120, 170, 255, " +
          (0.12 + 0.36 * m).toFixed(2) +
          ")";
      } else {
        drop.body.style.background =
          "radial-gradient(circle at 36% 32%, rgba(255, 255, 255, 1), rgba(220, 232, 255, 0.96) 58%, rgba(155, 182, 248, 0.92) 100%)";
        drop.body.style.borderColor = "rgba(255, 255, 255, " + (0.55 + 0.4 * m).toFixed(2) + ")";
        drop.body.style.boxShadow =
          "0 10px 30px rgba(40, 30, 120, 0.25), 0 0 " +
          (14 + 24 * m).toFixed(0) +
          "px rgba(185, 210, 255, " +
          (0.35 + 0.45 * m).toFixed(2) +
          "), inset 0 -4px 12px rgba(255, 255, 255, 0.8)";
      }
    }

    function frame(now) {
      try {
        if (t0 === null) t0 = now;
        var elapsed = Math.max(0, now - t0);
        ctx.clearRect(0, 0, innerWidth, innerHeight);

        if (elapsed < MORPH) {
          var m = Math.max(0, Math.min(1, elapsed / MORPH));
          var em = easeInOutCubic(m);
          var pullY = em * 18;
          var scaleX = lerp(1, 0.68, em);
          var scaleY = lerp(1, 0.82, em);

          applyBodyStyle(em, toDark);
          drawNeck(sx, b.bottom - 3, sx, sy + pullY - 8, lerp(11, 4.5, em), Math.sin(m * Math.PI) * 0.9, toDark);

          drop.el.style.transform =
            "translate3d(0px, " + pullY.toFixed(1) + "px, 0) scale(" + scaleX.toFixed(3) + ", " + scaleY.toFixed(3) + ")";
          requestAnimationFrame(frame);
          return;
        }

        var p = Math.max(0, Math.min(1, (elapsed - MORPH) / FALL));
        var pos = dropPos(p);
        var prev = dropPos(Math.max(0, p - 0.04));
        var vx = pos.x - prev.x;
        var vy = pos.y - prev.y;
        var speed = Math.hypot(vx, vy);
        var angleDeg = speed > 0.01 ? (Math.atan2(-vx, vy) * 180) / Math.PI : 0;

        // Keep morph complete and stretch dynamically as fall speed picks up
        applyBodyStyle(1, toDark);
        if (p < 0.18) {
          var np = 1 - p / 0.18;
          drawNeck(sx, b.bottom - 3, pos.x, pos.y - 10, 4.5 * np, np * 0.65, toDark);
        }

        // Subtle trailing liquid beads behind the falling button
        if (p > 0.12 && p < 0.94) {
          for (var k = 1; k <= 2; k++) {
            var tp = Math.max(0, p - k * 0.06);
            var tpos = dropPos(tp);
            ctx.save();
            ctx.globalAlpha = (0.48 - k * 0.16) * (1 - p * 0.25);
            ctx.fillStyle = toDark
              ? "rgba(170, 150, 255, 0.9)"
              : "rgba(232, 242, 255, 0.95)";
            ctx.beginPath();
            ctx.arc(tpos.x, tpos.y, Math.max(1.8, 5.2 - k * 1.4), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        // Soft glowing water surface target right as the button approaches impact
        if (p > 0.62) {
          var gp = (p - 0.62) / 0.38;
          var rg = ctx.createRadialGradient(ix, iy, 0, ix, iy, 40 + gp * 38);
          rg.addColorStop(
            0,
            toDark
              ? "rgba(155, 130, 255, " + (gp * 0.35).toFixed(3) + ")"
              : "rgba(255, 255, 255, " + (gp * 0.55).toFixed(3) + ")",
          );
          rg.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(ix, iy, 78, 0, Math.PI * 2);
          ctx.fill();
        }

        var dx = pos.x - sx;
        var dy = pos.y - sy;
        var stretch = 1 + Math.min(0.32, p * 0.3);
        var scaleX = 0.68 / Math.sqrt(stretch);
        var scaleY = 0.82 * stretch;

        drop.el.style.transform =
          "translate3d(" +
          dx.toFixed(1) +
          "px, " +
          dy.toFixed(1) +
          "px, 0) rotate(" +
          angleDeg.toFixed(2) +
          "deg) scale(" +
          scaleX.toFixed(3) +
          ", " +
          scaleY.toFixed(3) +
          ")";

        // Keep the moon/sun icon readable & subtly nestled inside the falling teardrop
        for (var j = 0; j < drop.svgs.length; j++) {
          drop.svgs[j].style.transform =
            "rotate(" + (-angleDeg * 0.7).toFixed(2) + "deg) scale(" + lerp(1, 0.8, p).toFixed(3) + ")";
        }

        if (elapsed < TOTAL) {
          requestAnimationFrame(frame);
        } else {
          // Remove clone & clear canvas BEFORE startViewTransition snapshots the page
          cleanupDrop();
          onImpact();
        }
      } catch (err) {
        cleanupDrop();
        restoreButton(false);
        busy = false;
      }
    }

    requestAnimationFrame(frame);
  }

  function restoreButton(animate) {
    if (tools) tools.classList.remove("empty");
    if (animate) {
      btn.classList.remove("refill");
      void btn.offsetWidth;
      btn.classList.add("refill");
    }
  }

  // Fallback expanding water ripple rings on canvas if View Transitions API is unavailable
  function playCanvasRipple(ix, iy, maxR, toDark, onDone) {
    sizeCanvas();
    fx.style.display = "block";
    var t0 = null;
    var D = 1150;

    function frame(now) {
      if (t0 === null) t0 = now;
      var t = Math.max(0, Math.min(1, (now - t0) / D));
      var r = easeOutCubic(t) * maxR;
      ctx.clearRect(0, 0, innerWidth, innerHeight);

      var rings = [1, 0.78, 0.58, 0.4];
      for (var i = 0; i < rings.length; i++) {
        var rr = r * rings[i];
        if (rr < 4) continue;
        var a = (1 - t) * (0.65 - i * 0.14);
        ctx.beginPath();
        ctx.arc(ix, iy, rr, 0, Math.PI * 2);
        ctx.lineWidth = Math.max(1.5, (1 - i * 0.2) * (1 - t * 0.65) * 6);
        ctx.strokeStyle = toDark
          ? "rgba(180, 160, 255, " + a.toFixed(3) + ")"
          : "rgba(255, 255, 255, " + a.toFixed(3) + ")";
        ctx.stroke();
      }

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, innerWidth, innerHeight);
        fx.style.display = "none";
        onDone();
      }
    }
    requestAnimationFrame(frame);
  }

  btn.addEventListener("click", function () {
    if (busy) return;
    var next = cur() === "light" ? "dark" : "light";
    var toDark = next === "dark";

    if (reduce) {
      apply(next);
      return;
    }

    busy = true;
    btn.classList.remove("refill");

    var b = btn.getBoundingClientRect();
    var sx = b.left + b.width / 2;
    var sy = b.top + b.height / 2;
    // Impact smoothly near the center of the viewport so the ripple sweeps over the entire page
    var ix = innerWidth < 720 ? lerp(sx, innerWidth * 0.5, 0.55) : lerp(sx, innerWidth * 0.5, 0.85);
    var iy = innerHeight * 0.48;
    var maxR =
      Math.hypot(Math.max(ix, innerWidth - ix), Math.max(iy, innerHeight - iy)) + 120;

    if (!document.startViewTransition) {
      playButtonDrop(b, sx, sy, ix, iy, toDark, function () {
        apply(next);
        playCanvasRipple(ix, iy, maxR, toDark, function () {
          restoreButton(true);
          busy = false;
        });
      });
      return;
    }

    // Pre-generate the concentric water displacement + specular highlight textures
    buildMaps();
    syncFilterBounds();

    playButtonDrop(b, sx, sy, ix, iy, toDark, function () {
      root.style.setProperty("--tx", ix + "px");
      root.style.setProperty("--ty", iy + "px");
      root.style.setProperty("--r", "0px");
      root.classList.add("water-vt");
      updateRippleFilter(ix, iy, 28, 0, 0);

      var vt = document.startViewTransition(function () {
        apply(next);
      });

      vt.ready
        .then(function () {
          var t0 = null;
          var D = innerWidth < 720 ? 1100 : 1400; // full-page ripple duration in ms
          var peakDisp = innerWidth < 720 ? 34 : 52;

          // Keep the View Transition pseudo-element tree alive for the full ripple duration
          if (root.animate) {
            root.animate(
              [{ opacity: 1 }, { opacity: 1 }],
              { duration: D + 40, pseudoElement: "::view-transition-old(root)" },
            );
          }

          function step(now) {
            if (t0 === null) t0 = now;
            var t = Math.max(0, Math.min(1, (now - t0) / D));
            var r = easeOutCubic(t) * maxR;
            var ramp = Math.min(1, t / 0.08);
            var decay = Math.pow(1 - t, 1.35);
            var dispScale = ramp * decay * peakDisp;
            var crestOpacity = ramp * Math.pow(1 - t, 1.1) * 0.92;

            root.style.setProperty("--r", r.toFixed(1) + "px");
            updateRippleFilter(ix, iy, Math.max(24, r), dispScale, crestOpacity);

            if (t < 1) {
              requestAnimationFrame(step);
            }
          }
          requestAnimationFrame(step);
        })
        .catch(function () {});

      vt.finished.finally(function () {
        resetFilter();
        restoreButton(true);
        busy = false;
      });
    });
  });

  // Keep filter bounds matched to viewport on resize
  addEventListener("resize", syncFilterBounds, { passive: true });

  // Nav glow: the lit edge follows the cursor inside each box
  document
    .querySelectorAll("header .brand, header nav.links, header .tools, .site-foot")
    .forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", e.clientX - r.left + "px");
        el.style.setProperty("--my", e.clientY - r.top + "px");
      });
      el.addEventListener("pointerleave", function () {
        el.style.removeProperty("--mx");
        el.style.removeProperty("--my");
      });
    });

  document.querySelectorAll("header nav.links a").forEach(function (a) {
    var t = a.textContent.trim();
    a.setAttribute("aria-label", t);
    a.innerHTML =
      '<span class="roll"><span>' +
      t +
      '</span><span aria-hidden="true">' +
      t +
      "</span></span>";
  });

  label();
})();
