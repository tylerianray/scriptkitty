/**
 * @author tylerianray
 * @version 1.0
 */
const { BrowserWindow } = require('electron/main');
const path = require('node:path');

let overlayWindow;
const OVERLAY_HTM = path.join(__dirname, 'src/overlay/overlay.htm');

function create(parent, display = undefined) {
  overlayWindow = new BrowserWindow({
    width: 0,
    height: 0,
    minWidth: 0,
    minHeight: 0,
    resizable: false,
    fullscreenable: false,
    movable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    //show: false,
    parent: parent,
    transparent: true,
    focusable: false,
    backgroundColor: 0x00000000,
    titleBarStyle: 'hidden',
    webPreferences: {
      contextIsolation: false,
      nodeIntegration: true,
      sandbox: false
    }
  });

  overlayWindow.setIgnoreMouseEvents(true, { forward: true });
  overlayWindow.loadFile(OVERLAY_HTM);

  overlayWindow.once('ready-to-show', () => {
    overlayWindow.show();
    //overlayWindow.webContents.openDevTools();
  });
}

module.exports = {
  create,
  getWindow() { return overlayWindow; }
}
