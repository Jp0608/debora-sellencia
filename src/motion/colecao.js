// Coleção: a foto larga troca entre três. A nova sobe por cima da anterior abrindo da direita (ou da esquerda, para
// trás); sem clarão nem fusão. Troca sozinha a cada 4,6 s enquanto está na tela (também com o mouse por cima) e pelas
// setas, que reiniciam o relógio.
const INTERVALO = 4600;

export function colecao({ reduzido }) {
  const raiz = document.querySelector('[data-colecao]');
  if (!raiz) return;
  const fotos = [...raiz.querySelectorAll('.colecao__foto')];
  let i = 0;
  let relogio = 0;
  let visivel = false;

  function mostra(n, dir = 1) {
    if (n === i) return;
    const velha = fotos[i];
    const nova = fotos[n];
    fotos.forEach((f) => f.classList.remove('is-saindo'));
    velha.classList.remove('is-ativa');
    velha.classList.add('is-saindo');
    // ponto de partida da nova: fechada no lado de onde ela vem
    nova.style.transition = 'none';
    nova.style.clipPath = dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
    nova.offsetWidth; // aplica o ponto de partida antes da transição
    nova.style.transition = '';
    nova.style.clipPath = '';
    nova.classList.add('is-ativa');
    i = n;
    if (reduzido) velha.classList.remove('is-saindo');
    else setTimeout(() => velha.classList.remove('is-saindo'), 1050);
  }
  const proxima = () => mostra((i + 1) % fotos.length, 1);
  const anterior = () => mostra((i - 1 + fotos.length) % fotos.length, -1);

  function agenda() {
    clearInterval(relogio);
    if (visivel && !reduzido) relogio = setInterval(proxima, INTERVALO);
  }
  raiz.querySelector('[data-proximo]').addEventListener('click', () => {
    proxima();
    agenda();
  });
  raiz.querySelector('[data-anterior]').addEventListener('click', () => {
    anterior();
    agenda();
  });
  // arrastar no toque
  let x0 = null;
  raiz.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') x0 = e.clientX;
  });
  raiz.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const d = e.clientX - x0;
    x0 = null;
    if (Math.abs(d) > 40) {
      d < 0 ? proxima() : anterior();
      agenda();
    }
  });
  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    agenda();
  }, { threshold: 0.35 }).observe(raiz);
}
