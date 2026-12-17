import { initKit } from '../kit/kit.js?v=1';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const html = document.documentElement, NS = 'http://www.w3.org/2000/svg';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let kit = null;
const fmt = v => v == null ? null : (kit ? kit.money(v) : '$' + Number(v).toLocaleString('es-AR'));

// forma de mordida: círculo grande + dientes sobre el borde
function circ(cx, cy, r) { return `M${cx - r},${cy}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`; }
function mordida(cx, cy, r, dientes = 16, rd = .16) {
  let d = circ(cx, cy, r);
  for (let i = 0; i < dientes; i++) { const a = i / dientes * Math.PI * 2; d += circ(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * rd); }
  return d;
}

/* ---------- INTRO: el nombre se escribe y tres mordidas se comen la pantalla ---------- */
const intro = $('#intro');
function terminarIntro() { intro.classList.add('listo'); html.classList.remove('con-intro'); arrancarHero(); }
if (html.classList.contains('con-intro')) {
  const g = $('#intro-bites');
  const W = innerWidth, H = innerHeight, cel = W < 700;
  const M = Math.max(W, H);
  const els = [[W * 1.02, H * .2, M * (cel ? .26 : .16)], [-W * .02, H * .78, M * (cel ? .3 : .19)], [W * .7, H * 1.04, M * (cel ? .3 : .2)]].map(([x, y, r]) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', mordida(x, y, r, 14, .14));
    p.style.transformOrigin = `${x}px ${y}px`; p.style.transform = 'scale(0)';
    g.appendChild(p); return p;
  });
  const foto = $('.ha-foto.activa');
  const espera = Promise.race([Promise.all([document.fonts.ready, new Promise(r => { if (foto.complete) r(); else { foto.onload = foto.onerror = r; } })]), new Promise(r => setTimeout(r, 1300))]);
  const t0 = performance.now();
  espera.then(() => {
    const base = Math.max(0, (cel ? 520 : 760) - (performance.now() - t0)), paso = cel ? 160 : 220;
    els.forEach((p, i) => setTimeout(() => p.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 230, easing: 'cubic-bezier(.3,1.4,.6,1)', fill: 'forwards' }), base + i * paso));
    setTimeout(() => {
      intro.classList.add('fin');
      const fin = document.createElementNS(NS, 'path');
      fin.setAttribute('d', mordida(W / 2, H / 2, Math.hypot(W, H) * .62, 18, .1));
      fin.style.transformOrigin = '50% 50%'; g.appendChild(fin);
      fin.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: cel ? 360 : 480, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' }).onfinish = terminarIntro;
    }, base + 3 * paso + 40);
  });
  setTimeout(() => { if (!intro.classList.contains('listo')) terminarIntro(); }, 4500);
}

/* ---------- BARRA + MENÚ ---------- */
const barra = $('#barra'), heroEl = $('#heroA');
let tick = false;
addEventListener('scroll', () => {
  if (tick) return; tick = true;
  requestAnimationFrame(() => { tick = false; barra.classList.toggle('solida', scrollY > heroEl.offsetHeight - 70); });
}, { passive: true });
const menu = $('#menu'), btnMenu = $('.barra-menu');
let sy = 0;
function abrirMenu() { sy = scrollY; menu.hidden = false; btnMenu.setAttribute('aria-expanded', 'true'); document.body.style.cssText = `position:fixed;top:${-sy}px;left:0;right:0`; menu.querySelector('.menu-x').focus(); }
function cerrarMenu(destino) {
  if (menu.hidden) return; menu.hidden = true; btnMenu.setAttribute('aria-expanded', 'false'); document.body.style.cssText = '';
  scrollTo({ top: sy, behavior: 'instant' });
  if (destino) requestAnimationFrame(() => destino.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })); else btnMenu.focus();
}
btnMenu.addEventListener('click', abrirMenu);
menu.querySelector('.menu-x').addEventListener('click', () => cerrarMenu());
menu.addEventListener('click', e => {
  const a = e.target.closest('a'); if (a) { e.preventDefault(); cerrarMenu($(a.getAttribute('href'))); return; }
  if (e.target.closest('button[data-kit-open]')) cerrarMenu();
});
addEventListener('keydown', e => { if (e.key === 'Escape') { cerrarMenu(); cerrarVisor(); } });

/* ---------- HERO: las fotos pasan solas o con los botoncitos ---------- */
const CAPS = ['La masa, abierta a mano.', 'El horno rojo, a leña.', 'A la pala, directo al plato.', 'Y el primer morso es tuyo.'];
const fotos = $$('.ha-foto'), pasos = $$('.ha-pasos button');
const DUR = 5000;
let paso = 0, timer = null, enPantalla = true, pausa = false;
function irPaso(n, manual) {
  if (n === paso && !manual) return;
  const prev = paso; paso = n;
  fotos.forEach((f, i) => { f.classList.toggle('previa', i === prev && prev !== n); f.classList.toggle('activa', i === n); if (i !== n && i !== prev) f.classList.remove('previa'); });
  if (fotos[n].loading === 'lazy') fotos[n].loading = 'eager';
  pasos.forEach((b, i) => { b.classList.toggle('on', i === n); b.classList.toggle('visto', i < n); b.setAttribute('aria-pressed', String(i === n)); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; });
  $('#haNum').textContent = '0' + (n + 1); $('#haCap').textContent = CAPS[n];
  if (!reduce) $('.ha-paso').animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 420, easing: 'steps(14)' });
  programar();
}
function programar() {
  clearTimeout(timer);
  if (reduce || !enPantalla || pausa || document.hidden || html.classList.contains('con-intro')) return;
  timer = setTimeout(() => irPaso((paso + 1) % 4), DUR);
}
function arrancarHero() { heroEl.style.setProperty('--dur', DUR + 'ms'); irPaso(0, true); }
pasos.forEach((b, i) => b.addEventListener('click', () => irPaso(i, true)));
new IntersectionObserver(es => { enPantalla = es[0].isIntersecting; heroEl.classList.toggle('pausa', !enPantalla); programar(); }, { threshold: .3 }).observe(heroEl);
document.addEventListener('visibilitychange', programar);
const ventana = $('.ha-ventana');
ventana.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { pausa = true; heroEl.classList.add('pausa'); clearTimeout(timer); } });
ventana.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { pausa = false; heroEl.classList.remove('pausa'); irPaso(paso, true); } });
if (!html.classList.contains('con-intro')) arrancarHero();
addEventListener('load', () => setTimeout(() => fotos.forEach(f => { f.loading = 'eager'; }), 800));
// el texto del anillo gira despacio (SMIL: no usa JS por cuadro)
{
  const tps = $$('.anillo-t'), L = $('#ovalo').getTotalLength();
  tps.forEach((t, i) => {
    t.setAttribute('textLength', String(L - 4)); t.setAttribute('lengthAdjust', 'spacing');
    t.setAttribute('startOffset', String(i ? L : 0));
    if (!reduce) {
      const a = document.createElementNS(NS, 'animate');
      a.setAttribute('attributeName', 'startOffset'); a.setAttribute('from', String(i ? L : 0)); a.setAttribute('to', String(i ? 0 : -L));
      a.setAttribute('dur', '70s'); a.setAttribute('repeatCount', 'indefinite');
      t.appendChild(a);
    }
  });
}

/* ---------- WOW: AL HORNO ---------- */
const PIZZAS = [
  { id: 'margherita', n: '02' }, { id: 'papa', n: '03' }, { id: 'cuatro', n: '04' }, { id: 'mortadella', n: '05' },
  { id: 'cebollas', n: '06' }, { id: 'nduja', n: '07' }, { id: 'girgolas', n: '08' }, { id: 'puttanesca', n: '09' }, { id: 'bresaola', n: '10' },
];
// datos de respaldo hasta que cargue el kit (después manda lo que edite el dueño en /admin)
const RESPALDO = {
  margherita: ['Margherita', 'Pomodoro, parmesano, fior di latte, albahaca y AOVE.', 25900],
  papa: ['Papa', 'Mozzarella, crema de provola ahumada, romero, parmesano y AOVE.', 25900],
  cuatro: ['Cuatro quesos', 'Fior di latte, fontina, parmesano, gorgonzola y miel.', 25900],
  mortadella: ['Mortadella', 'Pesto de albahaca, fior di latte, mortadella, ricota cremosa, albahaca fresca, pistacchios y parmesano.', 32100],
  cebollas: ['Quesos y cebollas', 'Mozzarella, provola ahumada, fior di latte, cebolla blanca, cebolla morada, ciboulette y pimienta negra.', 25900],
  nduja: ['Nduja', 'Pomodoro, mozzarella, nduja, orégano, miel y aceite de peperoncino.', 31400],
  girgolas: ['Gírgolas', 'Crema de provola ahumada y limón, fior di latte, gírgolas asadas, parmesano, salvia y demi glace de hongos.', 27200],
  puttanesca: ['Puttanesca', 'Clásica, con anchoas y albahaca. Vegana, con berenjena frita y albahaca.', 24800],
  bresaola: ['Bresaola', 'Pomodoro, rúcula, stracciatella, bresaola, parmesano y AOVE.', 31400],
};
let PRODS = [];
const prod = id => PRODS.find(p => p.id === id);
const datoPizza = id => { const p = prod(id); return p ? [p.nombre, p.descripcion || '', p.precio] : RESPALDO[id]; };

const riel = $('#riel'), cuerpo = $('#cuerpo'), plato = $('#plato'), escena = $('#escena');
const platoPizza = $('#platoPizza'), vuelo = $('#vuelo'), ficha = $('#ficha');
new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { PIZZAS.forEach(p => { const i = new Image(); i.src = `img/pz-${p.id}.webp`; }); o.disconnect(); } }, { rootMargin: '700px' }).observe(escena);

function pintarRiel() {
  riel.innerHTML = PIZZAS.map((p, i) => `<button type="button" class="comanda${i === 0 && actual < 0 ? ' invita' : ''}" role="option" aria-selected="${i === actual}" data-i="${i}"><b>Nº ${p.n}</b><span>${esc(datoPizza(p.id)[0])}</span></button>`).join('');
}
let ocupado = false, actual = -1, morsos = 0;
const marcas = [];
pintarRiel();

function rel(el) { const a = el.getBoundingClientRect(), e = escena.getBoundingClientRect(); return { x: a.left - e.left, y: a.top - e.top, w: a.width, h: a.height }; }
async function hornear(i) {
  if (ocupado || i === actual) return; ocupado = true; actual = i;
  $$('.comanda').forEach((c, k) => { c.setAttribute('aria-selected', String(k === i)); c.classList.remove('invita'); });
  const p = PIZZAS[i], src = `img/pz-${p.id}.webp`;
  await new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = src; });
  const pl = rel(plato), ov = rel(cuerpo);
  const size = pl.w * .84, px = pl.x + (pl.w - size) / 2, py = pl.y + (pl.h - size) / 2;
  const mx = ov.x + ov.w / 2 - size / 2, my = ov.y + ov.h * (300 / 440) - size / 2, sB = (ov.w * .32) / size;
  if (!platoPizza.hidden) await platoPizza.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(40%) scale(.6)', opacity: 0 }], { duration: reduce ? 1 : 260, easing: 'ease-in' }).finished;
  platoPizza.hidden = true; $('#platoVacio').hidden = true;
  if (!reduce) {
    vuelo.src = src; vuelo.hidden = false; vuelo.style.width = vuelo.style.height = size + 'px';
    vuelo.classList.add('cruda'); vuelo.style.zIndex = 4;
    await vuelo.animate([
      { transform: `translate(${px}px,${py}px) scale(.9)`, opacity: 0 },
      { transform: `translate(${px}px,${py}px) scale(1)`, opacity: 1, offset: .25 },
      { transform: `translate(${mx}px,${my}px) scale(${sB},${sB * .38})`, opacity: 1 }
    ], { duration: 620, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished;
    vuelo.style.zIndex = 1; cuerpo.classList.add('fuego');
    await new Promise(r => setTimeout(r, 1050));
    vuelo.classList.remove('cruda'); vuelo.style.zIndex = 4; cuerpo.classList.remove('fuego');
    await vuelo.animate([
      { transform: `translate(${mx}px,${my}px) scale(${sB},${sB * .38})` },
      { transform: `translate(${px}px,${py - pl.h * .12}px) scale(1.04)`, offset: .78 },
      { transform: `translate(${px}px,${py}px) scale(1)` }
    ], { duration: 560, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }).finished;
  }
  const [nom, desc, precio] = datoPizza(p.id);
  platoPizza.src = src; platoPizza.alt = 'Pizza ' + nom + ' de MORSO'; platoPizza.hidden = false;
  platoPizza.style.webkitMaskImage = platoPizza.style.maskImage = ''; morsos = 0; marcas.length = 0;
  vuelo.hidden = true;
  $('#fichaNum').textContent = 'Nº ' + p.n + ' · PIZZA'; $('#fichaNom').textContent = nom; $('#fichaDesc').textContent = desc;
  $('#fichaPrecio').textContent = fmt(precio) || 'Consultar';
  pintarFicha();
  ficha.classList.remove('sale'); void ficha.offsetWidth; ficha.classList.add('sale');
  ocupado = false;
}
function pintarFicha() {
  const mas = $('#fichaMas'), b = mas.querySelector('.mas-n');
  if (actual < 0) return;
  const id = PIZZAS[actual].id, p = prod(id);
  mas.disabled = !(kit && p && kit.pedible(p));
  mas.dataset.id = id;
  mas.setAttribute('aria-label', 'Sumar ' + (p?.nombre || '') + ' a la comanda');
  const n = cuantos(id); b.hidden = !n; b.textContent = n;
}
$('#fichaMas').addEventListener('click', e => { const id = e.currentTarget.dataset.id; if (kit && id) kit.carrito.agregar(id, 1, { origen: e.currentTarget }); });

// tocar o arrastrar la comanda al horno
let drag = null;
riel.addEventListener('pointerdown', e => { const c = e.target.closest('.comanda'); if (!c) return; drag = { c, x: e.clientX, y: e.clientY, on: false, id: e.pointerId }; });
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.on) {
    if (dy > 14 && Math.abs(dy) > Math.abs(dx)) {
      drag.on = true; drag.c.classList.add('arrastrando');
      drag.g = drag.c.cloneNode(true); drag.g.classList.add('fantasma'); drag.g.classList.remove('arrastrando', 'invita'); document.body.appendChild(drag.g);
      try { riel.setPointerCapture(e.pointerId); } catch (_) { /* sin captura */ }
    } else return;
  }
  e.preventDefault();
  drag.g.style.left = e.clientX + 'px'; drag.g.style.top = e.clientY + 'px';
  const r = cuerpo.getBoundingClientRect();
  cuerpo.classList.toggle('apuntado', e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom);
}, { passive: false });
function soltar(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  if (d.on) {
    d.g.remove(); d.c.classList.remove('arrastrando');
    const dentro = cuerpo.classList.contains('apuntado'); cuerpo.classList.remove('apuntado');
    if (dentro) hornear(+d.c.dataset.i);
  } else if (e.type === 'pointerup' && Math.abs(e.clientX - d.x) < 8 && Math.abs(e.clientY - d.y) < 8) hornear(+d.c.dataset.i);
}
addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
riel.addEventListener('keydown', e => { const c = e.target.closest('.comanda'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); hornear(+c.dataset.i); } });

// pegale un morso a la pizza del plato
platoPizza.addEventListener('click', e => {
  if (ocupado) return;
  const r = platoPizza.getBoundingClientRect();
  const a = Math.atan2((e.clientY - r.top) / r.height - .5, (e.clientX - r.left) / r.width - .5);
  const x = .5 + Math.cos(a) * .5, y = .5 + Math.sin(a) * .5;
  marcas.push([x, y, a]); morsos++;
  const capas = marcas.flatMap(([mx, my, ma]) => [0, 1, 2].map(k => {
    const ang = ma + Math.PI / 2, rr = k === 1 ? 16 : 11;
    const cx = (mx + Math.cos(ang) * .06 * (k - 1)) * 100, cy = (my + Math.sin(ang) * .06 * (k - 1)) * 100;
    return `radial-gradient(circle at ${cx}% ${cy}%, transparent ${rr}%, #000 ${rr + .5}%)`;
  }));
  platoPizza.style.webkitMaskImage = platoPizza.style.maskImage = capas.join(',');
  platoPizza.style.webkitMaskComposite = 'source-in'; platoPizza.style.maskComposite = 'intersect';
  if (!reduce) platoPizza.animate([{ transform: 'scale(1)' }, { transform: 'scale(.96)' }, { transform: 'scale(1)' }], { duration: 220 });
  const pl = rel(plato);
  for (let k = 0; k < 6 && !reduce; k++) {
    const m = document.createElement('i'); m.className = 'miga';
    m.style.left = pl.x + pl.w * (.08 + x * .84) + 'px'; m.style.top = pl.y + pl.h * (.08 + y * .84) + 'px'; escena.appendChild(m);
    m.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${(Math.random() - .5) * 70}px,${20 + Math.random() * 40}px)`, opacity: 0 }], { duration: 600 + Math.random() * 300, easing: 'cubic-bezier(.2,.6,.4,1)' }).onfinish = () => m.remove();
  }
  if (morsos >= 4) setTimeout(() => { morsos = 0; marcas.length = 0; platoPizza.style.webkitMaskImage = platoPizza.style.maskImage = ''; platoPizza.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 }); }, 900);
});

/* ---------- LA CARTA: hoja escrita a máquina ---------- */
const NUM = { marinara: '01', margherita: '02', papa: '03', cuatro: '04', mortadella: '05', cebollas: '06', nduja: '07', girgolas: '08', puttanesca: '09', bresaola: '10', remolachas: '15', caesar: '16', spaghetti: '17', lasagna: '18', risotto: '19', 'milanesa-cerdo': '20', 's-berenjenas': '25', 's-mortadella': '26', 's-pollo': '27', 's-albondigas': '28' };
const PEDIR = new Set(['platos-chicos', 'pizzas', 'cocina', 'sandwiches', 'postres']);
const AGRUPAR = new Set(['bebidas', 'vinos']);
let anchoPrev = innerWidth >= 900;
addEventListener('resize', () => { const a = innerWidth >= 900; if (a !== anchoPrev && CATS.length) { anchoPrev = a; pagActual = 0; pintarSeccion(false); } });
const DEF_FOTO = { 'platos-chicos': 'img/p-berenjenas.webp', pizzas: 'img/pz-margherita.webp', cocina: 'img/p-lasagna.webp', sandwiches: 'img/p-sandwich-mortadella.webp', postres: 'img/p-tiramisu.webp', bebidas: 'img/vinos-520.webp', cafeteria: 'img/p-tiramisu.webp', vinos: 'img/vinos-520.webp' };
const TAGS = { casa: 'de la casa', picante: 'picante', veggie: 'veggie' };
let CATS = [], secActual = 0;
const indice = $('#indice'), lista = $('#lista');
const thumb = f => f ? f.replace(/\.webp$/, '-t.webp') : '';

function itemHTML(p, cat) {
  const precio = kit ? kit.precio(p) : p.precio;
  const pr = precio != null ? `<span class="pr">${esc(fmt(precio))}</span>` : '<span class="pr no">Consultar</span>';
  const num = NUM[p.id] ? `<span class="num">${NUM[p.id]}.</span> ` : '';
  const tags = (p.etiquetas || []).filter(t => TAGS[t]).map(t => `<span class="it-tag">${TAGS[t]}</span>`).join('');
  const desc = AGRUPAR.has(cat) ? '' : (p.descripcion ? `<p class="it-desc">${esc(p.descripcion)}</p>` : '');
  const foto = p.foto ? `<button type="button" class="it-foto" data-foto="${esc(p.foto)}" aria-label="Ver foto: ${esc(p.nombre)}"><img src="${esc(thumb(p.foto))}" alt="" width="160" height="160" loading="lazy" data-kit-ph="no"></button>` : '<span class="it-sinfoto"></span>';
  const pedible = PEDIR.has(cat) && kit && kit.pedible(p);
  const mas = PEDIR.has(cat) ? (pedible ? `<button type="button" class="mas" data-id="${esc(p.id)}" aria-label="Sumar ${esc(p.nombre)} a la comanda"><span aria-hidden="true">+</span><i class="mas-n" hidden>0</i></button>` : '<span class="it-vacio"></span>') : '';
  return `<li class="it" data-foto="${esc(p.foto || '')}" data-nom="${esc(p.nombre)}">${foto}<div><p class="it-nom">${num}<span class="n">${esc(p.nombre)}${tags}</span><i class="pt"></i>${pr}</p>${desc}</div>${mas}</li>`;
}
function pintarIndice() {
  indice.innerHTML = CATS.map((c, i) => `<button type="button" role="tab" id="tab-${c.id}" aria-controls="lista" aria-selected="${i === secActual}" data-s="${i}"><b>${String(i + 1).padStart(2, '0')}</b>${esc(c.nombre)}<small>${c.items.length}</small></button>`).join('');
}
let pagActual = 0;
const porPagina = () => innerWidth >= 900 ? (innerHeight < 760 ? 10 : 14) : 6;
function paginas(c) {
  const K = porPagina(), out = [];
  let pag = null, g = null, n = 0;
  c.items.forEach(p => {
    const gp = AGRUPAR.has(c.id) ? (p.descripcion || '') : '';
    if (!pag || n === K) { pag = []; out.push(pag); n = 0; if (gp) pag.push({ g: gp }); g = gp; }
    if (gp && gp !== g) { pag.push({ g: gp }); g = gp; }
    pag.push({ p }); n++;
  });
  return out;
}
function pintarSeccion(animar) {
  const c = CATS[secActual]; if (!c) return;
  const PG = paginas(c); if (pagActual >= PG.length) pagActual = PG.length - 1;
  const cuerpoL = `<ul class="items">${PG[pagActual].map(e => e.g ? `<li class="grupo">${esc(e.g)}</li>` : itemHTML(e.p, c.id)).join('')}</ul>`;
  const ant = pagActual > 0 ? 'Anterior' : (CATS[secActual - 1]?.nombre || '');
  const sig = pagActual < PG.length - 1 ? `Más ${c.nombre.toLowerCase()}` : (CATS[secActual + 1]?.nombre || '');
  const hayAnt = pagActual > 0 || secActual > 0, haySig = pagActual < PG.length - 1 || secActual < CATS.length - 1;
  lista.setAttribute('aria-labelledby', 'tab-' + c.id);
  lista.innerHTML = `<div class="${animar ? 'sec-in' : ''}"><header class="sec-cab"><h3 class="sec-tit">${esc(c.nombre)} · ${c.items.length}</h3>${c.bajada ? `<p class="sec-sub">${esc(c.bajada)}</p>` : ''}${PEDIR.has(c.id) ? '<p class="sec-sub">Para retirar: sumalo con el +.</p>' : ''}</header>${cuerpoL}
    <nav class="lista-pie" aria-label="Más de la carta"><button type="button" data-ir="-1" ${hayAnt ? '' : 'disabled'}>← ${esc(ant)}</button>${PG.length > 1 ? `<span class="pag">${pagActual + 1} / ${PG.length}</span>` : ''}<button type="button" data-ir="1" ${haySig ? '' : 'disabled'}>${esc(sig)} →</button></nav></div>`;
  $$('.indice button').forEach((b, i) => b.setAttribute('aria-selected', String(i === secActual)));
  const act = indice.querySelector(`[data-s="${secActual}"]`);
  if (act && innerWidth < 900) indice.scrollTo({ left: act.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' });
  mostrarVista(c.items.find(p => p.foto)?.foto || DEF_FOTO[c.id], c.nombre);
  pintarCuentas();
}
function mover(d) {
  const PG = paginas(CATS[secActual]);
  if (d > 0 && pagActual < PG.length - 1) { pagActual++; pintarSeccion(true); }
  else if (d < 0 && pagActual > 0) { pagActual--; pintarSeccion(true); }
  else if (d > 0 && secActual < CATS.length - 1) irSeccion(secActual + 1);
  else if (d < 0 && secActual > 0) { secActual--; pagActual = paginas(CATS[secActual]).length - 1; pintarSeccion(true); }
  const top = $('#hoja').getBoundingClientRect().top + scrollY - 70;
  if (scrollY > top + 40) scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
}
function irSeccion(i, scroll) {
  secActual = Math.max(0, Math.min(CATS.length - 1, i)); pagActual = 0; pintarSeccion(true);
  if (scroll) { const top = $('#hoja').getBoundingClientRect().top + scrollY - 70; if (scrollY > top + 40) scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' }); }
}
indice.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) irSeccion(+b.dataset.s); });
indice.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); irSeccion(secActual + 1); indice.querySelector(`[data-s="${secActual}"]`)?.focus(); } if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); irSeccion(secActual - 1); indice.querySelector(`[data-s="${secActual}"]`)?.focus(); } });
lista.addEventListener('click', e => {
  const ir = e.target.closest('[data-ir]'); if (ir) { mover(+ir.dataset.ir); return; }
  const m = e.target.closest('.mas[data-id]'); if (m && kit) { kit.carrito.agregar(m.dataset.id, 1, { origen: m }); return; }
  const f = e.target.closest('.it-foto'); if (f) abrirVisor([{ src: f.dataset.foto, cap: f.closest('.it').dataset.nom }], 0);
});
// foto del plato al pasar el mouse (compu)
const vistaImg = $('#vistaImg'), vistaNom = $('#vistaNom');
let vistaSrc = '';
function mostrarVista(src, nom) {
  if (!src || innerWidth < 900) return;
  vistaNom.textContent = nom || '';
  if (src === vistaSrc) return; vistaSrc = src;
  vistaImg.classList.add('cambia');
  const im = new Image(); im.onload = () => { vistaImg.src = src; vistaImg.alt = nom || ''; vistaImg.classList.remove('cambia'); }; im.src = src;
}
let rafV = 0;
lista.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const it = e.target.closest('.it[data-foto]'); if (!it || !it.dataset.foto) return;
  cancelAnimationFrame(rafV); rafV = requestAnimationFrame(() => mostrarVista(it.dataset.foto, it.dataset.nom));
});

// cantidades en los + (globito, sin mover nada)
let CUENTA = {};
const cuantos = id => CUENTA[id] || 0;
function pintarCuentas() {
  $$('.mas[data-id]').forEach(b => { const n = cuantos(b.dataset.id), i = b.querySelector('.mas-n'); if (!i) return; i.hidden = !n; i.textContent = n; });
  pintarFicha();
}
document.addEventListener('kit:carrito', e => {
  CUENTA = {};
  (e.detail?.lineas || []).forEach(l => { if (l.id) CUENTA[l.id] = (CUENTA[l.id] || 0) + (l.cant || 0); });
  pintarCuentas();
});

async function cargarCarta() {
  PRODS = (await kit.store.getProductos()).filter(p => p.disponible !== false);
  const cfgCats = await kit.store.getCategorias();
  CATS = cfgCats.map(c => ({ ...c, items: PRODS.filter(p => p.categoria === c.id) })).filter(c => c.items.length);
  if (secActual >= CATS.length) secActual = 0;
  pintarIndice(); pintarSeccion(false); pintarRiel();
  if (actual >= 0) { const [nom, desc, precio] = datoPizza(PIZZAS[actual].id); $('#fichaNom').textContent = nom; $('#fichaDesc').textContent = desc; $('#fichaPrecio').textContent = fmt(precio) || 'Consultar'; pintarFicha(); }
}

/* ---------- EL SALÓN: galería + visor ---------- */
const galeria = $('#galeria');
const FOTOS_SALON = $$('#galeria .foto img').map(im => ({ src: im.currentSrc || im.src, big: (im.getAttribute('srcset') || '').split(',').pop().trim().split(' ')[0] || im.src, cap: im.alt }));
// arrastre con el mouse (celu: scroll nativo)
{
  let g = null;
  galeria.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || getComputedStyle(galeria).display === 'grid') return; g = { x: e.clientX, s: galeria.scrollLeft, mov: false }; });
  addEventListener('pointermove', e => { if (!g) return; const dx = e.clientX - g.x; if (Math.abs(dx) > 5) { g.mov = true; galeria.classList.add('arrastra'); } galeria.scrollLeft = g.s - dx; });
  addEventListener('pointerup', () => { if (!g) return; const m = g.mov; g = null; galeria.classList.remove('arrastra'); if (m) { galeria.dataset.mov = '1'; setTimeout(() => delete galeria.dataset.mov, 50); } });
  galeria.addEventListener('dragstart', e => e.preventDefault());
}
galeria.addEventListener('click', e => { const b = e.target.closest('.foto'); if (!b || galeria.dataset.mov) return; abrirVisor(FOTOS_SALON.map(f => ({ src: f.big, cap: f.cap })), +b.dataset.i); });

const visor = $('#visor'), visorImg = $('#visorImg');
let VIS = [], vi = 0, visorPrev = null;
function abrirVisor(lista, i) {
  VIS = lista; vi = i; visorPrev = document.activeElement; visor.hidden = false; html.style.overflow = 'hidden';
  visor.querySelectorAll('.visor-nav').forEach(b => { b.style.visibility = VIS.length > 1 ? 'visible' : 'hidden'; });
  pintarVisor(); visor.querySelector('.visor-x').focus();
}
function pintarVisor() { visorImg.src = VIS[vi].src; visorImg.alt = VIS[vi].cap || ''; $('#visorCap').textContent = VIS[vi].cap || ''; }
function cerrarVisor() { if (visor.hidden) return; visor.hidden = true; html.style.overflow = ''; visorPrev?.focus?.(); }
visor.addEventListener('click', e => {
  if (e.target.closest('.visor-x') || e.target === visor) return cerrarVisor();
  if (e.target.closest('.prev')) { vi = (vi - 1 + VIS.length) % VIS.length; pintarVisor(); }
  if (e.target.closest('.next')) { vi = (vi + 1) % VIS.length; pintarVisor(); }
});
addEventListener('keydown', e => { if (visor.hidden) return; if (e.key === 'ArrowLeft') { vi = (vi - 1 + VIS.length) % VIS.length; pintarVisor(); } if (e.key === 'ArrowRight') { vi = (vi + 1) % VIS.length; pintarVisor(); } });

/* ---------- la píldora del panel no tapa el hero ni el horno en el celu ---------- */
{
  const vis = new Set();
  const o = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)); html.classList.toggle('tapa-pill', vis.size > 0); html.classList.toggle('tapa-fab', vis.has(ficha)); }, { threshold: .05 });
  [heroEl, escena, ficha].forEach(el => o.observe(el));
}

/* ---------- entradas: mordisco en fotos, subida en textos ---------- */
$$('#galeria .foto, .llevar-foto').forEach(el => el.classList.add('mordisco'));
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { threshold: .18 });
$$('.rv, .mordisco').forEach(el => io.observe(el));

/* ---------- KIT ---------- */
initKit({ config: 'cliente.json', carrito: { label: 'Tu comanda' }, badge: true, imagenes: { lqip: 'img/lqip.json' } })
  .then(async k => {
    kit = k;
    await cargarCarta();
    kit.store.onChange?.(cargarCarta);
    const est = kit.abierto(); const e = $('#estado');
    e.classList.toggle('abierto', !!est.abierto);
    e.querySelector('span').textContent = est.abierto ? `Abierto ahora · cierra ${est.cierra} hs` : (est.abre ? `Cerrado ahora · abre hoy ${est.abre} hs` : 'Cerrado ahora · abre el martes 12:00 hs');
  })
  .catch(err => { console.warn('[morso] kit', err); lista.innerHTML = '<p class="lista-carga">No se pudo cargar la carta.</p>'; });
