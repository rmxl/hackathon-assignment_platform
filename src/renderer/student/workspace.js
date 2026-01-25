/**
 * workspace-refactored.js
 * Modern, modular workspace management for student assignments
 * Features:
 * - Individual editors for each coding task
 * - Persistent file storage with proper directory structure
 * - File explorer sidebar
 * - Automatic saving
 */

// ============================================================================
// INITIALIZATION & ELECTRON IPC
// ============================================================================

// Check if ipcRenderer is already loaded by app.js
if (typeof ipcRenderer === 'undefined') {
    var ipcRenderer = null;
    const originalRequire = (typeof window !== 'undefined' && window.require) ? window.require : (typeof require !== 'undefined' ? require : null);

    try {
        if (originalRequire) {
            const electron = originalRequire('electron');
            ipcRenderer = electron.ipcRenderer;
            window.electron = { ipcRenderer: electron.ipcRenderer };
            console.log('✓ Electron IPC loaded successfully');
        }
    } catch (e) {
        console.error('✗ Failed to load Electron IPC:', e.message);
    }
} else {
    console.log('✓ Using existing ipcRenderer from app.js');
}

// ============================================================================
// GLOBAL STATE
// ============================================================================

let assignmentData = null;
let currentStageIndex = 0;
let startTime = Date.now();
let timerInterval = null;

// Managers
let fileManager = null;
let editorManager = null;
let fileExplorer = null;

// Current file context
let currentFileName = 'main.py';
let currentLanguage = 'python';

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function getQueryParam(key) {
    const params = new URLSearchParams(window.location.search);
    return params.get(key);
}

function getStudentId() {
    return localStorage.getItem('studentId') || 'student-1';
}

// ============================================================================
// ASSIGNMENT DATA LOADING
// ============================================================================

function loadAssignmentData() {
    const storedAssignment = localStorage.getItem('currentAssignment');
    console.log('Loading assignment from localStorage');
    console.log('Raw stored assignment:', storedAssignment);
    
    if (storedAssignment) {
        try {
            const assignment = JSON.parse(storedAssignment);
            console.log('Parsed assignment:', assignment);
            const transformed = transformAssignmentData(assignment);
            console.log('Transformed assignment:', transformed);
            return transformed;
        } catch (e) {
            console.error('Error parsing assignment data:', e);
        }
    }

    // Fallback to default
    console.warn('No assignment data found, using default');
    return getDefaultAssignment();
}

function transformAssignmentData(assignment) {
    const transformed = {
        id: assignment.id,
        course: assignment.course || 'General',
        title: assignment.title,
        description: assignment.description,
        stages: []
    };

    const stagesSource = (assignment.assignmentData && assignment.assignmentData.stages) 
        ? assignment.assignmentData.stages 
        : assignment.stages;

    if (stagesSource && stagesSource.length > 0) {
        transformed.stages = stagesSource.map((stage, index) => {
            const stageData = {
                id: index + 1,
                title: stage.name || `Stage ${index + 1}`,
                description: '',
                status: 'active', // Allow access to all stages
                tasks: [],
                hints: []
            };

            if (stage.substages && stage.substages.length > 0) {
                stageData.description = `This stage contains ${stage.substages.length} tasks.`;
                
                stage.substages.forEach((substage, subIndex) => {
                    const type = (substage.type || 'viva').toLowerCase();
                    
                    if (type === 'hint') {
                        stageData.hints.push(substage.value);
                    } else {
                        stageData.tasks.push({
                            id: subIndex + 1,
                            name: substage.name || `Task ${subIndex + 1}`,
                            type: type,
                            question: substage.question || substage.value || substage.name || 'Complete this task',
                            marks: substage.marks || 0,
                            codeTemplate: substage.codeTemplate || substage.starterCode || '',
                            language: substage.language || 'python',
                            hints: substage.hints || []
                        });
                    }
                });
            }

            if (stageData.tasks.length === 0) {
                stageData.tasks.push({
                    id: 1,
                    name: 'Overview',
                    type: 'theory',
                    question: stage.name || 'Describe your approach to this stage.',
                    marks: 0
                });
            }

            return stageData;
        });
    }

    if (transformed.stages.length === 0) {
        transformed.stages.push({
            id: 1,
            title: "Implementation",
            description: "Complete the assignment",
            status: "active",
            tasks: [
                {
                    id: 1,
                    name: "Implementation",
                    type: "theory",
                    question: "Describe your approach to solving this problem."
                }
            ],
            hints: []
        });
    }

    return transformed;
}

function getDefaultAssignment() {
    return {
        id: 1,
        course: "Programming",
        title: "Default Assignment",
        description: "Complete the following tasks.",
        stages: [
            {
                id: 1,
                title: "Implementation",
                description: "Complete the implementation tasks",
                status: "active",
                tasks: [
                    {
                        id: 1,
                        name: "Task 1",
                        type: "theory",
                        question: "Describe your approach"
                    }
                ],
                hints: []
            }
        ]
    };
}

// ============================================================================
// WORKSPACE INITIALIZATION
// ============================================================================

function initWorkspace() {
    console.log('Initializing workspace...');
    
    // Load assignment data
    assignmentData = loadAssignmentData();
    console.log('Assignment loaded:', assignmentData);
    
    // Initialize managers
    fileManager = new FileManager(assignmentData.id, getStudentId());
    editorManager = new EditorManager();
    if (typeof FileExplorer !== 'undefined') {
        fileExplorer = new FileExplorer(fileManager, editorManager);
        window.fileExplorer = fileExplorer; // Make available globally
    }

    // Restore saved progress BEFORE rendering
    loadSavedProgress();
    
    // Setup UI
    updateAssignmentHeader();
    loadStages();
    loadCurrentStage();
    startTimer();
    
    // Auto-save every 30 seconds
    setInterval(saveWork, 30000);
    
    if (fileExplorer) {
        fileExplorer.refresh();
    }
    
    console.log('Workspace initialized successfully');
}

// ============================================================================
// UI RENDERING
// ============================================================================

function updateAssignmentHeader() {
    document.getElementById('assignment-title').textContent = assignmentData.title;
    document.getElementById('assignment-course').textContent = assignmentData.course;
}

function loadStages() {
    const stagesList = document.getElementById('stages-list');
    if (!stagesList) return;
    
    stagesList.innerHTML = '';
    
    assignmentData.stages.forEach((stage, index) => {
        const stageElement = document.createElement('div');
        stageElement.className = `stage-item ${stage.status} ${index === currentStageIndex ? 'current' : ''}`;
        stageElement.onclick = () => switchToStage(index);
        
        let statusIcon = '🔒';
        if (stage.status === 'completed') statusIcon = '✅';
        else if (stage.status === 'active') statusIcon = '🔵';
        
        stageElement.innerHTML = `
            <div class="stage-number">${statusIcon} ${index + 1}</div>
            <div class="stage-info">
                <div class="stage-name">${stage.title}</div>
                <div class="stage-status">${stage.status}</div>
            </div>
        `;
        
        stagesList.appendChild(stageElement);
    });
    
    updateProgress();
}

function updateProgress() {
    const completed = assignmentData.stages.filter(s => s.status === 'completed').length;
    const total = assignmentData.stages.length;
    const percentage = Math.round((completed / total) * 100);
    
    const progressText = document.getElementById('progress-text');
    if (progressText) {
        progressText.textContent = `${percentage}%`;
    }
    
    // Enable submit button if all completed
    const submitBtn = document.querySelector('.submit-btn');
    if (submitBtn) {
        submitBtn.disabled = completed !== total;
    }
}

function loadCurrentStage() {
    const stage = assignmentData.stages[currentStageIndex];
    if (!stage) return;
    
    console.log('Loading stage:', stage);
    
    // Update header
    document.getElementById('current-stage-badge').textContent = `Stage ${stage.id}`;
    document.getElementById('current-stage-title').textContent = stage.title;
    document.getElementById('stage-description').innerHTML = `<p>${stage.description}</p>`;
    
    // Load tasks
    loadStageTasks(stage);
}

function loadStageTasks(stage) {
    const stageContent = document.getElementById('stage-content');
    if (!stageContent) return;
    
    // Clear existing task content (keep header)
    const existingTasks = stageContent.querySelector('.tasks-container');
    if (existingTasks) {
        existingTasks.remove();
    }
    
    // Create tasks container
    const tasksContainer = document.createElement('div');
    tasksContainer.className = 'tasks-container';
    
    stage.tasks.forEach((task, taskIndex) => {
        const taskElement = createTaskElement(task, stage.id, taskIndex);
        tasksContainer.appendChild(taskElement);
    });
    
    // Insert after description
    const description = stageContent.querySelector('.stage-description');
    description.after(tasksContainer);
    
    // Add complete stage button at the end
    addCompleteStageButton(tasksContainer);
}

function createTaskElement(task, stageId, taskIndex) {
    const taskDiv = document.createElement('div');
    taskDiv.className = 'task-item';
    taskDiv.id = `task-${task.id}`;
    
    let taskHTML = `
        <div class="task-header">
            <h4>${task.name}</h4>
            <span class="task-type-badge ${task.type}">${task.type}</span>
        </div>
        <div class="task-question">
            <p>${task.question}</p>
        </div>
    `;
    
    // Add appropriate input based on type
    if (task.type === 'code' || task.type === 'coding') {
        taskHTML += createCodingSection(task, stageId);
    } else {
        taskHTML += createTextAnswerSection(task, stageId);
    }
    
    taskDiv.innerHTML = taskHTML;
    
    // Initialize editor if coding task
    if (task.type === 'code' || task.type === 'coding') {
        setTimeout(() => initializeTaskEditor(task, stageId), 100);
    }
    
    return taskDiv;
}

function createTextAnswerSection(task, stageId) {
    const savedAnswer = getSavedAnswer(stageId, task.id);
    
    return `
        <div class="answer-section">
            <textarea 
                id="task-answer-${task.id}" 
                class="answer-textarea" 
                placeholder="Type your answer here..."
                rows="6"
                oncopy="return false"
                oncut="return false"
                onpaste="return false"
            >${savedAnswer}</textarea>
            <button class="btn-secondary save-answer-btn" onclick="saveTaskAnswer(${stageId}, ${task.id})">
                💾 Save Answer
            </button>
        </div>
    `;
}

function createCodingSection(task, stageId) {
    const editorId = `editor-${stageId}-${task.id}`;
    
    return `
        <div class="coding-task-section">
            <div class="coding-controls">
                <div class="file-management">
                    <select id="language-${task.id}" class="language-selector" onchange="changeTaskLanguage(${stageId}, ${task.id})">
                        <option value="python">Python</option>
                        <option value="javascript">JavaScript</option>
                        <option value="java">Java</option>
                        <option value="cpp">C++</option>
                    </select>
                    <input 
                        type="text" 
                        id="filename-${task.id}" 
                        class="filename-input" 
                        value="main.py"
                        placeholder="filename.py"
                    />
                    <button class="btn-icon" onclick="saveTaskFile(${stageId}, ${task.id})" title="Save File">
                        💾
                    </button>
                </div>
                <div class="editor-actions">
                    <button class="ai-assistant-trigger" onclick="openAiAssistantForTask(${task.id}, ${stageId})" title="Ask AI Assistant">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
                        </svg>
                        AI
                    </button>
                    <button class="btn-run" onclick="runTaskCode(${stageId}, ${task.id})">
                        ▶️ Run
                    </button>
                    <button class="btn-secondary" onclick="clearTaskConsole(${stageId}, ${task.id})">
                        🗑️ Clear
                    </button>
                </div>
            </div>
            
            <div id="${editorId}" class="code-editor-container"></div>
            
            <div class="output-console" id="console-${task.id}">
                <div class="console-header">Output</div>
                <div class="console-content" id="console-content-${task.id}">
                    <div class="console-message">Ready to run code...</div>
                </div>
            </div>
        </div>
    `;
}

function initializeTaskEditor(task, stageId) {
    const editorId = `editor-${stageId}-${task.id}`;
    const container = document.getElementById(editorId);
    
    if (!container) {
        console.error(`Editor container ${editorId} not found`);
        return;
    }
    
    // Get language and filename
    const language = task.language || currentLanguage || 'python';
    // Update global state if needed or just use local
    const fileName = `main.${fileManager.getExtensionForLanguage(language)}`;
    
    // Load saved code or use template
    let initialCode = '';
    const savedFile = fileManager.loadFile(stageId, task.id, fileName);
    if (savedFile) {
        initialCode = savedFile.content;
    } else {
         // Use task specific template if available, otherwise generic
        if (task.codeTemplate && task.codeTemplate.trim().length > 0) {
            initialCode = task.codeTemplate;
        } else {
            initialCode = fileManager.getTemplateForLanguage(language);
        }
        // Save initial template
        fileManager.saveFile(stageId, task.id, fileName, initialCode, language);
    }
    
    // Create editor
    const editor = editorManager.createEditor(editorId, language, initialCode);
    if (editor) {
        editorManager.registerEditor(task.id, stageId, editor, language);
        editorManager.setActive(task.id, stageId);
        
        // Set filename input
        const filenameInput = document.getElementById(`filename-${task.id}`);
        if (filenameInput) {
            filenameInput.value = fileName;
        }
        
        console.log(`Editor initialized for task ${task.id}`);
    }
}

function addCompleteStageButton(container) {
    const buttonDiv = document.createElement('div');
    buttonDiv.className = 'stage-actions';
    buttonDiv.innerHTML = `
        <button class="btn-primary complete-stage-btn" onclick="completeStage()">
            ✅ Complete Stage
        </button>
    `;
    container.appendChild(buttonDiv);
}

// ============================================================================
// USER INTERACTIONS
// ============================================================================

function toggleSidebar() {
    const sidebar = document.querySelector('.stages-sidebar');
    const terminalPanel = document.getElementById('terminal-panel');
    
    if (sidebar) {
        sidebar.classList.toggle('collapsed');
        if (terminalPanel) {
            terminalPanel.classList.toggle('full-width');
        }
        
        // Force layout update for CodeMirror editors if they exist
        setTimeout(() => {
            if (editorManager && editorManager.activeEditor) {
                editorManager.activeEditor.refresh();
            }
        }, 300); // Wait for transition to finish
    }
}

function switchToStage(index) {
    // Allow switching to any stage regardless of status
    
    currentStageIndex = index;
    loadStages();
    loadCurrentStage();
}

function saveTaskAnswer(stageId, taskId) {
    const answerEl = document.getElementById(`task-answer-${taskId}`);
    if (!answerEl) return;
    
    const answer = answerEl.value.trim();
    
    // Save to localStorage
    const key = `assignment-${assignmentData.id}-stage-${stageId}-task-${taskId}-answer`;
    localStorage.setItem(key, answer);
    
    addConsoleMessage('Answer saved locally', 'success');
    
    // Also sync to backend
    syncAnswerToBackend(stageId, taskId, answer);
}

function getSavedAnswer(stageId, taskId) {
    const key = `assignment-${assignmentData.id}-stage-${stageId}-task-${taskId}-answer`;
    return localStorage.getItem(key) || '';
}

function syncAnswerToBackend(stageId, taskId, answer) {
    if (!ipcRenderer) return;
    
    const submission = {
        studentId: getStudentId(),
        stageId: stageId,
        answers: [{ taskId, answer }],
        timestamp: new Date().toISOString()
    };
    
    ipcRenderer.invoke('save-submission', { 
        assignmentId: assignmentData.id, 
        submission 
    })
    .then(res => {
        if (res && res.success) {
            console.log('Answer synced to backend');
        }
    })
    .catch(err => {
        console.error('Failed to sync answer:', err);
    });
}

function saveTaskFile(stageId, taskId) {
    const editorData = editorManager.getEditor(taskId, stageId);
    if (!editorData || !editorData.editor) {
        addConsoleMessage('Editor not found', 'error');
        return;
    }
    
    const filenameInput = document.getElementById(`filename-${taskId}`);
    const fileName = filenameInput ? filenameInput.value : 'main.py';
    const content = editorData.editor.getValue();
    const language = editorData.language;
    
    // Save to localStorage
    fileManager.saveFile(stageId, taskId, fileName, content, language);
    
    // Refresh explorer
    if (fileExplorer) fileExplorer.refresh();
    
    addConsoleMessage(`File ${fileName} saved locally`, 'success');

    // Sync to backend (save to disk)
     if (ipcRenderer) {
        const fileData = {
            studentId: getStudentId(),
            assignmentId: assignmentData.id,
            stageId,
            taskId,
            fileName,
            content
        };
        
        ipcRenderer.invoke('save-student-file', fileData)
            .then(res => {
                if (res && res.success) {
                    addConsoleMessage(`File ${fileName} saved to disk`, 'success');
                } else {
                    addConsoleMessage(`Saved locally only (Disk error: ${res.error})`, 'warning');
                }
            })
            .catch(err => {
                console.error('Disk save error:', err);
                addConsoleMessage('Saved locally only (IPC error)', 'warning');
            });
    }
}

function changeTaskLanguage(stageId, taskId) {
    const selector = document.getElementById(`language-${taskId}`);
    if (!selector) return;
    
    const newLanguage = selector.value;
    currentLanguage = newLanguage;
    
    // Update editor mode
    editorManager.changeLanguage(taskId, stageId, newLanguage);
    
    // Update filename
    const ext = fileManager.getExtensionForLanguage(newLanguage);
    const filenameInput = document.getElementById(`filename-${taskId}`);
    if (filenameInput) {
        const oldName = filenameInput.value;
        const newName = oldName.replace(/\.[^.]+$/, `.${ext}`);
        filenameInput.value = newName;
    }
    
    addConsoleMessage(`Language changed to ${newLanguage}`, 'info');
}

function runTaskCode(stageId, taskId) {
    const editorData = editorManager.getEditor(taskId, stageId);
    if (!editorData || !editorData.editor) {
        addConsoleMessage('Editor not found', 'error', taskId);
        return;
    }
    
    const code = editorData.editor.getValue();
    const language = editorData.language;
    
    if (!code.trim()) {
        addConsoleMessage('No code to execute', 'error', taskId);
        return;
    }
    
    if (!ipcRenderer) {
        addConsoleMessage('Code execution not available (not in Electron)', 'error', taskId);
        return;
    }
    
    addConsoleMessage(`Running ${language} code...`, 'info', taskId);
    clearTaskConsole(stageId, taskId);
    
    // Save file before running
    saveTaskFile(stageId, taskId);
    
    // Remove existing listeners
    ipcRenderer.removeAllListeners('code-output');
    
    // Listen for output
    ipcRenderer.on('code-output', (event, data) => {
        if (data.error) {
            addConsoleMessage(data.error, 'error', taskId);
        } else if (data.output) {
            addConsoleMessage('Output:', 'success', taskId);
            addConsoleMessage(data.output, 'output', taskId);
        }
    });
    
    // Send code to main process
    const filenameInput = document.getElementById(`filename-${taskId}`);
    const fileName = filenameInput ? filenameInput.value : 'main.py';
    
    ipcRenderer.send('run-code', { code, language, fileName });
}

function clearTaskConsole(stageId, taskId) {
    const consoleEl = document.getElementById(`console-content-${taskId}`);
    if (consoleEl) {
        consoleEl.innerHTML = '';
        addConsoleMessage('Console cleared.', 'info', taskId);
    }
}

function addConsoleMessage(message, type = 'info', taskId = null) {
    // If taskId provided, add to that specific console
    // Otherwise add to first available console or log to browser console
    const consoleId = taskId ? `console-content-${taskId}` : 'console-output';
    const consoleEl = document.getElementById(consoleId);
    
    if (!consoleEl) {
        console.log(`[${type}] ${message}`);
        return;
    }
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `console-message ${type}`;
    messageDiv.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
    consoleEl.appendChild(messageDiv);
    consoleEl.scrollTop = consoleEl.scrollHeight;
}

async function completeStage() {
    const stage = assignmentData.stages[currentStageIndex];
    
    // 1. Save all work for current stage BEFORE moving
    await saveWork();
    
    // 2. Mark completed
    stage.status = 'completed';
    
    // 3. Move to next stage if available
    let isLastStage = false;
    if (currentStageIndex < assignmentData.stages.length - 1) {
        // Only update status if not already completed
        if (assignmentData.stages[currentStageIndex + 1].status !== 'completed') {
            assignmentData.stages[currentStageIndex + 1].status = 'active';
        }
        currentStageIndex++;
    } else {
        isLastStage = true;
    }
    
    // 4. Save progress meta (updated index and statuses)
    const progressData = {
        currentStage: currentStageIndex,
        stages: assignmentData.stages.map(s => ({ id: s.id, status: s.status })),
        timestamp: new Date().toISOString()
    };
    localStorage.setItem(`assignment-${assignmentData.id}-progress`, JSON.stringify(progressData));

    // 5. Reload UI
    loadStages();
    loadCurrentStage();
    
    if (isLastStage) {
        addConsoleMessage('All stages completed! You can now submit the assignment.', 'success');
    } else {
        addConsoleMessage('Stage completed! Moved to next stage.', 'success');
    }
}

// ============================================================================
// SAVE & SUBMISSION
// ============================================================================

async function saveWork(isManual = false) {
    console.log('Saving work...');
    // Save all contents for current stage
    const stage = assignmentData.stages[currentStageIndex];
    if (!stage) return;
    
    const stageAnswers = [];

    // Iterate all tasks in the current stage
    for (const task of stage.tasks) {
        if (task.type === 'code' || task.type === 'coding') {
            const editorData = editorManager.getEditor(task.id, stage.id);
            if (editorData && editorData.editor) {
                const filenameInput = document.getElementById(`filename-${task.id}`);
                const fileName = filenameInput ? filenameInput.value : 'main.py';
                const content = editorData.editor.getValue();
                
                // Save locally
                fileManager.saveFile(stage.id, task.id, fileName, content, editorData.language);
                
                // Sync to backend (save student file)
                if (ipcRenderer) {
                    try {
                        await ipcRenderer.invoke('save-student-file', {
                            studentId: getStudentId(),
                            assignmentId: assignmentData.id,
                            stageId: stage.id,
                            taskId: task.id,
                            fileName,
                            content
                        });
                    } catch (e) {
                        console.error('Failed to autosave file:', e);
                    }
                }
            }
        } else {
            // It is a text/quiz task
            const textarea = document.getElementById(`task-answer-${task.id}`);
            if (textarea) {
                const answer = textarea.value;
                // Save locally
                localStorage.setItem(`assignment-${assignmentData.id}-stage-${stage.id}-task-${task.id}-answer`, answer);
                stageAnswers.push({ taskId: task.id, answer });
            }
        }
    }

    if (fileExplorer) fileExplorer.refresh();
    
    // Save progress metadata
    const progressData = {
        currentStage: currentStageIndex,
        stages: assignmentData.stages.map(s => ({ id: s.id, status: s.status })),
        timestamp: new Date().toISOString()
    };
    localStorage.setItem(`assignment-${assignmentData.id}-progress`, JSON.stringify(progressData));
    
    // Sync text answers to submission DB if any found
    if (ipcRenderer && stageAnswers.length > 0) {
        try {
             await ipcRenderer.invoke('save-submission', {
                assignmentId: assignmentData.id,
                submission: {
                    studentId: getStudentId(),
                    stageId: stage.id,
                    answers: stageAnswers,
                    timestamp: new Date().toISOString()
                }
            });
        } catch (e) {
            console.error('Failed to sync answers:', e);
        }
    }

    console.log('Work saved successfully');
    if (isManual) {
        addConsoleMessage('Progress saved successfully', 'success');
    } else {
        addConsoleMessage('Autosaved work', 'success');
    }
}

function loadSavedProgress() {
    const key = `assignment-${assignmentData.id}-progress`;
    const raw = localStorage.getItem(key);
    if (!raw) return;
    
    try {
        const saved = JSON.parse(raw);
        if (typeof saved.currentStage === 'number') {
            currentStageIndex = Math.min(saved.currentStage, assignmentData.stages.length - 1);
        }
        if (Array.isArray(saved.stages)) {
            saved.stages.forEach(savedStage => {
                const stage = assignmentData.stages.find(s => s.id === savedStage.id);
                if (stage) {
                    // Only restore completed status, otherwise keep active
                    if (savedStage.status === 'completed') {
                        stage.status = 'completed';
                    } else {
                        stage.status = 'active';
                    }
                }
            });
        }
        console.log('Progress restored');
    } catch (err) {
        console.error('Failed to restore progress:', err);
    }
}

function submitAssignment() {
    if (!confirm('Submit this assignment? This action cannot be undone.')) {
        return;
    }
    
    // Collect all files from all stages
    const submissionData = {
        studentId: getStudentId(),
        assignmentId: assignmentData.id,
        submittedAt: new Date().toISOString(),
        stages: []
    };
    
    assignmentData.stages.forEach(stage => {
        const stageData = {
            stageId: stage.id,
            stageTitle: stage.title,
            status: stage.status,
            code: {}
        };
        
        // Collect answers
        const answers = [];
        stage.tasks.forEach(task => {
            if (task.type !== 'code' && task.type !== 'coding') {
                const answer = getSavedAnswer(stage.id, task.id);
                if (answer) {
                    answers.push({ taskId: task.id, answer });
                }
            }
        });
        stageData.vivaAnswers = answers;
        
        // Collect code files for each task
        stage.tasks.forEach(task => {
            if (task.type === 'code' || task.type === 'coding') {
                const taskFiles = fileManager.getTaskFiles(stage.id, task.id);
                if (taskFiles.length > 0) {
                    stageData.code[task.id] = {};
                    taskFiles.forEach(fileName => {
                        const fileData = fileManager.loadFile(stage.id, task.id, fileName);
                        if (fileData) {
                            stageData.code[task.id][fileName] = fileData.content;
                        }
                    });
                }
            }
        });
        
        submissionData.stages.push(stageData);
    });
    
    // Send to backend
    if (ipcRenderer) {
        ipcRenderer.invoke('save-final-submission', submissionData)
            .then(res => {
                if (res && res.success) {
                    alert('Assignment submitted successfully! 🎉');
                    goBack();
                } else {
                    alert('Submission failed: ' + (res.error || 'Unknown error'));
                }
            })
            .catch(err => {
                console.error('Submission error:', err);
                alert('Failed to submit. Please try again.');
            });
    } else {
        alert('Cannot submit - not in Electron environment');
    }
}

// ============================================================================
// UTILITY UI FUNCTIONS
// ============================================================================

function startTimer() {
    timerInterval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const minutes = Math.floor(elapsed / 60000);
        const seconds = Math.floor((elapsed % 60000) / 1000);
        const timerEl = document.getElementById('elapsed-time');
        if (timerEl) {
            timerEl.textContent = 
                `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        }
    }, 1000);
}

function goBack() {
    saveWork(); // Explicitly save before leaving
    if (confirm('Leave this assignment? Progress has been saved.')) {
        window.location.href = 'index.html';
    }
}

function showHints() {
    const stage = assignmentData.stages[currentStageIndex];
    const modal = document.getElementById('hints-modal');
    const body = document.getElementById('hints-body');
    
    if (!modal || !body) return;
    
    let html = '<ul style="list-style: none; padding: 0;">';
    if (stage.hints && stage.hints.length > 0) {
        stage.hints.forEach(hint => {
            html += `<li style="padding: 0.75rem; margin-bottom: 0.5rem; background: var(--bg-tertiary); border-radius: 8px; border-left: 3px solid var(--sunset-orange);">💡 ${hint}</li>`;
        });
    } else {
        html += '<li>No hints available for this stage.</li>';
    }
    html += '</ul>';
    
    body.innerHTML = html;
    modal.classList.add('active');
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
    }
}

// ============================================================================
// INTEGRATED TERMINAL
// ============================================================================

let terminalHistory = [];
let historyIndex = -1;
let terminalCount = 1;

function initTerminal() {
    const terminalInput = document.getElementById('terminal-input');
    const terminalOutput = document.getElementById('terminal-output');
    
    if (!terminalInput) return;
    
    // Show welcome message
    appendTerminalLine('Welcome to VibeCheck Terminal', 'info');
    appendTerminalLine('Type commands and press Enter to execute.', 'info');
    appendTerminalLine('Type "help" for available commands.', 'info');
    appendTerminalLine('', 'output');
    
    // Handle Enter key
    terminalInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const command = terminalInput.value.trim();
            if (command) {
                executeTerminalCommand(command);
                terminalHistory.push(command);
                historyIndex = terminalHistory.length;
            }
            terminalInput.value = '';
        } else if (e.key === 'ArrowUp') {
            // Navigate history up
            if (historyIndex > 0) {
                historyIndex--;
                terminalInput.value = terminalHistory[historyIndex];
            }
            e.preventDefault();
        } else if (e.key === 'ArrowDown') {
            // Navigate history down
            if (historyIndex < terminalHistory.length - 1) {
                historyIndex++;
                terminalInput.value = terminalHistory[historyIndex];
            } else {
                historyIndex = terminalHistory.length;
                terminalInput.value = '';
            }
            e.preventDefault();
        }
    });
    
    // Setup IPC listener for terminal output
    if (ipcRenderer) {
        ipcRenderer.removeAllListeners('terminal-output');
        ipcRenderer.on('terminal-output', (event, data) => {
            if (data.error) {
                appendTerminalLine(data.error, 'error');
            } else if (data.output) {
                appendTerminalLine(data.output, 'output');
            }
        });
    }
}

function toggleTerminal() {
    const terminalPanel = document.getElementById('terminal-panel');
    const toggleBtn = document.getElementById('terminal-toggle-btn');
    const workspaceContainer = document.querySelector('.workspace-container');
    
    if (!terminalPanel) return;
    
    const isOpen = terminalPanel.classList.contains('open');
    
    if (isOpen) {
        terminalPanel.classList.remove('open');
        toggleBtn.classList.remove('hidden');
        workspaceContainer.classList.remove('terminal-open');
    } else {
        terminalPanel.classList.add('open');
        toggleBtn.classList.add('hidden');
        workspaceContainer.classList.add('terminal-open');
        // Focus input
        document.getElementById('terminal-input')?.focus();
    }
}

function toggleTerminalSize() {
    const terminalPanel = document.getElementById('terminal-panel');
    const workspaceContainer = document.querySelector('.workspace-container');
    
    if (!terminalPanel) return;
    
    const isMaximized = terminalPanel.classList.contains('maximized');
    
    if (isMaximized) {
        terminalPanel.classList.remove('maximized');
        workspaceContainer.classList.remove('terminal-maximized');
        workspaceContainer.classList.add('terminal-open');
    } else {
        terminalPanel.classList.add('maximized');
        workspaceContainer.classList.add('terminal-maximized');
        workspaceContainer.classList.remove('terminal-open');
    }
}

function clearTerminal() {
    const terminalOutput = document.getElementById('terminal-output');
    if (terminalOutput) {
        terminalOutput.innerHTML = '';
        appendTerminalLine('Terminal cleared.', 'info');
    }
}

function appendTerminalLine(text, type = 'output') {
    const terminalOutput = document.getElementById('terminal-output');
    if (!terminalOutput) return;
    
    const line = document.createElement('div');
    line.className = `terminal-line ${type}`;
    line.textContent = text;
    terminalOutput.appendChild(line);
    
    // Auto-scroll to bottom
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
}

function executeTerminalCommand(command) {
    // Echo the command
    appendTerminalLine(`$ ${command}`, 'command');
    
    // Handle built-in commands
    const cmd = command.toLowerCase().split(' ')[0];
    const args = command.substring(cmd.length).trim();
    
    switch (cmd) {
        case 'help':
            showTerminalHelp();
            return;
        case 'clear':
        case 'cls':
            clearTerminal();
            return;
        case 'pwd':
            appendTerminalLine(getWorkingDirectory(), 'output');
            return;
        case 'ls':
        case 'dir':
            listFiles();
            return;
        case 'python':
        case 'python3':
            if (args) {
                runPythonCommand(args);
            } else {
                appendTerminalLine('Usage: python <script.py> or python -c "code"', 'info');
            }
            return;
        case 'node':
            if (args) {
                runNodeCommand(args);
            } else {
                appendTerminalLine('Usage: node <script.js> or node -e "code"', 'info');
            }
            return;
        case 'run':
            runCurrentFile();
            return;
        case 'save':
            saveAllWork();
            return;
        default:
            // Send to main process for execution
            runShellCommand(command);
    }
}

function showTerminalHelp() {
    const helpText = [
        '╔════════════════════════════════════════╗',
        '║        VIBECHECK TERMINAL HELP         ║',
        '╠════════════════════════════════════════╣',
        '║ Built-in Commands:                     ║',
        '║   help        - Show this help         ║',
        '║   clear/cls   - Clear terminal         ║',
        '║   pwd         - Print working dir      ║',
        '║   ls/dir      - List files             ║',
        '║   run         - Run current file       ║',
        '║   save        - Save all work          ║',
        '║                                        ║',
        '║ Language Commands:                     ║',
        '║   python <file.py>                     ║',
        '║   python -c "print(\'hello\')"          ║',
        '║   node <file.js>                       ║',
        '║   node -e "console.log(\'hi\')"         ║',
        '║                                        ║',
        '║ Keyboard Shortcuts:                    ║',
        '║   ↑/↓         - Command history        ║',
        '║   Ctrl+L      - Clear terminal         ║',
        '╚════════════════════════════════════════╝'
    ];
    helpText.forEach(line => appendTerminalLine(line, 'info'));
}

function getWorkingDirectory() {
    if (assignmentData && fileManager) {
        return `/student_submissions/${getStudentId()}/assign_${assignmentData.id}`;
    }
    return '/workspace';
}

function listFiles() {
    if (!fileManager) {
        appendTerminalLine('File manager not initialized', 'error');
        return;
    }
    
    const stage = assignmentData.stages[currentStageIndex];
    if (!stage) return;
    
    appendTerminalLine(`Stage ${stage.id}: ${stage.title}`, 'info');
    
    stage.tasks.forEach(task => {
        if (task.type === 'code' || task.type === 'coding') {
            const files = fileManager.getAllFiles(stage.id, task.id);
            if (files && files.length > 0) {
                files.forEach(file => {
                    appendTerminalLine(`  📄 ${file.fileName}`, 'output');
                });
            }
        }
    });
}

function runPythonCommand(args) {
    if (!ipcRenderer) {
        appendTerminalLine('Shell execution not available', 'error');
        return;
    }
    
    // Check if running inline code with -c flag
    if (args.startsWith('-c ')) {
        const code = args.substring(3).replace(/^["']|["']$/g, '');
        ipcRenderer.send('run-terminal-command', {
            command: `python3 -c "${code}"`,
            type: 'python'
        });
    } else {
        ipcRenderer.send('run-terminal-command', {
            command: `python3 ${args}`,
            type: 'python'
        });
    }
}

function runNodeCommand(args) {
    if (!ipcRenderer) {
        appendTerminalLine('Shell execution not available', 'error');
        return;
    }
    
    if (args.startsWith('-e ')) {
        const code = args.substring(3).replace(/^["']|["']$/g, '');
        ipcRenderer.send('run-terminal-command', {
            command: `node -e "${code}"`,
            type: 'node'
        });
    } else {
        ipcRenderer.send('run-terminal-command', {
            command: `node ${args}`,
            type: 'node'
        });
    }
}

function runShellCommand(command) {
    if (!ipcRenderer) {
        appendTerminalLine('Shell execution not available (not in Electron)', 'error');
        return;
    }
    
    ipcRenderer.send('run-terminal-command', { command, type: 'shell' });
}

function runCurrentFile() {
    const stage = assignmentData.stages[currentStageIndex];
    if (!stage) return;
    
    // Find first coding task
    const codingTask = stage.tasks.find(t => t.type === 'code' || t.type === 'coding');
    if (codingTask) {
        runTaskCode(stage.id, codingTask.id);
        appendTerminalLine('Running code from editor...', 'info');
    } else {
        appendTerminalLine('No code file to run in current stage', 'error');
    }
}

function saveAllWork() {
    saveWork();
    appendTerminalLine('All work saved!', 'success');
}

function createNewTerminal() {
    terminalCount++;
    appendTerminalLine(`Terminal ${terminalCount} would be created (multi-terminal not yet implemented)`, 'info');
}

// ============================================================================
// INITIALIZATION
// ============================================================================

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        initWorkspace();
        initTerminal();
    });
} else {
    initWorkspace();
    initTerminal();
}

// Cleanup on unload
window.addEventListener('beforeunload', () => {
    saveWork();
    if (timerInterval) clearInterval(timerInterval);
});

// ============================================================================
// AI ASSISTANT LOGIC
// ============================================================================

let aiState = {
    step: 'idle',
    questions: [],
    answers: {},
    activeTaskId: null,
    activeStageId: null,
    currentProblemStatement: ""
};

async function openAiAssistantForTask(taskId, stageId) {
    aiState.activeTaskId = taskId;
    aiState.activeStageId = stageId;
    
    // Find context from assignmentData
    aiState.currentProblemStatement = "No Task Selected";
    try {
        const stage = assignmentData.stages.find(s => s.id === stageId);
        const task = stage ? stage.tasks.find(t => t.id === taskId) : null;
        if (task) {
            aiState.currentProblemStatement = `Task: ${task.name}\n\n${task.question}`;
            // Optional: Include stage title for more context
            if (stage) aiState.currentProblemStatement = `Stage: ${stage.title}\n` + aiState.currentProblemStatement;
        }
    } catch (e) {
        console.error("Error finding task context:", e);
    }

    const modal = document.getElementById('ai-modal-overlay');
    if (modal) modal.classList.add('active');
    
    await initAiConversation();
}

function closeAiAssistant() {
    const modal = document.getElementById('ai-modal-overlay');
    if (modal) modal.classList.remove('active');
    aiState.step = 'idle';
}

async function initAiConversation() {
    renderAiLoading("Analyzing problem and generating design questions...");
    aiState.step = 'loading-questions';
    
    const problemStatement = aiState.currentProblemStatement;

    try {
        // Check for electron IPC
        if (!window.electron || !window.electron.ipcRenderer) {
            console.warn("Electron IPC not found, using simulation mode.");
        }

        const result = await window.electron.ipcRenderer.invoke('ai-generate-questions', problemStatement);
        
        if (result && result.questions) {
            aiState.questions = result.questions;
            aiState.step = 'showing-questions';
            renderAiQuestions(result.questions);
        } else {
            renderAiError("Failed to generate questions. Please try again.");
        }
    } catch (error) {
        console.error(error);
        renderAiError("Error communicating with AI Assistant: " + (error.message || "Unknown error"));
    }
}

function renderAiLoading(message) {
    const body = document.getElementById('ai-modal-body');
    if (!body) return;
    
    body.innerHTML = `
        <div class="ai-loading">
            <div class="spinner"></div>
            <p>${message}</p>
        </div>
    `;
    const nextBtn = document.getElementById('ai-next-btn');
    if (nextBtn) nextBtn.disabled = true;
}

function renderAiQuestions(questions) {
    const body = document.getElementById('ai-modal-body');
    if (!body) return;
    
    let html = '<div class="ai-questions-form">';
    
    questions.forEach((q, index) => {
        html += `
            <div class="ai-question-item">
                <div class="ai-question-category">${q.category || 'Concept'}</div>
                <div class="ai-question-text">${q.text}</div>
                <textarea class="ai-answer-input" id="ai-answer-${index}" placeholder="Type your answer here..."></textarea>
            </div>
        `;
    });
    
    html += '</div>';
    body.innerHTML = html;
    
    const nextBtn = document.getElementById('ai-next-btn');
    if (nextBtn) {
        nextBtn.innerText = "Generate Code";
        nextBtn.disabled = false;
        nextBtn.onclick = handleAiSubmitAnswers;
    }
}

async function handleAiSubmitAnswers() {
    const answers = [];
    let allAnswered = true;
    
    aiState.questions.forEach((q, index) => {
        const el = document.getElementById(`ai-answer-${index}`);
        const val = el ? el.value.trim() : "";
        if (!val) allAnswered = false;
        answers.push({ question: q.text, answer: val });
    });
    
    if (!allAnswered) {
        alert("Please answer all questions to proceed. The best code comes from good design consideration.");
        return;
    }
    
    renderAiLoading("Designing and generating robust code...");
    aiState.step = 'loading-code';
    
    const problemStatement = aiState.currentProblemStatement;
    
    try {
        // Resolve target language
        let targetLanguage = 'python';
        if (editorManager) {
            const editorInfo = editorManager.getEditor(aiState.activeTaskId, aiState.activeStageId);
            if (editorInfo && editorInfo.language) {
                targetLanguage = editorInfo.language;
            }
        }

        const code = await window.electron.ipcRenderer.invoke('ai-generate-code', problemStatement, answers, targetLanguage);
        
        // Inject Code into specific editor
        if (editorManager) {
            const editorInfo = editorManager.getEditor(aiState.activeTaskId, aiState.activeStageId);
            if (editorInfo && editorInfo.editor) {
                editorInfo.editor.setValue(code);
            } else {
                 console.warn("Target editor instance not found.");
            }
        } else {
            // Fallback for non-modular
             const editor = document.querySelector('.CodeMirror').CodeMirror;
             if (editor) editor.setValue(code);
        }
        
        closeAiAssistant();
        
    } catch (error) {
         console.error(error);
         renderAiError("Failed to generate code.");
    }
}

function renderAiError(msg) {
    const body = document.getElementById('ai-modal-body');
    if (body) body.innerHTML = `<div style="color: #ff6b6b; text-align: center; padding: 2rem;">${msg}</div>`;
}

// Global Exports
window.openAiAssistantForTask = openAiAssistantForTask;
window.closeAiAssistant = closeAiAssistant;
