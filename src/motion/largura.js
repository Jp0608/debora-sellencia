// No iPhone a barra do Safari some e volta durante a rolagem e dispara "resize" só com a altura mudando. Quem refaz
// trabalho no resize (recriar amostras, clonar faixas, reposicionar o baralho) escuta só a mudança de largura.
export function aoMudarLargura(fn, espera = 160) {
  let largura = innerWidth;
  let t = 0;
  addEventListener('resize', () => {
    if (innerWidth === largura) return;
    largura = innerWidth;
    clearTimeout(t);
    t = setTimeout(fn, espera);
  });
}
