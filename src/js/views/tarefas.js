import { estado, ajustes, membrosAtivos, membro, tarefa, salvarTarefa, moverTarefa, removerTarefa, STATUS, PRIORIDADES,
  planejarDistribuicao, aplicarDistribuicao, cargaDe } from '../store.js';
import { ic, esc, avatar, prazoTexto, diasAte, dataCurta, modal, confirmar, aviso, vazio, $, $$ } from '../ui.js';

const filtro = { busca: '', membro: '', area: '', modo: 'quadro' };

export function render(el, opcoes) {
  const membros = membrosAtivos(), a = ajustes();
  opcoes.acoes.innerHTML = `
    <button class="btn secundario" id="distribuir">${ic('distribuir')}Distribuir tarefas</button>
    <button class="btn primario" id="nova">${ic('mais')}Nova tarefa</button>`;
  el.innerHTML = `
    <div class="barra-ferramentas">
      <label class="campo-busca">${ic('busca')}<input id="busca" placeholder="Buscar tarefa..." value="${esc(filtro.busca)}"></label>
      <select id="f-membro"><option value="">Todos os integrantes</option><option value="-">Sem responsável</option>
        ${membros.map(m => `<option value="${m.id}" ${filtro.membro === m.id ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select>
      <select id="f-area"><option value="">Todas as áreas</option>
        ${a.areas.map(x => `<option ${filtro.area === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
      <div class="alternador">
        <button data-modo="quadro" class="${filtro.modo === 'quadro' ? 'ativo' : ''}" title="Quadro">${ic('colunas')}</button>
        <button data-modo="lista" class="${filtro.modo === 'lista' ? 'ativo' : ''}" title="Lista">${ic('lista')}</button>
      </div>
    </div>
    <div id="tarefas-area"></div>`;
  if (filtro.membro === '-') $('#f-membro', el).value = '-';

  const redesenhar = () => desenhar($('#tarefas-area', el));
  $('#busca', el).oninput = (e) => { filtro.busca = e.target.value; redesenhar(); };
  $('#f-membro', el).onchange = (e) => { filtro.membro = e.target.value; redesenhar(); };
  $('#f-area', el).onchange = (e) => { filtro.area = e.target.value; redesenhar(); };
  $$('[data-modo]', el).forEach(b => b.onclick = () => { filtro.modo = b.dataset.modo; render(el, opcoes); });
  $('#nova', opcoes.acoes).onclick = () => editar(null, redesenhar);
  $('#distribuir', opcoes.acoes).onclick = () => distribuir(redesenhar);
  redesenhar();

  if (opcoes.nova) editar(null, redesenhar);
  if (opcoes.abrir && tarefa(opcoes.abrir)) editar(tarefa(opcoes.abrir), redesenhar);
}

function filtradas() {
  const b = filtro.busca.trim().toLowerCase();
  return estado.dados.tarefas.filter(t =>
    (!b || (t.titulo + ' ' + (t.descricao || '')).toLowerCase().includes(b)) &&
    (!filtro.area || t.area === filtro.area) &&
    (!filtro.membro || (filtro.membro === '-' ? !(t.responsaveis || []).length : (t.responsaveis || []).includes(filtro.membro))));
}
const ordenar = (lista) => lista.sort((x, y) => (x.ordem ?? x.criada ?? 0) - (y.ordem ?? y.criada ?? 0));

function cartao(t) {
  const pr = PRIORIDADES.find(p => p.id === t.prioridade) || PRIORIDADES[1];
  const ck = t.checklist || [], ok = ck.filter(c => c.ok).length;
  const atrasada = t.prazo && t.status !== 'feito' && diasAte(t.prazo) < 0;
  return `<article class="tarefa pr-${pr.id}" draggable="true" data-id="${t.id}">
    <div class="tarefa-topo">
      ${t.area ? `<span class="etiqueta">${esc(t.area)}</span>` : ''}
      <span class="prioridade pr-${pr.id}" title="Prioridade ${pr.nome}">${pr.nome}</span>
    </div>
    <h4>${esc(t.titulo)}</h4>
    ${t.descricao ? `<p class="tarefa-desc">${esc(t.descricao.slice(0, 110))}${t.descricao.length > 110 ? '…' : ''}</p>` : ''}
    ${ck.length ? `<div class="mini-progresso" title="${ok} de ${ck.length}"><i style="width:${ok / ck.length * 100}%"></i></div>` : ''}
    <footer>
      ${t.status === 'feito' ? `<span class="prazo feita">${ic('check')}${t.concluida ? 'concluída ' + dataCurta(t.concluida) : 'concluída'}</span>`
        : t.prazo ? `<span class="prazo ${atrasada ? 'atrasada' : diasAte(t.prazo) <= 2 ? 'logo' : ''}">${ic('calendario')}${prazoTexto(t.prazo)}</span>` : '<span></span>'}
      ${ck.length ? `<span class="ck">${ic('check')}${ok}/${ck.length}</span>` : ''}
      <span class="avatares">${(t.responsaveis || []).map(id => avatar(membro(id), 'p')).join('') || '<span class="sem-dono" title="Sem responsável">?</span>'}</span>
    </footer>
  </article>`;
}

function desenhar(area) {
  const lista = filtradas();
  if (!estado.dados.tarefas.length) {
    area.innerHTML = vazio('tarefas', 'Nenhuma tarefa ainda', 'Crie as tarefas da equipe — montagem do robô, programação das missões, pesquisa do projeto — e distribua entre os integrantes.',
      `<button class="btn primario" id="nova-vazio">${ic('mais')}Criar a primeira tarefa</button>`);
    $('#nova-vazio', area).onclick = () => editar(null, () => desenhar(area));
    return;
  }
  if (filtro.modo === 'lista') {
    area.innerHTML = `<div class="tabela-tarefas cartao">
      <div class="tt-cab"><span>Tarefa</span><span>Área</span><span>Responsáveis</span><span>Prazo</span><span>Status</span></div>
      ${ordenar(lista).sort((x, y) => STATUS.findIndex(s => s.id === x.status) - STATUS.findIndex(s => s.id === y.status)).map(t => `
        <div class="tt-linha ${t.status === 'feito' ? 'feita' : ''}" data-id="${t.id}">
          <span class="tt-titulo"><button class="marcar ${t.status === 'feito' ? 'ok' : ''}" data-marcar="${t.id}" title="Concluir">${ic('check')}</button>${esc(t.titulo)}</span>
          <span>${t.area ? `<span class="etiqueta">${esc(t.area)}</span>` : ''}</span>
          <span class="avatares">${(t.responsaveis || []).map(id => avatar(membro(id), 'p')).join('')}</span>
          <span class="${t.prazo && t.status !== 'feito' && diasAte(t.prazo) < 0 ? 'texto-alerta' : ''}">${t.status === 'feito' ? (t.concluida ? 'concluída ' + dataCurta(t.concluida) : 'concluída') : prazoTexto(t.prazo)}</span>
          <span><span class="pilula st-${t.status}">${STATUS.find(s => s.id === t.status)?.nome}</span></span>
        </div>`).join('') || '<p class="mudo pad">Nada encontrado com esses filtros.</p>'}
    </div>`;
    $$('.tt-linha', area).forEach(l => l.onclick = (e) => { if (!e.target.closest('[data-marcar]')) editar(tarefa(l.dataset.id), () => desenhar(area)); });
    $$('[data-marcar]', area).forEach(b => b.onclick = () => { const t = tarefa(b.dataset.marcar); moverTarefa(t.id, t.status === 'feito' ? 'afazer' : 'feito'); desenhar(area); });
    return;
  }

  area.innerHTML = `<div class="quadro">${STATUS.map(s => {
    const col = ordenar(lista.filter(t => t.status === s.id));
    return `<section class="coluna st-${s.id}" data-status="${s.id}">
      <header><span class="col-ponto"></span><h3>${s.nome}</h3><span class="contador">${col.length}</span>
        ${s.id === 'afazer' ? `<button class="btn-icone mini" data-nova-col title="Nova tarefa">${ic('mais')}</button>` : ''}</header>
      <div class="coluna-cartoes">${col.map(cartao).join('')}</div>
    </section>`;
  }).join('')}</div>`;

  $$('.tarefa', area).forEach(c => {
    c.onclick = () => editar(tarefa(c.dataset.id), () => desenhar(area));
    c.ondragstart = (e) => { e.dataTransfer.setData('text/plain', c.dataset.id); c.classList.add('arrastando'); };
    c.ondragend = () => c.classList.remove('arrastando');
  });
  const novaCol = $('[data-nova-col]', area); if (novaCol) novaCol.onclick = () => editar(null, () => desenhar(area));
  $$('.coluna', area).forEach(col => {
    col.ondragover = (e) => {
      e.preventDefault(); col.classList.add('sobre');
      const cont = $('.coluna-cartoes', col), arr = $('.arrastando');
      if (!arr) return;
      const depois = [...cont.querySelectorAll('.tarefa:not(.arrastando)')].find(c => e.clientY < c.getBoundingClientRect().top + c.offsetHeight / 2);
      depois ? cont.insertBefore(arr, depois) : cont.appendChild(arr);
    };
    col.ondragleave = (e) => { if (!col.contains(e.relatedTarget)) col.classList.remove('sobre'); };
    col.ondrop = (e) => {
      e.preventDefault(); col.classList.remove('sobre');
      const ids = $$('.tarefa', col).map(c => c.dataset.id);
      ids.forEach((id, i) => { const t = tarefa(id); if (t && (t.ordem !== i || t.status !== col.dataset.status)) moverTarefa(id, col.dataset.status, i); });
      desenhar(area);
    };
  });
}

function editar(t, depois) {
  const nova = !t;
  const x = t ? JSON.parse(JSON.stringify(t)) : { titulo: '', descricao: '', status: 'afazer', prioridade: 'media', area: '', responsaveis: [], prazo: '', checklist: [] };
  const membros = membrosAtivos(), a = ajustes();
  const corpo = `
    <div class="form">
      <label class="campo largo"><span>Título</span><input id="t-titulo" value="${esc(x.titulo)}" placeholder="Ex.: Programar a missão 3"></label>
      <label class="campo largo"><span>Descrição</span><textarea id="t-desc" rows="3" placeholder="Detalhes, links, o que precisa ser entregue">${esc(x.descricao)}</textarea></label>
      <label class="campo"><span>Área</span><select id="t-area"><option value="">—</option>${a.areas.map(ar => `<option ${x.area === ar ? 'selected' : ''}>${esc(ar)}</option>`).join('')}</select></label>
      <label class="campo"><span>Prazo</span><input type="date" id="t-prazo" value="${esc(x.prazo || '')}"></label>
      <div class="campo"><span>Prioridade</span><div class="segmentado" id="t-prior">${PRIORIDADES.map(p => `<button type="button" data-v="${p.id}" class="pr-${p.id} ${x.prioridade === p.id ? 'ativo' : ''}">${p.nome}</button>`).join('')}</div></div>
      <div class="campo"><span>Status</span><div class="segmentado" id="t-status">${STATUS.map(s => `<button type="button" data-v="${s.id}" class="${x.status === s.id ? 'ativo' : ''}">${s.nome}</button>`).join('')}</div></div>
      <div class="campo largo"><span>Responsáveis</span>
        <div class="escolha-membros" id="t-resp">${membros.length ? membros.map(m => `<button type="button" class="chip-membro ${x.responsaveis.includes(m.id) ? 'ativo' : ''}" data-id="${m.id}">${avatar(m, 'p')}${esc(m.nome.split(' ')[0])}<small>${(estado.dados.tarefas.filter(tt => tt.status !== 'feito' && (tt.responsaveis || []).includes(m.id)).length)}</small></button>`).join('') : '<span class="mudo">Cadastre integrantes na aba Equipe.</span>'}</div></div>
      <div class="campo largo"><span>Checklist</span>
        <ul class="checklist" id="t-ck"></ul>
        <div class="add-ck"><input id="t-ck-novo" placeholder="Adicionar item e apertar Enter"><button type="button" class="btn-icone" id="t-ck-add">${ic('mais')}</button></div>
      </div>
    </div>`;
  const acoes = [];
  if (!nova) acoes.push({ texto: 'Excluir', classe: 'perigo-texto esquerda', icone: 'lixo', aoClicar: async () => {
    if (await confirmar(`Excluir a tarefa "${esc(x.titulo)}"?`)) { removerTarefa(x.id); aviso('Tarefa excluída'); depois(); return true; } return false; } });
  acoes.push({ texto: 'Cancelar', classe: 'secundario' });
  acoes.push({ texto: nova ? 'Criar tarefa' : 'Salvar', classe: 'primario', aoClicar: (m) => {
    x.titulo = $('#t-titulo', m).value.trim();
    if (!x.titulo) { $('#t-titulo', m).classList.add('erro'); $('#t-titulo', m).focus(); return false; }
    x.descricao = $('#t-desc', m).value.trim();
    x.area = $('#t-area', m).value; x.prazo = $('#t-prazo', m).value;
    salvarTarefa(x); aviso(nova ? 'Tarefa criada' : 'Tarefa salva'); depois();
  } });

  modal({ titulo: nova ? 'Nova tarefa' : 'Editar tarefa', corpo, acoes, largura: 'medio', aoAbrir: (m) => {
    const seg = (id, campo) => $$(`#${id} button`, m).forEach(b => b.onclick = () => { $$(`#${id} button`, m).forEach(o => o.classList.remove('ativo')); b.classList.add('ativo'); x[campo] = b.dataset.v; });
    seg('t-prior', 'prioridade'); seg('t-status', 'status');
    $$('#t-resp .chip-membro', m).forEach(b => b.onclick = () => {
      b.classList.toggle('ativo');
      x.responsaveis = $$('#t-resp .chip-membro.ativo', m).map(c => c.dataset.id);
    });
    const desenharCk = () => {
      $('#t-ck', m).innerHTML = x.checklist.map((c, i) => `<li class="${c.ok ? 'ok' : ''}"><button type="button" class="marcar ${c.ok ? 'ok' : ''}" data-i="${i}">${ic('check')}</button><span>${esc(c.t)}</span><button type="button" class="btn-icone mini" data-del="${i}">${ic('fechar')}</button></li>`).join('');
      $$('#t-ck [data-i]', m).forEach(b => b.onclick = () => { x.checklist[+b.dataset.i].ok = !x.checklist[+b.dataset.i].ok; desenharCk(); });
      $$('#t-ck [data-del]', m).forEach(b => b.onclick = () => { x.checklist.splice(+b.dataset.del, 1); desenharCk(); });
    };
    const addCk = () => { const v = $('#t-ck-novo', m).value.trim(); if (v) { x.checklist.push({ t: v, ok: false }); $('#t-ck-novo', m).value = ''; desenharCk(); } };
    $('#t-ck-novo', m).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); addCk(); } };
    $('#t-ck-add', m).onclick = addCk;
    desenharCk();
  } });
}

function distribuir(depois) {
  const membros = membrosAtivos();
  if (!membros.length) { aviso('Cadastre os integrantes na aba Equipe primeiro', 'erro'); return; }
  const semDono = estado.dados.tarefas.filter(t => t.status !== 'feito' && !(t.responsaveis || []).length);
  if (!semDono.length) { aviso('Todas as tarefas abertas já têm responsável'); return; }
  let respeitar = true, plano = [];
  const corpo = `
    <p class="mudo">${semDono.length} tarefa(s) sem responsável. Cada uma vai para quem está com menos trabalho no momento, dando preferência a quem gosta da área da tarefa (definido na aba Equipe). Tarefas de prioridade alta são distribuídas primeiro.</p>
    <label class="interruptor"><input type="checkbox" id="d-areas" checked><span class="trilho"></span>Respeitar as áreas de cada integrante</label>
    <div id="d-plano" class="plano"></div>`;
  modal({ titulo: `${ic('distribuir')} Distribuir tarefas`, corpo, largura: 'medio',
    acoes: [{ texto: 'Cancelar', classe: 'secundario' }, { texto: 'Aplicar distribuição', classe: 'primario', icone: 'check', aoClicar: () => {
      aplicarDistribuicao(plano); aviso(`${plano.length} tarefa(s) distribuída(s)`); depois(); } }],
    aoAbrir: (m) => {
      const mostrar = () => {
        plano = planejarDistribuicao(semDono.map(t => t.id), { respeitarAreas: respeitar });
        $('#d-plano', m).innerHTML = membros.map(mb => {
          const minhas = plano.filter(p => p.membro === mb.id);
          return `<div class="plano-membro">${avatar(mb)}<div><strong>${esc(mb.nome)}</strong><small>já tem ${estado.dados.tarefas.filter(t => t.status !== 'feito' && (t.responsaveis || []).includes(mb.id)).length} aberta(s)${(mb.areas || []).length ? ' · ' + mb.areas.map(esc).join(', ') : ''}</small>
            ${minhas.length ? `<ul>${minhas.map(p => { const t = tarefa(p.tarefa); return `<li><span class="mais-ic">+</span>${esc(t.titulo)}${t.area ? ` <span class="etiqueta">${esc(t.area)}</span>` : ''}</li>`; }).join('')}</ul>` : '<ul><li class="mudo">nenhuma nova</li></ul>'}</div></div>`;
        }).join('');
      };
      $('#d-areas', m).onchange = (e) => { respeitar = e.target.checked; mostrar(); };
      mostrar();
    } });
}

export { cargaDe };
