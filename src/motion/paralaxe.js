// Ritmos diferentes na rolagem (o bloco inteiro desliza; nenhum texto se revela pela rolagem): a coluna do meio do
// bento anda um pouco mais depressa que as outras, e as colunas do mural da equipe andam cada uma no seu passo.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function paralaxe({ reduzido }) {
  if (reduzido) return;
  const celular = matchMedia('(max-width: 760px)');
  const coluna = document.querySelector('[data-paralaxe]');
  if (coluna && !celular.matches) {
    gsap.fromTo(coluna, { y: 70 }, {
      y: -70,
      ease: 'none',
      scrollTrigger: { trigger: coluna.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
    });
  }
  document.querySelectorAll('.mural__coluna[data-vel]').forEach((col) => {
    const v = Number(col.dataset.vel) * (celular.matches ? 0.5 : 1);
    gsap.fromTo(col, { y: v * 900 }, {
      y: -v * 900,
      ease: 'none',
      scrollTrigger: { trigger: col.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.5 },
    });
  });
  ScrollTrigger.refresh();
}
