'use strict';
const {contextBridge, ipcRenderer} = require('electron');
if (process.isMainFrame && location.origin === 'https://pos.cours.ge') {
  contextBridge.exposeInMainWorld('garbaliaPrintBridge', {
    printMode: 'two-station-v2',
    ready: () => ipcRenderer.invoke('pos-print:ready'),
    printBatch: (input) => ipcRenderer.invoke('pos-print:batch', input)
  });
}
