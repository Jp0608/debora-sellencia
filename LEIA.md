# Site da Debora Sellencia · Nails Designer

Vite sem framework, GSAP e Lenis. `npm install`, `npm run dev` para ver, `npm run build` para gerar a pasta `dist/`
(suba essa pasta em qualquer hospedagem).

## Onde trocar
- Textos: `src/sections/`, um arquivo por seção.
- Valores: `src/sections/servicos.html`, painel `#painel-precos` ("Consultar" vira o preço, a linha pequena vira a duração).
- Cartas do topo: `src/sections/baralho.html`. A carta 1 pousa no serviço 1 de `servicos.html`: mantenha a mesma ordem.
- Cores: `src/styles/tokens.css`. WhatsApp: procure `5514981215404` em `src/sections/`.
- Fotos: originais em `fonte/instagram/`, mãos recortadas em `fonte/recortes/`. Edite `fonte/imagens.py` e rode
  `python3 fonte/imagens.py` (pillow, numpy, opencv-python-headless).

## Regras do movimento
Tempos e curvas em `src/motion/` estão medidos; cada módulo explica no cabeçalho o que faz. Não importe CSS pelo JS.
