import { estado, ajustes, membrosAtivos, membro, entrada, salvarEntrada, removerEntrada, tarefa, api, noApp } from '../store.js';
import { ic, esc, avatar, dataLonga, dataCurta, mesAno, hojeISO, textoRico, modal, confirmar, aviso, vazio, $, $$ } from '../ui.js';

const HUMORES = [
  { id: 1, e: '😫', t: 'Difícil' }, { id: 2, e: '😕', t: 'Complicado' }, { id: 3, e: '🙂', t: 'Normal' },
  { id: 4, e: '😄', t: 'Produtivo' }, { id: 5, e: '🚀', t: 'Incrível' }
];
const filtro = { busca: '', area: '' };
let selecionada = null;

export const urlFoto = (f) => f.dataUrl || `fotos://local/${encodeURIComponent(f.arquivo)}`;

export function render(el, opcoes) {
  const a = ajustes();
  opcoes.acoes.innerHTML = `
    <button class="btn secundario" id="pdf">${ic('pdf')}Exportar PDF</button>
    <button class="btn primario" id="nova">${ic('mais')}Novo registro</button>`;
  $('#nova', opcoes.acoes).onclick = () => editar(null, () => render(el, { ...opcoes, nova: false, abrir: null }));
  $('#pdf', opcoes.acoes).onclick = exportarPdf;

  const d = estado.dados.diario;
  if (!d.length) {
    el.innerHTML = vazio('diario', 'O diário de bordo está em branco',
      'Registre cada encontro: o que a equipe fez, os problemas que apareceram, como foram resolvidos e os próximos passos. Fotos ajudam muito na hora de apresentar para os juízes.',
      `<button class="btn primario" id="nova-vazio">${ic('mais')}Escrever o primeiro registro</button>`);
    $('#nova-vazio', el).onclick = () => editar(null, () => render(el, { ...opcoes, nova: false }));
    if (opcoes.nova) editar(null, () => render(el, { ...opcoes, nova: false }));
    return;
  }
  if (opcoes.abrir) selecionada = opcoes.abrir;

  el.innerHTML = `
    <div class="diario">
      <aside class="diario-lista">
        <label class="campo-busca">${ic('busca')}<input id="d-busca" placeholder="Buscar no diário..." value="${esc(filtro.busca)}"></label>
        <select id="d-area"><option value="">Todas as áreas</option>${a.areas.map(x => `<option ${filtro.area === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
        <div class="linha-tempo" id="linha-tempo"></div>
      </aside>
      <article class="diario-leitura" id="leitura"></article>
    </div>`;

  const lista = () => {
    const b = filtro.busca.trim().toLowerCase();
    return [...estado.dados.diario]
      .filter(e => (!filtro.area || (e.areas || []).includes(filtro.area)) &&
        (!b || [e.titulo, e.objetivo, e.feito, e.problemas, e.proximos].join(' ').toLowerCase().includes(b)))
      .sort((x, y) => (y.data || '').localeCompare(x.data || '') || (y.criado || 0) - (x.criado || 0));
  };
  const desenharLista = () => {
    const l = lista();
    if (!l.find(e => e.id === selecionada)) selecionada = l[0]?.id || null;
    let mes = '', html = '';
    for (const e of l) {
      const m = mesAno(e.data);
      if (m !== mes) { mes = m; html += `<h4 class="mes">${m}</h4>`; }
      const h = HUMORES.find(x => x.id === e.humor);
      html += `<button class="item-diario ${e.id === selecionada ? 'ativo' : ''}" data-id="${e.id}">
        <span class="id-dia"><b>${dataCurta(e.data).split(' ')[0]}</b>${dataCurta(e.data).split(' ')[1]}</span>
        <span class="id-texto"><strong>${esc(e.titulo || 'Encontro')}</strong><small>${(e.fotos || []).length ? ic('imagem') + (e.fotos.length) + ' · ' : ''}${e.horas ? e.horas + 'h · ' : ''}${(e.presentes || []).length} presentes</small></span>
        ${h ? `<span class="id-humor">${h.e}</span>` : ''}
      </button>`;
    }
    $('#linha-tempo', el).innerHTML = html || '<p class="mudo pad">Nada encontrado.</p>';
    $$('.item-diario', el).forEach(b => b.onclick = () => { selecionada = b.dataset.id; desenharLista(); });
    desenharLeitura();
  };
  const desenharLeitura = () => {
    const e = entrada(selecionada), alvo = $('#leitura', el);
    if (!e) { alvo.innerHTML = ''; return; }
    const h = HUMORES.find(x => x.id === e.humor);
    const sec = (titulo, icone, txt, cls = '') => txt ? `<section class="secao-diario ${cls}"><h3>${ic(icone)}${titulo}</h3>${textoRico(txt)}</section>` : '';
    alvo.innerHTML = `
      <header class="leitura-topo">
        <div>
          <p class="sobretitulo">${dataLonga(e.data)}</p>
          <h2>${esc(e.titulo || 'Encontro')}</h2>
          <div class="meta">
            ${e.horas ? `<span>${ic('relogio')}${e.horas}h</span>` : ''}
            ${h ? `<span>${h.e} ${h.t}</span>` : ''}
            ${(e.areas || []).map(x => `<span class="etiqueta">${esc(x)}</span>`).join('')}
          </div>
        </div>
        <div class="leitura-acoes">
          <button class="btn-icone" id="ed" title="Editar">${ic('editar')}</button>
          <button class="btn-icone perigo-texto" id="del" title="Excluir">${ic('lixo')}</button>
        </div>
      </header>
      ${(e.presentes || []).length ? `<div class="presentes"><span class="rotulo">Presentes</span>${e.presentes.map(id => membro(id)).filter(Boolean).map(m => `<span class="chip-membro estatico">${avatar(m, 'p')}${esc(m.nome)}</span>`).join('')}</div>` : ''}
      ${sec('Objetivo do dia', 'bandeira', e.objetivo)}
      ${sec('O que fizemos', 'check', e.feito)}
      ${sec('Problemas e soluções', 'alerta', e.problemas, 'problemas')}
      ${sec('Próximos passos', 'seta', e.proximos)}
      ${(e.tarefas || []).length ? `<section class="secao-diario"><h3>${ic('link')}Tarefas relacionadas</h3><div class="tarefas-ligadas">${e.tarefas.map(tarefa).filter(Boolean).map(t => `<button class="chip-tarefa" data-t="${t.id}">${ic(t.status === 'feito' ? 'check' : 'tarefas')}${esc(t.titulo)}</button>`).join('')}</div></section>` : ''}
      ${(e.fotos || []).length ? `<section class="secao-diario"><h3>${ic('imagem')}Fotos</h3><div class="galeria">${e.fotos.map((f, i) => `<figure data-i="${i}"><img src="${esc(urlFoto(f))}" loading="lazy" alt="">${f.legenda ? `<figcaption>${esc(f.legenda)}</figcaption>` : ''}</figure>`).join('')}</div></section>` : ''}
    `;
    $('#ed', alvo).onclick = () => editar(e, desenharLista);
    $('#del', alvo).onclick = async () => { if (await confirmar(`Excluir o registro de ${dataCurta(e.data)}?`)) { removerEntrada(e.id); aviso('Registro excluído'); render(el, { ...opcoes, abrir: null, nova: false }); } };
    $$('[data-t]', alvo).forEach(b => b.onclick = () => opcoes.ir('tarefas', { abrir: b.dataset.t }));
    $$('.galeria figure', alvo).forEach(f => f.onclick = () => verFoto(e.fotos, +f.dataset.i));
  };
  $('#d-busca', el).oninput = (ev) => { filtro.busca = ev.target.value; desenharLista(); };
  $('#d-area', el).onchange = (ev) => { filtro.area = ev.target.value; desenharLista(); };
  desenharLista();
  if (opcoes.nova) editar(null, () => render(el, { ...opcoes, nova: false }));
}

function verFoto(fotos, i) {
  const f = document.createElement('div');
  f.className = 'visor-foto';
  const mostrar = () => { f.innerHTML = `<img src="${esc(urlFoto(fotos[i]))}"><p>${esc(fotos[i].legenda || '')}</p><button class="btn-icone" data-x>${ic('fechar')}</button>`; f.querySelector('[data-x]').onclick = fechar; };
  const tecla = (e) => { if (e.key === 'Escape') fechar(); if (e.key === 'ArrowRight') { i = (i + 1) % fotos.length; mostrar(); } if (e.key === 'ArrowLeft') { i = (i - 1 + fotos.length) % fotos.length; mostrar(); } };
  const fechar = () => { document.removeEventListener('keydown', tecla); f.remove(); };
  f.onclick = (e) => { if (e.target === f) fechar(); };
  document.addEventListener('keydown', tecla);
  mostrar(); document.body.appendChild(f);
}

async function lerArquivos(files) {
  const saida = [];
  for (const file of files) {
    if (!file.type.startsWith('image/')) continue;
    const dataUrl = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(file); });
    if (noApp) saida.push(await api.guardarFotoDados(file.name, dataUrl.split(',')[1]));
    else saida.push({ nome: file.name, dataUrl: await reduzir(dataUrl) });
  }
  return saida;
}
// No modo navegador as fotos ficam no armazenamento local, então diminuímos
function reduzir(dataUrl) {
  return new Promise(ok => { const img = new Image(); img.onload = () => {
    const k = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.8));
  }; img.src = dataUrl; });
}

function editar(e, depois) {
  const nova = !e;
  const x = e ? JSON.parse(JSON.stringify(e)) : { data: hojeISO(), titulo: '', areas: [], presentes: [], horas: '', humor: 0, objetivo: '', feito: '', problemas: '', proximos: '', fotos: [], tarefas: [] };
  const membros = membrosAtivos(), a = ajustes();
  const abertas = estado.dados.tarefas.filter(t => t.status !== 'feito' || (x.tarefas || []).includes(t.id) || (t.concluida && t.concluida >= x.data));
  const corpo = `
    <div class="form">
      <label class="campo"><span>Data</span><input type="date" id="e-data" value="${esc(x.data)}"></label>
      <label class="campo"><span>Horas de trabalho</span><input type="number" min="0" step="0.5" id="e-horas" value="${esc(x.horas)}" placeholder="Ex.: 2"></label>
      <label class="campo largo"><span>Título do encontro</span><input id="e-titulo" value="${esc(x.titulo)}" placeholder="Ex.: Testes da garra no tapete"></label>
      <div class="campo largo"><span>Áreas trabalhadas</span><div class="chips" id="e-areas">${a.areas.map(ar => `<button type="button" class="chip ${x.areas.includes(ar) ? 'ativo' : ''}" data-v="${esc(ar)}">${esc(ar)}</button>`).join('')}</div></div>
      <div class="campo largo"><span>Presentes</span><div class="escolha-membros" id="e-pres">${membros.map(m => `<button type="button" class="chip-membro ${x.presentes.includes(m.id) ? 'ativo' : ''}" data-id="${m.id}">${avatar(m, 'p')}${esc(m.nome.split(' ')[0])}</button>`).join('') || '<span class="mudo">Cadastre integrantes na aba Equipe.</span>'}
        ${membros.length ? `<button type="button" class="link" id="e-todos">todos</button>` : ''}</div></div>
      <label class="campo largo"><span>Objetivo do dia</span><textarea id="e-obj" rows="2" placeholder="O que a equipe queria alcançar hoje?">${esc(x.objetivo)}</textarea></label>
      <label class="campo largo"><span>O que fizemos</span><textarea id="e-feito" rows="4" placeholder="Use - no começo da linha para fazer uma lista">${esc(x.feito)}</textarea></label>
      <label class="campo largo"><span>Problemas e soluções</span><textarea id="e-prob" rows="3" placeholder="O que deu errado, o que testamos e o que aprendemos">${esc(x.problemas)}</textarea></label>
      <label class="campo largo"><span>Próximos passos</span><textarea id="e-prox" rows="2">${esc(x.proximos)}</textarea></label>
      <div class="campo largo"><span>Como foi o dia?</span><div class="humores" id="e-humor">${HUMORES.map(h => `<button type="button" data-v="${h.id}" class="${x.humor === h.id ? 'ativo' : ''}" title="${h.t}">${h.e}<small>${h.t}</small></button>`).join('')}</div></div>
      ${abertas.length ? `<div class="campo largo"><span>Tarefas relacionadas</span><div class="chips" id="e-tar">${abertas.map(t => `<button type="button" class="chip ${x.tarefas.includes(t.id) ? 'ativo' : ''}" data-v="${t.id}">${esc(t.titulo)}</button>`).join('')}</div></div>` : ''}
      <div class="campo largo"><span>Fotos</span>
        <div class="area-fotos" id="e-fotos-area">
          <div class="miniaturas" id="e-fotos"></div>
          <button type="button" class="soltar" id="e-add-foto">${ic('imagem')}<span>Adicionar fotos<small>ou arraste as imagens para cá</small></span></button>
          <input type="file" id="e-arquivo" accept="image/*" multiple hidden>
        </div>
      </div>
    </div>`;
  const acoes = [{ texto: 'Cancelar', classe: 'secundario' }, { texto: nova ? 'Salvar registro' : 'Salvar', classe: 'primario', aoClicar: (m) => {
    x.data = $('#e-data', m).value || hojeISO();
    x.titulo = $('#e-titulo', m).value.trim();
    x.horas = parseFloat($('#e-horas', m).value) || '';
    x.objetivo = $('#e-obj', m).value.trim(); x.feito = $('#e-feito', m).value.trim();
    x.problemas = $('#e-prob', m).value.trim(); x.proximos = $('#e-prox', m).value.trim();
    $$('#e-fotos input', m).forEach(inp => { x.fotos[+inp.dataset.i].legenda = inp.value.trim(); });
    if (!x.titulo && !x.feito) { $('#e-titulo', m).classList.add('erro'); $('#e-titulo', m).focus(); aviso('Dê um título ou conte o que foi feito', 'erro'); return false; }
    const salvo = salvarEntrada(x); selecionada = salvo.id; aviso('Registro salvo no diário'); depois();
  } }];

  modal({ titulo: nova ? 'Novo registro no diário de bordo' : 'Editar registro', corpo, acoes, largura: 'grande', aoAbrir: (m) => {
    const alternar = (sel, campo, attr = 'v') => $$(`${sel} button[data-${attr}]`, m).forEach(b => b.onclick = () => {
      b.classList.toggle('ativo');
      x[campo] = $$(`${sel} button.ativo[data-${attr}]`, m).map(c => c.dataset[attr]);
    });
    alternar('#e-areas', 'areas'); alternar('#e-pres', 'presentes', 'id'); alternar('#e-tar', 'tarefas');
    const todos = $('#e-todos', m); if (todos) todos.onclick = () => { $$('#e-pres .chip-membro', m).forEach(c => c.classList.add('ativo')); x.presentes = membros.map(mm => mm.id); };
    $$('#e-humor button', m).forEach(b => b.onclick = () => { $$('#e-humor button', m).forEach(o => o.classList.remove('ativo')); b.classList.add('ativo'); x.humor = +b.dataset.v; });

    const desenharFotos = () => {
      $$('#e-fotos input', m).forEach(inp => { x.fotos[+inp.dataset.i].legenda = inp.value; });
      $('#e-fotos', m).innerHTML = x.fotos.map((f, i) => `<div class="mini-foto"><img src="${esc(urlFoto(f))}"><input data-i="${i}" placeholder="Legenda" value="${esc(f.legenda || '')}"><button type="button" class="btn-icone mini" data-del="${i}">${ic('fechar')}</button></div>`).join('');
      $$('#e-fotos [data-del]', m).forEach(b => b.onclick = () => { x.fotos.splice(+b.dataset.del, 1); desenharFotos(); });
    };
    const adicionar = (novas) => { x.fotos.push(...novas); desenharFotos(); };
    $('#e-add-foto', m).onclick = async () => {
      if (noApp) adicionar(await api.escolherFotos()); else $('#e-arquivo', m).click();
    };
    $('#e-arquivo', m).onchange = async (ev) => adicionar(await lerArquivos([...ev.target.files]));
    const zona = $('#e-fotos-area', m);
    zona.ondragover = (ev) => { ev.preventDefault(); zona.classList.add('sobre'); };
    zona.ondragleave = () => zona.classList.remove('sobre');
    zona.ondrop = async (ev) => { ev.preventDefault(); zona.classList.remove('sobre'); adicionar(await lerArquivos([...ev.dataTransfer.files])); };
    m.addEventListener('paste', async (ev) => { const fs = [...(ev.clipboardData?.files || [])]; if (fs.length) adicionar(await lerArquivos(fs)); });
    desenharFotos();
  } });
}

// ---------- PDF ----------
function exportarPdf() {
  const ds = [...estado.dados.diario].sort((a, b) => (a.data || '').localeCompare(b.data || ''));
  if (!ds.length) { aviso('Não há registros para exportar', 'erro'); return; }
  const corpo = `
    <p class="mudo">Gera um PDF pronto para imprimir ou mostrar aos juízes, com capa e um registro por bloco.</p>
    <div class="form">
      <label class="campo"><span>De</span><input type="date" id="p-de" value="${ds[0].data}"></label>
      <label class="campo"><span>Até</span><input type="date" id="p-ate" value="${ds[ds.length - 1].data}"></label>
      <label class="interruptor largo"><input type="checkbox" id="p-fotos" checked><span class="trilho"></span>Incluir fotos</label>
    </div>`;
  modal({ titulo: `${ic('pdf')} Exportar diário de bordo`, corpo, largura: 'pequeno',
    acoes: [{ texto: 'Cancelar', classe: 'secundario' }, { texto: 'Gerar PDF', classe: 'primario', icone: 'baixar', aoClicar: async (m) => {
      const de = $('#p-de', m).value, ate = $('#p-ate', m).value, fotos = $('#p-fotos', m).checked;
      const sel = ds.filter(e => (!de || e.data >= de) && (!ate || e.data <= ate));
      if (!sel.length) { aviso('Nenhum registro nesse período', 'erro'); return false; }
      const html = htmlPdf(sel, fotos, de, ate);
      const nome = `Diário de bordo - ${estado.info.equipe.nome}.pdf`;
      if (noApp) { const r = await api.exportarPdf(html, nome); if (r) aviso('PDF salvo'); }
      else { const w = window.open('', '_blank'); w.document.write(html); w.document.close(); setTimeout(() => w.print(), 500); }
    } }] });
}

function htmlPdf(lista, comFotos, de, ate) {
  const eq = estado.info.equipe, a = ajustes();
  const horas = lista.reduce((s, e) => s + (+e.horas || 0), 0);
  const absoluta = (f) => f.dataUrl || `fotos://local/${encodeURIComponent(f.arquivo)}`;
  const sec = (t, txt) => txt ? `<div class="sec"><h4>${t}</h4>${textoRico(txt)}</div>` : '';
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Diário de bordo</title><style>
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: 'Segoe UI', system-ui, sans-serif; color: #1a1d29; font-size: 10.5pt; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .capa { height: 297mm; padding: 28mm 22mm; display: flex; flex-direction: column; justify-content: space-between; background: ${eq.pdf.capaFundo}; color: ${eq.pdf.capaTexto}; page-break-after: always; }
    .capa .tag { letter-spacing: .25em; text-transform: uppercase; font-size: 10pt; opacity: .8; font-weight: 600; }
    .capa h1 { font-size: 46pt; line-height: 1.02; margin: 8mm 0 4mm; font-weight: 800; }
    .capa h2 { font-size: 20pt; font-weight: 400; margin: 0; opacity: .9; }
    .capa .faixa { height: 6mm; width: 60mm; background: ${eq.pdf.acento}; border-radius: 3mm; margin-top: 10mm; }
    .capa .dados { display: flex; gap: 14mm; font-size: 11pt; }
    .capa .dados b { display: block; font-size: 26pt; line-height: 1.1; }
    .pag { padding: 16mm 18mm; }
    .reg { page-break-inside: avoid; border-left: 4px solid ${eq.pdf.acento}; padding: 2mm 0 2mm 7mm; margin-bottom: 9mm; }
    .reg .data { color: #6b7080; font-size: 9pt; text-transform: uppercase; letter-spacing: .08em; font-weight: 600; }
    .reg h3 { margin: 1mm 0 2mm; font-size: 15pt; }
    .meta { font-size: 9pt; color: #555b6e; margin-bottom: 3mm; }
    .meta span { margin-right: 4mm; }
    .sec h4 { margin: 3mm 0 1mm; font-size: 9pt; text-transform: uppercase; letter-spacing: .06em; color: ${eq.pdf.titulos}; }
    .sec p { margin: 0 0 1.5mm; } .sec ul { margin: 0 0 1.5mm; padding-left: 5mm; }
    .fotos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm; margin-top: 3mm; }
    .fotos figure { margin: 0; } .fotos img { width: 100%; height: 40mm; object-fit: cover; border-radius: 2mm; }
    .fotos figcaption { font-size: 8pt; color: #666; }
    .rodape { text-align: center; font-size: 8pt; color: #999; margin-top: 8mm; }
  </style></head><body>
    <section class="capa">
      <div><div class="tag">Diário de bordo${a.temporada ? ' · ' + esc(a.temporada) : ''}</div>
        <h1>${esc(eq.nome)}</h1><h2>${esc(a.competicaoNome || eq.slogan)}</h2><div class="faixa"></div></div>
      <div class="dados"><div><b>${lista.length}</b>registros</div><div><b>${horas.toLocaleString('pt-BR')}</b>horas de trabalho</div>
        <div><b>${membrosAtivos().length}</b>integrantes</div></div>
      <div>${dataCurta(de)} a ${dataCurta(ate)} de ${ate.slice(0, 4)}<br>${membrosAtivos().map(m => esc(m.nome)).join(' · ')}</div>
    </section>
    <section class="pag">
      ${lista.map(e => `<article class="reg">
        <div class="data">${dataLonga(e.data)}</div><h3>${esc(e.titulo || 'Encontro')}</h3>
        <div class="meta">${e.horas ? `<span>⏱ ${e.horas}h</span>` : ''}${(e.areas || []).length ? `<span>▣ ${e.areas.map(esc).join(', ')}</span>` : ''}${(e.presentes || []).length ? `<span>👥 ${e.presentes.map(membro).filter(Boolean).map(m => esc(m.nome)).join(', ')}</span>` : ''}</div>
        ${sec('Objetivo do dia', e.objetivo)}${sec('O que fizemos', e.feito)}${sec('Problemas e soluções', e.problemas)}${sec('Próximos passos', e.proximos)}
        ${comFotos && (e.fotos || []).length ? `<div class="fotos">${e.fotos.map(f => `<figure><img src="${esc(absoluta(f))}">${f.legenda ? `<figcaption>${esc(f.legenda)}</figcaption>` : ''}</figure>`).join('')}</div>` : ''}
      </article>`).join('')}
      <div class="rodape">Gerado pelo app ${esc(eq.nome)} em ${dataCurta(hojeISO())} de ${hojeISO().slice(0, 4)}</div>
    </section>
  </body></html>`;
}
