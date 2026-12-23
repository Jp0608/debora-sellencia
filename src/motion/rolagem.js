// Rolagem macia na roda do mouse (Lenis, no mesmo relógio do GSAP). O freio: o alvo da rolagem nunca fica mais que
// AVANCO telas à frente de onde a página está, então um gesto forte anda no máximo ~2 telas por segundo e nada fica
// para trás; a página nunca para sozinha nem engole o gesto. No toque a rolagem é a nativa do aparelho, e com
// movimento reduzido não há Lenis nenhum. Os links de âncora rolam até a seção em vez de pular.
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const AVANCO = 0.38; // telas de folga entre o alvo e a página (com o lerp 0,085: ~2 telas/s no máximo)
const desacelera = (t) => 1 - Math.pow(1 - t, 4);

export function criarRolagem({ reduzido }) {
  const toque = matchMedia('(hover: none)');
  let lenis = null;

  if (!reduzido) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true, syncTouch: false, autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);

    const roda = (data) => {
      const { deltaY, event } = data;
      if (event.ctrlKey || !deltaY) return true;
      const alvo = lenis.targetScroll;
      const dir = Math.sign(deltaY);
      const lim = lenis.animatedScroll + dir * AVANCO * innerHeight;
      const novo = dir > 0 ? Math.max(alvo, Math.min(alvo + deltaY, lim)) : Math.min(alvo, Math.max(alvo + deltaY, lim));
      data.deltaY = novo - alvo;
      if (Math.abs(data.deltaY) < 0.5) {
        if (event.cancelable) event.preventDefault();
        return false;
      }
      return true;
    };
    // nos eventos de toque o filtro devolve true sem mexer em nada: cancelar o touchend mataria o clique no celular
    lenis.options.virtualScroll = (data) => (data.event.type.includes('touch') ? true : roda(data));
  }

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute('href').slice(1);
    const alvo = id ? document.getElementById(id) : null;
    if (!alvo) return;
    e.preventDefault();
    const y = id === 'topo' ? 0 : alvo;
    if (reduzido || !lenis) id === 'topo' ? scrollTo(0, 0) : alvo.scrollIntoView();
    else if (toque.matches) id === 'topo' ? scrollTo({ top: 0, behavior: 'smooth' }) : alvo.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else lenis.scrollTo(y, { offset: id === 'topo' ? 0 : -20, duration: 1.4, easing: desacelera });
    if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
    alvo.focus({ preventScroll: true });
  });

  return lenis;
}
