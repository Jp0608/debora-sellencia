// A faixa limão: cresce presa à rolagem (e não volta a encolher) até virar um bloco, e os ícones da marca caem do alto,
// quicam e se empilham no chão. O bloco já nasce com a altura final; o crescimento é um recorte (clip-path), que só
// repinta, em vez de mexer na altura a cada quadro (o que refaria o layout da página inteira abaixo dele). Dá para pegar um ícone com o mouse ou o dedo e jogar. A simulação para sozinha quando
// tudo assenta e só roda com o bloco na tela.
import { gsap } from 'gsap';
import { aoMudarLargura } from './largura.js';

const ICONES = ['i-frasco', 'i-pincel', 'i-gota', 'i-lixa', 'i-flor', 'i-cereja', 'i-brilho', 'i-coracao', 'i-olho', 'i-casa', 'i-sorriso', 'i-agenda'];
const G = 2400; // px/s²
const suave = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

export function faixa({ reduzido }) {
  const bloco = document.querySelector('[data-faixa]');
  if (!bloco) return;
  const chao = bloco.querySelector('[data-chao]');
  const celular = matchMedia('(max-width: 760px)');
  const baixa = bloco.offsetHeight;
  const alta = () => (celular.matches ? 340 : Math.max(380, Math.min(470, innerHeight * 0.5)));
  const raio = parseFloat(getComputedStyle(bloco).borderTopLeftRadius) || 30;
  let altura = alta();
  bloco.style.height = `${altura}px`;
  const R = celular.matches ? 26 : 32;

  const corpos = ICONES.slice(0, celular.matches ? 9 : 12).map((id) => {
    const el = document.createElement('span');
    el.className = 'peca';
    el.style.width = el.style.height = `${R * 2}px`;
    el.style.margin = `${-R}px 0 0 ${-R}px`;
    el.innerHTML = `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
    if (id === 'i-gota') el.querySelector('svg').style.cssText = 'width:20px;height:26px;color:var(--c-cereja)';
    chao.append(el);
    return { el, x: -200, y: -200, vx: 0, vy: 0, giro: 0, preso: false };
  });

  let caiu = false;
  let rodando = false;
  let visivel = false;
  let quieto = 0;
  const W = () => bloco.clientWidth;
  const H = () => bloco.clientHeight;

  function desenha() {
    for (const c of corpos) c.el.style.transform = `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0) rotate(${c.giro.toFixed(1)}deg)`;
  }

  function passo(dt) {
    const w = W();
    const h = H();
    for (const c of corpos) {
      if (c.preso) continue;
      c.vy += G * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.x < R) { c.x = R; c.vx = Math.abs(c.vx) * 0.45; }
      if (c.x > w - R) { c.x = w - R; c.vx = -Math.abs(c.vx) * 0.45; }
      if (c.y > h - R - 8) {
        c.y = h - R - 8;
        c.vy = -Math.abs(c.vy) * 0.34;
        if (Math.abs(c.vy) < 40) c.vy = 0;
        c.vx *= 0.92;
      }
      c.giro += (c.vx * dt * 180) / (Math.PI * R);
    }
    // encontros entre peças: separa e troca o impulso na linha dos centros
    for (let i = 0; i < corpos.length; i++) {
      for (let j = i + 1; j < corpos.length; j++) {
        const a = corpos[i];
        const b = corpos[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d >= 2 * R) continue;
        const nx = dx / d;
        const ny = dy / d;
        const sobra = 2 * R - d;
        const ma = a.preso ? 0 : 1;
        const mb = b.preso ? 0 : 1;
        if (!ma && !mb) continue;
        a.x -= (nx * sobra * ma) / (ma + mb);
        a.y -= (ny * sobra * ma) / (ma + mb);
        b.x += (nx * sobra * mb) / (ma + mb);
        b.y += (ny * sobra * mb) / (ma + mb);
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn < 0) {
          const k = (-(1 + 0.3) * vn) / (ma + mb);
          a.vx -= k * nx * ma;
          a.vy -= k * ny * ma;
          b.vx += k * nx * mb;
          b.vy += k * ny * mb;
        }
      }
    }
  }

  const anda = (_, dtMs) => {
    const dt = Math.min(dtMs, 40) / 1000 / 3;
    for (let k = 0; k < 3; k++) passo(dt);
    desenha();
    const mexendo = corpos.some((c) => c.preso || Math.abs(c.vx) > 6 || Math.abs(c.vy) > 6);
    quieto = mexendo ? 0 : quieto + 1;
    if (quieto > 45) para();
  };
  function liga() {
    if (rodando || !visivel) return;
    rodando = true;
    quieto = 0;
    gsap.ticker.add(anda);
  }
  function para() {
    if (!rodando) return;
    rodando = false;
    gsap.ticker.remove(anda);
  }

  function solta() {
    caiu = true;
    const w = W();
    corpos.forEach((c, i) => {
      c.x = R + ((i * 0.618 * w) % (w - 2 * R));
      c.y = -R * 2 - i * R * 0.9;
      c.vx = (Math.random() - 0.5) * 160;
      c.vy = 0;
    });
    liga();
  }

  // pegar e jogar
  corpos.forEach((c) => {
    let ultimo = null;
    c.el.addEventListener('pointerdown', (e) => {
      c.preso = true;
      c.el.setPointerCapture(e.pointerId);
      c.el.classList.add('is-arrasto');
      ultimo = { x: e.clientX, y: e.clientY, t: performance.now() };
      liga();
    });
    c.el.addEventListener('pointermove', (e) => {
      if (!c.preso) return;
      const b = bloco.getBoundingClientRect();
      const agora = performance.now();
      const dt = Math.max(8, agora - ultimo.t) / 1000;
      c.vx = (e.clientX - ultimo.x) / dt;
      c.vy = (e.clientY - ultimo.y) / dt;
      c.x = Math.min(W() - R, Math.max(R, e.clientX - b.left));
      c.y = Math.min(H() - R - 8, e.clientY - b.top);
      ultimo = { x: e.clientX, y: e.clientY, t: agora };
    });
    const larga = () => {
      if (!c.preso) return;
      c.preso = false;
      c.el.classList.remove('is-arrasto');
      c.vx = Math.max(-1800, Math.min(1800, c.vx));
      c.vy = Math.max(-1800, Math.min(1800, c.vy));
    };
    c.el.addEventListener('pointerup', larga);
    c.el.addEventListener('pointercancel', larga);
  });

  function abre(p) {
    const h = entre(baixa, altura, suave(p));
    bloco.style.clipPath = p >= 1 ? '' : `inset(0 0 ${(altura - h).toFixed(1)}px 0 round ${raio}px)`;
    if (p > 0.55 && !caiu) solta();
  }

  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    if (visivel && caiu) liga();
    if (!visivel) para();
  }).observe(bloco);

  if (reduzido) {
    const w = W();
    corpos.forEach((c, i) => {
      c.x = R + 10 + i * (R * 2 + 8);
      c.y = H() - R - 8;
      if (c.x > w - R) c.el.remove();
    });
    desenha();
    return;
  }

  const estado = { p: 0, max: 0 };
  abre(0);
  gsap.to(estado, {
    p: 1,
    ease: 'none',
    onUpdate() {
      estado.max = Math.max(estado.max, estado.p);
      abre(estado.max);
    },
    scrollTrigger: { trigger: bloco, start: 'top 90%', end: 'top 35%', scrub: 0.6 },
  });
  aoMudarLargura(() => {
    altura = alta();
    bloco.style.height = `${altura}px`;
    abre(estado.max);
    liga();
  });
}

const entre = (a, b, t) => a + (b - a) * t;
