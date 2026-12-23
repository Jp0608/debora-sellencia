// A pasta do cardápio: duas abas (Serviços com as cartas, Preços com a tabela). Setas do teclado andam entre as abas.
// Ao abrir Preços, o baralho se recolhe dentro da aba Serviços; ao voltar, cada carta pousa de novo no seu serviço.
export function pasta({ deck }) {
  const raiz = document.querySelector('[data-pasta]');
  const abas = [...raiz.querySelectorAll('[role="tab"]')];
  const paineis = abas.map((a) => document.getElementById(a.getAttribute('aria-controls')));

  function abre(i, foco = false) {
    abas.forEach((a, j) => {
      const sim = i === j;
      a.setAttribute('aria-selected', String(sim));
      a.tabIndex = sim ? 0 : -1;
      paineis[j].hidden = !sim;
    });
    if (foco) abas[i].focus();
    deck.guarda(i === 1);
  }

  abas.forEach((a, i) => {
    a.addEventListener('click', () => abre(i));
    a.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      abre((i + (e.key === 'ArrowRight' ? 1 : -1) + abas.length) % abas.length, true);
    });
  });

  document.querySelector('[data-ir-precos]')?.addEventListener('click', () => {
    abre(1);
    raiz.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}
