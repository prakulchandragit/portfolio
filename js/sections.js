(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches,
    cars = [],
    q = false;
  var sp = [0.1, -0.05, 0.14, -0.08];

  // Photography gallery: 46 images (29 landscape, 17 portrait; 19 Series 02, 15 Series 03).
  // Real orientation metadata only — no invented locations or camera EXIF, no pixel dimensions shown.
  var RAW_PHOTOS = [
    ["images/photography/2.webp", 2200, 1467, "s1"],
    ["images/photography/3.webp", 2200, 1467, "s1"],
    ["images/photography/4.webp", 2200, 1467, "s1"],
    ["images/photography/5.webp", 2200, 1466, "s1"],
    ["images/photography/6.webp", 2200, 1467, "s1"],
    ["images/photography/7.webp", 2200, 1467, "s1"],
    ["images/photography/8.webp", 2200, 1467, "s1"],
    ["images/photography/9.webp", 2200, 1467, "s1"],
    ["images/photography/10.webp", 2200, 1238, "s1"],
    ["images/photography/11.webp", 2200, 1467, "s1"],
    ["images/photography/12.webp", 2200, 1467, "s1"],
    ["images/photography/13.webp", 2200, 1467, "s1"],
    ["images/photography/14.webp", 2400, 1600, "s2"],
    ["images/photography/15.webp", 1600, 2400, "s2"],
    ["images/photography/16.webp", 1600, 2400, "s2"],
    ["images/photography/17.webp", 1600, 2400, "s2"],
    ["images/photography/18.webp", 1600, 2400, "s2"],
    ["images/photography/19.webp", 1485, 2227, "s2"],
    ["images/photography/20.webp", 1600, 2400, "s2"],
    ["images/photography/21.webp", 1600, 2400, "s2"],
    ["images/photography/22.webp", 1600, 2400, "s2"],
    ["images/photography/23.webp", 1600, 2400, "s2"],
    ["images/photography/24.webp", 1600, 2400, "s2"],
    ["images/photography/25.webp", 1600, 2400, "s2"],
    ["images/photography/26.webp", 2400, 1600, "s2"],
    ["images/photography/27.webp", 2400, 1600, "s2"],
    ["images/photography/28.webp", 1600, 2400, "s2"],
    ["images/photography/29.webp", 1600, 2400, "s2"],
    ["images/photography/30.webp", 1600, 2400, "s2"],
    ["images/photography/31.webp", 1600, 2400, "s2"],
    ["images/photography/32.webp", 1600, 2400, "s2"],
    ["images/photography/33.webp", 2400, 1600, "s3"],
    ["images/photography/34.webp", 2400, 1600, "s3"],
    ["images/photography/35.webp", 2400, 1600, "s3"],
    ["images/photography/36.webp", 2400, 1600, "s3"],
    ["images/photography/37.webp", 2400, 1600, "s3"],
    ["images/photography/38.webp", 2400, 1600, "s3"],
    ["images/photography/39.webp", 2400, 1600, "s3"],
    ["images/photography/40.webp", 2400, 1600, "s3"],
    ["images/photography/41.webp", 2400, 1600, "s3"],
    ["images/photography/42.webp", 2400, 1600, "s3"],
    ["images/photography/43.webp", 2400, 1600, "s3"],
    ["images/photography/44.webp", 1600, 2400, "s3"],
    ["images/photography/45.webp", 2400, 1600, "s3"],
    ["images/photography/46.webp", 2400, 1600, "s3"],
    ["images/photography/47.webp", 2400, 1600, "s3"],
  ];

  var landCount = 0;
  var portCount = 0;
  var PHOTO_META = RAW_PHOTOS.map(function (it) {
    var orient = it[2] > it[1] ? "portrait" : "landscape";
    var alt =
      orient === "portrait"
        ? "Portrait photograph " + ++portCount + " by Prakul Chandra"
        : "Landscape photograph " + ++landCount + " by Prakul Chandra";
    return {
      src: it[0],
      w: it[1],
      h: it[2],
      set: it[3],
      orient: orient,
      alt: alt,
      label: orient === "portrait" ? "Portrait" : "Landscape",
    };
  });

  var PHOTOS = {
    photography: PHOTO_META,
  };
  window.__portfolioPhotos = PHOTOS;

  // Keep filter button counts synced to real merged dataset
  var filterBar = document.getElementById("photo-filters");
  if (filterBar) {
    var s2Count = PHOTO_META.filter(function (x) { return x.set === "s2"; }).length;
    var s3Count = PHOTO_META.filter(function (x) { return x.set === "s3"; }).length;
    var counts = {
      all: "All \u00b7 " + PHOTO_META.length,
      landscape: "Landscape \u00b7 " + landCount,
      portrait: "Portrait \u00b7 " + portCount,
      s2: "Series 02 \u00b7 " + s2Count,
      s3: "Series 03 \u00b7 " + s3Count,
    };
    filterBar.querySelectorAll("button[data-filter]").forEach(function (b) {
      if (counts[b.dataset.filter]) b.textContent = counts[b.dataset.filter];
    });
  }

  function renderCarousel(c, list) {
    var tr = c.tr,
      secId = c.sec.id,
      loop = c.loop && list.length >= 4 && !reduce,
      sets = loop ? 3 : 1,
      cards = [];
    tr.innerHTML = "";
    c.el.classList.toggle("loop", loop);
    for (var s = 0; s < sets; s++) {
      for (var i = 0; i < list.length; i++) {
        var item = list[i];
        var d = document.createElement("div");
        d.className = "card";
        d.dataset.s = sp[i % 4];
        if (s) d.setAttribute("aria-hidden", "true");
        d.innerHTML =
          '<div class="ph has" data-group="' +
          secId +
          '" data-idx="' +
          i +
          '" role="button" tabindex="' +
          (s ? -1 : 0) +
          '" aria-label="Open ' +
          item.alt +
          '"><img src="' +
          item.src +
          '" width="' +
          item.w +
          '" height="' +
          item.h +
          '" alt="' +
          item.alt +
          '" loading="lazy" decoding="async"></div>';
        tr.appendChild(d);
        cards.push(d);
      }
    }
    c.cards = cards;
    c.n = list.length;
    c.activeLoop = loop;
    c.pos = -1;
    tr.scrollLeft = 0;
  }

  document.querySelectorAll(".car").forEach(function (el) {
    var sec = el.closest("section"),
      secId = sec.id,
      tr = el.querySelector(".track"),
      c = {
        tr: tr,
        cards: [],
        auto: el.classList.contains("auto"),
        sec: sec,
        el: el,
        loop: el.classList.contains("wide"),
        activeLoop: false,
        n: 0,
        pos: -1,
        hold: 0,
        hover: false,
      };
    renderCarousel(c, PHOTOS[secId] || []);

    el.querySelectorAll(".ctl button").forEach(function (b) {
      b.onclick = function () {
        if (!c.cards.length) return;
        c.hold = 1500;
        tr.scrollBy({
          left: +b.dataset.d * (c.cards[0].offsetWidth + 20),
          behavior: reduce ? "instant" : "smooth",
        });
      };
    });

    if (c.loop) {
      var pause = function () {
        c.hold = 1500;
      };
      tr.addEventListener("pointerenter", function () { c.hover = true; });
      tr.addEventListener("pointerleave", function () { c.hover = false; });
      ["pointerdown", "touchstart", "wheel", "focusin"].forEach(function (ev) {
        tr.addEventListener(ev, pause, { passive: true });
      });
    }
    cars.push(c);
  });

  // Expose filter helper for Photography tabs
  window.__filterPhotos = function (mode) {
    var base = PHOTO_META;
    var filtered =
      mode === "landscape"
        ? base.filter(function (x) { return x.orient === "landscape"; })
        : mode === "portrait"
          ? base.filter(function (x) { return x.orient === "portrait"; })
          : mode === "s2"
            ? base.filter(function (x) { return x.set === "s2"; })
            : mode === "s3"
              ? base.filter(function (x) { return x.set === "s3"; })
              : base;
    PHOTOS.photography = filtered;
    cars.forEach(function (c) {
      if (c.sec.id === "photography") renderCarousel(c, filtered);
    });
    req();
  };

  // Keyboard support (Enter / Space) on gallery cards
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var ph = e.target && e.target.closest && e.target.closest(".ph.has[data-group]");
    if (!ph) return;
    e.preventDefault();
    ph.click();
  });

  // Continuous scroll ONLY when reduced-motion is OFF
  if (!reduce) {
    var SPEED = 42,
      lastT = null;
    function run(t) {
      if (lastT === null) lastT = t;
      var dt = Math.min(Math.max(0, t - lastT), 50);
      lastT = t;
      cars.forEach(function (c) {
        if (!c.activeLoop || c.cards.length <= c.n) return;
        var setW = c.cards[c.n].offsetLeft - c.cards[0].offsetLeft;
        if (setW <= 0) return;
        if (c.pos < 0) {
          c.pos = setW;
          c.tr.scrollLeft = setW;
        }
        var sr = c.sec.getBoundingClientRect();
        if (sr.bottom < 0 || sr.top > innerHeight) return;
        var held = c.hover || c.hold > 0;
        if (c.hold > 0) c.hold = Math.max(0, c.hold - dt);
        if (held || Math.abs(c.tr.scrollLeft - c.pos) > 2) c.pos = c.tr.scrollLeft;
        else c.pos += (SPEED * dt) / 1000;
        var p = c.pos;
        if (p >= 2 * setW) p -= setW;
        else if (p <= 1) p += setW;
        if (p !== c.pos || !held) {
          c.pos = p;
          c.tr.scrollLeft = p;
        }
      });
      requestAnimationFrame(run);
    }
    requestAnimationFrame(run);
  }

  function upd() {
    q = false;
    document.body.classList.toggle("scrolled", scrollY > 40);
    var vh = innerHeight;
    cars.forEach(function (c) {
      if (c.auto && !reduce && innerWidth >= 720) {
        var sr = c.sec.getBoundingClientRect(),
          pr = Math.max(0, Math.min(1, (vh - sr.top) / (vh + sr.height)));
        c.tr.scrollLeft = pr * Math.max(0, c.tr.scrollWidth - c.tr.clientWidth);
      }
      if (reduce) return;
      var r = c.tr.getBoundingClientRect();
      if (r.bottom < -300 || r.top > vh + 300) return;
      var o = Math.max(-420, Math.min(420, r.top + r.height / 2 - vh / 2));
      c.cards.forEach(function (el) {
        el.style.transform = "translate3d(0," + (o * el.dataset.s).toFixed(1) + "px,0)";
        el.firstChild.style.setProperty("--py", (-o * 0.06).toFixed(1) + "px");
      });
    });
  }
  function req() {
    if (!q) {
      q = true;
      requestAnimationFrame(upd);
    }
  }
  addEventListener("scroll", req, { passive: true });
  addEventListener("resize", req, { passive: true });
  upd();
})();
