const { app, BrowserWindow } = require('electron');
const path = require('path');
require('dotenv').config();
console.log("Environment Variables Loaded. GEMINI_API_KEY present:", !!process.env.GEMINI_API_KEY);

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

  // Load auth portal
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'auth', 'login.html'));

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

const { ipcMain } = require('electron');
const { runPipeline } = require('./backend/parsingPipeline');
const { setupCodeExecutionHandlers } = require('./backend/codeExecutor');
const { parseAssignmentJSON } = require('./backend/assignmentParser');
const fs = require('fs');

// IPC Handlers
const {
  saveAssignment,
  getAssignments,
  saveSubmission,
  getSubmissions,
  saveFinalSubmission,
  getFinalSubmissions,
  saveStudentFile,
  saveGrade
} = require('./backend/database');
const { suggestTask } = require('./backend/llmService');
const aiAssistant = require('./backend/aiAssistantService');

// Setup code execution
setupCodeExecutionHandlers();

ipcMain.handle('ai-generate-questions', async (event, problemStatement) => {
  return aiAssistant.generateClarifyingQuestions(problemStatement);
});

ipcMain.handle('ai-generate-code', async (event, problemStatement, qaPairs, language) => {
  return aiAssistant.generateCodeFromContext(problemStatement, qaPairs, language);
});

ipcMain.handle('parse-pdf', async (event, buffer, apiKey) => {
  try {
    const finalApiKey = apiKey || process.env.GEMINI_API_KEY;
    console.log('Parsing PDF (Buffer received, size:', buffer.length, ')');
    console.log('Using API Key:', finalApiKey ? 'Yes (Provided)' : 'No (Missing)');

    // Use the new pipeline
    const result = await runPipeline(buffer, finalApiKey);
    return { success: true, data: result };
  } catch (error) {
    console.error('PDF Parse Error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('load-debug-assignment', async (event, filePath) => {
  try {
    const rawData = fs.readFileSync(filePath, 'utf-8');
    const assignment = parseAssignmentJSON(rawData);
    const saveResult = await saveAssignment(assignment);
    return { success: true, data: assignment, id: saveResult.id };
  } catch (error) {
    console.error('Debug Load Error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('save-assignment', async (event, data) => {
  return saveAssignment(data);
});

ipcMain.handle('get-assignments', async () => {
  return getAssignments();
});

ipcMain.handle('save-submission', async (event, payload) => {
  const { assignmentId, submission } = payload || {};
  if (!assignmentId || !submission) {
    return { success: false, error: 'Missing assignmentId or submission' };
  }
  return saveSubmission(assignmentId, submission);
});

ipcMain.handle('get-submissions', async (event, filters) => {
  const { assignmentId, studentId } = filters || {};
  return getSubmissions(assignmentId, studentId);
});

ipcMain.handle('save-final-submission', async (event, finalSubmission) => {
  console.log('Saving final submission:', finalSubmission);
  return saveFinalSubmission(finalSubmission);
});

ipcMain.handle('get-final-submissions', async (event, filters) => {
  const { assignmentId, studentId } = filters || {};
  return getFinalSubmissions(assignmentId, studentId);
});

ipcMain.handle('save-student-file', async (event, fileData) => {
  return saveStudentFile(fileData);
});

ipcMain.handle('save-grade', async (event, gradingData) => {
  return saveGrade(gradingData);
});

ipcMain.handle('suggest-task', async (event, context, stageName, taskType, userInstructions) => {
  return suggestTask(context, stageName, taskType, userInstructions);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
