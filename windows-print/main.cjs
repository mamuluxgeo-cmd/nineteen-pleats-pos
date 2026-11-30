'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {app, BrowserWindow, dialog, ipcMain, session} = require('electron');
const {validateBatch, checkQueues, ticketHtml, KITCHEN_GROUPS} = require('./stations.cjs');

const ORIGIN = 'https://pos.cours.ge';
const allowed = v => { try { return new URL(v).origin === ORIGIN; } catch { return false; } };
const prefs = {sandbox:true, contextIsolation:true, nodeIntegration:false, webviewTag:false, webSecurity:true, spellcheck:false};
let pos, printerNames, jobs, running = false;
const inFlight = new Set();
if (!app.requestSingleInstanceLock()) app.quit();

function validateSender(event) {
  if (!pos || event.sender !== pos.webContents ||
      event.senderFrame !== pos.webContents.mainFrame || !allowed(event.senderFrame.url)) {
    throw new Error('ბეჭდვა მხოლოდ ავტორიზებული POS ფანჯრიდანაა დაშვებული.');
  }
}
async function actualPrint(deviceName, ticket) {
  const win = new BrowserWindow({show:false, width:400, height:600, webPreferences:prefs});
  try {
    win.webContents.setWindowOpenHandler(() => ({action:'deny'}));
    await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(ticketHtml(ticket.text, ticket.fontSize)));
    return await new Promise((resolve) => {
      const timeout = setTimeout(() => resolve('unknown'), 25000);
      win.webContents.print({silent:true, deviceName, usePrinterDefaultPageSize:true, color:false,
        margins:{marginType:'printableArea'}}, (ok) => {
        clearTimeout(timeout);
        resolve(ok ? 'queued' : 'unknown');
      });
    });
  } catch {
    return 'unknown';
  } finally {
    if (!win.isDestroyed()) win.destroy();
  }
}
async function sendOne(batchId, key, station, ticket, available) {
  const spoolFile = path.join(jobs, batchId + '-' + key + '.json');
  if (inFlight.has(spoolFile)) return 'unknown';
  inFlight.add(spoolFile);
  try {
    if (fs.existsSync(spoolFile)) {
      const previous = JSON.parse(fs.readFileSync(spoolFile, 'utf8'));
      return previous.status === 'queued' ? 'queued' : 'unknown';
    }
    // Never replace a previously claimed kitchen format with the other format.
    const conflicts = key === 'kitchen' ? KITCHEN_GROUPS : KITCHEN_GROUPS.includes(key) ? ['kitchen'] : [];
    if (conflicts.some(other => fs.existsSync(path.join(jobs, batchId + '-' + other + '.json')))) return 'unknown';
    // Claim prior to printing. An interrupted submission must not auto-repeat.
    const record = {status:'not_submitted', station, ticket};
    if (!available.some(p => p.name === printerNames[station])) {
      fs.writeFileSync(spoolFile, JSON.stringify(record), {flag:'wx', mode:0o600});
      return record.status;
    }
    record.status = 'unknown';
    fs.writeFileSync(spoolFile, JSON.stringify(record), {flag:'wx', mode:0o600});
    record.status = await actualPrint(printerNames[station], ticket);
    // On success keep only the status; no order text is needed.
    if (record.status === 'queued') delete record.ticket;
    const tmp = spoolFile + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(record), {mode:0o600});
    fs.renameSync(tmp, spoolFile);
    return record.status;
  } catch {
    return 'unknown';
  } finally {
    inFlight.delete(spoolFile);
  }
}
if (app.hasSingleInstanceLock()) app.whenReady().then(() => {
  const config = path.join(path.dirname(app.getPath('exe')), 'printers.json');
  try {
    printerNames = JSON.parse(fs.readFileSync(config, 'utf8'));
    if (!printerNames || typeof printerNames !== 'object') throw new Error('invalid config');
  } catch {
    dialog.showErrorBox('19 ნაოჭი', 'ვერ გაიხსნა printers.json. გადაამოწმე Windows-ის პრინტერების სახელები.');
    app.quit(); return;
  }
  jobs = path.join(app.getPath('userData'), 'print-status');
  fs.mkdirSync(jobs, {recursive:true,mode:0o700});
  const posSession = session.fromPartition('persist:nineteen-pleats-pos');
  posSession.setPermissionRequestHandler((_wc,_permission,callback) => callback(false));
  posSession.setPermissionCheckHandler(() => false);
  pos = new BrowserWindow({width:1200,height:900,title:'19 ნაოჭი',
    webPreferences:{...prefs, session:posSession, preload:path.join(__dirname,'preload.cjs')}});
  function restrictNavigation(event, url) {
    if (!allowed(typeof url === 'string' ? url : event.url)) event.preventDefault();
  }
  pos.webContents.on('will-navigate', restrictNavigation);
  pos.webContents.on('will-redirect', restrictNavigation);
  pos.webContents.setWindowOpenHandler(({url}) => url === 'about:blank'
    ? {action:'allow',overrideBrowserWindowOptions:{webPreferences:{...prefs}}}
    : {action:'deny'});
  ipcMain.handle('pos-print:ready', async event => {
    validateSender(event);
    return checkQueues(printerNames, await pos.webContents.getPrintersAsync());
  });
  ipcMain.handle('pos-print:batch', async (event,input) => {
    validateSender(event);
    if (running) throw new Error('წინა ბეჭდვა ჯერ მიმდინარეობს.');
    const tickets = validateBatch(input);
    running = true;
    try {
      const printers = await pos.webContents.getPrintersAsync();
      if (printerNames.kitchen === printerNames.bar) throw new Error('პრინტერების სახელები ერთმანეთისგან უნდა განსხვავდებოდეს.');
      const results = {};
      async function sendLane(station, keys) {
        for (const key of keys) {
          if (tickets[key]) results[key] = await sendOne(input.batchId, key, station, tickets[key], printers);
        }
      }
      // Start the bar in parallel. Queue kitchen groups in their numbered order.
      await Promise.all([sendLane('kitchen', ['kitchen', ...KITCHEN_GROUPS]), sendLane('bar', ['bar'])]);
      return results;
    } finally { running = false; }
  });
  pos.loadURL(ORIGIN);
}).catch(() => { dialog.showErrorBox('19 ნაოჭი', 'POS ფანჯარა ვერ გაიხსნა.'); app.quit(); });
app.on('window-all-closed', () => app.quit());
