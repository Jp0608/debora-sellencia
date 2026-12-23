// Carrossel da galeria: as artes entram uma depois da outra, chegando da direita, quando a seção chega; setas andam
// de uma em uma, a barra mostra a posição; dá para arrastar com o mouse e rolar de lado no trackpad e no toque.
export function carrossel({ reduzido }) {
  const raiz = document.querySelector('[data-carrossel]');
  if (!raiz) return;
  const trilho = raiz.querySelector('[data-trilho]');
  const barra = raiz.querySelector('[data-barra]');
  const ant = raiz.querySelector('[data-anterior]');
  const prox = raiz.querySelector('[data-proximo]');
  const artes = [...trilho.children];
  artes.forEach((a, i) => a.style.setProperty('--i', i));

  const passo = () => artes[0].getBoundingClientRect().width + parseFloat(getComputedStyle(trilho).columnGap || 18);
  function marca() {
    const max = trilho.scrollWidth - trilho.clientWidth;
    const vis = trilho.clientWidth / trilho.scrollWidth;
    const p = max > 0 ? trilho.scrollLeft / max : 0;
    barra.style.width = `${vis * 100}%`;
    barra.style.transform = `translateX(${(p * (1 / vis - 1)) * 100}%)`;
    ant.disabled = trilho.scrollLeft < 4;
    prox.disabled = trilho.scrollLeft > max - 4;
  }
  trilho.addEventListener('scroll', marca, { passive: true });
  addEventListener('resize', marca);
  marca();
  ant.addEventListener('click', () => trilho.scrollBy({ left: -passo(), behavior: reduzido ? 'auto' : 'smooth' }));
  prox.addEventListener('click', () => trilho.scrollBy({ left: passo(), behavior: reduzido ? 'auto' : 'smooth' }));
  trilho.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') prox.click();
    if (e.key === 'ArrowLeft') ant.click();
  });

  // arrastar com o mouse (o toque já rola sozinho)
  let x0 = 0;
  let s0 = 0;
  let arrastou = false;
  trilho.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    x0 = e.clientX;
    s0 = trilho.scrollLeft;
    arrastou = false;
    trilho.style.scrollSnapType = 'none';
    trilho.setPointerCapture(e.pointerId);
    trilho.classList.add('is-arrasto');
  });
  trilho.addEventListener('pointermove', (e) => {
    if (!trilho.classList.contains('is-arrasto')) return;
    const d = e.clientX - x0;
    if (Math.abs(d) > 4) arrastou = true;
    trilho.scrollLeft = s0 - d;
  });
  const solta = () => {
    if (!trilho.classList.contains('is-arrasto')) return;
    trilho.classList.remove('is-arrasto');
    trilho.style.scrollSnapType = '';
  };
  trilho.addEventListener('pointerup', solta);
  trilho.addEventListener('pointercancel', solta);
  trilho.addEventListener('click', (e) => arrastou && e.preventDefault(), true);

  if (reduzido) {
    raiz.classList.add('is-dentro');
    return;
  }
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    raiz.classList.add('is-dentro');
    io.disconnect();
  }, { rootMargin: '0px 0px -15% 0px' });
  io.observe(raiz);
}
