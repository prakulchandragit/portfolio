(function () {
  var stage = document.getElementById("stage"),
    glc = document.getElementById("gl"),
    ac = document.getElementById("ascii"),
    hint = document.getElementById("hint"),
    workEl = document.getElementById("work");
  if (!stage || !glc || !ac) return;

  var asciiColor =
    getComputedStyle(document.documentElement).getPropertyValue("--ascii").trim() || "#fd400c";
  var actx = ac.getContext("2d");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var isDark = document.documentElement.dataset.theme !== "light";

  // Remove redundant #bg canvas if present — single WebGLRenderer draws BOTH shader & 3D wheel!
  var oldBg = document.getElementById("bg");
  if (oldBg) oldBg.style.display = "none";

  // ---------- Single merged WebGLRenderer (cuts GPU contexts from 3 -> 2) ----------
  var renderer = new THREE.WebGLRenderer({
    canvas: glc,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(dpr, 1.75));
  renderer.autoClear = false;

  // Fullscreen neon liquid background scene
  var bgScene = new THREE.Scene(),
    bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  var bgU = {
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uPinch: { value: 0 },
    uClick: { value: 99 },
    uCenter: { value: new THREE.Vector2(0, 0) },
    uFade: { value: 0 },
    uTheme: { value: isDark ? 0 : 1 },
  };
  bgScene.add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: bgU,
        depthWrite: false,
        depthTest: false,
        vertexShader:
          "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: [
          "precision highp float;varying vec2 vUv;uniform float uTime,uAspect,uPinch,uClick,uFade,uTheme;uniform vec2 uCenter;",
          "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
          "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
          " return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}",
          "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*vn(p);p=p*2.02+vec2(3.1,1.7);a*=.5;}return v;}",
          "void main(){",
          " vec2 p=(vUv-.5)*vec2(uAspect,1.)*2.;float vig=dot(p,p);",
          " vec2 d=p-uCenter;float r2=dot(d,d);",
          " p+=d*uPinch*1.8*exp(-r2*2.5);",
          " float ring=exp(-pow((sqrt(r2)-uClick*1.6)*5.,2.))*exp(-uClick*1.8);",
          " float t=uTime;vec2 q=p*0.75;",
          " vec2 a=vec2(fbm(q+t*.13),fbm(q+vec2(5.2,1.3)-t*.11));",
          " vec2 b=vec2(fbm(q+3.*a+vec2(1.7,9.2)+t*.09),fbm(q+3.*a+vec2(8.3,2.8)-t*.07));",
          " float f=fbm(q+3.*b);",
          " float glow=pow(1.-abs(f-.5)*2.,7.);",
          " vec3 vio=vec3(.45,.20,.92),amb=vec3(.96,.28,.10),lav=vec3(.78,.70,.98);",
          " vec3 neon=mix(mix(vio,lav,smoothstep(.22,.56,f)),amb,smoothstep(.58,.92,f)*.72);",
          " float e=clamp(glow*1.05+.06*length(a),0.,1.);",
          " vec3 dk=vec3(.02,.012,.05)+neon*(glow*1.05+.06*length(a));",
          " vec3 lt=mix(vec3(.93,.94,.97),neon*.62+.20,e*.58);",
          " vec3 col=mix(dk,lt,uTheme);",
          " col+=amb*ring*.42+vio*abs(uPinch)*exp(-r2*4.)*.42;",
          " col*=1.-.09*vig;",
          " gl_FragColor=vec4(col*(1.-uFade),1.);}",
        ].join("\n"),
      }),
    ),
  );

  // ---------- 3D Shapes Scene ----------
  var scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.z = 10;
  scene.add(new THREE.AmbientLight(0xffffff, 0.58));
  var key = new THREE.DirectionalLight(0xffffff, 1.05);
  key.position.set(3, 4.5, 6);
  scene.add(key);
  var fill = new THREE.DirectionalLight(0xf2f0ff, 0.42);
  fill.position.set(-3, 1.5, 4);
  scene.add(fill);
  var rim = new THREE.DirectionalLight(0xd2caf0, 0.58);
  rim.position.set(-4, -2, -3);
  scene.add(rim);

  // Stylized sculpted 3D Pokémon models (matte vinyl finish, zero external assets)
  function mkMat(color, opts) {
    return new THREE.MeshStandardMaterial(
      Object.assign(
        {
          color: color,
          roughness: 0.46,
          metalness: 0.08,
          transparent: true,
          opacity: 1,
        },
        opts || {},
      ),
    );
  }

  function addEye(parent, x, y, z, irisColor, rx, ry, rz, pupilScale) {
    var eg = new THREE.Group();
    eg.position.set(x, y, z);
    if (rx || ry || rz) eg.rotation.set(rx || 0, ry || 0, rz || 0);
    var iris = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), mkMat(irisColor, { roughness: 0.18, metalness: 0.1 }));
    iris.scale.set(0.9, 1.05, 0.55);
    var glint = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), mkMat(0xffffff, { roughness: 0.1, emissive: 0xffffff, emissiveIntensity: 0.45 }));
    glint.position.set(-0.028, 0.035, 0.048);
    if (pupilScale) {
      var pup = new THREE.Mesh(new THREE.SphereGeometry(0.045 * pupilScale, 10, 8), mkMat(0x14112b, { roughness: 0.2 }));
      pup.scale.set(0.6, 1.1, 0.5);
      pup.position.set(0, 0, 0.045);
      eg.add(pup);
    }
    eg.add(iris, glint);
    parent.add(eg);
    return eg;
  }

  function collectMats(group) {
    var arr = [];
    group.traverse(function (o) {
      if (o.material) {
        if (Array.isArray(o.material)) arr = arr.concat(o.material);
        else arr.push(o.material);
      }
    });
    return arr;
  }

  function buildBulbasaur() {
    var g = new THREE.Group();
    var skin = mkMat(0x5eb89e);
    var spot = mkMat(0x2d6e58);
    var bulbMain = mkMat(0x419e5c, { roughness: 0.42 });
    var bulbDark = mkMat(0x2e7544, { roughness: 0.45 });
    var claw = mkMat(0xf2f0ff);

    // Body
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 22), skin);
    body.scale.set(1.06, 0.72, 1.08);
    body.position.set(0, -0.14, -0.04);
    g.add(body);

    // Head
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 28, 22), skin);
    head.scale.set(1.16, 0.86, 0.92);
    head.position.set(0, 0.08, 0.52);
    g.add(head);

    // Ears
    [-1, 1].forEach(function (s) {
      var ear = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 16), skin);
      ear.position.set(s * 0.34, 0.46, 0.44);
      ear.rotation.set(-0.22, 0, -s * 0.45);
      g.add(ear);
    });

    // Forehead & body spots
    [
      [0.0, 0.42, 0.78, 0.11, 0.07],
      [0.32, 0.08, 0.2, 0.1, 0.1],
      [-0.36, 0.04, 0.08, 0.12, 0.09],
      [0.24, -0.04, -0.45, 0.11, 0.08],
    ].forEach(function (sp) {
      var m = new THREE.Mesh(new THREE.SphereGeometry(sp[3], 12, 10), spot);
      m.scale.set(1.1, 0.38, sp[4] / sp[3]);
      m.position.set(sp[0], sp[1], sp[2]);
      g.add(m);
    });

    // Eyes & smile
    addEye(g, -0.27, 0.11, 0.92, 0xc82b12, 0, -0.35, 0.18, 0.8);
    addEye(g, 0.27, 0.11, 0.92, 0xc82b12, 0, 0.35, -0.18, 0.8);
    var smile = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.018, 8, 20, Math.PI * 0.85), mkMat(0x1f4739));
    smile.position.set(0, -0.08, 0.94);
    smile.rotation.set(0.2, 0, Math.PI * 1.075);
    g.add(smile);

    // Legs + claws
    [
      [-0.38, -0.46, 0.32],
      [0.38, -0.46, 0.32],
      [-0.4, -0.46, -0.32],
      [0.4, -0.46, -0.32],
    ].forEach(function (lp) {
      var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.42, 16), skin);
      leg.position.set(lp[0], lp[1], lp[2]);
      g.add(leg);
      [-0.06, 0, 0.06].forEach(function (cx) {
        var c = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.08, 8), claw);
        c.position.set(lp[0] + cx, lp[1] - 0.18, lp[2] + 0.16);
        c.rotation.x = Math.PI / 2;
        g.add(c);
      });
    });

    // Sculpted layered dorsal bulb
    var pts = [
      new THREE.Vector2(0.02, -0.02),
      new THREE.Vector2(0.46, 0.08),
      new THREE.Vector2(0.54, 0.34),
      new THREE.Vector2(0.42, 0.62),
      new THREE.Vector2(0.2, 0.82),
      new THREE.Vector2(0.01, 0.94),
    ];
    var bulb = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), bulbMain);
    bulb.position.set(0, 0.18, -0.18);
    bulb.rotation.x = -0.26;
    g.add(bulb);
    for (var p = 0; p < 4; p++) {
      var a = (p * Math.PI) / 2 + Math.PI / 4;
      var petal = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.68, 12), p % 2 ? bulbDark : bulbMain);
      petal.scale.set(0.65, 1, 1.15);
      petal.position.set(Math.sin(a) * 0.24, 0.56, -0.22 + Math.cos(a) * 0.24);
      petal.rotation.set(Math.cos(a) * 0.36 - 0.22, a, -Math.sin(a) * 0.36);
      g.add(petal);
    }

    g.scale.setScalar(0.96);
    g.position.y = -0.04;
    return { mesh: g, r0: 1.24 };
  }

  function buildPikachu() {
    var g = new THREE.Group();
    var yellow = mkMat(0xffd23f, { roughness: 0.42 });
    var dark = mkMat(0x261c16, { roughness: 0.36 });
    var cheek = mkMat(0xfd400c, { roughness: 0.35 });
    var stripe = mkMat(0x7a4b24, { roughness: 0.5 });

    // Body
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 22), yellow);
    body.scale.set(0.96, 1.12, 0.86);
    body.position.set(0, -0.26, 0);
    g.add(body);

    // Back stripes (hug the rounded torso contour)
    [
      [0.08, -0.34, 0.22],
      [-0.14, -0.39, -0.05],
    ].forEach(function (sp) {
      var st = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.065, 0.05), stripe);
      st.position.set(0, sp[0], sp[1]);
      st.rotation.x = sp[2];
      g.add(st);
    });

    // Head
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 22), yellow);
    head.scale.set(1.06, 0.94, 0.96);
    head.position.set(0, 0.36, 0.06);
    g.add(head);

    // Iconic tall ears with dark tips
    [-1, 1].forEach(function (s) {
      var earGrp = new THREE.Group();
      earGrp.position.set(s * 0.3, 0.72, -0.02);
      earGrp.rotation.set(-0.08, 0, -s * 0.42);
      var base = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.135, 0.56, 16), yellow);
      base.position.y = 0.24;
      var tip = new THREE.Mesh(new THREE.ConeGeometry(0.086, 0.28, 16), dark);
      tip.position.y = 0.66;
      earGrp.add(base, tip);
      g.add(earGrp);
    });

    // Eyes, cheeks, nose, smile
    addEye(g, -0.19, 0.42, 0.44, 0x1a1412, 0, -0.22, 0, 0);
    addEye(g, 0.19, 0.42, 0.44, 0x1a1412, 0, 0.22, 0, 0);
    [-1, 1].forEach(function (s) {
      var ch = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), cheek);
      ch.scale.set(1, 0.92, 0.4);
      ch.position.set(s * 0.32, 0.24, 0.39);
      ch.rotation.y = s * 0.45;
      g.add(ch);
    });
    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), dark);
    nose.scale.set(1.2, 0.8, 0.8);
    nose.position.set(0, 0.33, 0.5);
    g.add(nose);
    [-1, 1].forEach(function (s) {
      var arc = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 14, Math.PI), dark);
      arc.position.set(s * 0.065, 0.24, 0.48);
      arc.rotation.z = Math.PI;
      g.add(arc);
    });

    // Arms & feet
    [-1, 1].forEach(function (s) {
      var arm = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), yellow);
      arm.scale.set(0.85, 1.55, 0.85);
      arm.position.set(s * 0.46, -0.12, 0.14);
      arm.rotation.set(-0.4, 0, s * 0.55);
      g.add(arm);

      var foot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), yellow);
      foot.scale.set(0.95, 0.52, 1.65);
      foot.position.set(s * 0.24, -0.78, 0.14);
      g.add(foot);
    });

    // Lightning-bolt extruded tail angled clearly behind body
    var ts = new THREE.Shape();
    ts.moveTo(0, 0);
    ts.lineTo(0.28, 0.18);
    ts.lineTo(0.16, 0.34);
    ts.lineTo(0.46, 0.56);
    ts.lineTo(0.26, 0.72);
    ts.lineTo(0.56, 1.1);
    ts.lineTo(0.22, 1.24);
    ts.lineTo(-0.04, 0.82);
    ts.lineTo(0.16, 0.68);
    ts.lineTo(-0.1, 0.44);
    ts.lineTo(0.08, 0.28);
    ts.lineTo(-0.08, 0.1);
    ts.closePath();
    var tailGeo = new THREE.ExtrudeGeometry(ts, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
    var tail = new THREE.Mesh(tailGeo, yellow);
    tail.position.set(0.06, -0.34, -0.52);
    tail.rotation.set(-0.46, -0.35, 0.22);
    g.add(tail);
    var tBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.06), stripe);
    tBase.position.set(0.04, -0.34, -0.44);
    tBase.rotation.set(-0.46, -0.35, 0.22);
    g.add(tBase);

    g.scale.setScalar(0.92);
    g.position.y = -0.06;
    return { mesh: g, r0: 1.24 };
  }

  function buildSquirtle() {
    var g = new THREE.Group();
    var blue = mkMat(0x5bb5e6, { roughness: 0.42 });
    var belly = mkMat(0xf4e3b8, { roughness: 0.48 });
    var shellMat = mkMat(0x94552f, { roughness: 0.46 });
    var rimMat = mkMat(0xf2f0ff, { roughness: 0.5 });

    // Body
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 26, 20), blue);
    body.scale.set(0.96, 1.08, 0.88);
    body.position.set(0, -0.22, 0.02);
    g.add(body);

    // Cream belly plate
    var plate = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), belly);
    plate.scale.set(0.9, 1.0, 0.52);
    plate.position.set(0, -0.22, 0.26);
    g.add(plate);

    // Curved chestnut shell wrapping the back
    var shell = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58), shellMat);
    shell.scale.set(0.94, 1.08, 0.88);
    shell.rotation.x = -Math.PI / 2;
    shell.position.set(0, -0.2, -0.04);
    g.add(shell);

    var sRim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.055, 12, 32), rimMat);
    sRim.scale.set(0.94, 1.08, 1);
    sRim.position.set(0, -0.2, -0.04);
    g.add(sRim);

    // Head
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.47, 28, 22), blue);
    head.position.set(0, 0.46, 0.14);
    g.add(head);

    // Eyes & happy smile
    addEye(g, -0.18, 0.5, 0.54, 0x3b1f12, 0, -0.24, 0, 0);
    addEye(g, 0.18, 0.5, 0.54, 0x3b1f12, 0, 0.24, 0, 0);
    var smile = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 8, 20, Math.PI * 0.8), mkMat(0x1f4966));
    smile.position.set(0, 0.34, 0.54);
    smile.rotation.set(0.28, 0, Math.PI * 1.1);
    g.add(smile);

    // Arms & legs
    [-1, 1].forEach(function (s) {
      var arm = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), blue);
      arm.scale.set(0.9, 1.7, 0.9);
      arm.position.set(s * 0.48, -0.04, 0.2);
      arm.rotation.set(-0.65, 0, s * 0.5);
      g.add(arm);

      var leg = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), blue);
      leg.scale.set(0.95, 1.15, 1.35);
      leg.position.set(s * 0.26, -0.66, 0.14);
      g.add(leg);
    });

    // Iconic curled spiral tail
    var curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.42, -0.46),
      new THREE.Vector3(0, -0.34, -0.78),
      new THREE.Vector3(0, -0.04, -0.88),
      new THREE.Vector3(0, 0.12, -0.68),
      new THREE.Vector3(0, -0.04, -0.58),
      new THREE.Vector3(0, -0.1, -0.68),
    ]);
    var tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.12, 14, false), blue);
    g.add(tail);

    g.scale.setScalar(0.98);
    g.position.y = -0.02;
    return { mesh: g, r0: 1.24 };
  }

  function buildGengar() {
    var g = new THREE.Group();
    var vio = mkMat(0x6e40d4, { roughness: 0.44, metalness: 0.1 });
    var eyeRed = mkMat(0xfd400c, { roughness: 0.2, emissive: 0x4d0d00, emissiveIntensity: 0.35 });
    var grin = mkMat(0xf2f0ff, { roughness: 0.35 });
    var lineDark = mkMat(0x1e113d, { roughness: 0.5 });

    // Round chunky ghost body
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.76, 30, 24), vio);
    body.scale.set(1.06, 0.96, 0.92);
    body.position.set(0, -0.02, 0);
    g.add(body);

    // Tall swept ghost ears
    [-1, 1].forEach(function (s) {
      var ear = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.58, 16), vio);
      ear.scale.set(1.0, 1.0, 0.58);
      ear.position.set(s * 0.48, 0.72, -0.02);
      ear.rotation.set(-0.18, 0, -s * 0.42);
      g.add(ear);
    });

    // Head hair tufts & spine spikes
    [
      [0, 0.76, 0.08, 0.14, 0.34, -0.25],
      [-0.14, 0.72, -0.06, 0.12, 0.28, -0.5],
      [0.14, 0.72, -0.06, 0.12, 0.28, -0.5],
      [0, 0.46, -0.58, 0.16, 0.36, -1.15],
      [0, 0.16, -0.68, 0.14, 0.32, -1.45],
      [0, -0.14, -0.64, 0.12, 0.28, -1.75],
    ].forEach(function (sp) {
      var spike = new THREE.Mesh(new THREE.ConeGeometry(sp[3], sp[4], 10), vio);
      spike.position.set(sp[0], sp[1], sp[2]);
      spike.rotation.x = sp[5];
      g.add(spike);
    });

    // Fierce slanted red-orange eyes
    [-1, 1].forEach(function (s) {
      var e = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), eyeRed);
      e.scale.set(1.18, 0.85, 0.35);
      e.position.set(s * 0.28, 0.26, 0.65);
      e.rotation.set(-0.12, s * 0.24, -s * 0.42);
      var p = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.09, 0.04), lineDark);
      p.position.set(s * 0.02, -0.01, 0.06);
      e.add(p);
      g.add(e);
    });

    // Iconic wide crescent grin with tooth dividers
    var ms = new THREE.Shape();
    ms.moveTo(-0.46, 0.08);
    ms.quadraticCurveTo(0, -0.06, 0.46, 0.08);
    ms.quadraticCurveTo(0.28, -0.34, 0, -0.34);
    ms.quadraticCurveTo(-0.28, -0.34, -0.46, 0.08);
    var mGeo = new THREE.ExtrudeGeometry(ms, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.015, bevelSegments: 2 });
    var mouth = new THREE.Mesh(mGeo, grin);
    mouth.position.set(0, -0.06, 0.64);
    g.add(mouth);
    [-0.26, -0.1, 0.1, 0.26].forEach(function (tx) {
      var div = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.22, 0.11), lineDark);
      div.position.set(tx, -0.18, 0.72);
      g.add(div);
    });

    // Stubby arms & chunky feet + short tail
    [-1, 1].forEach(function (s) {
      var arm = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 14), vio);
      arm.position.set(s * 0.84, -0.04, 0.08);
      arm.rotation.set(0.2, 0, -s * 1.18);
      g.add(arm);

      var foot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), vio);
      foot.scale.set(0.95, 0.72, 1.32);
      foot.position.set(s * 0.34, -0.7, 0.18);
      g.add(foot);
    });
    var tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 12), vio);
    tail.position.set(0, -0.48, -0.68);
    tail.rotation.x = -2.05;
    g.add(tail);

    g.scale.setScalar(0.94);
    return { mesh: g, r0: 1.28 };
  }

  var builders = [buildBulbasaur, buildPikachu, buildSquirtle, buildGengar];
  var items = builders.map(function (fn, idx) {
    var built = fn();
    scene.add(built.mesh);
    // Start each Pokémon upright facing slightly toward the viewer (3/4 hero angle)
    built.mesh.rotation.set(0.06, -0.32 + (idx % 2) * 0.64, 0);
    return {
      mesh: built.mesh,
      mats: collectMats(built.mesh),
      baseOp: collectMats(built.mesh).map(function (m) { return m.opacity; }),
      mode: 0,
      z: 0,
      r0: built.r0,
      m: 0,
      vis: true,
      sx: 0,
      sy: 0,
      sr: 0,
      spin: new THREE.Vector3(0, 0.32 + (idx % 2) * 0.06, 0),
    };
  });

  var N = items.length,
    STEP = 0.58,
    R = 5.2,
    halfH = 10 * Math.tan((20 * Math.PI) / 180);

  // ---------- Project Data ----------
  // Real shipped repos + 2 real in-page interactive labs.
  var PROJECTS = [
    {
      kicker: "Shipped · Open Source",
      isConcept: false,
      title: "Fieldnotes",
      text: "Offline-first nature journal powered by local Gemma 4 vision via Ollama—zero cloud uploads, code-enforced uncertainty guardrails, and guided field quests.",
      tags: ["React", "Vite", "Gemma 4", "Ollama"],
      primaryLabel: "Case Study",
      primaryAction: "case:fieldnotes",
      linkText: "GitHub \u2197",
      url: "https://github.com/prakulchandragit/fieldnotes",
    },
    {
      kicker: "Live Lab · Interactive",
      isConcept: false,
      title: "ASCII Donut Lab",
      text: "Playable parametric torus renderer right inside this portfolio—tweak spin speed, light angle, and luminance character ramps in real time.",
      tags: ["Vanilla JS", "Trigonometry", "Z-Buffer"],
      primaryLabel: "Launch Lab",
      primaryAction: "lab:donut",
      linkText: "",
      url: "",
    },
    {
      kicker: "Live Lab · Optical FX",
      isConcept: false,
      title: "Droplet Ripple",
      text: "View Transitions API experiment turning the navbar toggle into a falling liquid teardrop backed by a radial SVG displacement normal map.",
      tags: ["View Transitions", "SVG Filter", "Canvas"],
      primaryLabel: "Trigger Ripple",
      primaryAction: "lab:ripple",
      linkText: "",
      url: "",
    },
    {
      kicker: "Shipped · Open Source",
      isConcept: false,
      title: "Kinetic Type",
      text: "Browser-only editorial type poster studio using opentype.js glyph outlines—wave, distortion, 3D extrusion, pure-path ASCII fill, and 300 DPI PNG / font-free SVG export.",
      tags: ["TypeScript", "React", "opentype.js", "Zustand"],
      primaryLabel: "Case Study",
      primaryAction: "case:kinetic",
      linkText: "GitHub \u2197",
      url: "https://github.com/prakulchandragit/kinetic-type-poster",
    },
  ];

  // ---------- Sizing ----------
  var W = 0,
    H = 0,
    cw = 9,
    ch = 15,
    cols = 0,
    rows = 0,
    ppu = 1,
    halfWv = 1,
    xA = 0,
    yOff = 0.25,
    isMobile = false;
  var small = document.createElement("canvas"),
    sctx = small.getContext("2d", { willReadFrequently: true });
  sctx.imageSmoothingQuality = "high";

  function resize() {
    W = stage.clientWidth || innerWidth;
    H = stage.clientHeight || innerHeight;
    isMobile = W < 720;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    bgU.uAspect.value = W / H;
    ppu = H / (2 * halfH);
    var halfW = (halfH * W) / H;
    halfWv = halfW;
    // Keep desktop wheel well clear of bottom-left hint; center mobile sculpture above card
    if (isMobile) {
      xA = 0;
      yOff = 0.95;
      R = 4.2;
      STEP = 0.78;
    } else {
      xA = -halfW + Math.min(halfW * 0.56, 2.55);
      yOff = 0.28;
      R = 5.4;
      STEP = 0.56;
    }
    cw = isMobile ? 7 : 9;
    ch = Math.round(cw * 1.66);
    cols = Math.max(1, Math.floor(W / cw));
    rows = Math.max(1, Math.floor(H / ch));
    small.width = cols;
    small.height = rows;
    ac.width = Math.round(W * dpr);
    ac.height = Math.round(H * dpr);
    actx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize, { passive: true });
  resize();

  // ---------- Scroll wheel ----------
  var scroll = 0,
    target = 0,
    snapT = null,
    clickT = 99,
    pinchS = 0,
    pinchIdx = -1,
    fade = 0,
    seed = Math.random() * 200,
    heroVisible = true;

  function snapSoon() {
    clearTimeout(snapT);
    snapT = setTimeout(function () {
      target = Math.round(target);
    }, 140);
  }

  document.addEventListener(
    "wheel",
    function (e) {
      if (e.ctrlKey || window.scrollY > 0 || document.body.classList.contains("modal-open")) return;
      if (zoomedIndex() >= 0) {
        e.preventDefault();
        exitZoom();
        return;
      }
      var dy = e.deltaY;
      if ((dy > 0 && target >= N - 1) || (dy < 0 && target <= 0)) return;
      e.preventDefault();
      target = Math.max(0, Math.min(N - 1, target + dy * 0.002));
      snapSoon();
    },
    { passive: false },
  );

  stage.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      target = Math.min(N - 1, Math.round(target) + 1);
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      target = Math.max(0, Math.round(target) - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      var d = activeIndex();
      if (d >= 0) poke(d);
    }
  });

  function wrap(d) {
    return d;
  }
  function zoomedIndex() {
    for (var i = 0; i < items.length; i++) if (items[i].mode && items[i].z > 0.25) return i;
    return -1;
  }
  function activeIndex() {
    var b = -1,
      bd = 9;
    items.forEach(function (it, i) {
      var d = Math.abs(wrap(i - scroll));
      if (d < bd) {
        bd = d;
        b = i;
      }
    });
    return b;
  }

  // ---------- Cancelable Zoom Action Bar (replaces surprise auto-redirect!) ----------
  var zoomBar = document.getElementById("zoom-bar");
  function hideZoomBar() {
    if (!zoomBar) return;
    zoomBar.classList.remove("open");
    zoomBar.setAttribute("aria-hidden", "true");
  }
  function showZoomBar(idx) {
    if (!zoomBar) return;
    var p = PROJECTS[idx] || {};
    var titleEl = zoomBar.querySelector("#zb-title");
    var actEl = zoomBar.querySelector("#zb-actions");
    if (titleEl) titleEl.textContent = p.title || "Project";
    if (actEl) {
      actEl.innerHTML = "";
      if (p.primaryAction) {
        var pb = document.createElement("button");
        pb.type = "button";
        pb.className = "zb-primary";
        pb.textContent = p.primaryLabel || "Open";
        pb.addEventListener("click", function () {
          exitZoom();
          runAction(p.primaryAction);
        });
        actEl.appendChild(pb);
      }
      if (p.url) {
        var ga = document.createElement("a");
        ga.href = p.url;
        ga.target = "_blank";
        ga.rel = "noopener noreferrer";
        ga.textContent = p.linkText || "GitHub \u2197";
        actEl.appendChild(ga);
      }
      var cb = document.createElement("button");
      cb.type = "button";
      cb.textContent = "Back (Esc)";
      cb.addEventListener("click", exitZoom);
      actEl.appendChild(cb);
    }
    zoomBar.classList.add("open");
    zoomBar.setAttribute("aria-hidden", "false");
  }

  function runAction(act) {
    if (!act) return;
    if (act === "case:fieldnotes" && window.__openCaseStudy) window.__openCaseStudy("fieldnotes");
    else if (act === "case:kinetic" && window.__openCaseStudy) window.__openCaseStudy("kinetic");
    else if (act === "lab:donut" && window.__openDonutLab) window.__openDonutLab();
    else if (act === "lab:ripple") {
      var tb = document.getElementById("theme-toggle");
      if (tb) tb.click();
    }
  }

  function exitZoom() {
    items.forEach(function (o) {
      o.mode = 0;
    });
    hideZoomBar();
    updateHint();
  }
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && zoomedIndex() >= 0) exitZoom();
  });

  // ---------- Click / drag ----------
  var ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2(),
    down = null;
  stage.addEventListener("pointerdown", function (e) {
    down = { x: e.clientX, y: e.clientY, moved: false };
  });
  window.addEventListener("pointermove", function (e) {
    if (!down) return;
    var dy = e.clientY - down.y;
    if (Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 4) down.moved = true;
    if (down.moved) {
      if (window.scrollY > 0) {
        window.scrollBy({ top: -dy, behavior: "instant" });
      } else {
        var nt = target - dy * 0.008,
          c = Math.max(0, Math.min(N - 1, nt));
        target = c;
        scroll = c;
        if (nt !== c) window.scrollBy({ top: (nt - c) / 0.008, behavior: "instant" });
      }
    }
    down.x = e.clientX;
    down.y = e.clientY;
  });
  window.addEventListener("pointerup", function (e) {
    if (!down) return;
    if (down.moved) {
      target = Math.round(target);
    } else if (zoomedIndex() >= 0) {
      exitZoom();
    } else {
      var r = stage.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      var meshes = [];
      items.forEach(function (it, idx) {
        if (!it.vis) return;
        it.mesh.traverse(function (o) {
          if (o.isMesh || o.isLineSegments) {
            o.userData.__idx = idx;
            meshes.push(o);
          }
        });
      });
      var hit = ray.intersectObjects(meshes, false);
      if (hit.length && typeof hit[0].object.userData.__idx === "number") {
        poke(hit[0].object.userData.__idx);
      }
    }
    down = null;
  });

  function poke(i) {
    var it = items[i];
    it.mode = it.mode ? 0 : 1;
    if (it.mode) {
      items.forEach(function (o) {
        if (o !== it) o.mode = 0;
      });
      showZoomBar(i);
    } else {
      hideZoomBar();
    }
    it.armed = false;
    clickT = 0;
    pinchIdx = i;
    target = scroll + wrap(i - scroll);
    updateHint();
  }

  function updateHint() {
    if (!hint) return;
    hint.textContent = items.some(function (o) {
      return o.mode;
    })
      ? "Click anywhere, or press Esc, to exit ASCII view."
      : "Click a shape to inspect in ASCII.";
  }

  // ---------- ASCII sampler ----------
  var ramp = " .,:;-=+*#%@",
    sdata = null,
    gt = 0,
    fb = [];
  function hash(x, y) {
    var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }
  function drawAscii(any) {
    actx.clearRect(0, 0, W, H);
    var zz = 0;
    items.forEach(function (it) {
      if (it.z > zz) zz = it.z;
    });
    if ((!any || !sdata) && zz < 0.001) return;
    actx.font = ch - 2 + "px ui-monospace,Menlo,Consolas,monospace";
    actx.textBaseline = "top";
    actx.fillStyle = asciiColor;
    var ox = (W - cols * cw) / 2,
      ez = sm(0, 1, zz);
    fb.length = 0;
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var c = " ",
          i = (y * cols + x) * 4;
        if (any && sdata) {
          var a = sdata[i + 3] / 255;
          if (a >= 0.05) {
            var lum =
              ((0.2126 * sdata[i] + 0.7152 * sdata[i + 1] + 0.0722 * sdata[i + 2]) / 255) * a;
            c = ramp[Math.min(ramp.length - 1, Math.floor(Math.pow(lum, 0.75) * ramp.length * 1.15))];
          }
        }
        if (c !== " ") {
          var px = ox + x * cw + cw / 2,
            py = y * ch + ch / 2,
            m = 0;
          for (var k = 0; k < N; k++) {
            var it = items[k];
            if (it.m > 0) {
              var dx = px - it.sx,
                dy = py - it.sy;
              if (dx * dx + dy * dy < it.sr * it.sr) {
                m = it.m;
                break;
              }
            }
          }
          if (m > 0 && hash(x, y) < m) actx.fillText(c, ox + x * cw, y * ch);
        } else if (ez > 0.001 && hash(x + 7, y + 3) < ez) {
          var n =
            0.5 +
            0.25 * Math.sin(x * 0.13 + gt * 0.9) +
            0.25 * Math.sin(y * 0.17 - gt * 1.1 + Math.sin(x * 0.07) * 3);
          fb.push(
            ramp[Math.min(ramp.length - 1, Math.floor(Math.pow(0.1 + 0.4 * n, 0.75) * ramp.length * 1.15))],
            ox + x * cw,
            y * ch,
          );
        }
      }
    }
    if (fb.length) {
      actx.globalAlpha = 0.55;
      for (var j = 0; j < fb.length; j += 3) actx.fillText(fb[j], fb[j + 1], fb[j + 2]);
      actx.globalAlpha = 1;
    }
  }

  // ---------- Project Cards beside each shape ----------
  var panelsEl = document.getElementById("panels");
  var panels = items.map(function (it, i) {
    var d = PROJECTS[i] || {},
      el = document.createElement("div");
    el.className = "panel";

    if (d.kicker) {
      var kick = document.createElement("div");
      kick.className = "panel-kicker" + (d.isConcept ? " is-concept" : "");
      kick.textContent = d.kicker;
      el.appendChild(kick);
    }

    var h2 = document.createElement("h2");
    h2.textContent = d.title || "";
    el.appendChild(h2);

    var p = document.createElement("p");
    p.textContent = d.text || "";
    el.appendChild(p);

    if (d.tags && d.tags.length) {
      var tw = document.createElement("div");
      tw.className = "panel-tags";
      d.tags.forEach(function (t) {
        var sp = document.createElement("span");
        sp.textContent = t;
        tw.appendChild(sp);
      });
      el.appendChild(tw);
    }

    if (d.primaryAction || d.url) {
      var acts = document.createElement("div");
      acts.className = "panel-actions";
      if (d.primaryAction) {
        var pb = document.createElement("button");
        pb.type = "button";
        pb.textContent = (d.primaryLabel || "Open") + " \u2192";
        pb.addEventListener("click", function () {
          runAction(d.primaryAction);
        });
        acts.appendChild(pb);
      }
      if (d.url) {
        var a = document.createElement("a");
        a.href = d.url;
        if (/^https?:\/\//i.test(d.url)) {
          a.target = "_blank";
          a.rel = "noopener noreferrer";
        }
        a.textContent = d.linkText || "View \u2192";
        acts.appendChild(a);
      }
      el.appendChild(acts);
    }

    panelsEl.appendChild(el);
    return el;
  });

  // Vertical 01..04 rail on the right of the hero wheel
  var rail = document.createElement("nav");
  rail.className = "hero-rail";
  rail.setAttribute("aria-label", "Projects");
  var railBtns = PROJECTS.map(function (d, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", "Go to " + (d.title || "Project " + (i + 1)));
    b.innerHTML =
      '<span class="hr-num">' + String(i + 1).padStart(2, "0") + '</span><span class="hr-dot"></span>';
    b.addEventListener("click", function () {
      target = i;
      if (zoomedIndex() >= 0) exitZoom();
    });
    rail.appendChild(b);
    return b;
  });
  if (workEl) workEl.appendChild(rail);

  var lastRail = -1;
  function positionPanels() {
    var act = activeIndex();
    if (act !== lastRail) {
      lastRail = act;
      railBtns.forEach(function (b, idx) {
        b.classList.toggle("on", idx === act);
      });
    }
    var zmax = Math.max.apply(
      null,
      items.map(function (o) {
        return o.z;
      }),
    );
    items.forEach(function (it, i) {
      var ad = Math.abs(wrap(i - scroll)),
        op = (1 - sm(0.25, 0.8, ad)) * (1 - sm(0, 0.55, zmax)),
        el = panels[i];
      el.style.opacity = op;
      el.style.visibility = op > 0.01 ? "visible" : "hidden";
      el.style.pointerEvents = op > 0.5 ? "auto" : "none";
      el.classList.toggle("m", isMobile);
      el.style.transform = isMobile
        ? "none"
        : "translate3d(" + (it.sx + it.sr + 36) + "px," + it.sy + "px,0) translateY(-50%)";
    });
  }

  function sm(a, b, x) {
    x = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  }

  // ---------- Pause WebGL work when #work is scrolled offscreen ----------
  // Wait: keep a soft low-rate shader update on #bg? Actually #gl is inside #work (absolute),
  // so only render while #work is near viewport (huge mobile GPU & battery win!).
  if ("IntersectionObserver" in window && workEl) {
    new IntersectionObserver(
      function (entries) {
        heroVisible = entries[0].isIntersecting;
      },
      { rootMargin: "120px 0px" },
    ).observe(workEl);
  }

  var v = new THREE.Vector3(),
    last = null;

  function setGroupOpacity(it, alpha) {
    for (var j = 0; j < it.mats.length; j++) {
      it.mats[j].opacity = it.baseOp[j] * alpha;
    }
  }

  function tick(t) {
    if (last === null) last = t;
    var dt = Math.min(Math.max(0, (t - last) / 1000), 0.05);
    last = t;

    if (heroVisible) {
      gt = t * 0.001;
      scroll += (target - scroll) * Math.min(1, dt * (reduce ? 20 : 6));
      clickT += dt;
      var rt = clickT - 0.12,
        amp = reduce ? 0.35 : 1;
      pinchS = (clickT < 0.12 ? clickT / 0.12 : Math.exp(-3.2 * rt) * Math.cos(9 * rt)) * amp;
      if (clickT > 4) pinchS = 0;

      var scaleBase = isMobile ? 0.72 : 1.02;
      var any = false;

      items.forEach(function (it, i) {
        var d = wrap(i - scroll),
          ad = Math.abs(d),
          a = d * STEP;
        var s = (scaleBase - 0.24 * Math.min(ad, 2.2)) * (1 - sm(1.6, 2.4, ad));
        // Hide off-active neighbor shapes cleanly on narrow phones so they never crowd the card
        if (isMobile && ad > 0.65 && it.z < 0.01) s *= Math.max(0, 1 - (ad - 0.65) * 2.2);
        it.vis = s > 0.02 || it.z > 0.01;
        if (it.mode) {
          if (ad < 0.2) it.armed = true;
          else if (it.armed && ad > 0.55) {
            it.mode = 0;
            it.armed = false;
            hideZoomBar();
            updateHint();
          }
        }
        it.z += (it.mode - it.z) * Math.min(1, dt * (reduce ? 20 : 1.9));
        if (Math.abs(it.mode - it.z) < 0.002) it.z = it.mode;
        var ez = sm(0, 1, it.z),
          fillS = Math.min((1.12 * Math.max(halfWv, halfH)) / it.r0, 8.2 / it.r0);

        it.mesh.position.set(
          (xA - R + R * Math.cos(a)) * (1 - ez),
          (yOff - R * Math.sin(a)) * (1 - ez),
          0,
        );
        it.sr = Math.min(1.42 * it.r0, 1.55) * Math.max(s, 0) * ppu * (1 - ez) + Math.hypot(W, H) * ez;
        s += (fillS - s) * ez;
        if (i === pinchIdx) s *= 1 - 0.16 * pinchS;
        it.mesh.scale.setScalar(Math.max(s, 0.001));
        if (!reduce) {
          it.mesh.rotation.y += it.spin.y * dt;
          it.mesh.rotation.x = 0.08 + Math.sin(gt * 1.1 + i * 1.4) * 0.06;
          it.mesh.position.y += Math.sin(gt * 1.6 + i * 1.2) * 0.08;
        }
        v.copy(it.mesh.position).project(camera);
        it.sx = (v.x * 0.5 + 0.5) * W;
        it.sy = (-v.y * 0.5 + 0.5) * H;
        it.m += (it.mode - it.m) * Math.min(1, dt * (reduce ? 20 : 2.3));
        if (Math.abs(it.mode - it.m) < 0.002) it.m = it.mode;
      });

      positionPanels();

      if (pinchIdx >= 0) {
        var pi = items[pinchIdx];
        bgU.uCenter.value.set((pi.sx / W - 0.5) * (W / H) * 2, (0.5 - pi.sy / H) * 2);
      }
      bgU.uTime.value = seed + t * 0.001 * (reduce ? 0.15 : 1);
      bgU.uPinch.value = pinchS;
      bgU.uClick.value = clickT;
      var wantFade = items.some(function (o) {
        return o.mode && o.z > 0.15;
      })
        ? 1
        : 0;
      fade += (wantFade - fade) * Math.min(1, dt * (reduce ? 20 : wantFade ? 0.95 : 3));
      bgU.uFade.value = fade;

      // Pass A: if any shape is dissolving into ASCII, sample it against transparent clear
      items.forEach(function (it) {
        setGroupOpacity(it, 1);
        it.mesh.visible = it.vis && it.m > 0.001;
        if (it.mesh.visible) any = true;
      });
      if (any) {
        renderer.setClearColor(0x000000, 0);
        renderer.clear(true, true, false);
        renderer.render(scene, camera);
        sctx.clearRect(0, 0, cols, rows);
        sctx.drawImage(glc, 0, 0, cols, rows);
        sdata = sctx.getImageData(0, 0, cols, rows).data;
      }

      // Pass B: draw liquid shader fullscreen bg + 3D shapes right on top in ONE renderer!
      renderer.setClearColor(0x05030d, 1);
      renderer.clear(true, true, false);
      renderer.render(bgScene, bgCam);
      renderer.clearDepth();

      var zmax = 0;
      items.forEach(function (o) {
        zmax = Math.max(zmax, o.z);
      });
      var gone = sm(0, 0.5, zmax);
      items.forEach(function (it) {
        var out = it.z > 0.01 ? 0 : gone;
        it.mesh.visible = it.vis && it.m < 0.999 && out < 0.99;
        setGroupOpacity(it, (1 - it.m * 0.92) * (1 - out));
      });
      renderer.render(scene, camera);
      drawAscii(any);
    }

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // Called by theme.js: switches liquid shader + ASCII colour instantly
  window.__heroTheme = function (mode) {
    isDark = mode !== "light";
    bgU.uTheme.value = isDark ? 0 : 1;
    asciiColor =
      getComputedStyle(document.documentElement).getPropertyValue("--ascii").trim() || "#fd400c";
  };
  window.__heroTheme(document.documentElement.dataset.theme);
})();
