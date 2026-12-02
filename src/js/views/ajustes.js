import { estado, ajustes, salvarAjustes, AREAS_PADRAO, api, noApp } from '../store.js';
import { ic, esc, aviso, confirmar, $, $$ } from '../ui.js';

export function render(el, opcoes) {
  const a = ajustes(), info = estado.info, eq = info.equipe;
  el.innerHTML = `
    <div class="ajustes">
      <section class="cartao">
        <header class="cartao-topo"><h3>${ic('trofeu')}Competição</h3></header>
        <div class="form">
          <label class="campo largo"><span>Nome da competição</span><input id="a-comp" value="${esc(a.competicaoNome)}" placeholder="Ex.: Regional FLL, OBR etapa estadual"></label>
          <label class="campo"><span>Data</span><input type="date" id="a-data" value="${esc(a.competicaoData)}"></label>
          <label class="campo"><span>Temporada</span><input id="a-temp" value="${esc(a.temporada)}" placeholder="Ex.: 2026/2027"></label>
        </div>
      </section>

      <section class="cartao">
        <header class="cartao-topo"><h3>${ic('colunas')}Áreas de trabalho</h3><button class="link" id="a-areas-padrao">Restaurar padrão</button></header>
        <p class="mudo">Usadas nas tarefas, no diário de bordo e na distribuição automática.</p>
        <div class="chips editaveis" id="a-areas">${a.areas.map((x, i) => `<span class="chip ativo">${esc(x)}<button data-del="${i}" title="Remover">${ic('fechar')}</button></span>`).join('')}</div>
        <div class="add-ck"><input id="a-area-nova" placeholder="Nova área e Enter"><button class="btn-icone" id="a-area-add">${ic('mais')}</button></div>
      </section>

      <section class="cartao">
        <header class="cartao-topo"><h3>${ic('pasta')}Onde ficam os dados</h3></header>
        <p class="mudo">Para a equipe inteira ver as mesmas tarefas e o mesmo diário, escolha uma pasta compartilhada do <strong>OneDrive</strong>, <strong>Google Drive</strong> ou <strong>Dropbox</strong> em cada computador. O programa junta as alterações de todos e guarda uma cópia de segurança por dia.</p>
        <div class="caminho">${ic('pasta')}<code>${esc(info.pastaDados)}</code></div>
        <div class="botoes">
          <button class="btn secundario" id="a-pasta" ${noApp ? '' : 'disabled'}>${ic('pasta')}Escolher pasta compartilhada</button>
          <button class="btn secundario" id="a-abrir" ${noApp ? '' : 'disabled'}>Abrir pasta</button>
        </div>
      </section>

      <section class="cartao">
        <header class="cartao-topo"><h3>${ic('baixar')}Cópias</h3></header>
        <p class="mudo">Exporte tudo para um arquivo, ou traga de volta. Ao importar, nada é apagado: os dados são somados aos atuais.</p>
        <div class="botoes">
          <button class="btn secundario" id="a-exp">${ic('baixar')}Exportar cópia</button>
          <button class="btn secundario" id="a-imp" ${noApp ? '' : 'disabled'}>${ic('enviar')}Importar cópia</button>
        </div>
      </section>

      <section class="cartao">
        <header class="cartao-topo"><h3>${ic('atualizar')}Atualizações</h3></header>
        <p class="mudo">O programa procura uma versão nova ao abrir e a cada 3 horas, baixa sozinho e avisa quando estiver pronta. Basta reiniciar.</p>
        <div class="versao-linha"><span class="versao-grande">v${esc(info.versao)}</span>
          <button class="btn secundario" id="a-proc" ${noApp ? '' : 'disabled'}>${ic('atualizar')}Procurar agora</button>
          <button class="link" id="a-rel">Ver versões no GitHub</button></div>
      </section>

      <section class="cartao sobre">
        <header class="cartao-topo"><h3>${ic('robo')}Sobre</h3></header>
        <p><strong>${esc(eq.nome)}</strong> — ${esc(eq.slogan)}</p>
        <p class="mudo">Atalhos: <kbd>Ctrl</kbd>+<kbd>N</kbd> nova tarefa · <kbd>Ctrl</kbd>+<kbd>D</kbd> novo registro no diário · <kbd>Ctrl</kbd>+<kbd>1</kbd>…<kbd>5</kbd> trocar de aba</p>
      </section>
    </div>`;

  const campo = (id, chave) => { $(id, el).onchange = (e) => { salvarAjustes({ [chave]: e.target.value.trim() }); aviso('Ajuste salvo'); }; };
  campo('#a-comp', 'competicaoNome'); campo('#a-data', 'competicaoData'); campo('#a-temp', 'temporada');

  const re = () => render(el, opcoes);
  $$('#a-areas [data-del]', el).forEach(b => b.onclick = () => { const n = [...a.areas]; n.splice(+b.dataset.del, 1); salvarAjustes({ areas: n }); re(); });
  const addArea = () => { const v = $('#a-area-nova', el).value.trim(); if (v && !a.areas.includes(v)) { salvarAjustes({ areas: [...a.areas, v] }); re(); } };
  $('#a-area-nova', el).onkeydown = (e) => { if (e.key === 'Enter') addArea(); };
  $('#a-area-add', el).onclick = addArea;
  $('#a-areas-padrao', el).onclick = () => { salvarAjustes({ areas: AREAS_PADRAO }); re(); };

  if (noApp) {
    $('#a-pasta', el).onclick = async () => {
      if (!await confirmar('Os dados atuais serão levados para a pasta escolhida e somados ao que já estiver lá. Continuar?', { titulo: 'Trocar pasta dos dados', botao: 'Escolher pasta', perigo: false })) return;
      const r = await api.escolherPastaDados();
      if (r) { estado.info.pastaDados = r.pasta; Object.assign(estado.dados, r.dados); aviso('Pasta alterada'); re(); }
    };
    $('#a-abrir', el).onclick = () => api.abrirPastaDados();
    $('#a-imp', el).onclick = async () => { const d = await api.importarBackup(); if (d) { Object.assign(estado.dados, d); aviso('Cópia importada'); re(); } };
    $('#a-proc', el).onclick = async () => { aviso('Procurando atualização...'); await api.procurarAtualizacao(); };
  }
  $('#a-exp', el).onclick = async () => {
    if (noApp) { const r = await api.exportarBackup(estado.dados); if (r) aviso('Cópia exportada'); }
    else { const b = new Blob([JSON.stringify(estado.dados, null, 1)], { type: 'application/json' }); const l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = `${eq.nome}.json`; l.click(); }
  };
  $('#a-rel', el).onclick = () => { const u = `https://github.com/${eq.repo}/releases`; noApp ? api.abrirLink(u) : window.open(u); };
}
