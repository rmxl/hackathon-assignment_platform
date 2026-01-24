// Initialize electron IPC early (before AMD loader)
// This must be done before Monaco loads to avoid require() conflicts
let ipcRenderer = null;

// Save the original require before AMD loader can override it
const originalRequire = (typeof window !== 'undefined' && window.require) ? window.require : (typeof require !== 'undefined' ? require : null);

try {
    if (originalRequire) {
        console.log('Attempting to load Electron IPC...');
        const electron = originalRequire('electron');
        ipcRenderer = electron.ipcRenderer;
        // Also set it on window for later access
        window.electron = { ipcRenderer: electron.ipcRenderer };
        console.log('✓ Electron IPC loaded successfully');
    } else {
        console.warn('⚠ require not available');
    }
} catch (e) {
    console.error('✗ Failed to load Electron IPC:', e.message);
}

// Helper to get URL param (if provided)
function getQueryParam(key) {
    const params = new URLSearchParams(window.location.search);
    return params.get(key);
}

// Load assignment data from localStorage or use default
function loadAssignmentData() {
    const storedAssignment = localStorage.getItem('currentAssignment');
    console.log('Loading assignment from localStorage:', storedAssignment);
    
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

    // Fallback: try to fetch from backend using assignment id (if present)
    const requestedId = getQueryParam('id');
    if (ipcRenderer && ipcRenderer.invoke) {
        try {
            const assignments = ipcRenderer.sendSync ? ipcRenderer.sendSync('get-assignments') : null;
            if (assignments && assignments.length) {
                let assignment = assignments[0];
                if (requestedId) {
                    const found = assignments.find(a => a.id === requestedId);
                    if (found) assignment = found;
                }
                console.log('Fetched assignment via IPC fallback:', assignment);
                localStorage.setItem('currentAssignment', JSON.stringify(assignment));
                return transformAssignmentData(assignment);
            }
        } catch (err) {
            console.error('IPC fallback failed:', err);
        }
    }
    
    console.warn('No assignment data found, using default');
    // Default fallback data
    return {
        id: 1,
        course: "Machine Learning",
        title: "K-Nearest Neighbors (KNN) Classifier",
        description: "Implement a K-Nearest Neighbors classifier from scratch without using ML libraries.",
        stages: [
            {
                id: 1,
                title: "Setup and Algorithm Design",
                description: "Understand the KNN algorithm, distance metrics, and implement the basic data structure. Learn how KNN makes predictions based on nearest neighbors.",
                status: "active",
                vivaQuestions: [
                    {
                        id: 1,
                        question: "How does KNN algorithm make predictions? Explain the role of K.",
                        hint: "Think about distance calculation and majority voting.",
                        expectedKeywords: ["distance", "neighbors", "voting", "majority"]
                    },
                    {
                        id: 2,
                        question: "What are the common distance metrics used in KNN? Why is normalization important?",
                        hint: "Consider Euclidean distance and feature scaling.",
                        expectedKeywords: ["euclidean", "manhattan", "normalization", "scaling"]
                    }
                ],
                hints: [
                    "Start by implementing Euclidean distance function",
                    "Think about how to find K nearest neighbors efficiently",
                    "Consider edge cases: what if K equals the dataset size?"
                ]
            }
        ]
    };
}

// Persist answers locally for editing until deadline
function getSavedAnswers() {
    const key = `assignment-${assignmentData.id}-answers`;
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : {};
    } catch (e) {
        console.error('Failed to read saved answers', e);
        return {};
    }
}

function saveAnswersLocal(stageId, answers) {
    const key = `assignment-${assignmentData.id}-answers`;
    const all = getSavedAnswers();
    all[stageId] = answers;
    localStorage.setItem(key, JSON.stringify(all));
}

// Restore saved code/stage progress
function loadSavedProgress() {
    const key = `assignment-${assignmentData.id}`;
    const raw = localStorage.getItem(key);
    if (!raw) return;

    try {
        const saved = JSON.parse(raw);
        if (saved.code) {
            files[activeFile].content = saved.code;
        }
        if (typeof saved.currentStage === 'number') {
            currentStageIndex = Math.min(saved.currentStage, assignmentData.stages.length - 1);
        }
        if (Array.isArray(saved.stages)) {
            saved.stages.forEach((s, idx) => {
                if (assignmentData.stages[idx]) {
                    assignmentData.stages[idx].status = s.status || assignmentData.stages[idx].status;
                }
            });
        }
        if (saved.metrics) {
            typingMetrics = { ...typingMetrics, ...saved.metrics };
        }
        console.log('Restored saved progress:', saved);
    } catch (err) {
        console.error('Failed to restore progress', err);
    }
}

// Transform professor's assignment format to student's expected format
function transformAssignmentData(assignment) {
    console.log('Transforming assignment data:', assignment);
    
    const transformed = {
        id: assignment.id,
        course: assignment.course || 'General',
        title: assignment.title,
        description: assignment.description,
        stages: []
    };

    // Try to get stages from assignmentData first, then from assignment directly
    const stagesSource = (assignment.assignmentData && assignment.assignmentData.stages) 
        ? assignment.assignmentData.stages 
        : assignment.stages;

    if (stagesSource && stagesSource.length > 0) {
        console.log('Found stages:', stagesSource);
        // Transform professor's stages to student's format
        transformed.stages = stagesSource.map((stage, index) => {
            console.log(`Processing stage ${index}:`, stage);
            
            // Build better description from substages
            let description = 'Complete the following tasks';
            if (stage.substages && stage.substages.length > 0) {
                const taskCount = stage.substages.length;
                description = `This stage contains ${taskCount} task${taskCount > 1 ? 's' : ''} to complete.`;
            }
            
            const stageData = {
                id: index + 1,
                title: stage.name || `Stage ${index + 1}`,
                description: description,
                status: index === 0 ? 'active' : 'locked',
                vivaQuestions: [],
                hints: []
            };

            // Convert substages to viva questions
            if (stage.substages && stage.substages.length > 0) {
                console.log(`Found ${stage.substages.length} substages`);
                stage.substages.forEach((substage, subIndex) => {
                    console.log(`Substage ${subIndex}:`, substage);
                    // Handle all question types as viva questions
                    if (substage.type === 'viva' || 
                        substage.type === 'theory' || 
                        substage.type === 'open-ended' ||
                        substage.type === 'coding' ||
                        substage.type === 'mcq') {
                        stageData.vivaQuestions.push({
                            id: subIndex + 1,
                            question: substage.value || substage.name || 'Complete this task',
                            hint: substage.name || 'Think carefully about this question.',
                            expectedKeywords: [],
                            marks: substage.marks || 0
                        });
                    } else if (substage.type === 'hint') {
                        stageData.hints.push(substage.value);
                    }
                });
            }

            // If no viva questions, create a generic one
            if (stageData.vivaQuestions.length === 0) {
                console.log('No viva questions found, creating default');
                stageData.vivaQuestions.push({
                    id: 1,
                    question: stage.name || 'Describe your approach to this stage.',
                    hint: 'Explain your understanding and implementation plan.',
                    expectedKeywords: []
                });
            }

            console.log(`Stage ${index} transformed:`, stageData);
            return stageData;
        });
    }

    // Ensure at least one stage exists
    if (transformed.stages.length === 0) {
        console.log('No stages found, creating default stage');
        transformed.stages.push({
            id: 1,
            title: "Implementation",
            description: "Complete the assignment",
            status: "active",
            vivaQuestions: [
                {
                    id: 1,
                    question: "Describe your approach to solving this problem.",
                    hint: "Think about the steps needed.",
                    expectedKeywords: []
                }
            ],
            hints: ["Start with a plan", "Test your code incrementally"]
        });
    }

    console.log('Final transformed data:', transformed);
    return transformed;
}

// Load assignment data
const assignmentData = loadAssignmentData();

// Editor + progress state
let editor = null;
let currentStageIndex = 0;
let startTime = Date.now();
let timerInterval = null;
let vivaAnswers = {};
let typingMetrics = {
    keystrokes: 0,
    timeSpent: 0,
    lastActive: Date.now()
};

// File Management
let files = {
    'main.cpp': {
        name: 'main.cpp',
        language: 'cpp',
        content: ''
    }
};
let activeFile = 'main.cpp';

function createNewFile() {
    const fileName = prompt("Enter file name (e.g., utils.py, helper.cpp):");
    if (!fileName) return;
    
    if (files[fileName]) {
        alert("File already exists!");
        switchToFile(fileName);
        return;
    }
    
    // Determine language from extension
    let language = 'python'; // Default
    if (fileName.endsWith('.cpp') || fileName.endsWith('.h')) language = 'cpp';
    else if (fileName.endsWith('.java')) language = 'java';
    else if (fileName.endsWith('.js')) language = 'javascript';
    else if (fileName.endsWith('.py')) language = 'python';
    
    files[fileName] = {
        name: fileName,
        language: language,
        content: getTemplateForLanguage(language)
    };
    
    switchToFile(fileName);
    addConsoleMessage(`Created new file: ${fileName}`, 'success');
}

function switchToFile(fileName) {
    if (!files[fileName]) return;
    
    // Save current file content
    if (activeFile && files[activeFile] && editor) {
        files[activeFile].content = editor.getValue();
    }
    
    activeFile = fileName;
    const file = files[fileName];
    
    // Update editor
    if (editor) {
        editor.setValue(file.content);
        // Adjust mode if CodeMirror supports it
        if (editor.setOption) {
            const modeMap = {
                cpp: 'text/x-c++src',
                python: 'python',
                java: 'text/x-java',
                javascript: 'javascript'
            };
            editor.setOption('mode', modeMap[file.language] || 'plaintext');
        }
        // Update dropdown to match file's language
        const langSelector = document.getElementById('language-selector');
        if (langSelector) langSelector.value = file.language;
    }
    
    updateFileTabs();
    addConsoleMessage(`Switched to ${fileName}`, 'info');
}

// Manually change language for the active file and update editor mode
function changeLanguage() {
    const langSelector = document.getElementById('language-selector');
    if (!langSelector || !files[activeFile]) return;

    const newLang = langSelector.value;
    files[activeFile].language = newLang;

    if (editor && editor.setOption) {
        const modeMap = {
            cpp: 'text/x-c++src',
            python: 'python',
            java: 'text/x-java',
            javascript: 'javascript'
        };
        editor.setOption('mode', modeMap[newLang] || 'plaintext');
    }

    addConsoleMessage(`Language set to ${newLang.toUpperCase()} for ${activeFile}`, 'info');
}

function closeFile(fileName, event) {
    if (event) event.stopPropagation();
    
    if (Object.keys(files).length <= 1) {
        alert("Cannot close the last file!");
        return;
    }
    
    if (confirm(`Are you sure you want to close ${fileName}? Unsaved changes to this file will be lost.`)) {
        delete files[fileName];
        
        if (activeFile === fileName) {
            // Switch to the first available file
            const nextFile = Object.keys(files)[0];
            switchToFile(nextFile);
        } else {
            updateFileTabs();
        }
    }
}

function updateFileTabs() {
    const tabsContainer = document.getElementById('file-tabs');
    if (!tabsContainer) return;
    
    tabsContainer.innerHTML = '';
    
    Object.keys(files).forEach(fileName => {
        const tab = document.createElement('div');
        tab.className = `file-tab ${fileName === activeFile ? 'active' : ''}`;
        tab.setAttribute('data-file', fileName);
        
        const span = document.createElement('span');
        span.textContent = fileName;
        span.onclick = () => switchToFile(fileName);
        
        const closeBtn = document.createElement('button');
        closeBtn.className = 'close-tab';
        closeBtn.textContent = '×';
        closeBtn.onclick = (e) => closeFile(fileName, e);
        
        tab.appendChild(span);
        tab.appendChild(closeBtn);
        tabsContainer.appendChild(tab);
    });
}

function getTemplateForLanguage(language) {
    const templates = {
        cpp: '',
        python: '',
        java: '',
        javascript: ''
    };
    return templates[language] || '';
}

// Initialize CodeMirror editor with highlighting + basic autocomplete
function initCodeEditor() {
    const editorContainer = document.getElementById('code-editor');
    if (!editorContainer) {
        console.error('Editor container not found');
        return;
    }

    editorContainer.innerHTML = '';
    const textarea = document.createElement('textarea');
    textarea.id = 'code-editor-textarea';
    textarea.value = files[activeFile].content;
    editorContainer.appendChild(textarea);

    const modeMap = {
        cpp: 'text/x-c++src',
        python: 'python',
        java: 'text/x-java',
        javascript: 'javascript'
    };

    try {
        if (window.CodeMirror) {
            editor = CodeMirror.fromTextArea(textarea, {
                lineNumbers: true,
                mode: modeMap[files[activeFile].language] || 'plaintext',
                theme: 'material-darker',
                matchBrackets: true,
                autoCloseBrackets: true,
                tabSize: 4,
                indentUnit: 4,
                lineWrapping: true,
                extraKeys: {
                    'Ctrl-Space': 'autocomplete',
                    'Cmd-Space': 'autocomplete'
                },
                hintOptions: { completeSingle: false }
            });

            editor.on('change', (cm) => {
                if (activeFile && files[activeFile]) {
                    files[activeFile].content = cm.getValue();
                }
            });

            // Trigger initial refresh to size correctly
            setTimeout(() => editor.refresh(), 0);
            console.log('CodeMirror editor initialized');

            // Sync dropdown to current language
            const langSelector = document.getElementById('language-selector');
            if (langSelector) langSelector.value = files[activeFile].language;
            return;
        }
    } catch (err) {
        console.error('Failed to initialize CodeMirror, falling back to textarea', err);
    }

    // Fallback: simple textarea
    textarea.className = 'simple-code-editor';
    textarea.style.cssText = `
        width: 100%;
        height: 100%;
        background-color: #1e1e1e;
        color: #d4d4d4;
        font-family: 'Consolas', 'Courier New', monospace;
        font-size: 14px;
        line-height: 1.5;
        padding: 15px;
        border: none;
        resize: none;
        outline: none;
        white-space: pre;
        overflow: auto;
        tab-size: 4;
    `;

    editor = { getValue: () => textarea.value, setValue: (v) => { textarea.value = v; } };

    textarea.addEventListener('input', () => {
        if (activeFile && files[activeFile]) {
            files[activeFile].content = textarea.value;
        }
    });

    textarea.addEventListener('keydown', function(e) {
        if (e.key === 'Tab') {
            e.preventDefault();
            const start = this.selectionStart;
            const end = this.selectionEnd;
            this.value = this.value.substring(0, start) + '    ' + this.value.substring(end);
            this.selectionStart = this.selectionEnd = start + 4;
        }
    });

    console.log('Simple code editor initialized (fallback)');
}

// Stage Management

// Initialize the workspace
function initWorkspace() {
    console.log('=== Initializing workspace ===');
    console.log('Assignment data:', assignmentData);
    
    // Restore saved progress before rendering UI
    loadSavedProgress();
    
    // Initialize the simple code editor
    initCodeEditor();
    
    // Force update all elements multiple times to ensure they load
    loadAssignmentInfo();
    loadStages();
    loadCurrentStage();
    
    // Force update again after a short delay
    setTimeout(() => {
        console.log('=== Second pass initialization ===');
        loadCurrentStage();
        updateFileTabs(); // Initialize tabs
    }, 100);
    
    // And once more after DOM is fully settled
    setTimeout(() => {
        console.log('=== Third pass initialization ===');
        const descEl = document.getElementById('stage-description');
        if (descEl) {
            const stage = assignmentData.stages[currentStageIndex];
            descEl.innerHTML = `<p>${stage.description}</p>`;
            console.log('Force updated description:', stage.description);
        }
    }, 500);
    
    startTimer();
    setupConsoleTabs();
    
    console.log('Workspace initialization complete');
}

function loadAssignmentInfo() {
    const titleEl = document.getElementById('assignment-title');
    const courseEl = document.getElementById('assignment-course');
    
    if (titleEl) {
        titleEl.textContent = assignmentData.title;
        console.log('Set title:', assignmentData.title);
    } else {
        console.error('assignment-title element not found');
    }
    
    if (courseEl) {
        courseEl.textContent = assignmentData.course;
        console.log('Set course:', assignmentData.course);
    } else {
        console.error('assignment-course element not found');
    }
}

function loadStages() {
    const stagesList = document.getElementById('stages-list');
    if (!stagesList) {
        console.error('stages-list element not found');
        return;
    }
    
    stagesList.innerHTML = '';
    
    assignmentData.stages.forEach((stage, index) => {
        const stageItem = document.createElement('div');
        stageItem.className = `stage-item ${stage.status}`;
        if (index === currentStageIndex) stageItem.classList.add('active');
        
        stageItem.innerHTML = `
            <div class="stage-number">${index + 1}</div>
            <h4>${stage.title}</h4>
            <p>${stage.description.substring(0, 60)}...</p>
            <div class="stage-status">
                <span class="status-badge ${stage.status}">${stage.status.toUpperCase()}</span>
            </div>
        `;
        
        if (stage.status !== 'locked') {
            stageItem.onclick = () => switchStage(index);
        }
        
        stagesList.appendChild(stageItem);
    });
    
    updateOverallProgress();
}

function updateOverallProgress() {
    const completed = assignmentData.stages.filter(s => s.status === 'completed').length;
    const progress = (completed / assignmentData.stages.length) * 100;
    
    document.getElementById('progress-text').textContent = `${Math.round(progress)}%`;
    document.getElementById('overall-progress').style.setProperty('--progress', progress);
}

function switchStage(index) {
    const stage = assignmentData.stages[index];
    if (stage.status === 'locked') return;
    
    currentStageIndex = index;
    loadStages();
    loadCurrentStage();
    saveWork();
}

function loadCurrentStage() {
    const stage = assignmentData.stages[currentStageIndex];
    console.log('=== Loading stage ===', currentStageIndex, stage);
    
    // Update badge
    const badgeEl = document.getElementById('current-stage-badge');
    if (badgeEl) {
        badgeEl.textContent = `Stage ${currentStageIndex + 1}`;
        console.log('✓ Badge updated');
    } else {
        console.error('✗ Badge element not found');
    }
    
    // Update title
    const titleEl = document.getElementById('current-stage-title');
    if (titleEl) {
        titleEl.textContent = stage.title;
        console.log('✓ Title updated:', stage.title);
    } else {
        console.error('✗ Title element not found');
    }
    
    // Update description - try multiple times
    const descEl = document.getElementById('stage-description');
    if (descEl) {
        descEl.innerHTML = `<p>${stage.description}</p>`;
        console.log('✓ Description updated:', stage.description);
        console.log('✓ Description element HTML:', descEl.innerHTML);
    } else {
        console.error('✗ Description element not found!');
    }
    
    // Load viva section
    const vivaSection = document.getElementById('viva-section');
    const codingSection = document.getElementById('coding-section');
    
    console.log('Viva section:', vivaSection ? 'found' : 'NOT FOUND');
    console.log('Coding section:', codingSection ? 'found' : 'NOT FOUND');
    
    if (!vivaSection || !codingSection) {
        console.error('✗ Viva or coding section not found');
        return;
    }
    
    const hasSavedAnswers = (getSavedAnswers()[stage.id] || []).length > 0;

    if (stage.status === 'active' && !hasSavedAnswers) {
        console.log('→ Stage is ACTIVE, showing viva questions');
        if (vivaSection) {
            vivaSection.style.display = 'block';
            vivaSection.style.flex = 'none';
        }
        if (codingSection) {
            codingSection.style.display = 'none';
        }
        loadVivaQuestions(stage.vivaQuestions);
    } else {
        console.log('→ Stage ready for coding (answers present or completed)');
        if (vivaSection) {
            vivaSection.style.display = 'block'; // keep visible for edits until deadline
        }
        if (codingSection) {
            codingSection.style.display = 'flex';
        }
        loadVivaQuestions(stage.vivaQuestions);
        // Ensure editor content is synced
        setTimeout(() => {
            if (editor && files[activeFile]) {
                editor.setValue(files[activeFile].content);
                if (editor.setOption) {
                    const modeMap = {
                        cpp: 'text/x-c++src',
                        python: 'python',
                        java: 'text/x-java',
                        javascript: 'javascript'
                    };
                    editor.setOption('mode', modeMap[files[activeFile].language] || 'plaintext');
                }
            }
        }, 0);
    }
    
    console.log('=== Stage loading complete ===');
}

function loadVivaQuestions(questions) {
    console.log('Loading viva questions:', questions);
    const container = document.getElementById('viva-questions');
    if (!container) {
        console.error('viva-questions element not found');
        return;
    }
    
    container.innerHTML = '';
    const savedAnswers = getSavedAnswers()[assignmentData.stages[currentStageIndex].id] || [];
    
    questions.forEach((q, index) => {
        console.log(`Creating question ${index + 1}:`, q.question);
        const questionDiv = document.createElement('div');
        questionDiv.className = 'viva-question';
        const saved = savedAnswers.find(a => a.questionId === q.id);
        questionDiv.innerHTML = `
            <label class="question-label">Question ${index + 1}: ${q.question}</label>
            <textarea 
                class="question-input" 
                id="viva-answer-${q.id}" 
                placeholder="Type your answer here..."
            >${saved ? saved.answer : ''}</textarea>
        `;
        container.appendChild(questionDiv);
    });
    
    console.log('Viva questions loaded successfully. Container children:', container.children.length);
}

function submitViva() {
    const stage = assignmentData.stages[currentStageIndex];
    const answers = [];
    
    stage.vivaQuestions.forEach(q => {
        const answer = document.getElementById(`viva-answer-${q.id}`).value.trim();
        answers.push({ questionId: q.id, question: q.question, answer, keywords: q.expectedKeywords });
    });
    
    // Persist locally so the student can edit until deadline
    saveAnswersLocal(stage.id, answers);
    addConsoleMessage('Answers saved locally. You can edit until deadline.', 'success');
    
    // Persist to backend (best-effort)
    if (ipcRenderer && ipcRenderer.invoke) {
        const submission = {
            studentId: localStorage.getItem('studentId') || 'student-1',
            stageId: stage.id,
            answers,
            timestamp: new Date().toISOString()
        };
        ipcRenderer.invoke('save-submission', { assignmentId: assignmentData.id, submission })
            .then(res => {
                if (res && res.success) {
                    addConsoleMessage('Answers synced to server.', 'success');
                } else {
                    addConsoleMessage('Could not sync answers (will remain local).', 'warning');
                }
            })
            .catch(err => addConsoleMessage(`Sync error: ${err.message}`, 'warning'));
    }
    
    // Allow coding after submit, keep viva visible for edits until deadline
    document.getElementById('viva-section').style.display = 'block';
    document.getElementById('coding-section').style.display = 'flex';
}

function showVivaFeedback(feedback, passed) {
    const modal = document.getElementById('viva-feedback-modal');
    const body = document.getElementById('viva-feedback-body');
    
    let html = `
        <div style="text-align: center; margin-bottom: 1.5rem;">
            ${passed ? 
                '<div style="font-size: 3rem;">🎉</div><h3 style="color: var(--success);">Great Job!</h3><p>You\'ve demonstrated good understanding. Proceeding to coding stage...</p>' :
                '<div style="font-size: 3rem;">📚</div><h3 style="color: var(--warning);">Keep Learning!</h3><p>Review your answers and try again.</p>'
            }
        </div>
        <div style="text-align: left;">
    `;
    
    feedback.forEach((fb, index) => {
        html += `
            <div style="margin-bottom: 1rem; padding: 1rem; background: var(--bg-tertiary); border-radius: 8px;">
                <strong>Q${index + 1}:</strong> ${fb.question}<br>
                <span style="color: ${fb.passed ? 'var(--success)' : 'var(--warning)'};">${fb.message}</span>
            </div>
        `;
    });
    
    html += '</div>';
    body.innerHTML = html;
    modal.classList.add('active');
}

function showHints() {
    const stage = assignmentData.stages[currentStageIndex];
    const modal = document.getElementById('hints-modal');
    const body = document.getElementById('hints-body');
    
    let html = '<ul style="list-style: none; padding: 0;">';
    stage.hints.forEach(hint => {
        html += `<li style="padding: 0.75rem; margin-bottom: 0.5rem; background: var(--bg-tertiary); border-radius: 8px; border-left: 3px solid var(--sunset-orange);">💡 ${hint}</li>`;
    });
    html += '</ul>';
    
    body.innerHTML = html;
    modal.classList.add('active');
}

function runCode() {
    if (!editor) {
        addConsoleMessage('Error: Editor not initialized', 'error');
        return;
    }
    
    const code = editor.getValue();
    const language = files[activeFile].language;
    
    if (!code.trim()) {
        addConsoleMessage('Error: No code to execute', 'error');
        return;
    }
    
    addConsoleMessage(`Running ${activeFile} (${language.toUpperCase()})...`, 'info');
    clearConsole();
    
    // Check if IPC is available
    if (!ipcRenderer) {
        addConsoleMessage('Error: IPC not available. Make sure you are running in Electron.', 'error');
        return;
    }
    
    try {
        
        // Remove any existing listeners to avoid duplicates
        ipcRenderer.removeAllListeners('code-output');
        
        // Listen for output
        ipcRenderer.on('code-output', (event, data) => {
            if (data.error) {
                addConsoleMessage(data.error, 'error');
            } else if (data.output) {
                addConsoleMessage('Output:', 'success');
                addConsoleMessage(data.output, 'output');
            }
        });
        
        // Send code to main process
        ipcRenderer.send('run-code', { code, language, fileName: activeFile });
    } catch (error) {
        addConsoleMessage(`Error: ${error.message}`, 'error');
        console.error('Code execution error:', error);
    }
}

function testCode() {
    addConsoleMessage('Running test cases...', 'info');
    // Implementation for running tests
}

function formatCode() {
    addConsoleMessage('Format not available in simple editor.', 'info');
}

function clearConsole() {
    document.getElementById('console-output').innerHTML = '<div class="console-message">Console cleared.</div>';
}

function addConsoleMessage(message, type = 'info') {
    const consoleEl = document.getElementById('console-output');
    if (!consoleEl) {
        console.log('Console output element not found');
        return;
    }
    const messageDiv = document.createElement('div');
    messageDiv.className = `console-message ${type}`;
    messageDiv.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
    consoleEl.appendChild(messageDiv);
    consoleEl.scrollTop = consoleEl.scrollHeight;
}

function completeStage() {
    const stage = assignmentData.stages[currentStageIndex];
    stage.status = 'completed';
    
    // Unlock next stage
    if (currentStageIndex < assignmentData.stages.length - 1) {
        assignmentData.stages[currentStageIndex + 1].status = 'active';
        currentStageIndex++;
    }
    
    loadStages();
    loadCurrentStage();
    saveWork();
    
    // Check if all stages completed
    const allCompleted = assignmentData.stages.every(s => s.status === 'completed');
    if (allCompleted) {
        document.querySelector('.submit-btn').disabled = false;
    }
}

function submitAssignment() {
    if (confirm('Are you sure you want to submit this assignment? This action cannot be undone.')) {
        addConsoleMessage('Submitting assignment...', 'success');
        // Implementation for final submission
        setTimeout(() => {
            alert('Assignment submitted successfully! 🎉');
            goBack();
        }, 1500);
    }
}

function saveWork() {
    const code = editor ? editor.getValue() : '';
    
    // Save to local storage
    localStorage.setItem(`assignment-${assignmentData.id}`, JSON.stringify({
        code,
        currentStage: currentStageIndex,
        stages: assignmentData.stages,
        metrics: typingMetrics,
        timestamp: new Date().toISOString()
    }));
    
    console.log('Work saved with metrics:', typingMetrics);
    addConsoleMessage('Work saved successfully', 'success');
}

function startTimer() {
    timerInterval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const minutes = Math.floor(elapsed / 60000);
        const seconds = Math.floor((elapsed % 60000) / 1000);
        document.getElementById('elapsed-time').textContent = 
            `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }, 1000);
}

function goBack() {
    if (confirm('Are you sure you want to leave? Your progress has been saved.')) {
        window.location.href = 'index.html';
    }
}

// Auto-save every 30 seconds
setInterval(saveWork, 30000);

// Setup console tab switching
function setupConsoleTabs() {
    const consoleTabs = document.querySelectorAll('.console-tab');
    consoleTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            consoleTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            // Switch console content based on tab
        });
    });
}

// Initialize on DOM ready - EXECUTE IMMEDIATELY
console.log('Script loaded, document.readyState:', document.readyState);

if (document.readyState === 'loading') {
    console.log('Waiting for DOMContentLoaded...');
    document.addEventListener('DOMContentLoaded', function() {
        console.log('DOMContentLoaded fired');
        initWorkspace();
    });
} else {
    // DOM is already ready
    console.log('DOM already ready, initializing immediately');
    initWorkspace();
}

// Cleanup on unload
window.addEventListener('beforeunload', () => {
    saveWork();
    if (timerInterval) clearInterval(timerInterval);
});
