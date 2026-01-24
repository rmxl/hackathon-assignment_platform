const { app, BrowserWindow } = require('electron');
const path = require('path');

// Main entry point - can be configured to load student or teacher portal
function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    },
    backgroundColor: '#1a1a2e',
    titleBarStyle: 'hiddenInset'
  });

  // Load student portal by default (can be changed later)
  mainWindow.loadFile(path.join(__dirname, 'student', 'index.html'));
  
  // Open DevTools in development
  // mainWindow.webContents.openDevTools();
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
