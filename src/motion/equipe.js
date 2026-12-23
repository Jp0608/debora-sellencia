// A Debora: a foto grande dela encolhe presa à rolagem até virar o retrato do meio do mural, e os ladrilhos em volta
// aparecem do centro para fora na mesma rolagem. O destaque mora na coluna do meio, então acompanha o ritmo dela.
// Só a moldura muda de tamanho; a foto tem tamanho fixo (o da moldura larga) e só escala por transform, então a
// imagem não é redesenhada a cada quadro (redimensionar a foto junto com a moldura pesava na rolagem).
import { gsap } from 'gsap';
import { aoMudarLargura } from './largura.js';

const suave = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2); // easeInOutQuart
const entre = (a, b, t) => a + (b - a) * t;

export function equipe({ reduzido }) {
  const mural = document.querySelector('[data-mural]');
  if (!mural) return;
  const coluna = mural.querySelector('.mural__coluna--meio');
  const vaga = mural.querySelector('[data-destaque-vaga]');
  const destaque = mural.querySelector('[data-destaque]');
  const foto = destaque.querySelector('img');
  const PROP_FOTO = 1500 / 1000; // altura / largura da foto
  let fotoW = 0; // largura fixa da foto (a da moldura larga)
  const ladrilhos = [...mural.querySelectorAll('.ladrilho')];
  const celular = matchMedia('(max-width: 760px)');
  const estado = { p: reduzido ? 1 : 0 };

  // ordem de entrada dos ladrilhos: os mais perto da vaga primeiro
  let ordem = [];
  function mede() {
    const v = vaga.getBoundingClientRect();
    const vc = { x: v.left + v.width / 2, y: v.top + v.height / 2 };
    const d = ladrilhos.map((l) => {
      const r = l.getBoundingClientRect();
      return Math.hypot(r.left + r.width / 2 - vc.x, r.top + r.height / 2 - vc.y);
    });
    const max = Math.max(...d, 1);
    ordem = d.map((x) => x / max);
  }

  function desenha() {
    const t = suave(Math.min(1, estado.p));
    const m = mural.clientWidth;
    const larguraLarga = celular.matches ? m : Math.min(m, 620);
    const alturaLarga = celular.matches ? 420 : Math.min(innerHeight * 0.62, 560);
    const vw = vaga.offsetWidth;
    const vh = vaga.offsetHeight;
    const cx = coluna.clientWidth / 2;
    const cy = vaga.offsetTop + vh / 2;
    const w = entre(larguraLarga, vw, t);
    const h = entre(alturaLarga, vh, t);
    destaque.style.width = `${w}px`;
    destaque.style.height = `${h}px`;
    // a foto cobre a moldura como um object-fit: cover, mas por escala; o rosto fica a ~32% da altura
    if (fotoW !== larguraLarga) {
      fotoW = larguraLarga;
      foto.style.width = `${fotoW}px`;
      foto.style.height = `${fotoW * PROP_FOTO}px`;
    }
    const s = Math.max(w / fotoW, h / (fotoW * PROP_FOTO));
    const dy = (0.5 - 0.32) * fotoW * PROP_FOTO * s;
    const folga = Math.max(0, (fotoW * PROP_FOTO * s - h) / 2);
    foto.style.transform = `translate(-50%, -50%) translateY(${Math.min(dy, folga).toFixed(1)}px) scale(${s.toFixed(4)})`;
    destaque.style.transform = `translate3d(${cx - w / 2}px, ${entre(0, cy - vh / 2, t)}px, 0)`;
    destaque.style.borderRadius = `${entre(30, 18, t)}px`;
    ladrilhos.forEach((l, i) => {
      const o = Math.min(1, Math.max(0, (t - 0.3 - ordem[i] * 0.35) / 0.3));
      l.style.opacity = o;
      l.style.transform = `scale(${entre(0.86, 1, o)})`;
    });
  }

  mede();
  desenha();
  if (!reduzido) {
    gsap.to(estado, {
      p: 1,
      ease: 'none',
      onUpdate: desenha,
      scrollTrigger: { trigger: mural, start: 'top 70%', end: 'top 12%', scrub: 0.7 },
    });
  }
  aoMudarLargura(() => {
    mede();
    desenha();
  });
}
