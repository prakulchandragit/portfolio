(function () {
  var sec = document.getElementById("about"),
    cv = document.getElementById("evac"),
    stage = cv ? cv.parentNode : null,
    tagsEl = document.getElementById("tags"),
    tele = document.getElementById("tele"),
    mode = document.getElementById("mode");
  if (!sec || !cv || !stage) return;

  var visible = false,
    typedOnce = false,
    pattern = 0,
    curTheme = document.documentElement.dataset.theme === "light" ? "light" : "dark",
    yaw = 0,
    energy = 0,
    pulse = 0,
    tx = 0,
    ty = 0,
    px = 0,
    py = 0,
    lpx = null,
    lpy = null,
    active = -1,
    acc = 0;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NAMES = ["About", "Album", "Blog", "Photos", "Work", "Contact"];

  var r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  var scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
  cam.position.z = 11.2;

  var obj = new THREE.Group(),
    shell = new THREE.Group();
  scene.add(obj);
  obj.add(shell);
  shell.scale.y = 1.35;

  var og = new THREE.OctahedronGeometry(1.65, 0);
  var body = new THREE.Mesh(
    og,
    new THREE.MeshBasicMaterial({
      color: 0x7a4cff,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
    }),
  );
  var edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(og),
    new THREE.LineBasicMaterial({ color: 0xb078ff }),
  );
  shell.add(body);
  shell.add(edges);

  var core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.48, 1),
    new THREE.MeshBasicMaterial({ color: 0xfd400c, wireframe: true }),
  );
  obj.add(core);

  var rings = [2.3, 2.8, 3.28].map(function (rad, k) {
    var m = new THREE.Mesh(
      new THREE.RingGeometry(rad, rad + 0.036, 6),
      new THREE.MeshBasicMaterial({
        color: k === 1 ? 0xfd400c : k === 2 ? 0x5a8cff : 0xb078ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      }),
    );
    m.rotation.x = 1.1 + k * 0.35;
    m.rotation.y = k * 0.6;
    scene.add(m);
    return m;
  });

  var tags = NAMES.map(function () {
    var d = document.createElement("div");
    d.className = "tag mono";
    tagsEl.appendChild(d);
    return d;
  });

  function pad(n, l) {
    n = Math.abs(n).toFixed(1);
    while (n.length < l) n = "0" + n;
    return n;
  }

  function labels() {
    tags.forEach(function (d, k) {
      d.textContent =
        "P" +
        (k + 1) +
        " \u00b7 " +
        NAMES[k] +
        " \u00b7 " +
        pad(k * 60, 5) +
        "\u00b0 \u00b7 " +
        (k === active ? "LOCK" : "TRK");
      d.classList.toggle("on", k === active);
    });
  }

  function size() {
    var w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h) return;
    r.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    var R = Math.min(w, h) * 0.31;
    var rx = Math.min(w * 0.35, R * 1.12);
    var ry = Math.min(h * 0.32, R * 0.92);
    var cy = h * 0.45;
    tags.forEach(function (d, k) {
      var a = (k * Math.PI) / 3;
      d.style.left = w / 2 + rx * Math.sin(a) + "px";
      d.style.top = cy + ry * Math.cos(a) + "px";
    });
  }

  // Palette matches the rest of the portfolio in both dark & light themes
  function applyColors() {
    var light = curTheme === "light";
    var accent = light ? 0xe5380a : 0xfd400c;
    var violet = light ? 0x6a42e8 : 0xb078ff;
    var blue = light ? 0x3a6cff : 0x5a8cff;

    if (pattern === 0) {
      edges.material.color.setHex(violet);
      body.material.color.setHex(light ? 0x6a42e8 : 0x7a4cff);
      body.material.opacity = light ? 0.1 : 0.15;
      core.material.color.setHex(accent);
      rings[0].material.color.setHex(violet);
      rings[1].material.color.setHex(accent);
      rings[2].material.color.setHex(blue);
    } else {
      edges.material.color.setHex(accent);
      body.material.color.setHex(accent);
      body.material.opacity = light ? 0.08 : 0.12;
      core.material.color.setHex(blue);
      rings[0].material.color.setHex(accent);
      rings[1].material.color.setHex(blue);
      rings[2].material.color.setHex(violet);
    }
    if (visible) r.render(scene, cam);
  }

  function setPattern(p) {
    pattern = p;
    if (mode) mode.classList.toggle("on", !!p);
    applyColors();
  }

  window.__aboutTheme = function (next) {
    curTheme = next === "light" ? "light" : "dark";
    applyColors();
  };

  if (mode) {
    mode.addEventListener("click", function () {
      setPattern(1 - pattern);
      pulse = 1;
    });
  }
  cv.addEventListener("click", function () {
    setPattern(1 - pattern);
    pulse = 1;
  });

  stage.addEventListener("pointermove", function (e) {
    var rect = stage.getBoundingClientRect();
    px = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    py = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    if (lpx !== null)
      energy = Math.min(
        1.5,
        energy + Math.hypot(e.clientX - lpx, e.clientY - lpy) / 300,
      );
    lpx = e.clientX;
    lpy = e.clientY;
  });
  stage.addEventListener("pointerleave", function () {
    lpx = null;
    lpy = null;
  });

  // ---------- Typewriter intro for the About text ----------
  var typed = [
      [sec.querySelector(".left h3"), 28],
      [sec.querySelector(".left p"), 18],
    ].filter(function (x) {
      return !!x[0];
    }),
    run = 0;

  typed.forEach(function (x) {
    var el = x[0];
    el.dataset.full = el.textContent.trim();
    el.innerHTML = '<span></span><span style="visibility:hidden"></span>';
  });

  function setN(el, n) {
    var f = el.dataset.full;
    el.firstChild.textContent = f.slice(0, n);
    el.lastChild.textContent = f.slice(n);
  }

  function type() {
    if (typedOnce) return;
    typedOnce = true;
    var id = ++run,
      k = 0,
      start = null;
    typed.forEach(function (x) {
      x[0].classList.remove("flash", "typing");
      setN(x[0], reduce ? x[0].dataset.full.length : 0);
    });
    if (reduce || !typed.length) return;
    function frame(t) {
      if (id !== run) return;
      if (start === null) start = t + 250;
      var el = typed[k][0],
        len = el.dataset.full.length,
        n = Math.max(0, Math.floor((t - start) / typed[k][1]));
      el.classList.add("typing");
      setN(el, Math.min(n, len));
      if (n >= len) {
        el.classList.remove("typing");
        k++;
        start = t + 220;
        if (k === typed.length) {
          typed.forEach(function (x) {
            x[0].classList.add("flash");
          });
          setTimeout(function () {
            typed.forEach(function (x) {
              x[0].classList.remove("flash");
            });
          }, 1500);
          return;
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Keep text readable before scrolling into view; trigger typing once visible
  if (!reduce) {
    typed.forEach(function (x) {
      setN(x[0], 0);
    });
  } else {
    typed.forEach(function (x) {
      setN(x[0], x[0].dataset.full.length);
    });
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) size();
      },
      { rootMargin: "150px 0px" },
    ).observe(sec);

    new IntersectionObserver(
      function (entries, obs) {
        if (entries[0].isIntersecting) {
          type();
          obs.disconnect();
        }
      },
      { threshold: 0.2 },
    ).observe(sec);
  } else {
    visible = true;
    type();
  }

  addEventListener("resize", size, { passive: true });
  if ("ResizeObserver" in window) {
    new ResizeObserver(size).observe(stage);
  }

  labels();
  applyColors();
  size();

  var last = performance.now();
  function loop(t) {
    var dt = Math.min(Math.max(0, (t - last) / 1000), 0.05);
    last = t;
    if (visible) {
      energy *= Math.pow(0.08, dt);
      pulse *= Math.pow(0.02, dt);
      var spin = reduce ? 0.15 : 0.5 + energy * 4;
      yaw += spin * dt;
      tx += (py * 0.45 - tx) * Math.min(1, dt * 4);
      ty += (px * 0.45 - ty) * Math.min(1, dt * 4);
      obj.rotation.y = yaw + ty;
      obj.rotation.x = 0.25 + tx;
      obj.position.x = px * 0.22;
      obj.position.y = 0.2 + -py * 0.14;
      core.scale.setScalar(1 + 0.18 * Math.sin(t * 0.004) + pulse * 0.9);
      rings.forEach(function (m, k) {
        m.rotation.z += dt * (k % 2 ? -0.5 : 0.4) * (1 + k * 0.3 + energy * 3);
        m.scale.setScalar(1 + pulse * 0.14);
        m.position.copy(obj.position);
      });
      r.render(scene, cam);
      acc += dt;
      if (acc > 0.1) {
        acc = 0;
        var th = (((yaw * 57.2958) % 360) + 360) % 360,
          a = Math.floor(((th + 30) % 360) / 60);
        if (a !== active) {
          active = a;
          labels();
        }
        if (tele) {
          tele.innerHTML =
            "<span>\u03b8 +" +
            pad(th, 5) +
            "\u00b0</span><span>\u03c9 +" +
            Math.round(spin * 57.2958) +
            "\u00b0/s</span><span>DET " +
            ("0" + (a + 1)) +
            "/06</span><span>" +
            (pattern ? "PATTERN ORANGE" : "PATTERN VIOLET") +
            "</span>";
        }
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
