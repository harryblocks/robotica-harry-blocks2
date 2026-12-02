import { estado, ajustes, membrosAtivos, membro, cargaDe, STATUS } from '../store.js';
import { ic, esc, avatar, diasAte, dataLonga, dataCurta, prazoTexto, hojeISO, vazio } from '../ui.js';

export function render(el, { ir }) {
  const d = estado.dados, a = ajustes(), eq = estado.info.equipe;
  const membros = membrosAtivos();
  const abertas = d.tarefas.filter(t => t.status !== 'feito');
  const feitas = d.tarefas.filter(t => t.status === 'feito');
  const atrasadas = abertas.filter(t => t.prazo && diasAte(t.prazo) < 0);
  const total = d.tarefas.length;
  const pct = total ? Math.round(feitas.length / total * 100) : 0;
  const horas = d.diario.reduce((s, e) => s + (+e.horas || 0), 0);
  const dias = a.competicaoData ? diasAte(a.competicaoData) : null;

  const proximas = abertas.filter(t => t.prazo).sort((x, y) => x.prazo.localeCompare(y.prazo)).slice(0, 6);
  const recentes = [...d.diario].sort((x, y) => (y.data || '').localeCompare(x.data || '')).slice(0, 4);
  const maxCarga = Math.max(1, ...membros.map(m => cargaDe(m.id)));

  const saudacao = (() => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; })();

  el.innerHTML = `
    <div class="painel">
      <section class="destaque-painel">
        <div>
          <p class="sobretitulo">${saudacao}, equipe</p>
          <h2 class="titulo-grande">${esc(eq.nome)}</h2>
          <p class="sub">${dataLonga(hojeISO())}${a.temporada ? ` · Temporada ${esc(a.temporada)}` : ''}</p>
        </div>
        <div class="contagem ${dias != null && dias <= 14 ? 'perto' : ''}">
          ${dias == null
            ? `<button class="btn secundario" data-ir="ajustes">${ic('trofeu')}Definir data da competição</button>`
            : `<span class="contagem-num">${dias < 0 ? '✓' : dias}</span>
               <span class="contagem-rot">${dias < 0 ? 'competição realizada' : dias === 0 ? 'é hoje!' : dias === 1 ? 'dia para' : 'dias para'}<br><strong>${esc(a.competicaoNome || 'a competição')}</strong></span>`}
        </div>
      </section>

      ${!membros.length ? `<section class="cartao boas-vindas">
          ${vazio('equipe', 'Comece cadastrando a equipe', 'Adicione os integrantes para distribuir tarefas e registrar quem participou de cada encontro no diário de bordo.',
            `<button class="btn primario" data-ir="equipe">${ic('mais')}Cadastrar integrantes</button>`)}
        </section>` : ''}

      <section class="numeros">
        <div class="numero cartao"><span class="numero-ic">${ic('tarefas')}</span><strong>${abertas.length}</strong><span>tarefas abertas</span></div>
        <div class="numero cartao ${atrasadas.length ? 'alerta' : ''}"><span class="numero-ic">${ic('alerta')}</span><strong>${atrasadas.length}</strong><span>atrasadas</span></div>
        <div class="numero cartao"><span class="numero-ic">${ic('diario')}</span><strong>${d.diario.length}</strong><span>registros no diário</span></div>
        <div class="numero cartao"><span class="numero-ic">${ic('relogio')}</span><strong>${horas.toLocaleString('pt-BR')}</strong><span>horas de trabalho</span></div>
      </section>

      <section class="grade-painel">
        <div class="cartao progresso-geral">
          <header class="cartao-topo"><h3>Progresso</h3><button class="link" data-ir="tarefas">Ver quadro ${ic('seta')}</button></header>
          <div class="anel" style="--p:${pct}"><span><strong>${pct}%</strong>concluído</span></div>
          <ul class="barras-status">
            ${STATUS.map(s => { const n = d.tarefas.filter(t => t.status === s.id).length; return `<li class="st-${s.id}"><span>${s.nome}</span><b>${n}</b></li>`; }).join('')}
          </ul>
        </div>

        <div class="cartao">
          <header class="cartao-topo"><h3>Próximos prazos</h3><button class="link" data-ir="tarefas">Todas ${ic('seta')}</button></header>
          ${proximas.length ? `<ul class="lista-prazos">${proximas.map(t => `
            <li data-tarefa="${t.id}" class="${diasAte(t.prazo) < 0 ? 'atrasada' : diasAte(t.prazo) <= 2 ? 'logo' : ''}">
              <span class="data-bloco"><b>${dataCurta(t.prazo).split(' ')[0]}</b>${dataCurta(t.prazo).split(' ')[1]}</span>
              <span class="lp-texto"><strong>${esc(t.titulo)}</strong><small>${prazoTexto(t.prazo)}${t.area ? ' · ' + esc(t.area) : ''}</small></span>
              <span class="avatares">${(t.responsaveis || []).map(id => avatar(membro(id), 'p')).join('')}</span>
            </li>`).join('')}</ul>` : `<p class="mudo">Nenhuma tarefa com prazo em aberto.</p>`}
        </div>

        <div class="cartao">
          <header class="cartao-topo"><h3>Quem está com o quê</h3><button class="link" data-ir="equipe">Equipe ${ic('seta')}</button></header>
          ${membros.length ? `<ul class="carga">${membros.map(m => {
            const c = cargaDe(m.id), n = abertas.filter(t => (t.responsaveis || []).includes(m.id)).length;
            return `<li>${avatar(m, 'p')}<span class="carga-nome">${esc(m.nome)}</span>
              <span class="carga-barra"><i style="width:${c / maxCarga * 100}%;--c:${esc(m.cor)}"></i></span><b>${n}</b></li>`;
          }).join('')}</ul>` : `<p class="mudo">Cadastre os integrantes para ver a carga de cada um.</p>`}
        </div>

        <div class="cartao">
          <header class="cartao-topo"><h3>Último no diário de bordo</h3><button class="link" data-ir="diario">Diário ${ic('seta')}</button></header>
          ${recentes.length ? `<ul class="lista-diario">${recentes.map(e => `
            <li data-entrada="${e.id}"><span class="ld-data">${dataCurta(e.data)}</span>
              <span class="lp-texto"><strong>${esc(e.titulo || 'Encontro')}</strong><small>${esc((e.feito || '').split('\n')[0].slice(0, 90))}</small></span></li>`).join('')}</ul>`
            : `<p class="mudo">Nenhum registro ainda.</p><button class="btn secundario" data-nova-entrada>${ic('mais')}Escrever o primeiro</button>`}
        </div>
      </section>
    </div>`;

  el.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => ir(b.dataset.ir));
  el.querySelectorAll('[data-tarefa]').forEach(li => li.onclick = () => ir('tarefas', { abrir: li.dataset.tarefa }));
  el.querySelectorAll('[data-entrada]').forEach(li => li.onclick = () => ir('diario', { abrir: li.dataset.entrada }));
  el.querySelectorAll('[data-nova-entrada]').forEach(b => b.onclick = () => ir('diario', { nova: true }));
}
