/* Filosofía: enjambre de partículas en WebGL (sin librerías) y efectos de la página.
   Si no hay WebGL o se pide menos movimiento, la página se queda en su versión quieta y legible. */
(() => {
  const calmMode = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp01 = v => Math.min(1, Math.max(0, v));
  const ease = v => v * v * (3 - 2 * v);
  const root = document.querySelector('.filo');
  if (!root) return;

  /* ---------- Formas: cada punto es x, y, z y acento (0 petróleo, 1 azul) ---------- */
  const COUNT = innerWidth < 760 ? 26000 : 60000;
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pack = pts => { const f = new Float32Array(COUNT * 4); shuffle(pts); for (let i = 0; i < COUNT; i++) f.set(pts[i % pts.length], i * 4); return f; };

  function cloud() {
    const pts = [];
    for (let i = 0; i < COUNT; i++) {
      const a = rand() * 6.283, b = Math.acos(2 * rand() - 1), r = 1.5 + rand() * 2;
      pts.push([r * Math.sin(b) * Math.cos(a), r * Math.cos(b) * .8, r * Math.sin(b) * Math.sin(a), rand()]);
    }
    return pack(pts);
  }

  /* Constructor de objetos 3D con aristas: los puntos se reparten según la longitud de cada una */
  class Solid {
    constructor() { this.items = []; }
    add(size, at) { this.items.push({ size, at }); return this; }
    line(a, b, w = 1, c = 0) {
      const j = () => (rand() - .5) * .005;
      return this.add(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * w, () => { const t = rand(); return [a[0] + (b[0] - a[0]) * t + j(), a[1] + (b[1] - a[1]) * t + j(), a[2] + (b[2] - a[2]) * t + j(), c]; });
    }
    path(ps, w, c) { for (let i = 1; i < ps.length; i++) this.line(ps[i - 1], ps[i], w, c); return this; }
    face(o, u, v, w, c = 0, rows = 26) { return this.add(w, () => { const m = Math.round(rand() * rows) / rows, t = rand(); return [o[0] + u[0] * t + v[0] * m, o[1] + u[1] * t + v[1] * m, o[2] + u[2] * t + v[2] * m, c]; }); }
    box(x, y, z, a, h, d, w = 1, c = 0) {
      const P = (i, j, k) => [x + a * i, y + h * j, z + d * k];
      for (const j of [0, 1]) { this.line(P(0, j, 0), P(1, j, 0), w, c).line(P(0, j, 1), P(1, j, 1), w, c).line(P(0, j, 0), P(0, j, 1), w, c).line(P(1, j, 0), P(1, j, 1), w, c); }
      for (const i of [0, 1]) for (const k of [0, 1]) this.line(P(i, 0, k), P(i, 1, k), w, c);
      return this;
    }
    // Contorno redondeado con canto
    slab(cx, cy, z, a, h, r, d, w, c = 0) {
      const ring = zz => { const ps = []; [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => { for (let i = 0; i <= 8; i++) { const t = (q + i / 8) * Math.PI / 2; ps.push([cx + sx * (a / 2 - r) + Math.cos(t) * r, cy + sy * (h / 2 - r) + Math.sin(t) * r, zz]); } }); ps.push(ps[0]); return ps; };
      const f = ring(z), b = ring(z - d); this.path(f, w, c).path(b, w * .6, c);
      for (let i = 0; i < f.length; i += 3) this.line(f[i], b[i], w * .5, c);
      return this;
    }
    done() {
      const total = this.items.reduce((q, i) => q + i.size, 0), pts = [];
      for (const it of this.items) for (let n = Math.ceil(it.size / total * COUNT); n > 0; n--) pts.push(it.at());
      return pack(pts);
    }
  }

  function addHouse(s, k = 1, ox = 0, oy = 0, oz = 0, q = 1, turn = 0) {
    const co = Math.cos(turn), si = Math.sin(turn);
    const W = .92, D = .66, y0 = -.62, y1 = 0, y2 = .5;
    const T = p => [(p[0] * co + p[2] * si) * k + ox, p[1] * k + oy, (p[2] * co - p[0] * si) * k + oz], L = (a, b, w = 1, c = 0) => s.line(T(a), T(b), w * q, c);
    for (const z of [-D, D]) { L([-W, y0, z], [W, y0, z], 2); L([-W, y1, z], [W, y1, z], 2); for (const x of [-W, W]) L([x, y0, z], [x, y1, z], 2); }
    for (const x of [-W, W]) { L([x, y0, -D], [x, y0, D], 2); L([x, y1, -D], [x, y1, D], 1.4); L([x, y1, -D], [x, y2, 0], 2.4); L([x, y1, D], [x, y2, 0], 2.4); }
    L([-W, y2, 0], [W, y2, 0], 3);
    for (let i = 1; i < 12; i++) { const x = -W + 2 * W * i / 12; for (const z of [-D, D]) L([x, y1, z], [x, y2, 0], .7); }
    const Z = D + .004, frame = (x, y, w, h) => { L([x, y, Z], [x + w, y, Z], 2); L([x, y + h, Z], [x + w, y + h, Z], 2); L([x, y, Z], [x, y + h, Z], 2); L([x + w, y, Z], [x + w, y + h, Z], 2); };
    frame(-.72, y0 + .22, .42, .26); L([-.51, y0 + .22, Z], [-.51, y0 + .48, Z], 1.2);
    frame(.34, y0 + .22, .42, .26); L([.55, y0 + .22, Z], [.55, y0 + .48, Z], 1.2);
    frame(-.12, y0, .26, .42);
    // Aire que entra por un lado, recorre la casa y sale por el otro
    for (let i = 0; i < 11; i++) s.add(1.5 * k * q, () => { const x = -1.28 + 2.56 * rand(); return [...T([x, -.28 + Math.sin(x * 2.6 + i * .35) * .13, -.5 + i * .1 + (rand() - .5) * .01]), 1]; });
    return s;
  }
  const house = () => addHouse(new Solid()).done();

  // Planta con los muros levantados y las cotas en azul
  function plan() {
    const s = new Solid(), W = .82, D = .6, H = .26, y = -.12;
    const wall = (x0, z0, x1, z1, w = 2) => { s.line([x0, y, z0], [x1, y, z1], w).line([x0, y + H, z0], [x1, y + H, z1], w + .6).line([x0, y, z0], [x0, y + H, z0], w).line([x1, y, z1], [x1, y + H, z1], w); s.face([x0, y, z0], [x1 - x0, 0, z1 - z0], [0, H, 0], .35 * Math.hypot(x1 - x0, z1 - z0), 0, 9); };
    wall(-W, -D, W, -D); wall(-W, D, .1, D); wall(.36, D, W, D); wall(-W, -D, -W, D); wall(W, -D, W, D);
    wall(-.05, -D, -.05, -.1); wall(-.05, .25, -.05, D); wall(-.05, -.02, .32, -.02); wall(.58, -.02, W, -.02);
    s.box(-.74, y, -.52, .48, .12, .18, .9).box(-.62, y, .06, .34, .08, .26, .9).box(.42, y, .22, .3, .08, .26, .9).box(.12, y, -.53, .42, .08, .34, .9);
    const zc = D + .22, xc = W + .2, tick = .06;
    s.line([-W, y, zc], [W, y, zc], 2.2, .85); for (const x of [-W, -.05, W]) s.line([x, y, zc - tick], [x, y, zc + tick], 3, .85);
    s.line([xc, y, -D], [xc, y, D], 2.2, .85); for (const z of [-D, -.02, D]) s.line([xc - tick, y, z], [xc + tick, y, z], 3, .85);
    return s.done();
  }
  // Norma de pie y, delante, las cargas de cada estancia
  function sheet() {
    const s = new Solid(), z = -.34;
    s.slab(0, .22, z, 1.5, 1.36, .08, .06, 2);
    const words = inked(g => { g.fillStyle = INK; g.font = '800 92px Inter, Arial'; g.textAlign = 'center'; g.fillText('RITE · CTE', 260, 292); });
    s.add(7.5, () => { const [x, y] = words(); return [x * .62, y * .62 + .72, z + .01, 0]; });
    [[.5, .52], [.41, .52], [.32, .1]].forEach(([y, x]) => s.line([-.58, y, z], [x, y, z], 1.4));
    const bars = [.3, .62, .44, .86, .54];
    bars.forEach((h, i) => { const x = -.82 + i * .35, a = .22; s.box(x, -.7, .1, a, h, a, 2.2, .85); s.face([x, -.7, .1 + a], [a, 0, 0], [0, h, 0], h * .9, .85, Math.round(h * 34)); s.face([x, -.7 + h, .1], [a, 0, 0], [0, 0, a], .22, .85, 8); });
    s.box(-.98, -.74, -.02, 1.86, .035, .48, 1.2);
    return s.done();
  }
  // Móvil con la casa saliendo de la pantalla
  function phone() {
    const s = new Solid();
    s.slab(0, 0, 0, .98, 1.96, .16, .1, 2.6).slab(0, 0, .004, .88, 1.86, .12, 0, 1);
    s.line([-.1, .85, .01], [.1, .85, .01], 4);
    addHouse(s, .5, .1, .3, .34, .8, -.5);
    const price = inked(g => { g.fillStyle = HOT; g.font = '800 150px Inter, Arial'; g.textAlign = 'center'; g.fillText('5.660 €', 260, 310); });
    s.add(6.5, () => { const [x, y] = price(); return [x * .33, y * .33 - .42, .1, .85]; });
    s.slab(0, -.72, .06, .62, .16, .079, .03, 1.6); s.face([-.27, -.77, .06], [.54, 0, 0], [0, .1, 0], .9, 0, 12);
    return s.done();
  }

  /* Formas planas: se dibujan en un lienzo y se reparten los puntos por sus trazos (rojo = acento) */
  const SIDE = 520, FINE = 1.6, PX = Math.round(SIDE * FINE), INK = '#000', HOT = '#f00';
  function inked(paint) {
    const c = document.createElement('canvas'); c.width = c.height = PX;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.scale(FINE, FINE); g.lineCap = g.lineJoin = 'round'; paint(g);
    const d = g.getImageData(0, 0, PX, PX).data, hits = [], full = i => d[i * 4 + 3] > 120;
    // El borde pesa más que el relleno: la silueta queda nítida
    for (let i = PX + 1; i < PX * (PX - 1) - 1; i++) if (full(i)) { hits.push(i); if (!full(i - 1) || !full(i + 1) || !full(i - PX) || !full(i + PX)) for (let k = 0; k < 7; k++) hits.push(i); }
    return () => { const h = hits[Math.floor(rand() * hits.length)]; return [((h % PX) + rand()) / PX * 2.2 - 1.1, 1.1 - (Math.floor(h / PX) + rand()) / PX * 2.2, d[h * 4] > 120 ? .85 : 0]; };
  }
  function drawn(paint, depth) {
    const at = inked(paint), pts = [];
    for (let i = 0; i < COUNT; i++) { const [x, y, c] = at(); pts.push([x, y, i % 6 ? depth : -depth, c]); }
    return pack(pts);
  }
  const stroke = (g, w, col, f) => { g.lineWidth = w * .9; g.strokeStyle = col; g.beginPath(); f(); g.stroke(); };
  const sign = g => {
    stroke(g, 9, INK, () => { g.moveTo(70, 320); g.bezierCurveTo(120, 60, 215, 60, 165, 300); g.bezierCurveTo(150, 380, 110, 330, 180, 270); g.bezierCurveTo(230, 225, 250, 230, 238, 285); g.bezierCurveTo(232, 325, 280, 290, 292, 250); g.bezierCurveTo(300, 235, 290, 330, 325, 285); g.bezierCurveTo(350, 250, 360, 250, 356, 285); g.bezierCurveTo(352, 320, 410, 280, 455, 225); });
    stroke(g, 5, HOT, () => { g.moveTo(80, 385); g.bezierCurveTo(200, 350, 330, 355, 450, 375); });
    stroke(g, 14, HOT, () => { g.moveTo(385, 130); g.lineTo(412, 158); g.lineTo(462, 96); });
  };
  const letters = g => { g.fillStyle = INK; g.font = '800 250px Inter, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BT', 215, 265); g.fillStyle = HOT; g.fillText('I', 425, 265); };

  /* ---------- Motor ---------- */
  const VS = `attribute vec4 a,b; attribute vec3 r; uniform float t,time,asp,size,scale; uniform vec2 rot,off,mouse; uniform float force;
  varying float vA,vD;
  void main(){
    float d=r.x*.45, m=smoothstep(d,d+.55,t);
    vec3 p=mix(a.xyz,b.xyz,m);
    float fly=sin(3.14159*m);
    vec3 dir=normalize(r-.5);
    p+=dir*fly*(.25+.55*r.y);
    p.xz+=vec2(sin(p.y*3.+time),cos(p.y*3.+time))*fly*.18;
    float c=mix(a.w,b.w,m);
    p+=vec3(sin(time*1.3+p.y*6.+r.z*6.),cos(time+p.x*5.+r.x*6.),sin(time*.9+r.y*6.))*(.0025+.002*c);
    p.y+=step(.95,c)*(1.-fly)*.018*sin(p.x*6.-time*2.4);
    float cy=cos(rot.y),sy=sin(rot.y),cx=cos(rot.x),sx=sin(rot.x);
    p=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy);
    p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx);
    float w=6.-p.z;
    vec2 s=p.xy*scale*6./w; s.x/=asp; s+=off;
    vec2 q=(s-mouse)*vec2(asp,1.); float l=length(q);
    s+=normalize(q+.0001)/vec2(asp,1.)*force*.16*exp(-l*l*22.)*(.5+r.y);
    gl_Position=vec4(s,0.,1.);
    gl_PointSize=size*(.7+.8*r.z)*6./w*(1.+fly*.5);
    vA=c; vD=clamp((p.z+1.2)/2.4,0.,1.);
  }`;
  const FS = `precision mediump float; varying float vA,vD; uniform float fade;
  void main(){ float d=length(gl_PointCoord-.5); if(d>.5)discard;
    vec3 col=mix(vec3(.03,.27,.37),vec3(.16,.32,.90),vA);
    gl_FragColor=vec4(col,smoothstep(.5,.3,d)*mix(.28,.95,vD)*fade); }`;

  class Swarm {
    constructor(canvas, shapes) {
      this.cv = canvas; this.shapes = shapes; this.pair = -1;
      this.m = { x: 9, y: 9, tx: 9, ty: 9, f: 0, tf: 0, rx: 0, ry: 0 };
      const gl = this.gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false, powerPreference: 'low-power' });
      if (!gl) throw new Error('sin WebGL');
      const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const pr = this.pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('programa');
      gl.useProgram(pr);
      this.u = Object.fromEntries(['t', 'time', 'asp', 'size', 'scale', 'rot', 'off', 'mouse', 'force', 'fade'].map(n => [n, gl.getUniformLocation(pr, n)]));
      this.at = ['a', 'b', 'r'].map(n => { const l = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(l); return l; });
      const buf = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
      this.bufs = shapes.map(buf);
      buf(Float32Array.from({ length: COUNT * 3 }, rand)); gl.vertexAttribPointer(this.at[2], 3, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      new ResizeObserver(() => this.resize()).observe(canvas); this.resize();
      new IntersectionObserver(e => { this.on = e[0].isIntersecting; }).observe(canvas);
      const zone = canvas.parentElement;
      zone.addEventListener('pointermove', e => {
        const r = canvas.getBoundingClientRect(), m = this.m;
        m.tx = (e.clientX - r.left) / r.width * 2 - 1; m.ty = 1 - (e.clientY - r.top) / r.height * 2; m.tf = 1;
        if (m.x > 5) { m.x = m.tx; m.y = m.ty; }
      });
      for (const n of ['pointerleave', 'pointerup', 'pointercancel']) zone.addEventListener(n, e => { if (n === 'pointerleave' || e.pointerType !== 'mouse') this.m.tf = 0; });
      canvas.addEventListener('webglcontextlost', () => { this.dead = true; root.classList.remove('wow'); });
    }
    resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2), w = this.cv.clientWidth, h = this.cv.clientHeight;
      if (!w || !h) return;
      this.cv.width = w * dpr; this.cv.height = h * dpr; this.dpr = dpr; this.w = w; this.h = h;
      this.gl.viewport(0, 0, this.cv.width, this.cv.height);
    }
    draw({ k, t, rot, off, scale, time, fade = 1 }) {
      if (this.dead) return;
      const { gl, u, m } = this;
      m.x += (m.tx - m.x) * .16; m.y += (m.ty - m.y) * .16; m.f += (m.tf - m.f) * .07;
      const inside = m.tx < 5 ? m.f : 0;
      m.rx += (m.ty * inside * -.16 - m.rx) * .06; m.ry += (m.tx * inside * .3 - m.ry) * .06;
      if (k !== this.pair) {
        this.pair = k;
        [k, Math.min(k + 1, this.bufs.length - 1)].forEach((s, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.bufs[s]); gl.vertexAttribPointer(this.at[i], 4, gl.FLOAT, false, 0, 0); });
      }
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u.t, t); gl.uniform1f(u.time, time); gl.uniform1f(u.asp, this.w / this.h);
      gl.uniform1f(u.size, this.dpr * (this.w < 760 ? 1.15 : 1.5)); gl.uniform1f(u.scale, scale);
      gl.uniform2f(u.rot, rot[0] + m.rx, rot[1] + m.ry); gl.uniform2f(u.off, off[0], off[1]);
      gl.uniform2f(u.mouse, m.x, m.y); gl.uniform1f(u.force, inside); gl.uniform1f(u.fade, fade);
      gl.drawArrays(gl.POINTS, 0, COUNT);
    }
  }

  /* ---------- Historia fijada y nombre ---------- */
  const story = document.getElementById('swarm'), nameBox = document.getElementById('name-swarm');
  const steps = [...document.querySelectorAll('.step')], dots = [...document.querySelectorAll('.step-dots i')];
  const ROT = [[.3, -.62], [.82, -.42], [.2, .42], [.1, -.46], [.05, .12]];
  let A = null, B = null, born = 0, cur = 0, curName = 0, shown = -1;

  function paintStory(now) {
    const box = story.getBoundingClientRect(), n = steps.length - 1;
    const goal = clamp01(-box.top / (box.height - innerHeight)) * n;
    cur += (goal - cur) * .12; if (Math.abs(goal - cur) < .0005) cur = goal;
    const seg = Math.min(n - 1, Math.floor(cur)), f = cur - seg, m = clamp01((f - .22) / .56);
    const idx = seg + (f > .5 ? 1 : 0);
    if (idx !== shown) { shown = idx; steps.forEach((s, i) => { s.classList.toggle('on', i === idx); s.classList.toggle('past', i < idx); }); dots.forEach((d, i) => d.classList.toggle('on', i <= idx)); }
    if (!A.on) return;
    const intro = clamp01((now - born) / 2400), wide = A.w > 900, e = ease(m), time = now / 1000;
    const rot = [0, 1].map(i => ROT[seg][i] + (ROT[seg + 1][i] - ROT[seg][i]) * e);
    rot[1] += Math.sin(time * .35) * .14 + (seg === 0 ? (1 - e) * cur * .9 : 0) + (1 - ease(intro)) * -1.6;
    A.draw({ k: intro < 1 ? 0 : seg + 1, t: intro < 1 ? intro : m, rot, off: wide ? [.44, -.05 + (seg === 0 ? .09 * (1 - e) : 0)] : [0, seg === 0 ? -.44 + .2 * e : -.24], scale: wide ? Math.min(.76, A.w / A.h * .42) : A.w / A.h * (seg === 0 ? .74 + .12 * e : .86), time });
  }
  function paintName(now) {
    const r = nameBox.getBoundingClientRect(), goal = clamp01((innerHeight * .95 - r.top) / (innerHeight * .62));
    curName += (goal - curName) * .09;
    if (B.on) B.draw({ k: 0, t: curName, rot: [0, Math.sin(now / 2600) * .16 + (1 - curName) * 1.2], off: [0, 0], scale: Math.min(1.5, B.w / B.h * .92), time: now / 1000 });
  }

  /* ---------- Móviles con relieve, tarjetas y familia ---------- */
  const shots = [...document.querySelectorAll('.cm-shot')], fam = document.querySelector('.family'), cards = fam ? [...fam.children] : [];
  function paintDepth() {
    for (const s of shots) {
      const r = s.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) continue;
      const p = clamp01((innerHeight - r.top) / (innerHeight + r.height)), side = s.closest('.flip') ? -1 : 1;
      s.style.setProperty('--ry', `${(side * (-34 + p * 40)).toFixed(2)}deg`); s.style.setProperty('--rx', `${(16 - p * 18).toFixed(2)}deg`); s.style.setProperty('--ty', `${(90 - p * 120).toFixed(1)}px`);
    }
    if (cards.length && innerWidth > 1000) {
      const r = fam.getBoundingClientRect(), p = ease(clamp01((innerHeight * .98 - r.top) / (innerHeight * .5))), step = r.width / cards.length;
      cards.forEach((c, i) => { const k = i - 2, q = 1 - p; c.style.transform = q < .002 ? '' : `translate3d(${(-k * step * q).toFixed(1)}px, ${(q * (60 + Math.abs(k) * 14)).toFixed(1)}px, 0) rotate(${(k * 7 * q).toFixed(2)}deg)`; c.style.zIndex = q < .002 ? '' : 5 - Math.abs(k); });
    } else cards.forEach(c => { c.style.transform = ''; });
  }
  if (fine && !calmMode) {
    document.querySelectorAll('.cm, .nt, .family li').forEach(c => c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`);
    }));
    document.querySelectorAll('.filo .pill').forEach(b => {
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.translate = `${((e.clientX - r.left - r.width / 2) * .22).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * .3).toFixed(1)}px`; });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });
  }
  // Demostración: quitar el anuncio deja el resultado igual
  const sw = document.getElementById('ad-switch');
  if (sw) sw.addEventListener('click', () => {
    const on = sw.getAttribute('aria-checked') !== 'true';
    sw.setAttribute('aria-checked', on); const card = sw.closest('.cm'); card.classList.toggle('no-ad', !on);
    const res = card.querySelector('.ad-res'); res.classList.remove('beat'); void res.offsetWidth; res.classList.add('beat');
  });

  if (calmMode) return;
  document.fonts.ready.then(() => {
    try {
      const mist = cloud();
      root.classList.add('wow');
      A = new Swarm(story.querySelector('canvas'), [mist, house(), plan(), sheet(), phone(), drawn(sign, .02)]);
      B = new Swarm(nameBox.querySelector('canvas'), [mist, drawn(letters, .07)]);
    } catch (err) { console.warn('Filosofía sin partículas:', err.message); root.classList.remove('wow'); A = B = null; }
    born = performance.now();
    const loop = now => { if (A && !A.dead) paintStory(now); if (B && !B.dead) paintName(now); paintDepth(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
})();
