// Pequenas ferramentas de interface: ícones, modal, avisos, datas.

const P = {
  painel: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  tarefas: '<path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>',
  diario: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 7h7M9 11h5"/>',
  equipe: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  busca: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>',
  calendario: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  lixo: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0l-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6"/>',
  editar: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  fechar: '<path d="M18 6L6 18M6 6l12 12"/>',
  distribuir: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  baixar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  enviar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  imagem: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
  bandeira: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
  alerta: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01"/>',
  brilho: '<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z"/><path d="M19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8z"/>',
  pasta: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  atualizar: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  lua: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  colunas: '<rect x="3" y="3" width="5" height="18" rx="1.5"/><rect x="10" y="3" width="5" height="12" rx="1.5"/><rect x="17" y="3" width="4" height="15" rx="1.5"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  robo: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M8 4h8"/><circle cx="9" cy="14" r="1.5"/><circle cx="15" cy="14" r="1.5"/><path d="M2 13v3M22 13v3"/>',
  pdf: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 15h6M9 18h4"/>',
  trofeu: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  seta: '<path d="M9 18l6-6-6-6"/>'
};
export const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

// Texto com quebras de linha, **negrito** e listas com "- "
export function textoRico(t) {
  const linhas = esc(t || '').split('\n');
  let html = '', emLista = false;
  for (const l of linhas) {
    const item = l.match(/^\s*[-•*]\s+(.*)/);
    if (item) { if (!emLista) { html += '<ul>'; emLista = true; } html += `<li>${item[1]}</li>`; continue; }
    if (emLista) { html += '</ul>'; emLista = false; }
    html += l.trim() ? `<p>${l}</p>` : '';
  }
  if (emLista) html += '</ul>';
  return html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

// ---------- Datas ----------
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const paraData = (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); };
export function diasAte(iso) { return Math.round((paraData(iso) - paraData(hojeISO())) / 86400000); }
export function dataCurta(iso) { if (!iso) return ''; const d = paraData(iso); return `${d.getDate()} ${MESES_CURTOS[d.getMonth()]}`; }
export function dataLonga(iso) { if (!iso) return ''; const d = paraData(iso); return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`; }
export function mesAno(iso) { const d = paraData(iso); return `${MESES[d.getMonth()]} de ${d.getFullYear()}`; }
export function prazoTexto(iso) {
  if (!iso) return '';
  const n = diasAte(iso);
  if (n === 0) return 'hoje';
  if (n === 1) return 'amanhã';
  if (n === -1) return 'ontem';
  if (n < 0) return `${-n} dias atrasada`;
  if (n < 7) return `em ${n} dias`;
  return dataCurta(iso);
}

// ---------- Avatar ----------
export function iniciais(nome) { const p = String(nome || '?').trim().split(/\s+/); return ((p[0]?.[0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }
export function avatar(m, tam = '') {
  if (!m) return '';
  return `<span class="avatar ${tam}" style="--c:${esc(m.cor)}" title="${esc(m.nome)}">${esc(iniciais(m.nome))}</span>`;
}
export const CORES = ['#FF6B35', '#F7B32B', '#2EC4B6', '#3A86FF', '#8338EC', '#FF006E', '#06D6A0', '#EF476F', '#118AB2', '#FB5607', '#7CB518', '#9B5DE5'];

// ---------- Modal ----------
export function modal({ titulo, corpo, acoes = [], largura = '', aoAbrir }) {
  const fundo = document.createElement('div');
  fundo.className = 'modal-fundo';
  fundo.innerHTML = `
    <div class="modal ${largura}" role="dialog" aria-modal="true">
      <header class="modal-topo"><h2>${titulo}</h2><button class="btn-icone" data-fechar title="Fechar (Esc)">${ic('fechar')}</button></header>
      <div class="modal-corpo">${corpo}</div>
      ${acoes.length ? `<footer class="modal-acoes">${acoes.map((a, i) => `<button class="btn ${a.classe || ''}" data-acao="${i}">${a.icone ? ic(a.icone) : ''}${a.texto}</button>`).join('')}</footer>` : ''}
    </div>`;
  const fechar = () => { fundo.classList.add('saindo'); document.removeEventListener('keydown', tecla); setTimeout(() => fundo.remove(), 160); };
  const tecla = (e) => { if (e.key === 'Escape') fechar(); };
  document.addEventListener('keydown', tecla);
  fundo.addEventListener('mousedown', (e) => { if (e.target === fundo) fechar(); });
  fundo.querySelector('[data-fechar]').onclick = fechar;
  fundo.querySelectorAll('[data-acao]').forEach(b => b.onclick = async () => {
    const a = acoes[+b.dataset.acao];
    const r = a.aoClicar ? await a.aoClicar(fundo) : true;
    if (r !== false) fechar();
  });
  document.body.appendChild(fundo);
  const primeiro = fundo.querySelector('input:not([type]), textarea');
  if (primeiro) setTimeout(() => primeiro.focus(), 50);
  if (aoAbrir) aoAbrir(fundo, fechar);
  return { el: fundo, fechar };
}

export function confirmar(texto, { titulo = 'Tem certeza?', botao = 'Excluir', perigo = true } = {}) {
  return new Promise(ok => {
    let resposta = false;
    const m = modal({
      titulo, corpo: `<p class="texto-confirma">${texto}</p>`, largura: 'pequeno',
      acoes: [{ texto: 'Cancelar', classe: 'secundario' }, { texto: botao, classe: perigo ? 'perigo' : 'primario', aoClicar: () => { resposta = true; } }]
    });
    const obs = new MutationObserver(() => { if (!document.body.contains(m.el)) { obs.disconnect(); ok(resposta); } });
    obs.observe(document.body, { childList: true });
  });
}

// ---------- Avisos rápidos ----------
export function aviso(texto, tipo = 'ok') {
  let pilha = $('.avisos');
  if (!pilha) { pilha = document.createElement('div'); pilha.className = 'avisos'; document.body.appendChild(pilha); }
  const el = document.createElement('div');
  el.className = `aviso ${tipo}`;
  el.innerHTML = `${ic(tipo === 'erro' ? 'alerta' : 'check')}<span>${esc(texto)}</span>`;
  pilha.appendChild(el);
  setTimeout(() => { el.classList.add('saindo'); setTimeout(() => el.remove(), 250); }, 3200);
}

export function vazio(icone, titulo, texto, botao = '') {
  return `<div class="vazio">${ic(icone)}<h3>${titulo}</h3><p>${texto}</p>${botao}</div>`;
}
