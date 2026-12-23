// Faixas que correm sozinhas (avaliações e a faixa limão): o conteúdo se repete até cobrir duas telas e anda em
// loop. Com o mouse por cima, a faixa das avaliações desacelera (sem parar). Fora da tela, nada roda.
import { gsap } from 'gsap';
import { aoMudarLargura } from './largura.js';

export function trilhos({ reduzido }) {
  document.querySelectorAll('[data-trilho]').forEach((trilho) => {
    if (trilho.closest('[data-carrossel]')) return;
    const caixa = trilho.parentElement;
    const faixa = trilho.closest('.faixa');
    const velocidade = faixa ? 70 : 34; // px/s
    const original = [...trilho.children];
    let largura = 0;

    function preenche() {
      // um "lote" = o conteúdo original; repete até passar de duas larguras da caixa
      trilho.querySelectorAll('[data-copia]').forEach((c) => c.remove());
      largura = trilho.scrollWidth + parseFloat(getComputedStyle(trilho).gap || 0);
      let total = largura;
      while (total < caixa.clientWidth * 2 + largura) {
        original.forEach((n) => {
          const c = n.cloneNode(true);
          c.setAttribute('data-copia', '');
          c.setAttribute('aria-hidden', 'true');
          trilho.append(c);
        });
        total += largura;
      }
    }
    preenche();
    if (reduzido) return;

    let x = 0;
    let fator = 1;
    let alvo = 1;
    let ligado = false;
    const anda = (_, dt) => {
      fator += (alvo - fator) * Math.min(1, dt / 220);
      x -= (velocidade * fator * dt) / 1000;
      if (x <= -largura) x += largura;
      trilho.style.transform = `translate3d(${x}px, 0, 0)`;
    };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !ligado) gsap.ticker.add(anda);
      if (!e.isIntersecting && ligado) gsap.ticker.remove(anda);
      ligado = e.isIntersecting;
    }).observe(caixa);
    if (!faixa) {
      caixa.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && (alvo = 0.28));
      caixa.addEventListener('pointerleave', () => (alvo = 1));
    }
    aoMudarLargura(preenche);
  });
}
