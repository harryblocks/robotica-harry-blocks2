# Harry Blocks

Programa para Windows da equipe de robótica **Harry Blocks**: gerenciamento e distribuição de tarefas e diário de bordo.

## Instalar
1. Baixe **HarryBlocks-Instalador-X.Y.Z.exe** na [última versão](../../releases/latest).
2. Abra o arquivo. Se o Windows mostrar "O Windows protegeu o computador", clique em **Mais informações → Executar assim mesmo** (o instalador ainda não tem assinatura digital).

O programa procura uma versão nova nas releases deste repositório ao abrir e a cada 3 horas, baixa sozinho e avisa quando estiver pronta. É só reiniciar.

## O que ele faz
- **Painel**: contagem regressiva para a competição, progresso, prazos e carga de cada integrante.
- **Tarefas**: quadro com A fazer / Fazendo / Revisão / Feito (arraste os cartões), responsáveis, prazo, prioridade, área e checklist. Também em lista.
- **Distribuir tarefas**: entrega as tarefas sem dono para quem está com menos trabalho, respeitando as áreas de interesse de cada um. Mostra a prévia antes de aplicar.
- **Diário de bordo**: registro de cada encontro (objetivo, o que fizemos, problemas e soluções, próximos passos), presença, horas, humor, fotos e tarefas relacionadas. Exporta em PDF com capa.
- **Equipe**: integrantes, função, áreas de interesse e números de cada um.
- **Ajustes**: competição, áreas, pasta compartilhada, cópias e atualizações.

## Usar com a equipe inteira
Em **Ajustes → Onde ficam os dados**, escolha a mesma pasta compartilhada (OneDrive, Google Drive para computador ou Dropbox) em cada computador. O programa junta as alterações de todos, recarrega quando outra pessoa muda algo e guarda uma cópia de segurança por dia na subpasta `copias`.

## Publicar uma nova versão
1. Altere `version` no `package.json` (por exemplo `1.0.1`).
2. Acrescente o que mudou em `src/js/novidades.js`.
3. Envie para `main`. O GitHub Actions monta o instalador e cria a release `vX.Y.Z`. Os programas instalados se atualizam sozinhos.

## Código
Feito com [Electron](https://www.electronjs.org/) (HTML, CSS e JavaScript). O código é o mesmo do programa da equipe Superação (harryblocks/robotica-superacao); só mudam `equipe.json`, `package.json` e o ícone em `build/`.

Para rodar no computador: `npm install` e depois `npm start`.

Licença [MIT](LICENSE).
