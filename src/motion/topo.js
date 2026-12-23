// Topo: transparente no alto; ao rolar ganha fundo de leite. Some descendo, volta subindo. O link da seção na tela
// fica marcado. No celular, a gaveta abre em 0,25 s e trava a rolagem da página.
export function topo({ lenis }) {
  const topo = document.querySelector('[data-topo]');
  const botao = topo.querySelector('.topo__menu');
  const gaveta = document.getElementById('gaveta');
  let ultimo = scrollY;
  let aberta = false;

  function aoRolar() {
    const y = scrollY;
    topo.classList.toggle('is-solido', y > 24 || aberta);
    if (!aberta) {
      if (y > innerHeight * 0.7 && y > ultimo + 3) topo.classList.add('is-escondido');
      else if (y < ultimo - 3 || y < 90) topo.classList.remove('is-escondido');
    }
    ultimo = y;
  }
  addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();
  // quem navega pelo teclado sempre vê o topo
  topo.addEventListener('focusin', () => topo.classList.remove('is-escondido'));

  // link da seção na tela
  const links = [...topo.querySelectorAll('.topo__nav a')];
  const alvos = links.map((a) => document.querySelector(a.getAttribute('href')));
  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue;
        links.forEach((a, i) => a.classList.toggle('is-ativo', alvos[i] === e.target));
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  alvos.forEach((s) => s && io.observe(s));

  function abre() {
    aberta = true;
    gaveta.hidden = false;
    requestAnimationFrame(() => gaveta.classList.add('is-aberta'));
    botao.setAttribute('aria-expanded', 'true');
    botao.setAttribute('aria-label', 'Fechar menu');
    botao.querySelector('use').setAttribute('href', '#i-fechar');
    topo.classList.add('is-solido');
    topo.classList.remove('is-escondido');
    lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
  }
  function fecha() {
    aberta = false;
    gaveta.classList.remove('is-aberta');
    botao.setAttribute('aria-expanded', 'false');
    botao.setAttribute('aria-label', 'Abrir menu');
    botao.querySelector('use').setAttribute('href', '#i-menu');
    lenis?.start();
    document.documentElement.style.overflow = '';
    setTimeout(() => !aberta && (gaveta.hidden = true), 260);
    aoRolar();
  }
  botao.addEventListener('click', () => (aberta ? fecha() : abre()));
  gaveta.addEventListener('click', (e) => e.target.closest('a') && fecha());
  addEventListener('keydown', (e) => e.key === 'Escape' && aberta && fecha());
}
