// Dados da equipe: carrega, salva (com atraso curto) e oferece funções para alterar.
import { CORES, hojeISO } from './ui.js';

const api = window.api || null;
export const noApp = !!api;

export const AREAS_PADRAO = ['Robô', 'Programação', 'Projeto de Inovação', 'Core Values', 'Estratégia', 'Apresentação'];
export const STATUS = [
  { id: 'afazer', nome: 'A fazer' },
  { id: 'fazendo', nome: 'Fazendo' },
  { id: 'revisao', nome: 'Revisão' },
  { id: 'feito', nome: 'Feito' }
];
export const PRIORIDADES = [
  { id: 'alta', nome: 'Alta', peso: 3 },
  { id: 'media', nome: 'Média', peso: 2 },
  { id: 'baixa', nome: 'Baixa', peso: 1 }
];

export const estado = { dados: null, info: null, ouvintes: new Set() };

export const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const agora = () => Date.now();

function vazio() { return { versao: 1, membros: [], tarefas: [], diario: [], removidos: {}, ajustes: {} }; }

export function ajustes() {
  const a = estado.dados.ajustes || {};
  return {
    competicaoNome: a.competicaoNome || '',
    competicaoData: a.competicaoData || '',
    areas: a.areas && a.areas.length ? a.areas : AREAS_PADRAO,
    modo: a.modo || '',
    temporada: a.temporada || ''
  };
}

// ---------- Início ----------
export async function iniciar() {
  if (api) {
    estado.info = await api.info();
    estado.dados = Object.assign(vazio(), await api.carregar() || {});
    api.aoMudarDados((d) => { if (!pendente) { estado.dados = Object.assign(vazio(), d); avisar('externo'); } });
  } else {
    // Modo navegador (para testar a tela sem o Electron)
    const q = new URLSearchParams(location.search).get('equipe');
    const equipe = await fetch(q ? `../equipes/${q}.json` : '../equipe.json').then(r => r.json());
    estado.info = { versao: '0.0.0-navegador', equipe, pastaDados: '(navegador)', ultimaVersaoVista: '0.0.0-navegador' };
    try { estado.dados = Object.assign(vazio(), JSON.parse(localStorage.getItem('dados-' + equipe.id)) || {}); } catch { estado.dados = vazio(); }
  }
}

export function aoMudar(fn) { estado.ouvintes.add(fn); }
function avisar(origem) { for (const fn of estado.ouvintes) fn(origem); }

let pendente = null;
export function salvar() {
  avisar('local');
  clearTimeout(pendente);
  pendente = setTimeout(async () => {
    pendente = null;
    if (api) {
      try {
        const antes = JSON.stringify(estado.dados);
        const final = await api.salvar(estado.dados);
        // Se ninguém mexeu enquanto salvava, usa a versão mesclada (traz o que outra pessoa fez)
        if (!pendente && JSON.stringify(estado.dados) === antes && JSON.stringify(final) !== antes) {
          estado.dados = Object.assign(vazio(), final); avisar('externo');
        }
      } catch (e) { console.error(e); }
    } else {
      localStorage.setItem('dados-' + estado.info.equipe.id, JSON.stringify(estado.dados));
    }
  }, 350);
}

// ---------- Consultas ----------
export const membro = (id) => estado.dados.membros.find(m => m.id === id);
export const membrosAtivos = () => estado.dados.membros.filter(m => !m.inativo).sort((a, b) => a.nome.localeCompare(b.nome));
export const tarefa = (id) => estado.dados.tarefas.find(t => t.id === id);
export const entrada = (id) => estado.dados.diario.find(e => e.id === id);

export function cargaDe(idMembro) {
  return estado.dados.tarefas
    .filter(t => t.status !== 'feito' && (t.responsaveis || []).includes(idMembro))
    .reduce((s, t) => s + (PRIORIDADES.find(p => p.id === t.prioridade)?.peso || 2), 0);
}

// ---------- Alterações ----------
function guardar(lista, obj) {
  obj.editado = agora();
  const arr = estado.dados[lista];
  const i = arr.findIndex(x => x.id === obj.id);
  if (i >= 0) arr[i] = obj; else arr.push(obj);
  salvar();
  return obj;
}
function apagar(lista, id) {
  estado.dados[lista] = estado.dados[lista].filter(x => x.id !== id);
  estado.dados.removidos[id] = agora();
  salvar();
}

export function salvarMembro(m) {
  if (!m.id) { m.id = novoId(); m.criado = agora(); }
  if (!m.cor) m.cor = CORES[estado.dados.membros.length % CORES.length];
  return guardar('membros', m);
}
export function removerMembro(id) {
  for (const t of estado.dados.tarefas) if ((t.responsaveis || []).includes(id)) {
    t.responsaveis = t.responsaveis.filter(r => r !== id); t.editado = agora();
  }
  apagar('membros', id);
}

export function salvarTarefa(t) {
  if (!t.id) { t.id = novoId(); t.criada = agora(); t.status = t.status || 'afazer'; }
  if (t.status === 'feito' && !t.concluida) t.concluida = hojeISO();
  if (t.status !== 'feito') t.concluida = null;
  return guardar('tarefas', t);
}
export function moverTarefa(id, status, ordem) {
  const t = tarefa(id); if (!t) return;
  t.status = status;
  if (ordem != null) t.ordem = ordem;
  salvarTarefa(t);
}
export const removerTarefa = (id) => apagar('tarefas', id);

export function salvarEntrada(e) {
  if (!e.id) { e.id = novoId(); e.criado = agora(); }
  return guardar('diario', e);
}
export const removerEntrada = (id) => apagar('diario', id);

export function salvarAjustes(parcial) {
  estado.dados.ajustes = Object.assign({}, estado.dados.ajustes, parcial, { editado: agora() });
  salvar();
}

// Distribuição: cada tarefa sem dono vai para quem está com menos trabalho,
// dando preferência a quem tem afinidade com a área da tarefa.
export function planejarDistribuicao(ids, { respeitarAreas = true } = {}) {
  const membros = membrosAtivos();
  if (!membros.length) return [];
  const carga = Object.fromEntries(membros.map(m => [m.id, cargaDe(m.id)]));
  const peso = (t) => PRIORIDADES.find(p => p.id === t.prioridade)?.peso || 2;
  const tarefas = ids.map(tarefa).filter(Boolean).sort((a, b) => peso(b) - peso(a));
  const plano = [];
  for (const t of tarefas) {
    let candidatos = membros;
    if (respeitarAreas && t.area) {
      const afins = membros.filter(m => (m.areas || []).includes(t.area));
      if (afins.length) candidatos = afins;
    }
    const escolhido = candidatos.reduce((a, b) => (carga[b.id] < carga[a.id] ? b : a));
    carga[escolhido.id] += peso(t);
    plano.push({ tarefa: t.id, membro: escolhido.id });
  }
  return plano;
}
export function aplicarDistribuicao(plano) {
  for (const p of plano) {
    const t = tarefa(p.tarefa); if (!t) continue;
    t.responsaveis = [p.membro];
    t.editado = agora();
  }
  salvar();
}

export { api };
