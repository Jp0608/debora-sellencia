// Entradas por marco (nunca presas à rolagem): os títulos sobem palavra por palavra e acendem do cinza para a cor; os
// blocos [data-entra] entram subindo pouco; os balões saltam com mola curta. Sem desfoque em nada: blur pesa na
// rolagem (trava em máquina mais fraca). Cada coisa entra uma
// vez, quando o topo dela passa de ~88% da tela. O hero abre pela abertura (abrirHero), junto com o baralho.
import { gsap } from 'gsap';

const PASSO = 0.085; // atraso entre palavras do título
const PASSO_FRASE = 0.045; // na frase grande (manifesto), mais rápido

// Embrulha cada palavra num <span class="palavra">, preservando <br>, os <span> de cor e as miniaturas da frase.
function divide(el) {
  const andador = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const textos = [];
  while (andador.nextNode()) textos.push(andador.currentNode);
  for (const t of textos) {
    if (t.parentElement.closest('.miudo')) continue;
    const frag = document.createDocumentFragment();
    for (const parte of t.textContent.split(/(\s+)/)) {
      if (!parte) continue;
      if (/^\s+$/.test(parte)) frag.append(parte);
      else {
        const s = document.createElement('span');
        s.className = 'palavra';
        s.textContent = parte;
        frag.append(s);
      }
    }
    t.replaceWith(frag);
  }
  el.querySelectorAll('.miudo').forEach((m) => m.classList.add('palavra'));
  el.classList.add('is-pronto');
  return [...el.querySelectorAll('.palavra')];
}

// as palavras sobem e aparecem, uma depois da outra, e o cinza vira a cor logo depois de cada uma aparecer
export function revela(el, { atraso = 0, passo = PASSO } = {}) {
  const palavras = el._palavras || (el._palavras = divide(el));
  gsap.fromTo(
    palavras,
    { opacity: 0, y: '0.32em' },
    {
      opacity: 1,
      y: 0,
      duration: 0.85,
      ease: 'power3.out',
      delay: atraso,
      stagger: passo,
      onStart() {
        palavras.forEach((p, i) => {
          setTimeout(() => p.classList.add('is-acesa'), (atraso + i * passo + 0.14) * 1000);
        });
      },
      onComplete() {
        palavras.forEach((p) => gsap.set(p, { clearProps: 'transform' }));
      },
    },
  );
}

function marco(alvos, aoEntrar, margem = '-12%') {
  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        aoEntrar(e.target);
      }
    },
    { rootMargin: `0px 0px ${margem} 0px` },
  );
  alvos.forEach((a) => io.observe(a));
}

export function titulos({ reduzido }) {
  const fora = (el) => !el.closest('.hero');
  const tit = [...document.querySelectorAll('[data-titulo]')].filter(fora);
  const blocos = [...document.querySelectorAll('[data-entra]')].filter(fora);
  const baloes = [...document.querySelectorAll('[data-balao]')].filter((el) => fora(el) && !el.closest('[data-vaga]'));

  if (reduzido) {
    document.querySelectorAll('[data-titulo]').forEach((el) => {
      divide(el).forEach((p) => p.classList.add('is-acesa'));
    });
    document.querySelectorAll('[data-entra], [data-balao]').forEach((el) => el.classList.add('is-dentro'));
    return;
  }

  tit.forEach((el) => divide(el));
  marco(tit, (el) => revela(el, { passo: el.hasAttribute('data-acende') ? PASSO_FRASE : PASSO }));

  // irmãos que entram juntos ganham um degrau de atraso cada
  blocos.forEach((el) => {
    const irmaos = [...el.parentElement.children].filter((c) => c.hasAttribute('data-entra'));
    el.style.setProperty('--atraso', `${Math.max(0, irmaos.indexOf(el)) * 0.08}s`);
  });
  marco(blocos, (el) => el.classList.add('is-dentro'), '-8%');
  marco(baloes, (el) => el.classList.add('is-dentro'), '-18%');
}

// Abertura do hero: o título palavra por palavra enquanto o baralho entra; a frase, os botões e os balões no fim.
export function abrirHero({ reduzido, deck }) {
  const hero = document.querySelector('.hero');
  const titulo = hero.querySelector('[data-titulo]');
  const blocos = [...hero.querySelectorAll('[data-entra]')];
  const baloes = [...hero.querySelectorAll('[data-balao]')];
  if (reduzido) {
    divide(titulo).forEach((p) => p.classList.add('is-acesa'));
    [...blocos, ...baloes].forEach((el) => el.classList.add('is-dentro'));
    deck.abertura();
    return;
  }
  revela(titulo, { atraso: 0.1 });
  deck.abertura();
  blocos.forEach((el, i) => {
    el.style.setProperty('--atraso', `${1.35 + i * 0.12}s`);
    el.classList.add('is-dentro');
  });
  baloes.forEach((el, i) => {
    el.style.setProperty('--atraso', `${2.05 + i * 0.16}s`);
    el.classList.add('is-dentro');
  });
}
