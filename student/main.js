const { app, BrowserWindow } = require('electron');
const path = require('path');
const { setupCodeExecutionHandlers, checkDependencies } = require('./code-executor');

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

  mainWindow.loadFile(path.join(__dirname, 'index.html'));
  
  // Setup code execution handlers
  setupCodeExecutionHandlers();
  
  // Check available compilers/interpreters
  checkDependencies().then(deps => {
    console.log('Available compilers:', deps);
  });
  
  // Open DevTools in development
  mainWindow.webContents.openDevTools();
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
