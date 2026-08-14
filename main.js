/**
 * @author tylerianray
 * @version 1.0
 */
const { app, BrowserWindow, globalShortcut, ipcMain, screen } = require('electron/main');
const path = require('node:path');
const overlay = require('./overlay.js');
app.commandLine.appendSwitch('enable-features', 'GlobalShortcutsPortal');

const { Script } = require('./src/Script.js');

let mainWindow;

const MAIN_HTM = path.join(__dirname, 'src/main/main.htm');

function createWindows(display = undefined) {
  mainWindow = new BrowserWindow({
    width: display?parseInt(display.size.width/4):640,
    height: display?parseInt(display.size.width/4):320,
    minWidth: 128,
    minHeight: 128,
    show: false,
    webPreferences: {
      contextIsolation: false,
      nodeIntegration: true,
      sandbox: false
    }
  });

  mainWindow.loadFile(MAIN_HTM);

  mainWindow.once('ready-to-show', () => {
    require('./src/script_loader.js');
    mainWindow.show();
    overlay.create(mainWindow);

    mainWindow.webContents.on('did-finish-load', () => {
      overlay.getWindow().webContents.reload();
      Script.unregisterAll();
    });
  });
}

app.whenReady().then(() => {
  createWindows(screen.getDisplayNearestPoint(screen.getCursorScreenPoint()));

  app.on('activate', () => {
    if(BrowserWindow.getAllWindows().length === 0) {
      createWindows(screen.getDisplayNearestPoint(screen.getCursorScreenPoint()));
    }
  });
});

app.on('window-all-closed', () => {
  if(process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
