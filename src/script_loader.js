const process = require('node:process');
const { rpad, lpad } = require('./pad.js');

const { Window } = require('node-screenshots');
const { Hardware, Virtual } = require('keysender');
const { Script, HoldScript, ToggleScript } = require('./Script.js');
const { ipcMain } = require('electron/main');
const overlay = require('../overlay.js');

const { parse } = require('./parse.js');

let hardware;
let virtual;
let screen;

function getNodeScreenshotsWindow(handle) {
  return new Promise((resolve, reject) => {
    for(let window of Window.all()) {
      if(window.id() == handle) {
        resolve(window);
        return;
      }
    }
    reject('Window not found');
  });
}

async function setWindow(handle) {
  let title;
  for(let window of Window.all()) {
    if(window.id() == handle) {
      title = window.title();
      break;
    }
  }

  hardware = new Hardware(handle);
  virtual = new Virtual(handle);
  screen = await getNodeScreenshotsWindow(handle);

  Script.setHardware(hardware);
  Script.setVirtual(virtual);
  Script.setScreen(screen);

  await parse(title);

  for(let id in Script.scripts) {
    let script = Script.scripts[id];

    script.on('update', () => {
      overlay.getWindow().webContents.send('update', script.id, script.htmlify());
    });

    script.on('status', () => {
      overlay.getWindow().webContents.send('update', script.id, script.htmlify());
    });

    overlay.getWindow().webContents.send('update', script.id, script.htmlify());
  }
}

setInterval(() => {
  if(virtual != undefined) {
    if(virtual.workwindow != undefined) {
      if(virtual.workwindow.getView() != undefined) {
        overlay.getWindow().setBounds(virtual.workwindow.getView());
      }
      //ipcRenderer.send('overlay:show', Script.virtual.workwindow.isForeground());
    }
  }
  for(let id in Script.scripts) {
    let script = Script.scripts[id];
    overlay.getWindow().webContents.send('update', script.id, script.htmlify());
  }
}, 5);

ipcMain.on('set_handle', (event, handle) => {
  setWindow(handle);
});
