import { estado, iniciar, aoMudar, ajustes, api, noApp } from './store.js';
import { ic, esc, $, $$, modal } from './ui.js';
import { NOVIDADES } from './novidades.js';
import * as painel from './views/painel.js';
import * as tarefas from './views/tarefas.js';
import * as diario from './views/diario.js';
import * as equipe from './views/equipe.js';
import * as config from './views/ajustes.js';

const VISTAS = {
  painel: { nome: 'Painel', icone: 'painel', mod: painel },
  tarefas: { nome: 'Tarefas', icone: 'tarefas', mod: tarefas },
  diario: { nome: 'Diário de bordo', icone: 'diario', mod: diario },
  equipe: { nome: 'Equipe', icone: 'equipe', mod: equipe },
  ajustes: { nome: 'Ajustes', icone: 'ajustes', mod: config }
};
let atual = 'painel';

export function ir(vista, opcoes) {
  atual = vista;
  $$('.nav-link').forEach(a => a.classList.toggle('ativo', a.dataset.vista === vista));
  const v = VISTAS[vista];
  const area = $('#vista');
  area.classList.remove('entrando'); void area.offsetWidth; area.classList.add('entrando');
  $('#titulo').textContent = v.nome;
  $('#acoes-topo').innerHTML = '';
  v.mod.render(area, { ir, acoes: $('#acoes-topo'), ...(opcoes || {}) });
}

function aplicarModo() {
  const eq = estado.info.equipe;
  const modo = ajustes().modo || eq.modoPadrao || 'claro';
  document.documentElement.dataset.modo = modo;
}

function montar() {
  const eq = estado.info.equipe;
  document.title = eq.nome;
  document.body.className = `layout-${eq.layout}`;
  aplicarModo();
  $('#app').innerHTML = `
    <nav class="nav">
      <div class="marca">
        <div class="marca-logo">${eq.layout === 'harry-blocks' ? blocoLogo() : ic('robo')}</div>
        <div class="marca-texto"><strong>${esc(eq.nome)}</strong><span>${esc(eq.slogan)}</span></div>
      </div>
      <div class="nav-links">
        ${Object.entries(VISTAS).map(([id, v]) => `<button class="nav-link" data-vista="${id}">${ic(v.icone)}<span>${v.nome}</span></button>`).join('')}
      </div>
      <div class="nav-rodape">
        <button class="btn-icone" id="alternar-modo" title="Claro / escuro"></button>
        <div class="status-atualizacao" id="status-atualizacao" title="Atualização automática"></div>
      </div>
    </nav>
    <main class="conteudo">
      <header class="topo"><h1 id="titulo"></h1><div class="topo-acoes" id="acoes-topo"></div></header>
      <section id="vista" class="vista"></section>
    </main>`;
  $$('.nav-link').forEach(b => b.onclick = () => ir(b.dataset.vista));
  const bm = $('#alternar-modo');
  const iconeModo = () => { bm.innerHTML = ic(document.documentElement.dataset.modo === 'escuro' ? 'sol' : 'lua'); };
  iconeModo();
  bm.onclick = async () => {
    const { salvarAjustes } = await import('./store.js');
    salvarAjustes({ modo: document.documentElement.dataset.modo === 'escuro' ? 'claro' : 'escuro' });
    aplicarModo(); iconeModo();
  };
  statusAtualizacao({ estado: noApp ? 'procurando' : 'dev' });
}

function blocoLogo() {
  return `<svg viewBox="0 0 48 40" class="bloco-svg" aria-hidden="true">
    <rect x="6" y="2" width="12" height="7" rx="2.5" class="pino"/><rect x="30" y="2" width="12" height="7" rx="2.5" class="pino"/>
    <rect x="1" y="7" width="46" height="31" rx="6" class="corpo"/>
    <text x="24" y="29" text-anchor="middle" class="letra">HB</text></svg>`;
}

function statusAtualizacao(s) {
  const el = $('#status-atualizacao'); if (!el) return;
  const v = estado.info.versao;
  const mapas = {
    dev: [`v${v}`, 'neutro', ''],
    procurando: [`v${v} · procurando atualização`, 'neutro', ''],
    'em-dia': [`v${v} · atualizado`, 'ok', ''],
    baixando: [`Baixando ${s.versao ? 'v' + s.versao : 'nova versão'}${s.progresso != null ? ' · ' + s.progresso + '%' : ''}`, 'info', ''],
    pronta: [`Versão ${s.versao} pronta`, 'destaque', `<button class="btn mini primario" id="reiniciar">${ic('atualizar')}Reiniciar</button>`],
    erro: [`v${v} · sem conexão com atualizações`, 'neutro', '']
  };
  const [texto, tipo, extra] = mapas[s.estado] || mapas.dev;
  el.className = `status-atualizacao ${tipo}`;
  el.innerHTML = `<span class="ponto"></span><span class="status-texto">${esc(texto)}</span>${extra}`;
  if (s.estado === 'erro') el.title = s.mensagem || '';
  const r = $('#reiniciar'); if (r) r.onclick = () => api.instalarAtualizacao();
}

function mostrarNovidades() {
  const v = estado.info.versao;
  if (!noApp || estado.info.ultimaVersaoVista === v) return;
  const primeira = !estado.info.ultimaVersaoVista;
  api.marcarVersaoVista();
  const itens = NOVIDADES[v];
  if (primeira || !itens) return;
  modal({
    titulo: `${ic('brilho')} Novidades da versão ${esc(v)}`, largura: 'pequeno',
    corpo: `<ul class="novidades">${itens.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`,
    acoes: [{ texto: 'Legal!', classe: 'primario' }]
  });
}

(async function () {
  await iniciar();
  montar();
  ir('painel');
  aoMudar((origem) => { if (origem === 'externo') { aplicarModo(); ir(atual); } });
  if (api) api.aoAtualizar(statusAtualizacao);
  mostrarNovidades();
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('.modal-fundo')) return;
    if (e.ctrlKey && e.key.toLowerCase() === 'n') { e.preventDefault(); ir('tarefas', { nova: true }); }
    if (e.ctrlKey && e.key.toLowerCase() === 'd') { e.preventDefault(); ir('diario', { nova: true }); }
    if (e.ctrlKey && /^[1-5]$/.test(e.key)) { e.preventDefault(); ir(Object.keys(VISTAS)[+e.key - 1]); }
  });
})();
