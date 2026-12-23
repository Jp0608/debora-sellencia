// Debora Sellencia Nails Designer. O CSS não entra por aqui: vem em <link> no index.html (importado pelo JS, a página apareceria crua
// por um instante).
window.__dripViva = true; // avisa a trava do index.html que o JS subiu
import { criarRolagem } from './motion/rolagem.js';
import { titulos, abrirHero } from './motion/titulos.js';
import { baralho } from './motion/baralho.js';
import { colecao } from './motion/colecao.js';
import { trilhos } from './motion/trilhos.js';
import { pasta } from './motion/pasta.js';
import { cartela } from './motion/cartela.js';
import { paralaxe } from './motion/paralaxe.js';
import { carrossel } from './motion/carrossel.js';
import { equipe } from './motion/equipe.js';
import { faixa } from './motion/faixa.js';
import { topo } from './motion/topo.js';
import { scrollbar } from './motion/scrollbar.js';

const html = document.documentElement;
const reduzido = html.classList.contains('reduzido');
if (matchMedia('(hover: hover) and (pointer: fine)').matches) html.classList.add('tem-mouse');

const lenis = criarRolagem({ reduzido });
topo({ lenis });
scrollbar({ lenis });

// A página "assenta" quando as letras e as fotos do baralho chegaram (ou em 2,5 s, o que vier antes): só então o
// hero abre, com tudo medido na fonte certa e sem carta aparecendo pela metade.
const cartas = [...document.querySelectorAll('.carta img')];
const chegou = Promise.all([
  document.fonts.ready,
  ...cartas.map((img) => (img.decode ? img.decode().catch(() => {}) : null)),
]);
Promise.race([chegou, new Promise((ok) => setTimeout(ok, 2500))]).then(() => {
  const deck = baralho({ reduzido, lenis });
  titulos({ reduzido });
  pasta({ deck });
  colecao({ reduzido });
  trilhos({ reduzido });
  cartela({ reduzido });
  paralaxe({ reduzido });
  carrossel({ reduzido });
  equipe({ reduzido });
  faixa({ reduzido });
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      html.classList.add('assentou');
      abrirHero({ reduzido, deck });
    }),
  );
});
