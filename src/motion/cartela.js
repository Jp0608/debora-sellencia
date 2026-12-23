// A cartela: duas fileiras de amostras em forma de unha correndo em onda, a de cima para a esquerda e a de baixo para
// a direita. Mouse por cima desacelera a fileira e mostra o nome da cor; no toque, o toque mostra o nome. Fora da tela,
// nada roda.
import { gsap } from 'gsap';
import { aoMudarLargura } from './largura.js';

const CORES = [
  ['Cereja', '#c8102e'], ['Chiclete', '#f7b6c8'], ['Tangerina', '#ff7a2f'], ['Limão Siciliano', '#eef25c'],
  ['Oliva', '#6b7a1f'], ['Lavanda', '#c9b3ec'], ['Vinho', '#5e0b1a'], ['Verde-garrafa', '#0f4a2c'],
  ['Nude Rosado', '#e3b3a4'], ['Café com Leite', '#b88b6e'], ['Areia', '#dcc6a7'], ['Pêssego', '#ffb38a'],
  ['Coral', '#ff6f61'], ['Goiaba', '#f25c7a'], ['Framboesa', '#b3124f'], ['Ameixa', '#5a1f3d'],
  ['Berinjela', '#3b1530'], ['Marsala', '#8a2232'], ['Terracota', '#c0583a'], ['Caramelo', '#b8692b'],
  ['Chocolate', '#4a2a1f'], ['Grafite', '#3a3a40'], ['Preto Ônix', '#141214'], ['Branco Leite', '#f7f3ea'],
  ['Algodão', '#fbe9ee'], ['Rosa Bebê', '#f9c9d6'], ['Rosa Chá', '#d9a0a6'], ['Lilás', '#b08fd8'],
  ['Violeta', '#6a3fb5'], ['Azul Céu', '#8fc3ee'], ['Azul Royal', '#2350c8'], ['Marinho', '#1a2650'],
  ['Turquesa', '#2bb5b0'], ['Menta', '#a9e3c8'], ['Pistache', '#a8c26b'], ['Verde Neon', '#6cf05a'],
  ['Amarelo Canário', '#ffd93b'], ['Mostarda', '#d6a21e'], ['Laranja Neon', '#ff5a1f'], ['Vermelho Paixão', '#e01a2b'],
  ['Prata Cromado', '#c9ccd3'], ['Dourado', '#caa04a'], ['Champanhe', '#ead7b5'], ['Rosé', '#e8a7a0'],
  ['Malva', '#b07f9e'], ['Fúcsia', '#d6197f'], ['Uva', '#5b2a86'], ['Petróleo', '#11535a'],
  ['Musgo', '#4f5d2a'], ['Mel', '#e0a43a'], ['Canela', '#9b5a34'], ['Ferrugem', '#a2432a'],
  ['Pérola', '#efe8df'], ['Nude Clássico', '#d8b59c'], ['Rosa Antigo', '#c98b8f'], ['Azul Bebê', '#c4dcf3'],
];

export function cartela({ reduzido }) {
  const secao = document.querySelector('.cartela');
  const fileiras = [...secao.querySelectorAll('[data-fileira]')];
  const celular = matchMedia('(max-width: 760px)');
  let rodando = false;

  const estado = fileiras.map((el, f) => {
    const dir = Number(el.dataset.fileira); // -1 anda para a esquerda, 1 para a direita
    return { el, dir, f, amostras: [], x: 0, fator: 1, alvo: 1 };
  });

  function monta() {
    const passo = celular.matches ? 62 : 86;
    const n = Math.max(24, Math.ceil((innerWidth + passo * 3) / passo));
    estado.forEach((s) => {
      s.el.textContent = '';
      s.passo = passo;
      s.total = n * passo;
      s.amostras = Array.from({ length: n }, (_, i) => {
        const k = (s.f * 28 + i) % CORES.length;
        const [nome, cor] = CORES[k];
        const a = document.createElement('span');
        a.className = 'amostra';
        a.style.setProperty('--c', cor);
        a.innerHTML = `<span class="amostra__nome">${nome}</span>`;
        a.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && (s.alvo = 0.18));
        a.addEventListener('pointerleave', () => (s.alvo = 1));
        a.addEventListener('click', () => {
          a.classList.add('is-tocada');
          setTimeout(() => a.classList.remove('is-tocada'), 1600);
        });
        s.el.append(a);
        return a;
      });
    });
    desenha(0);
  }

  // cada amostra anda na fileira e sobe e desce numa onda; o giro segue a inclinação da onda
  function desenha(dt) {
    const amp = celular.matches ? 22 : 36;
    const onda = celular.matches ? 520 : 980;
    const vel = celular.matches ? 26 : 40; // px/s
    for (const s of estado) {
      s.fator += (s.alvo - s.fator) * Math.min(1, dt / 260);
      s.x += (s.dir * vel * s.fator * dt) / 1000;
      s.amostras.forEach((a, i) => {
        let x = (i * s.passo + s.x) % s.total;
        if (x < 0) x += s.total;
        x -= s.passo;
        const fase = (2 * Math.PI * x) / onda + s.f * Math.PI;
        const y = Math.sin(fase) * amp;
        const giro = Math.atan(Math.cos(fase) * amp * ((2 * Math.PI) / onda)) * (180 / Math.PI) * 0.8;
        a.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${giro.toFixed(1)}deg)`;
      });
    }
  }
  const anda = (_, dt) => desenha(Math.min(dt, 64));

  monta();
  aoMudarLargura(monta);
  if (reduzido) return;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !rodando) gsap.ticker.add(anda);
    if (!e.isIntersecting && rodando) gsap.ticker.remove(anda);
    rodando = e.isIntersecting;
  }).observe(secao);
}
