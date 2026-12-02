import { estado, ajustes, membrosAtivos, salvarMembro, removerMembro, cargaDe } from '../store.js';
import { ic, esc, avatar, CORES, modal, confirmar, aviso, vazio, diasAte, $, $$ } from '../ui.js';

export function render(el, opcoes) {
  opcoes.acoes.innerHTML = `<button class="btn primario" id="novo">${ic('mais')}Novo integrante</button>`;
  $('#novo', opcoes.acoes).onclick = () => editar(null, () => render(el, opcoes));
  const todos = [...estado.dados.membros].sort((a, b) => (!!a.inativo - !!b.inativo) || a.nome.localeCompare(b.nome));
  if (!todos.length) {
    el.innerHTML = vazio('equipe', 'Quem faz parte da equipe?', 'Cadastre os integrantes com a função de cada um e as áreas de que mais gostam. Isso ajuda na distribuição automática das tarefas.',
      `<button class="btn primario" id="novo-vazio">${ic('mais')}Adicionar integrante</button>`);
    $('#novo-vazio', el).onclick = () => editar(null, () => render(el, opcoes));
    return;
  }
  const ts = estado.dados.tarefas, dia = estado.dados.diario;
  el.innerHTML = `<div class="grade-membros">${todos.map(m => {
    const abertas = ts.filter(t => t.status !== 'feito' && (t.responsaveis || []).includes(m.id));
    const feitas = ts.filter(t => t.status === 'feito' && (t.responsaveis || []).includes(m.id)).length;
    const pres = dia.filter(e => (e.presentes || []).includes(m.id)).length;
    const atras = abertas.filter(t => t.prazo && diasAte(t.prazo) < 0).length;
    return `<article class="cartao membro ${m.inativo ? 'inativo' : ''}" data-id="${m.id}" style="--c:${esc(m.cor)}">
      <div class="membro-topo">${avatar(m, 'g')}<div><h3>${esc(m.nome)}</h3><p>${esc(m.funcao || 'Integrante')}${m.inativo ? ' · inativo' : ''}</p></div></div>
      ${(m.areas || []).length ? `<div class="chips pequenos">${m.areas.map(a => `<span class="etiqueta">${esc(a)}</span>`).join('')}</div>` : ''}
      <div class="membro-numeros">
        <div><strong>${abertas.length}</strong><span>abertas</span></div>
        <div><strong>${feitas}</strong><span>concluídas</span></div>
        <div><strong>${pres}</strong><span>presenças</span></div>
      </div>
      ${atras ? `<p class="texto-alerta">${ic('alerta')}${atras} tarefa(s) atrasada(s)</p>` : ''}
      ${abertas.length ? `<ul class="membro-tarefas">${abertas.slice(0, 4).map(t => `<li data-t="${t.id}">${esc(t.titulo)}</li>`).join('')}${abertas.length > 4 ? `<li class="mudo">+${abertas.length - 4}</li>` : ''}</ul>` : ''}
    </article>`;
  }).join('')}</div>`;
  $$('.membro', el).forEach(c => c.onclick = (e) => {
    const t = e.target.closest('[data-t]');
    if (t) { opcoes.ir('tarefas', { abrir: t.dataset.t }); return; }
    editar(estado.dados.membros.find(m => m.id === c.dataset.id), () => render(el, opcoes));
  });
}

function editar(m, depois) {
  const novo = !m;
  const x = m ? { ...m, areas: [...(m.areas || [])] } : { nome: '', funcao: '', areas: [], cor: CORES[estado.dados.membros.length % CORES.length] };
  const corpo = `<div class="form">
    <label class="campo largo"><span>Nome</span><input id="m-nome" value="${esc(x.nome)}" placeholder="Nome completo"></label>
    <label class="campo largo"><span>Função na equipe</span><input id="m-funcao" value="${esc(x.funcao)}" placeholder="Ex.: Programador(a), Construtor(a), Pesquisa, Capitã(o), Técnico(a)" list="funcoes">
      <datalist id="funcoes"><option>Capitã(o)</option><option>Programador(a)</option><option>Construtor(a)</option><option>Pesquisa / Projeto de Inovação</option><option>Piloto</option><option>Técnico(a)</option><option>Mentor(a)</option></datalist></label>
    <div class="campo largo"><span>Áreas de interesse (usadas na distribuição)</span><div class="chips" id="m-areas">${ajustes().areas.map(a => `<button type="button" class="chip ${x.areas.includes(a) ? 'ativo' : ''}" data-v="${esc(a)}">${esc(a)}</button>`).join('')}</div></div>
    <div class="campo largo"><span>Cor</span><div class="cores" id="m-cor">${CORES.map(c => `<button type="button" style="--c:${c}" data-c="${c}" class="${x.cor === c ? 'ativo' : ''}"></button>`).join('')}</div></div>
    ${!novo ? `<label class="interruptor largo"><input type="checkbox" id="m-inativo" ${x.inativo ? 'checked' : ''}><span class="trilho"></span>Inativo (saiu da equipe, mas fica no histórico)</label>` : ''}
  </div>`;
  const acoes = [];
  if (!novo) acoes.push({ texto: 'Remover', classe: 'perigo-texto esquerda', icone: 'lixo', aoClicar: async () => {
    if (await confirmar(`Remover ${esc(x.nome)} da equipe? As tarefas dele(a) ficarão sem responsável. Se quiser manter o histórico, marque como inativo.`)) { removerMembro(x.id); aviso('Integrante removido'); depois(); return true; }
    return false; } });
  acoes.push({ texto: 'Cancelar', classe: 'secundario' });
  acoes.push({ texto: novo ? 'Adicionar' : 'Salvar', classe: 'primario', aoClicar: (md) => {
    x.nome = $('#m-nome', md).value.trim();
    if (!x.nome) { $('#m-nome', md).classList.add('erro'); return false; }
    x.funcao = $('#m-funcao', md).value.trim();
    const inat = $('#m-inativo', md); if (inat) x.inativo = inat.checked;
    salvarMembro(x); aviso(novo ? `${x.nome} entrou na equipe` : 'Integrante salvo'); depois();
  } });
  modal({ titulo: novo ? 'Novo integrante' : 'Editar integrante', corpo, acoes, largura: 'pequeno', aoAbrir: (md) => {
    $$('#m-areas .chip', md).forEach(b => b.onclick = () => { b.classList.toggle('ativo'); x.areas = $$('#m-areas .chip.ativo', md).map(c => c.dataset.v); });
    $$('#m-cor button', md).forEach(b => b.onclick = () => { $$('#m-cor button', md).forEach(o => o.classList.remove('ativo')); b.classList.add('ativo'); x.cor = b.dataset.c; });
  } });
}

export { cargaDe, membrosAtivos };
