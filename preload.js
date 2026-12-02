'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  info: () => ipcRenderer.invoke('info'),
  marcarVersaoVista: () => ipcRenderer.invoke('marcar-versao-vista'),
  carregar: () => ipcRenderer.invoke('carregar'),
  salvar: (d) => ipcRenderer.invoke('salvar', d),
  escolherFotos: () => ipcRenderer.invoke('escolher-fotos'),
  guardarFotoDados: (nome, base64) => ipcRenderer.invoke('guardar-foto-dados', { nome, base64 }),
  escolherPastaDados: () => ipcRenderer.invoke('escolher-pasta-dados'),
  abrirPastaDados: () => ipcRenderer.invoke('abrir-pasta-dados'),
  exportarPdf: (html, nomeSugerido) => ipcRenderer.invoke('exportar-pdf', { html, nomeSugerido }),
  exportarBackup: (d) => ipcRenderer.invoke('exportar-backup', d),
  importarBackup: () => ipcRenderer.invoke('importar-backup'),
  abrirLink: (u) => ipcRenderer.invoke('abrir-link', u),
  procurarAtualizacao: () => ipcRenderer.invoke('procurar-atualizacao'),
  instalarAtualizacao: () => ipcRenderer.invoke('instalar-atualizacao'),
  aoMudarDados: (fn) => ipcRenderer.on('dados-alterados', (_e, d) => fn(d)),
  aoAtualizar: (fn) => ipcRenderer.on('atualizacao', (_e, s) => fn(s))
});
