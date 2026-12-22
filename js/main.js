/* Efectos de la web de BTI Software. Un solo archivo para todas las páginas: cada parte solo se activa si su sección está en la página. */
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/* Idioma: las páginas de eu/ llevan <html lang="eu"> y cargan los recursos desde la carpeta de arriba */
const EU = document.documentElement.lang === 'eu';
const T = (es, eu) => EU ? eu : es;
const ROOT = EU ? '../' : '';

/* Título de la portada: palabra a palabra */
const ht = $('hero-title');
if (ht) {
  ht.innerHTML = ht.textContent.split(' ').map((w, i) => `<span class="w" style="transition-delay:${.15 + i * .07}s">${w}</span>`).join(' ');
  requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector('.hero').classList.add('go')));
}

/* Revelado al entrar en pantalla y contadores */
function countUp(el) {
  const to = +el.dataset.count, t0 = performance.now(), d = calm ? 0 : 1400;
  const f = t => { const p = d ? clamp((t - t0) / d) : 1; el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in'); io.unobserve(e.target);
  const n = e.target.querySelector('[data-count]');
  if (n) countUp(n);
}), { threshold: .12 });
document.querySelectorAll('.rv, .fl, .obs').forEach(el => {
  if (calm) el.classList.add('in');
  io.observe(el);
});

/* Abanico de móviles de la portada: se abre al bajar y sigue un poco al ratón (en el móvil, solo con el desplazamiento) */
const fan = [...document.querySelectorAll('#fan .phone')];
let mx = 0, my = 0;
addEventListener('pointermove', e => { if (!calm && e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } }, { passive: true });
function paintFan() {
  if (!fan.length) return;
  const narrow = innerWidth < 600;
  const p = calm ? .6 : clamp(scrollY / (innerHeight * .8));
  const open = (.35 + p * .65) * (narrow ? .8 : 1);
  fan.forEach(ph => {
    const i = +ph.dataset.i;
    const x = i * 62 * open, y = Math.abs(i) * (40 - 26 * p) - p * 40, r = i * 9 * open;
    // Safari (iPhone) ordena por profundidad real e ignora z-index: el central va 60px por delante para que los laterales,
    // girados en Y, no lo atraviesen; su escala se reduce para que la perspectiva (1400px) no lo agrande
    const z = i ? 0 : 60, s = i ? .86 : (1 + p * .04) * (1400 - z) / 1400;
    ph.style.transform = `translateX(calc(-50% + ${x}%)) translateY(${y}px) translateZ(${z}px) rotateZ(${r}deg) rotateY(${mx * 14 - i * 6 * open}deg) rotateX(${-my * 8}deg) scale(${s})`;
    ph.style.zIndex = i ? 1 : 2;
  });
}

/* Historia con el móvil fijo: cambia de apartado según lo bajado */
const story = $('story');
const sts = story ? [...story.querySelectorAll('.st')] : [], simgs = story ? [...story.querySelectorAll('#story-phone img')] : [], sdots = story ? [...$('story-dots').children] : [];
let sIdx = 0;
function paintStory() {
  if (!story) return;
  const r = story.getBoundingClientRect();
  const p = clamp(-r.top / (r.height - innerHeight));
  const i = Math.min(2, Math.floor(p * 3));
  if (i !== sIdx) { sIdx = i; [sts, simgs, sdots].forEach(list => list.forEach((el, k) => el.classList.toggle('on', k === i))); }
}

/* Barra: progreso de lectura y modo oscuro sobre las secciones oscuras */
const nav = $('nav'), prog = $('progress'), darks = [...document.querySelectorAll('section.dark')];
function paintNav() {
  const h = document.documentElement.scrollHeight - innerHeight;
  prog.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
  nav.classList.toggle('on-dark', darks.some(d => { const r = d.getBoundingClientRect(); return r.top < 52 && r.bottom > 52; }));
}
/* Manifiesto de la filosofía: las palabras se encienden según lo bajado */
const mani = $('mani'), mt = $('mani-text');
const KEYS = EU ? ['ulertzeko,', 'zergatik', 'poltsikoan', 'pertsona'] : ['entender,', 'qué.', 'bolsillo.', 'persona.'];
const mws = mt ? (mt.innerHTML = mt.textContent.trim().split(/\s+/).map(w => `<span class="w${KEYS.includes(w) ? ' key' : ''}">${w}</span>`).join(' '), [...mt.children]) : [];
function paintMani() {
  if (!mani) return;
  const r = mani.getBoundingClientRect();
  const n = calm ? mws.length : Math.round(clamp(-r.top / (r.height - innerHeight) * 1.15) * mws.length);
  mws.forEach((w, k) => w.classList.toggle('on', k < n));
}
/* Escena 3D de TermikAI: se carga al acercarse y el scroll mueve el tiempo de la escena (con un poco de inercia) */
const film = $('film');
const fcaps = film ? [...film.querySelectorAll('.fc')] : [];
const FILM_DUR = 20.6, FILM_T0 = 1.3;   // el tráiler empieza en negro: se arranca con el salón ya a la vista
let fw = null, fcur = 1.3, flast = -1;
if (film && (calm || location.protocol === 'file:')) film.classList.add('still');
if (film && !film.classList.contains('still')) new IntersectionObserver((es, o) => {
  if (!es[0].isIntersecting) return; o.disconnect();
  const fr = $('film-frame'), ss = innerWidth < 700 ? 0.6 : Math.min(1.25, devicePixelRatio || 1);
  fr.onload = async () => {
    try {
      const cw = fr.contentWindow;
      await cw.READY;
      cw.render(FILM_T0);
      fw = cw;
      film.classList.add('ready');
    } catch {
      // Un archivo local o la falta de WebGL pueden impedir el acceso a la escena.
      film.classList.add('still');
    }
  };
  fr.src = `${ROOT}3d/escena.html?t=0&ss=${ss}&web`;
}, { rootMargin: '150% 0px' }).observe(film);
function paintFilm() {
  if (!film || film.classList.contains('still')) return;
  const r = film.getBoundingClientRect();
  const p = clamp(-r.top / (r.height - innerHeight)), tgt = FILM_T0 + p * (FILM_DUR - FILM_T0);
  fcur = calm ? tgt : fcur + (tgt - fcur) * .14;
  if (Math.abs(tgt - fcur) < .005) fcur = tgt;
  $('film-bar').style.transform = `scaleX(${p})`;
  film.classList.toggle('moved', p > .01);
  fcaps.forEach(c => c.classList.toggle('on', fcur >= +c.dataset.a && fcur < +c.dataset.b));
  if (fw && r.top < innerHeight && r.bottom > 0 && Math.abs(fcur - flast) > .004) { fw.render(fcur); flast = fcur; }
}
/* Filosofía: título palabra a palabra, cabecera que se aleja al bajar y siglas que se despliegan */
const pt = $('phil-title'), ph = $('phil-head');
if (pt) {
  let i = 0;
  const wrap = node => [...node.childNodes].forEach(c => {
    if (c.nodeType === 3) {
      const f = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(w => {
        if (!w) return;
        if (/^\s+$/.test(w)) { f.append(w); return; }
        const s = document.createElement('span'); s.className = 'w'; s.textContent = w; s.style.transitionDelay = `${.15 + i++ * .12}s`; f.append(s);
      });
      c.replaceWith(f);
    } else wrap(c);
  });
  wrap(pt);
  requestAnimationFrame(() => requestAnimationFrame(() => pt.classList.add('go')));
}
function paintPhil() {
  if (!ph || calm) return;
  const p = clamp(scrollY / (innerHeight * .7));
  ph.style.transform = `translateY(${p * 60}px) scale(${1 - p * .08})`;
  ph.style.opacity = 1 - p * .9;
}
const nameSec = $('name'), acro = nameSec ? [...nameSec.querySelectorAll('.acro > div')] : [];
function paintName() {
  if (!nameSec) return;
  const r = nameSec.getBoundingClientRect(), span = r.height - innerHeight;
  const p = calm || span < innerHeight * .3 ? 1 : clamp(-r.top / span);
  acro.forEach((d, k) => d.style.setProperty('--p', clamp((p - .08 - k * .24) / .3).toFixed(3)));
}
/* Recorrido de las siete ideas: la línea se rellena hasta el 60 % de la pantalla y enciende cada número */
const route = $('route'), rfill = $('route-fill'), ideas = route ? [...route.querySelectorAll('.idea')] : [];
function paintRoute() {
  if (!route) return;
  const r = route.getBoundingClientRect(), mid = innerHeight * .6;
  rfill.style.transform = `scaleY(${calm ? 1 : clamp((mid - r.top) / r.height)})`;
  ideas.forEach(d => { const t = d.querySelector('.dot').getBoundingClientRect(); d.classList.toggle('lit', calm || t.top + t.height / 2 < mid); });
}
function frame() { paintFan(); paintStory(); paintNav(); paintMani(); paintFilm(); paintPhil(); paintName(); paintRoute(); requestAnimationFrame(frame); }
requestAnimationFrame(frame);

/* Brillo que sigue al ratón en las tarjetas */
/* Iconos de los principios: se dibujan al aparecer (cada trazo mide 1) */
document.querySelectorAll('.pr svg').forEach(s => s.querySelectorAll('path, circle, rect').forEach(el => { el.setAttribute('pathLength', 1); el.classList.add('draw'); }));
/* Inclinación 3D de las tarjetas de principios, solo con ratón */
document.querySelectorAll('.pr').forEach(c => {
  c.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || calm) return;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`); c.style.setProperty('--ry', `${(x * 10).toFixed(2)}deg`);
    c.classList.add('tilt');
  });
  c.addEventListener('pointerleave', () => c.classList.remove('tilt'));
});
document.querySelectorAll('.branch, .pr').forEach(b => b.addEventListener('pointermove', e => {
  const r = b.getBoundingClientRect(); b.style.setProperty('--mx', `${e.clientX - r.left}px`); b.style.setProperty('--my', `${e.clientY - r.top}px`);
}));

/* QR (solo en la página de informes, que carga qrcodejs) */
if (window.QRCode) document.querySelectorAll('[data-qr]').forEach(el => {
  try { new QRCode(el, { text: el.dataset.qr, width: 260, height: 260, colorDark: '#1D1D1F', colorLight: '#FFFFFF', correctLevel: QRCode.CorrectLevel.M }); }
  catch (e) { el.textContent = el.dataset.qr; }
});

/* Contacto: copiar el email */
const mc = $('mail-copy');
if (mc) mc.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('mail-addr').textContent); mc.textContent = T('Copiado ✓', 'Kopiatuta ✓'); }
  catch (e) { getSelection().selectAllChildren($('mail-addr')); mc.textContent = T('Seleccionado', 'Hautatuta'); }
  setTimeout(() => mc.textContent = T('Copiar', 'Kopiatu'), 2000);
});

/* Volver arriba: botón abajo a la derecha que aparece al llegar al final de la página */
const up = document.createElement('button');
up.type = 'button'; up.className = 'to-top'; up.setAttribute('aria-label', T('Volver arriba', 'Gora itzuli'));
up.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m0 0-6 6m6-6 6 6"/></svg>';
document.body.appendChild(up);
up.addEventListener('click', () => scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }));
function paintUp() {
  const visible = scrollY > innerHeight && innerHeight + scrollY >= document.documentElement.scrollHeight - innerHeight * .6;
  up.classList.toggle('on', visible);
  up.inert = !visible;
}
addEventListener('scroll', paintUp, { passive: true }); addEventListener('resize', paintUp); paintUp();
