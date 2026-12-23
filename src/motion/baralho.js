// O baralho: oito cartas de foto que atravessam a página. Elas moram numa camada em coordenadas da página (rolam
// junto com ela, sem acompanhar a rolagem quadro a quadro) e cada seção marca com data-vaga o arranjo em que pousam:
//   hero      → leque (como cartas na mão, sob o título)
//   sobre     → escada (degraus descendo para a direita)
//   serviços  → pilha (em cima da frase)
//   cardápio  → grade (cada carta no seu serviço, dentro da pasta)
// O arranjo muda por marco (o topo da seção seguinte passa de ~56–60% da tela) e as cartas voam com tempo fixo, trocando
// de alvo no meio do voo sem tranco. Rolagem rápida pula arranjos sem quebrar nada: cada troca parte de onde as cartas
// estão. Entre seções distantes (sobre → serviços) elas não atravessam a página: somem por escala e nascem no destino.
// Da pilha para a grade, as cartas saem em fila por uma curva macia (desce pelo lado esquerdo da frase até o canto de
// cima da pasta) e a grade enche de cima, da esquerda para a direita.
//
// Hover (só com mouse): a área de toque é a carta em repouso, do tamanho dela, e não acompanha a carta que sobe; então
// a carta nunca foge do cursor e não pisca. A carta em foco vale do tamanho em que está (levantada e um pouco maior), e
// trocar para outra pede o cursor parado nela por um instante: um movimento de cada vez.
// Em vez de a carta de trás passar para a frente (parecendo atravessar a vizinha), as cartas da frente abrem caminho.
import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { aoMudarLargura } from './largura.js';

gsap.registerPlugin(MotionPathPlugin);

const BASE = 220; // largura da carta no CSS (.carta)
const PROP = 558 / 480; // altura / largura
const GIROS_PILHA = [-7, 5, -3, 7, -5, 2, -1, 3.5];
const DESVIO_PILHA = [[-8, 4], [6, -3], [-4, -6], [9, 5], [-7, -2], [3, 6], [-2, -4], [1, 1]];

const ESPERA_TROCA = 90; // ms com o cursor em outra carta antes de trocar o foco
const ESPERA_SAIDA = 80; // ms fora de todas as cartas antes de soltar o foco

export function baralho({ reduzido }) {
  const camada = document.querySelector('.baralho');
  const cartas = [...camada.querySelectorAll('.carta')];
  const N = cartas.length;
  const vagas = {
    leque: document.querySelector('[data-vaga="leque"]'),
    escada: document.querySelector('[data-vaga="escada"]'),
    pilha: document.querySelector('[data-vaga="pilha"]'),
    grade: document.querySelector('[data-vaga="grade"]'),
  };
  const secoes = {
    escada: document.querySelector('.sobre'),
    pilha: document.querySelector('.manifesto'),
    grade: document.querySelector('.cardapio'),
  };
  const frase = document.querySelector('.manifesto__texto');
  const pasta = document.querySelector('[data-pasta]');
  const slots = [...vagas.grade.querySelectorAll('[data-slot]')];
  const abaServicos = document.getElementById('aba-servicos');
  const celular = matchMedia('(max-width: 760px)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');

  let atual = null; // arranjo em que as cartas estão (ou para onde voam)
  let voo = null; // linha do tempo em andamento
  let guardadas = false; // a aba "Preços" está aberta: as cartas se recolhem na aba "Serviços"
  let assentado = false;
  let repouso = null; // o arranjo assentado: base do hover e da área de toque

  // o nome da cor aparece na carta em foco
  cartas.forEach((c) => {
    const n = document.createElement('span');
    n.className = 'carta__nome';
    n.textContent = c.dataset.nome;
    c.append(n);
  });
  gsap.set(cartas, { xPercent: -50, yPercent: -50, x: -9999, y: -9999, opacity: 0, transformOrigin: '50% 50%' });

  // retângulo de um elemento nas coordenadas da camada (= da página, a partir do topo do <main>), pelo layout: soma os
  // offsets até o <main> e ignora transformações. Assim a vaga é medida onde ela fica, mesmo se a seção ainda estiver
  // subindo na entrada dela (medida pela tela, a carta pousava 14 px abaixo da vaga da pasta).
  const principal = document.querySelector('main');
  function caixa(el) {
    let x = 0;
    let y = 0;
    for (let n = el; n && n !== principal; n = n.offsetParent) {
      x += n.offsetLeft;
      y += n.offsetTop;
    }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }

  function arranjo(nome) {
    if (nome === 'grade' && guardadas) return recolhidas();
    const v = caixa(vagas[nome]);
    const cx = v.x + v.w / 2;
    const cy = v.y + v.h / 2;
    const meio = (N - 1) / 2;

    if (nome === 'leque') {
      const w = Math.min(v.w / (celular.matches ? 3.1 : 5.1), (v.h * 0.74) / PROP, 224);
      const passo = (v.w - w * 1.08) / (N - 1);
      return cartas.map((_, i) => {
        const k = i - meio;
        return { x: cx + k * passo, y: cy + k * k * w * 0.015 + w * 0.04, rotation: k * 3.1, scale: w / BASE, z: i };
      });
    }
    if (nome === 'escada') {
      const w = Math.min(v.w / (celular.matches ? 2.6 : 3.55), 238);
      const h = w * PROP;
      const dx = celular.matches ? (v.w - w) / (N - 1) : w * 0.47;
      const dy = celular.matches ? (v.h - h) / (N - 1) : w * 0.29;
      return cartas.map((_, i) => ({ x: v.x + w / 2 + i * dx, y: v.y + h / 2 + i * dy, rotation: 0, scale: w / BASE, z: i }));
    }
    if (nome === 'pilha') {
      // a ordem da pilha é a da fila até a pasta: a carta do primeiro serviço fica em cima e sai primeiro
      const w = Math.min(v.w / 2.3, (v.h * 0.86) / PROP, 226);
      return cartas.map((_, i) => {
        const p = N - 1 - i;
        return {
          x: cx + DESVIO_PILHA[p][0] * (w / 200),
          y: cy + DESVIO_PILHA[p][1] * (w / 200),
          rotation: GIROS_PILHA[p],
          scale: w / BASE,
          z: p,
        };
      });
    }
    // grade: cada carta no seu lugar da pasta
    return slots.map((s, i) => {
      const r = caixa(s);
      return { x: r.x + r.w / 2, y: r.y + r.h / 2, rotation: 0, scale: r.w / BASE, z: i };
    });
  }

  // aba "Preços" aberta: as cartas se recolhem dentro da aba "Serviços", pequenas e apagadas
  function recolhidas() {
    const a = caixa(abaServicos);
    return cartas.map((_, i) => ({ x: a.x + a.w * 0.45, y: a.y + a.h / 2, rotation: GIROS_PILHA[i] * 1.5, scale: 0.12, z: i, opacity: 0 }));
  }

  // a curva da pilha até a pasta, macia: desce pelo lado esquerdo da frase, segue até o canto de cima à esquerda da
  // pasta e dali cada carta escorrega até o seu serviço (a fila enche da esquerda para a direita, de cima para baixo)
  function curva() {
    const f = caixa(frase);
    const p = caixa(pasta);
    if (celular.matches) {
      return [
        { x: f.x + f.w * 0.14, y: f.y + f.h * 0.92 },
        { x: p.x + p.w * 0.2, y: p.y - 24 },
      ];
    }
    return [
      { x: f.x + f.w * 0.17, y: f.y + f.h * 0.9 },
      { x: p.x + p.w * 0.1, y: p.y - 28 },
    ];
  }

  const props = (a) => ({ x: a.x, y: a.y, rotation: a.rotation, scale: a.scale, opacity: a.opacity ?? 1 });
  const zs = (alvo) => cartas.forEach((c, i) => (c.style.zIndex = alvo[i].z));
  const temHover = () => assentado && !reduzido && repouso && (atual === 'leque' || atual === 'escada' || (atual === 'grade' && !guardadas));

  function fimDoVoo() {
    voo = null;
    assentado = true;
    repouso = arranjo(atual);
    // com as cartas pousadas, a vaga tracejada some (senão aparece um fio dela embaixo da carta em foco)
    vagas.grade.classList.toggle('is-pousada', atual === 'grade' && !guardadas);
    // os balões da vaga saltam quando as cartas chegam (e não antes)
    if (atual !== 'grade') vagas[atual]?.querySelectorAll('[data-balao]').forEach((b, i) => {
      b.style.setProperty('--atraso', `${i * 0.14}s`);
      b.classList.add('is-dentro');
    });
    avalia();
  }

  function poe(nome) {
    const alvo = arranjo(nome);
    zs(alvo);
    cartas.forEach((c, i) => gsap.set(c, props(alvo[i])));
    repouso = alvo;
  }

  function irPara(nome, { forcar = false } = {}) {
    if (nome === atual && !forcar) return;
    const de = atual;
    atual = nome;
    assentado = false;
    vagas.grade.classList.remove('is-pousada');
    soltaFoco(true);
    voo?.kill();
    gsap.killTweensOf(cartas);
    if (reduzido) {
      poe(nome);
      fimDoVoo();
      return;
    }
    const alvo = arranjo(nome);
    const tl = gsap.timeline({ onComplete: fimDoVoo });
    voo = tl;

    // distância média entre onde as cartas estão e o destino: longe demais, elas não atravessam a página (a curva da
    // pilha até a pasta é a exceção: vale até ~2,4 telas, que é o caso do celular, com a frase e a pasta empilhadas)
    const distancia = cartas.reduce((d, c, i) => d + Math.abs(gsap.getProperty(c, 'y') - alvo[i].y), 0) / N;
    const longe = distancia > innerHeight * 1.15;

    if (de === 'pilha' && nome === 'grade' && !guardadas && distancia < innerHeight * 2.4) {
      // em fila pela curva, na ordem dos serviços (de cima, da esquerda para a direita): a carta de cima da pilha sai
      // primeiro; quem está voando passa por cima de quem já pousou
      const pontos = curva();
      cartas.forEach((c, ordem) => {
        const i = ordem;
        const ini = { x: gsap.getProperty(c, 'x'), y: gsap.getProperty(c, 'y') };
        tl.add(() => (c.style.zIndex = 20 + ordem), ordem * 0.085);
        tl.to(
          c,
          {
            motionPath: { path: [ini, ...pontos, { x: alvo[i].x, y: alvo[i].y }], curviness: 0.8 },
            rotation: 0,
            scale: alvo[i].scale,
            opacity: 1,
            duration: 1.55,
            ease: 'sine.inOut',
            onComplete: () => (c.style.zIndex = alvo[i].z),
          },
          ordem * 0.085,
        );
      });
      return;
    }


    if (longe) {
      tl.to(cartas, { scale: (i) => gsap.getProperty(cartas[i], 'scale') * 0.35, opacity: 0, duration: 0.28, ease: 'power2.in', stagger: 0.02 });
      tl.add(() => {
        zs(alvo);
        cartas.forEach((c, i) => gsap.set(c, { ...props(alvo[i]), scale: alvo[i].scale * 0.25, opacity: 0, rotation: alvo[i].rotation - 18 }));
      });
      tl.to(cartas, {
        scale: (i) => alvo[i].scale,
        rotation: (i) => alvo[i].rotation,
        opacity: (i) => alvo[i].opacity ?? 1,
        duration: 0.75,
        ease: 'back.out(1.5)',
        stagger: { each: 0.06, from: 'end' },
      });
      return;
    }

    if (de === 'leque' && nome === 'escada') {
      // fecha o leque numa pilha a caminho e desce distribuindo os degraus
      const l = caixa(vagas.leque);
      const meio = { x: l.x + l.w / 2 + (alvo[0].x - (l.x + l.w / 2)) * 0.35, y: l.y + l.h * 0.62 };
      tl.to(cartas, {
        x: (i) => meio.x + DESVIO_PILHA[i][0],
        y: (i) => meio.y + DESVIO_PILHA[i][1],
        rotation: (i) => GIROS_PILHA[i],
        duration: 0.42,
        ease: 'power2.inOut',
        stagger: { each: 0.018, from: 'end' },
      });
      tl.add(() => zs(alvo));
      tl.to(cartas, { ...dist(alvo), duration: 0.85, ease: 'power3.out', stagger: 0.05 });
      return;
    }

    zs(alvo);
    if (nome === 'grade' && guardadas) {
      // a aba Preços abriu: as cartas se recolhem depressa na aba Serviços, sem passar por cima da tabela
      tl.to(cartas, { ...dist(alvo), duration: 0.42, ease: 'power2.in', stagger: { each: 0.018, from: 'end' } });
      return;
    }
    tl.to(cartas, { ...dist(alvo), duration: 0.9, ease: 'power3.inOut', stagger: { each: 0.035, from: nome === 'leque' ? 'end' : 'start' } });
  }

  // valores por carta para um tween em grupo
  function dist(alvo) {
    return {
      x: (i) => alvo[i].x,
      y: (i) => alvo[i].y,
      rotation: (i) => alvo[i].rotation,
      scale: (i) => alvo[i].scale,
      opacity: (i) => alvo[i].opacity ?? 1,
    };
  }

  // qual arranjo vale para a rolagem de agora
  function qual() {
    const linha = innerHeight * 0.6;
    const grade = celular.matches ? pasta.getBoundingClientRect().top < innerHeight * 0.78 : secoes.grade.getBoundingClientRect().top < innerHeight * 0.56;
    if (grade) return 'grade';
    if (secoes.pilha.getBoundingClientRect().top < linha) return 'pilha';
    if (secoes.escada.getBoundingClientRect().top < linha) return 'escada';
    return 'leque';
  }

  let aberto = false;
  function confere() {
    if (!aberto) return;
    irPara(qual());
  }

  // a abertura: uma carta entra girada pelo pé esquerdo, endireita no meio e as outras saem de trás dela; a pilha
  // abre em leque. Se a página já carregou rolada (voltar do histórico), vai direto ao arranjo certo.
  function abertura() {
    if (qual() !== 'leque' || reduzido) {
      aberto = true;
      atual = null;
      irPara(qual(), { forcar: true });
      return;
    }
    const alvo = arranjo('leque');
    const v = caixa(vagas.leque);
    const cx = v.x + v.w / 2;
    const cy = v.y + v.h * 0.5;
    const s = alvo[0].scale;
    atual = 'leque';
    zs(alvo);
    const ultima = N - 1;
    cartas.forEach((c, i) =>
      gsap.set(c, {
        x: i === ultima ? v.x - v.w * 0.12 : cx + DESVIO_PILHA[i][0],
        y: i === ultima ? v.y + v.h * 1.25 : cy + DESVIO_PILHA[i][1],
        rotation: i === ultima ? -32 : GIROS_PILHA[i] * 0.6,
        scale: i === ultima ? s * 0.92 : s * 0.94,
        opacity: i === ultima ? 1 : 0,
      }),
    );
    const tl = gsap.timeline({
      delay: 0.15,
      onComplete() {
        aberto = true;
        fimDoVoo();
        confere();
      },
    });
    voo = tl;
    tl.to(cartas[ultima], { x: cx, y: cy, rotation: -4, scale: s, duration: 1.0, ease: 'power3.out' });
    tl.to(cartas.slice(0, ultima), { opacity: 1, scale: s, duration: 0.3, ease: 'power1.out', stagger: { each: 0.03, from: 'end' } }, 0.62);
    tl.to(cartas[ultima], { rotation: GIROS_PILHA[ultima], duration: 0.3, ease: 'power2.out' }, 0.9);
    tl.to(cartas, { ...dist(alvo), duration: 0.95, ease: 'power3.inOut', stagger: { each: 0.025, from: 'center' } }, 1.08);
  }

  // ---------- hover ----------
  let foco = -1;
  let candidato = -1;
  let tTroca = 0;
  let tSaida = 0;
  let rolando = false; // a roda do mouse rola a página: nada acende sozinho com o cursor parado
  let ponto = null; // último ponteiro do mouse (tela)
  let pedido = 0;

  // a carta i contém o ponto (coordenadas da camada)? Retângulo girado da posição de repouso, do tamanho da carta.
  // Para a carta em foco, a área cresce junto com ela: sobe o que ela subiu e aumenta o que ela aumentou.
  let focoSobe = 0;
  let focoEscala = 1;
  function contem(i, x, y, emFoco = false) {
    const a = repouso[i];
    const k = emFoco ? focoEscala : 1;
    const hw = (BASE * a.scale * k) / 2;
    const hh = (BASE * PROP * a.scale * k) / 2;
    const ang = (-a.rotation * Math.PI) / 180;
    const dx = x - a.x;
    const dy = y - a.y;
    const lx = dx * Math.cos(ang) - dy * Math.sin(ang);
    const ly = dx * Math.sin(ang) + dy * Math.cos(ang);
    const topo = hh + (emFoco ? focoSobe : 0);
    return Math.abs(lx) <= hw && ly >= -topo && ly <= hh;
  }
  // a carta de cima sob o ponto (-1 se nenhuma)
  function sob(x, y) {
    let melhor = -1;
    for (let i = 0; i < N; i++) if (contem(i, x, y) && (melhor < 0 || repouso[i].z > repouso[melhor].z)) melhor = i;
    return melhor;
  }

  // o que a carta em foco faz e quanto as da frente abrem caminho, por arranjo
  function desenhaFoco(k) {
    if (!repouso) return;
    const a0 = repouso[0];
    const w = BASE * a0.scale;
    let abre = { x: 0, y: 0 };
    let recua = 0;
    let sobe = 0;
    if (atual === 'leque') {
      const passo = repouso[1].x - repouso[0].x;
      abre = { x: Math.max(0, w - passo) * 0.95 + 8, y: 0 };
      recua = Math.max(0, w - passo) * 0.16;
      sobe = w * 0.12;
    } else if (atual === 'escada') {
      const dx = repouso[1].x - repouso[0].x;
      const dy = repouso[1].y - repouso[0].y;
      const f = (Math.max(0, w - dx) + 8) / Math.max(dx, 1);
      abre = { x: dx * f, y: dy * f };
      sobe = 10;
    } else {
      sobe = 6;
    }
    cartas.forEach((c, i) => {
      const a = repouso[i];
      let x = a.x;
      let y = a.y;
      let rotation = a.rotation;
      let scale = a.scale;
      if (k >= 0 && i === k) {
        focoSobe = sobe;
        focoEscala = atual === 'grade' ? 1.03 : 1.04;
        y -= sobe;
        rotation *= 0.4;
        scale *= focoEscala;
      } else if (k >= 0 && i > k) {
        x += abre.x;
        y += abre.y;
      } else if (k >= 0 && i < k) {
        x -= recua;
      }
      gsap.to(c, { x, y, rotation, scale, duration: 0.55, ease: 'power3.out', overwrite: 'auto' });
      c.classList.toggle('is-foco', i === k);
    });
  }

  function mudaFoco(k) {
    clearTimeout(tTroca);
    clearTimeout(tSaida);
    tTroca = tSaida = 0;
    candidato = -1;
    if (k === foco) return;
    foco = k;
    desenhaFoco(k);
  }
  // solta o foco; "na hora" quando as cartas vão voar (o voo assume a posição delas)
  function soltaFoco(naHora = false) {
    clearTimeout(tTroca);
    clearTimeout(tSaida);
    tTroca = tSaida = 0;
    candidato = -1;
    if (foco < 0) return;
    foco = -1;
    cartas.forEach((c) => c.classList.remove('is-foco'));
    if (!naHora) desenhaFoco(-1);
  }

  function avalia() {
    pedido = 0;
    if (!ponto || rolando || !temHover()) {
      soltaFoco();
      return;
    }
    const b = camada.getBoundingClientRect();
    const x = ponto.x - b.left;
    const y = ponto.y - b.top;
    // a trava: quem está em foco fica enquanto o cursor estiver em cima dela (do tamanho em que ela está)
    if (foco >= 0 && contem(foco, x, y, true)) {
      clearTimeout(tTroca);
      clearTimeout(tSaida);
      tTroca = tSaida = 0;
      candidato = -1;
      return;
    }
    const k = sob(x, y);
    if (k === foco) return;
    if (k < 0) {
      clearTimeout(tTroca);
      tTroca = 0;
      if (!tSaida) tSaida = setTimeout(() => ((tSaida = 0), mudaFoco(-1)), ESPERA_SAIDA);
      return;
    }
    clearTimeout(tSaida);
    tSaida = 0;
    if (foco < 0) {
      mudaFoco(k); // a primeira carta acende na hora
      return;
    }
    if (k !== candidato) {
      candidato = k;
      clearTimeout(tTroca);
      tTroca = setTimeout(() => {
        tTroca = 0;
        avaliaTroca(k);
      }, ESPERA_TROCA);
    }
  }
  // depois da espera, troca só se o cursor ainda estiver na mesma carta e fora da folga da antiga
  function avaliaTroca(k) {
    if (!ponto || rolando || !temHover()) return;
    const b = camada.getBoundingClientRect();
    const x = ponto.x - b.left;
    const y = ponto.y - b.top;
    if (foco >= 0 && contem(foco, x, y, true)) return;
    if (sob(x, y) === k) mudaFoco(k);
  }
  const pede = () => {
    if (!pedido) pedido = requestAnimationFrame(avalia);
  };

  if (mouse.matches && !reduzido) {
    addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse') return;
        // a trava de rolagem só cai com o mouse andando de verdade (mais de 3 px)
        if (rolando && ponto && Math.hypot(e.clientX - ponto.x, e.clientY - ponto.y) < 3) return;
        rolando = false;
        ponto = { x: e.clientX, y: e.clientY };
        pede();
      },
      { passive: true },
    );
    const trava = () => {
      if (rolando) return;
      rolando = true;
      soltaFoco();
    };
    addEventListener('wheel', trava, { passive: true });
    addEventListener('keydown', (e) => {
      if (['PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', ' ', 'Home', 'End'].includes(e.key)) trava();
    });
    document.documentElement.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      ponto = null;
      soltaFoco();
    });
  }

  // toque: tocar numa carta mostra o nome da cor por um instante (sem levantar a carta)
  addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerType === 'mouse' || !assentado || !repouso) return;
      const b = camada.getBoundingClientRect();
      const k = sob(e.clientX - b.left, e.clientY - b.top);
      if (k < 0) return;
      const c = cartas[k];
      c.classList.add('is-tocada');
      setTimeout(() => c.classList.remove('is-tocada'), 1600);
    },
    { passive: true },
  );

  // rolagem: o arranjo muda por marco
  let pedidoRolagem = 0;
  addEventListener(
    'scroll',
    () => {
      cancelAnimationFrame(pedidoRolagem);
      pedidoRolagem = requestAnimationFrame(confere);
    },
    { passive: true },
  );

  // a página mudou de tamanho (tela, fontes, fotos): reposiciona sem animar, se nada estiver voando
  let espera = 0;
  const remede = () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      if (!aberto) return;
      if (voo) {
        irPara(atual, { forcar: true });
        return;
      }
      soltaFoco(true);
      poe(atual);
    }, 120);
  };
  aoMudarLargura(remede, 0);
  new ResizeObserver(remede).observe(principal);

  return {
    abertura,
    // aba da pasta: recolhe as cartas na aba ou devolve cada uma ao seu serviço
    guarda(sim) {
      guardadas = sim;
      if (atual === 'grade') irPara('grade', { forcar: true });
    },
  };
}
