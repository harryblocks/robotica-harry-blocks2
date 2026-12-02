// Processo principal do Electron: janela, dados no disco, fotos, PDF e atualização automática.
'use strict';
const { app, BrowserWindow, ipcMain, dialog, shell, protocol, net, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { pathToFileURL } = require('url');

const EQUIPE = require('./equipe.json');
const TRES_HORAS = 3 * 60 * 60 * 1000;

let janela = null;
let observador = null;
let ultimaEscrita = 0;

// Só uma cópia do programa aberta por vez
if (!app.requestSingleInstanceLock()) { app.quit(); }
app.on('second-instance', () => { if (janela) { if (janela.isMinimized()) janela.restore(); janela.focus(); } });

protocol.registerSchemesAsPrivileged([
  { scheme: 'fotos', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }
]);

// ---------- Configuração (onde ficam os dados) ----------
const arqConfig = () => path.join(app.getPath('userData'), 'config.json');
function lerConfig() {
  try { return JSON.parse(fs.readFileSync(arqConfig(), 'utf8')); } catch { return {}; }
}
function salvarConfig(c) {
  fs.mkdirSync(path.dirname(arqConfig()), { recursive: true });
  fs.writeFileSync(arqConfig(), JSON.stringify(c, null, 2));
}
function pastaDados() {
  const c = lerConfig();
  const p = c.pastaDados && fs.existsSync(c.pastaDados) ? c.pastaDados : path.join(app.getPath('userData'), 'dados');
  fs.mkdirSync(path.join(p, 'fotos'), { recursive: true });
  return p;
}
const arqDados = () => path.join(pastaDados(), 'equipe-dados.json');

// ---------- Leitura, mesclagem e gravação ----------
function dadosVazios() {
  return { versao: 1, membros: [], tarefas: [], diario: [], removidos: {}, ajustes: {} };
}
function lerDados() {
  try {
    const d = JSON.parse(fs.readFileSync(arqDados(), 'utf8'));
    return Object.assign(dadosVazios(), d);
  } catch { return null; }
}

// Junta o que está no disco com o que veio da tela. Assim duas pessoas usando
// a mesma pasta compartilhada (OneDrive, Google Drive) não apagam o trabalho uma da outra.
function mesclar(disco, tela) {
  if (!disco) return tela;
  const removidos = Object.assign({}, disco.removidos, tela.removidos);
  const saida = { versao: 1, removidos };
  for (const lista of ['membros', 'tarefas', 'diario']) {
    const mapa = new Map();
    for (const item of [...(disco[lista] || []), ...(tela[lista] || [])]) {
      const atual = mapa.get(item.id);
      if (!atual || (item.editado || 0) >= (atual.editado || 0)) mapa.set(item.id, item);
    }
    saida[lista] = [...mapa.values()].filter(i => !(removidos[i.id] && removidos[i.id] >= (i.editado || 0)));
  }
  const aDisco = disco.ajustes || {}, aTela = tela.ajustes || {};
  saida.ajustes = (aTela.editado || 0) >= (aDisco.editado || 0) ? aTela : aDisco;
  return saida;
}

function gravar(dados) {
  const arq = arqDados();
  const tmp = arq + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(dados, null, 1));
  fs.renameSync(tmp, arq);
  ultimaEscrita = Date.now();
  copiaDeSeguranca(arq);
}

// Uma cópia por dia, guardando as últimas 15
function copiaDeSeguranca(arq) {
  try {
    const dir = path.join(pastaDados(), 'copias');
    fs.mkdirSync(dir, { recursive: true });
    const hoje = new Date().toISOString().slice(0, 10);
    const destino = path.join(dir, `equipe-dados-${hoje}.json`);
    fs.copyFileSync(arq, destino);
    const todas = fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort();
    while (todas.length > 15) fs.unlinkSync(path.join(dir, todas.shift()));
  } catch { /* sem cópia hoje, tudo bem */ }
}

function observarArquivo() {
  if (observador) { observador.close(); observador = null; }
  try {
    observador = fs.watch(pastaDados(), (ev, nome) => {
      if (nome !== 'equipe-dados.json') return;
      if (Date.now() - ultimaEscrita < 1500) return; // fomos nós mesmos
      clearTimeout(observarArquivo.t);
      observarArquivo.t = setTimeout(() => {
        const d = lerDados();
        if (d && janela) janela.webContents.send('dados-alterados', d);
      }, 600);
    });
  } catch { /* pasta sem suporte a observação */ }
}

// ---------- Janela ----------
function criarJanela() {
  janela = new BrowserWindow({
    width: 1360, height: 860, minWidth: 980, minHeight: 640,
    title: EQUIPE.nome,
    backgroundColor: EQUIPE.corFundo,
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: false }
  });
  janela.removeMenu();
  janela.once('ready-to-show', () => janela.show());
  janela.loadFile(path.join(__dirname, 'src', 'index.html'));
  janela.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  janela.webContents.on('before-input-event', (e, i) => {
    if (i.type === 'keyDown' && i.key === 'F12') janela.webContents.toggleDevTools();
  });
}

app.whenReady().then(() => {
  protocol.handle('fotos', (req) => {
    const nome = decodeURIComponent(new URL(req.url).pathname.replace(/^\/+/, ''));
    const arq = path.join(pastaDados(), 'fotos', path.basename(nome));
    return net.fetch(pathToFileURL(arq).toString());
  });
  app.setAppUserModelId(EQUIPE.appId);
  criarJanela();
  observarArquivo();
  iniciarAtualizacoes();
});
app.on('window-all-closed', () => app.quit());

// ---------- Comunicação com a tela ----------
ipcMain.handle('info', () => ({
  versao: app.getVersion(),
  equipe: EQUIPE,
  pastaDados: pastaDados(),
  ultimaVersaoVista: lerConfig().ultimaVersaoVista || null
}));
ipcMain.handle('marcar-versao-vista', () => { const c = lerConfig(); c.ultimaVersaoVista = app.getVersion(); salvarConfig(c); });

ipcMain.handle('carregar', () => lerDados());
ipcMain.handle('salvar', (_e, tela) => {
  const final = mesclar(lerDados(), tela);
  gravar(final);
  return final;
});

ipcMain.handle('escolher-fotos', async () => {
  const r = await dialog.showOpenDialog(janela, {
    title: 'Escolher fotos', properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Imagens', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp'] }]
  });
  if (r.canceled) return [];
  return r.filePaths.map(guardarFoto);
});
ipcMain.handle('guardar-foto-dados', (_e, { nome, base64 }) => {
  const ext = (path.extname(nome) || '.png').toLowerCase();
  const id = crypto.randomUUID() + ext;
  fs.writeFileSync(path.join(pastaDados(), 'fotos', id), Buffer.from(base64, 'base64'));
  return { arquivo: id, nome };
});
function guardarFoto(origem) {
  const ext = path.extname(origem).toLowerCase();
  const id = crypto.randomUUID() + ext;
  fs.copyFileSync(origem, path.join(pastaDados(), 'fotos', id));
  return { arquivo: id, nome: path.basename(origem) };
}

ipcMain.handle('escolher-pasta-dados', async () => {
  const r = await dialog.showOpenDialog(janela, {
    title: 'Escolha a pasta onde a equipe vai guardar os dados (pode ser no OneDrive ou Google Drive)',
    properties: ['openDirectory', 'createDirectory']
  });
  if (r.canceled) return null;
  const nova = r.filePaths[0];
  const atual = lerDados();
  const c = lerConfig(); c.pastaDados = nova; salvarConfig(c);
  fs.mkdirSync(path.join(nova, 'fotos'), { recursive: true });
  // Leva fotos e dados que ainda não existem lá
  const fotosAntigas = path.join(app.getPath('userData'), 'dados', 'fotos');
  if (fs.existsSync(fotosAntigas)) for (const f of fs.readdirSync(fotosAntigas)) {
    const d = path.join(nova, 'fotos', f); if (!fs.existsSync(d)) fs.copyFileSync(path.join(fotosAntigas, f), d);
  }
  const final = mesclar(lerDados(), atual || dadosVazios());
  gravar(final);
  observarArquivo();
  return { pasta: nova, dados: final };
});
ipcMain.handle('abrir-pasta-dados', () => shell.openPath(pastaDados()));

ipcMain.handle('exportar-pdf', async (_e, { html, nomeSugerido }) => {
  const r = await dialog.showSaveDialog(janela, {
    title: 'Salvar diário de bordo em PDF', defaultPath: nomeSugerido,
    filters: [{ name: 'PDF', extensions: ['pdf'] }]
  });
  if (r.canceled) return null;
  const tmp = path.join(app.getPath('temp'), `diario-${Date.now()}.html`);
  fs.writeFileSync(tmp, html);
  const w = new BrowserWindow({ show: false, webPreferences: { sandbox: true } });
  await w.loadFile(tmp);
  await new Promise(ok => setTimeout(ok, 400)); // espera as fotos
  const pdf = await w.webContents.printToPDF({ pageSize: 'A4', printBackground: true, margins: { marginType: 'none' } });
  w.destroy(); fs.unlink(tmp, () => {});
  fs.writeFileSync(r.filePath, pdf);
  shell.openPath(r.filePath);
  return r.filePath;
});

ipcMain.handle('exportar-backup', async (_e, dados) => {
  const r = await dialog.showSaveDialog(janela, {
    title: 'Exportar cópia dos dados', defaultPath: `${EQUIPE.nome}-${new Date().toISOString().slice(0, 10)}.json`,
    filters: [{ name: 'Dados da equipe', extensions: ['json'] }]
  });
  if (r.canceled) return null;
  fs.writeFileSync(r.filePath, JSON.stringify(dados, null, 1));
  return r.filePath;
});
ipcMain.handle('importar-backup', async () => {
  const r = await dialog.showOpenDialog(janela, { title: 'Importar cópia dos dados', filters: [{ name: 'Dados da equipe', extensions: ['json'] }], properties: ['openFile'] });
  if (r.canceled) return null;
  const d = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8'));
  const final = mesclar(lerDados(), Object.assign(dadosVazios(), d));
  gravar(final);
  return final;
});

ipcMain.handle('abrir-link', (_e, url) => shell.openExternal(url));

// ---------- Atualização automática (GitHub Releases) ----------
let atualizador = null;
function enviarStatus(s) { if (janela) janela.webContents.send('atualizacao', s); }

function iniciarAtualizacoes() {
  if (!app.isPackaged) { enviarStatus({ estado: 'dev' }); return; }
  try { atualizador = require('electron-updater').autoUpdater; } catch { return; }
  atualizador.autoDownload = true;
  atualizador.autoInstallOnAppQuit = true;
  atualizador.on('checking-for-update', () => enviarStatus({ estado: 'procurando' }));
  atualizador.on('update-not-available', () => enviarStatus({ estado: 'em-dia' }));
  atualizador.on('update-available', i => enviarStatus({ estado: 'baixando', versao: i.version }));
  atualizador.on('download-progress', p => enviarStatus({ estado: 'baixando', progresso: Math.round(p.percent) }));
  atualizador.on('update-downloaded', i => {
    enviarStatus({ estado: 'pronta', versao: i.version, notas: typeof i.releaseNotes === 'string' ? i.releaseNotes : '' });
    if (Notification.isSupported()) new Notification({ title: EQUIPE.nome, body: `Versão ${i.version} pronta. Reinicie para usar.` }).show();
  });
  atualizador.on('error', e => enviarStatus({ estado: 'erro', mensagem: String(e && e.message || e).slice(0, 200) }));
  const procurar = () => atualizador.checkForUpdates().catch(() => {});
  setTimeout(procurar, 4000);
  setInterval(procurar, TRES_HORAS);
}
ipcMain.handle('procurar-atualizacao', () => { if (atualizador) return atualizador.checkForUpdates().then(() => true).catch(() => false); return false; });
ipcMain.handle('instalar-atualizacao', () => { if (atualizador) atualizador.quitAndInstall(false, true); });
