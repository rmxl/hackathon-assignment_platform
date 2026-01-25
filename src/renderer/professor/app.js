const { ipcRenderer } = require('electron'); // Ensure this is at the top

// Professor Portal Logic
let currentStep = 1;
const totalSteps = 2;
let stages = [];
let currentStageIndex = 0;
let currentEditingCard = null;
let currentAssignmentId = null;

function logout() {
    localStorage.removeItem('user_role');
    window.location.href = '../auth/login.html';
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('collapsed');
}

function updateProgressBar() {
    const progressBar = document.getElementById('progress-bar');
    const progressText = document.getElementById('progress-text');
    const percentage = (currentStep / totalSteps) * 100;

    if (progressBar) {
        progressBar.style.width = `${percentage}%`;
    }
    if (progressText) {
        progressText.innerText = `Step ${currentStep} of ${totalSteps}`;
    }
}

function updateUI() {
    // Update Sidebar/Stepper
    document.querySelectorAll('.step-item').forEach(item => {
        const stepNum = parseInt(item.dataset.step);
        item.classList.remove('active', 'completed');
        if (stepNum === currentStep) item.classList.add('active');
        if (stepNum < currentStep) item.classList.add('completed');
    });

    // Show Content
    document.querySelectorAll('.step-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`content-${currentStep}`).classList.add('active');

    // Update Buttons
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');

    prevBtn.disabled = currentStep === 1;
    prevBtn.style.opacity = currentStep === 1 ? 0.5 : 1;

    if (currentStep === totalSteps) {
        nextBtn.innerText = "Next Step";
        nextBtn.disabled = true;
        nextBtn.style.opacity = 0.5;
    } else {
        nextBtn.innerText = "Next Step";
        nextBtn.disabled = false;
        nextBtn.style.opacity = 1;
    }

    // Update Progress Bar
    updateProgressBar();
}

function nextStep() {
    if (currentStep < totalSteps) {
        currentStep++;
        updateUI();
    }
}

function prevStep() {
    if (currentStep > 1) {
        currentStep--;
        updateUI();
    }
}

// Add Step Click Listeners
document.querySelectorAll('.step-item').forEach(item => {
    item.addEventListener('click', () => {
        currentStep = parseInt(item.dataset.step);
        updateUI();
    });
});

// Expose functions to global scope
window.logout = logout;
window.toggleSidebar = toggleSidebar;
window.addNewStage = addNewStage;
window.switchTab = switchTab;
window.updateStageName = updateStageName;
window.addTaskToCurrentStage = addTaskToCurrentStage;
window.openEditModal = openEditModal;
window.deleteTask = deleteTask;
window.fillWithAI = fillWithAI;
window.closeAIPromptModal = closeAIPromptModal;
window.generateWithAI = generateWithAI;
window.saveTaskEdit = saveTaskEdit;
window.closeEditModal = closeEditModal;
window.nextStep = nextStep;
window.prevStep = prevStep;

// AI Helper - Open Prompt Modal
function fillWithAI() {
    if (!currentEditingCard) return;

    // Open the AI prompt modal
    const modal = document.getElementById('ai-prompt-modal');
    modal.classList.add('active');

    // Get input elements
    const promptInput = document.getElementById('ai-prompt-input');
    const contextInput = document.getElementById('ai-context-input');

    setTimeout(() => {
        // Remove all attributes that might block input
        promptInput.removeAttribute('disabled');
        promptInput.removeAttribute('readonly');
        promptInput.removeAttribute('contenteditable');
        contextInput.removeAttribute('disabled');
        contextInput.removeAttribute('readonly');

        // Ensure inputs are enabled FIRST
        promptInput.disabled = false;
        contextInput.disabled = false;
        promptInput.readOnly = false;
        contextInput.readOnly = false;

        // Clear previous input
        promptInput.value = '';
        promptInput.textContent = '';
        promptInput.innerHTML = '';
        contextInput.value = '';

        // Focus
        promptInput.focus();
        promptInput.click();
    }, 100);
}

function closeAIPromptModal() {
    const modal = document.getElementById('ai-prompt-modal');
    modal.classList.remove('active');
}

async function generateWithAI() {
    if (!currentEditingCard) return;

    const prompt = document.getElementById('ai-prompt-input').value.trim();
    const taskTypeSelect = document.getElementById('ai-category-select');
    const taskType = taskTypeSelect ? taskTypeSelect.value : 'open-ended';

    if (!prompt) {
        alert('Please enter a description of what you want to generate.');
        return;
    }

    const btn = document.querySelector('#ai-prompt-modal .btn-primary');
    const originalText = btn.innerText;
    btn.innerHTML = '<span style="display: inline-block; animation: spin 1s linear infinite;">⏳</span> Generating...';
    btn.disabled = true;

    try {
        const title = document.getElementById('assign-title').value;
        const description = document.getElementById('assign-desc').value;
        const stageName = stages[currentEditingCard.stageIndex].name;

        // No explicit instructions field in this modal, using prompt as primary instructions
        const instructions = prompt;

        // Send custom prompt to AI
        const aiContext = {
            title,
            description,
            userPrompt: prompt,
            stageName,
            taskType
        };

        const suggestion = await ipcRenderer.invoke('suggest-task', aiContext, stageName, taskType);

        if (suggestion) {
            // Populate the Edit Modal fields with the result
            document.getElementById('edit-task-name').value = suggestion.name || '';
            document.getElementById('edit-task-type').value = suggestion.type || taskType;
            document.getElementById('edit-task-desc').value = suggestion.value || '';
            document.getElementById('edit-task-marks').value = suggestion.marks || 0;

            // Close AI prompt modal
            closeAIPromptModal();

            // Show success message
            showToast('✨ Task generated successfully!', 'success');
        } else {
            alert("AI could not generate a suggestion.");
        }
    } catch (e) {
        console.error("AI Fill Error:", e);
        alert("Error connecting to AI: " + e.message);
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

// Load User Info
function loadUserInfo() {
    const name = localStorage.getItem('user_name') || 'Professor';
    const email = localStorage.getItem('user_email') || 'professor@iiit.ac.in';

    const nameEl = document.querySelector('.user-name');
    const idEl = document.querySelector('.user-id');
    const avatarEl = document.querySelector('.user-avatar');

    if (nameEl) nameEl.textContent = name;
    if (idEl) idEl.textContent = email;

    if (avatarEl) {
        // Create initials
        const initials = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
        avatarEl.textContent = initials;
    }
}

// Toast notification helper
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.style.cssText = `
        position: fixed;
        top: 24px;
        right: 24px;
        padding: 16px 24px;
        border-radius: 12px;
        color: white;
        font-weight: 600;
        z-index: 10000;
        animation: slideIn 0.3s ease;
        box-shadow: 0 8px 24px rgba(0,0,0,0.4);
        min-width: 300px;
        backdrop-filter: blur(10px);
    `;

    const colors = {
        success: 'linear-gradient(135deg, #6fcf97, #2d9cdb)',
        error: 'linear-gradient(135deg, #eb5757, #c92a2a)',
        warning: 'linear-gradient(135deg, #f2c94c, #f2994a)',
        info: 'linear-gradient(135deg, #ff6b35, #ff4e88)'
    };

    toast.style.background = colors[type] || colors.info;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Dynamic Question Adding with Tabbed Interface
function addQuestion(type, initialText = '', stageName = '', name = '', marks = 0) {
    let stageIndex = stages.findIndex(s => s.name === stageName);
    if (stageIndex === -1) {
        stages.push({
            name: stageName,
            substages: []
        });
        stageIndex = stages.length - 1;
    }

    const substage = {
        id: Date.now(),
        name: name || 'New Task',
        type: type || 'open-ended',
        value: initialText || '',
        marks: marks || 0
    };

    stages[stageIndex].substages.push(substage);
    renderTabs();
}

function renderTabs() {
    const tabsHeader = document.getElementById('tabs-header');
    const tabsContent = document.getElementById('tabs-content');

    if (stages.length === 0) {
        tabsContent.innerHTML = '<div class="empty-state"><p>No stages yet. Upload a file or add a stage manually.</p></div>';
        tabsHeader.innerHTML = '<button class="tab-btn add-tab-btn" onclick="addNewStage()">+ Add Stage</button>';
        return;
    }

    // Render tab buttons
    let tabsHTML = '';
    stages.forEach((stage, index) => {
        const isActive = index === currentStageIndex ? 'active' : '';
        tabsHTML += `
            <button class="tab-btn ${isActive}" onclick="switchTab(${index})">
                ${stage.name}
            </button>
        `;
    });
    tabsHTML += '<button class="tab-btn add-tab-btn" onclick="addNewStage()">+ Add Stage</button>';
    tabsHeader.innerHTML = tabsHTML;

    // Render active tab content
    if (stages[currentStageIndex]) {
        const stage = stages[currentStageIndex];
        let contentHTML = `
            <div class="tab-pane active">
                <div class="stage-header" style="margin-bottom: 20px;">
                    <input type="text" value="${stage.name}" 
                           onchange="updateStageName(${currentStageIndex}, this.value)"
                           style="font-size: 1.3em; font-weight: 700; background: transparent; border: none; color: var(--primary-color); width: 100%;">
                </div>
                <div class="stage-items">
        `;

        if (stage.substages && stage.substages.length > 0) {
            stage.substages.forEach((sub, subIndex) => {
                contentHTML += renderSubstageCard(sub, currentStageIndex, subIndex);
            });
        } else {
            contentHTML += '<p style="color: var(--text-muted); text-align: center; padding: 40px;">No tasks in this stage yet.</p>';
        }

        contentHTML += `
                </div>
                <button class="add-btn" onclick="addTaskToCurrentStage()">+ Add Task</button>
            </div>
        `;

        tabsContent.innerHTML = contentHTML;
    }
}

function renderSubstageCard(sub, stageIndex, subIndex) {
    const badgeClass = `badge-${sub.type || 'default'}`;

    // Basic HTML escaping
    const escapeHtml = (text) => {
        if (!text) return '';
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    };

    let contentHtml = `<p>${escapeHtml(sub.value || 'No description provided.')}</p>`;

    // If code template exists, show a preview
    if (sub.codeTemplate) {
        contentHtml += `
            <div style="margin-top: 10px; background: rgba(0,0,0,0.4); padding: 10px; border-radius: 6px; border: 1px solid var(--glass-border);">
                <div style="font-size: 0.8em; opacity: 0.7; margin-bottom: 5px;">STARTER CODE PREVIEW</div>
                <pre style="margin: 0; font-family: 'Fira Code', monospace; font-size: 0.85em; overflow-x: auto; color: #a9b7c6;">${escapeHtml(sub.codeTemplate)}</pre>
            </div>
        `;
    }

    return `
        <div class="substage-card" data-stage="${stageIndex}" data-substage="${subIndex}">
            <div class="substage-header-prof">
                <span class="substage-title-prof">${escapeHtml(sub.name || 'Untitled Task')}</span>
                <span class="substage-type-prof ${badgeClass}">${(sub.type === 'code' ? 'coding' : sub.type) || 'task'}</span>
            </div>
            <div class="substage-body-prof">
                ${contentHtml}
            </div>
            <div class="substage-footer-prof">
                <span class="marks-badge">${sub.marks || 0} Marks</span>
                <div class="actions">
                    <button class="btn-icon edit-btn" title="Edit" onclick="openEditModal(${stageIndex}, ${subIndex})">✏️</button>
                    <button class="btn-icon delete-btn" title="Delete" onclick="deleteTask(${stageIndex}, ${subIndex})">🗑️</button>
                </div>
            </div>
        </div>
    `;
}

function switchTab(index) {
    currentStageIndex = index;
    renderTabs();
}

function addNewStage() {
    // window.prompt is often not supported in Electron, so we auto-generate a name
    // Users can rename it using the input field in the tab content
    const stageName = `Stage ${stages.length + 1}`;
    stages.push({
        name: stageName,
        substages: []
    });
    currentStageIndex = stages.length - 1;
    renderTabs();
}

function addTaskToCurrentStage() {
    if (stages[currentStageIndex]) {
        const newTask = {
            id: Date.now(),
            name: 'New Task',
            type: 'open-ended',
            value: '',
            marks: 0
        };
        stages[currentStageIndex].substages.push(newTask);
        renderTabs();
    }
}

function updateStageName(index, newName) {
    if (stages[index]) {
        stages[index].name = newName;
        renderTabs();
    }
}

function deleteTask(stageIndex, subIndex) {
    if (confirm('Are you sure you want to delete this task?')) {
        stages[stageIndex].substages.splice(subIndex, 1);
        renderTabs();
    }
}

// Modal Functions
function openEditModal(stageIndex, subIndex) {
    const task = stages[stageIndex].substages[subIndex];
    currentEditingCard = { stageIndex, subIndex };

    const nameInput = document.getElementById('edit-task-name');
    const typeSelect = document.getElementById('edit-task-type');
    const descTextarea = document.getElementById('edit-task-desc');
    const marksInput = document.getElementById('edit-task-marks');

    const modal = document.getElementById('edit-modal');
    modal.classList.add('active');

    // Wait for modal to be fully visible before setting values
    setTimeout(() => {
        // Remove all attributes that might block input
        descTextarea.removeAttribute('disabled');
        descTextarea.removeAttribute('readonly');
        descTextarea.removeAttribute('contenteditable');

        // Explicitly ensure all inputs are enabled BEFORE setting values
        descTextarea.disabled = false;
        descTextarea.readOnly = false;
        nameInput.disabled = false;
        nameInput.readOnly = false;

        // Now set values
        nameInput.value = task.name || '';
        typeSelect.value = task.type || 'open-ended';
        marksInput.value = task.marks || 0;

        // Set textarea value using textContent to avoid any binding issues
        descTextarea.value = '';
        descTextarea.textContent = '';
        descTextarea.innerHTML = '';
        descTextarea.value = task.value || '';

        // Focus and position cursor at end
        descTextarea.focus();
        const len = descTextarea.value.length;
        descTextarea.setSelectionRange(len, len);
    }, 100);
}

function closeEditModal() {
    const modal = document.getElementById('edit-modal');
    modal.classList.remove('active');
    currentEditingCard = null;
}

function saveTaskEdit() {
    if (!currentEditingCard) return;

    const { stageIndex, subIndex } = currentEditingCard;
    const task = stages[stageIndex].substages[subIndex];

    task.name = document.getElementById('edit-task-name').value;
    task.type = document.getElementById('edit-task-type').value;
    task.value = document.getElementById('edit-task-desc').value;
    task.marks = parseInt(document.getElementById('edit-task-marks').value) || 0;

    closeEditModal();
    renderTabs();
}

// Initial UI Update
updateUI();

// Document Ready
// Document Ready
document.addEventListener('DOMContentLoaded', () => {
    console.log("Professor Portal Loaded");

    // Check role, but strictly enforcing it might break dev flow if not set
    const role = localStorage.getItem('user_role');
    if (role !== 'professor') {
        console.warn("User role is not professor:", role);
    }

    loadUserInfo();

    // --- DEBUG: Load del.json functionality ---
    const debugBtn = document.getElementById('load-debug-btn');
    if (debugBtn) {
        debugBtn.addEventListener('click', async () => {
            const statusText = document.getElementById('upload-status');
            if (statusText) {
                statusText.innerText = 'Loading debug assignment...';
                statusText.style.color = 'var(--text-color)';
            }

            try {
                // Determined absolute path to del.json usually relative to where electron started
                // We use 'chell.json' now for the robust structure
                const response = await ipcRenderer.invoke('load-debug-assignment', 'chell.json');
                console.log("Debug Response:", response);

                if (response.success) {
                    // Directly set the stages to global state
                    stages = response.data.substages; // The parser's new "substages" property (was tasks)
                    // Actually parser returns assignment -> stages. 
                    // And each stage has substages.
                    // Wait, `stages` variable in app.js is the list of stages.
                    // result.data is the assignment object.
                    stages = response.data.stages;

                    // Update Metadata UI
                    const titleInput = document.getElementById('assign-title');
                    const descInput = document.getElementById('assign-desc');

                    if (titleInput) titleInput.value = response.data.title;
                    if (descInput) descInput.value = response.data.description;

                    // Constraints
                    if (response.data.constraints) {
                        const noCopy = document.getElementById('no-copy-paste');
                        const noSel = document.getElementById('no-selection');
                        if (noCopy) noCopy.checked = response.data.constraints.noCopyPaste;
                        if (noSel) noSel.checked = response.data.constraints.noSelection;
                    }

                    renderTabs(); // Re-render the cards (renderTabs is the correct function name)

                    if (statusText) {
                        statusText.innerText = '✅ Debug Loaded & Saved!';
                        statusText.style.color = 'var(--success-color)';
                    }
                    alert("Debug Assignment Loaded Successfully!");
                } else {
                    if (statusText) statusText.innerText = 'Error loading debug.';
                    alert("Error: " + response.error);
                }
            } catch (err) {
                console.error(err);
                alert("IPC Error: " + err.message);
            }
        });
    }
    // ------------------------------------------

    // Modal Background Click Handlers
    const setupModalClose = (modalId, closeFn) => {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) closeFn();
            });
            const content = modal.querySelector('.modal-content');
            if (content) {
                content.addEventListener('click', (e) => e.stopPropagation());
            }
        }
    };

    setupModalClose('edit-modal', closeEditModal);
    setupModalClose('ai-prompt-modal', closeAIPromptModal);

    // File Upload Handler
    const fileInput = document.getElementById('pdf-upload');
    const statusText = document.getElementById('upload-status');

    // Note: We use <label for="pdf-upload"> in HTML to trigger click automatically.

    if (fileInput) {
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            console.log("File selected:", file.name);

            if (statusText) {
                statusText.innerText = `Reading ${file.name}...`;
                statusText.style.color = 'var(--text-color)';
            }

            const reader = new FileReader();
            reader.onload = async () => {
                try {
                    if (statusText) statusText.innerText = `Parsing ${file.name}...`;
                    console.log("Buffer read. Size:", reader.result.byteLength);

                    const buffer = new Uint8Array(reader.result);
                    const apiKeyInput = document.getElementById('gemini-api-key');
                    const apiKey = apiKeyInput ? apiKeyInput.value : null;

                    console.log("Sending to backend...");
                    if (!ipcRenderer) {
                        console.error("ipcRenderer is undefined");
                        throw new Error("ipcRenderer missing");
                    }
                    const response = await ipcRenderer.invoke('parse-pdf', buffer, apiKey);
                    console.log("Backend response:", response);

                    if (response.success) {
                        const data = response.data;
                        window.currentAssignmentData = data;
                        statusText.innerText = "✅ Parsed successfully! Auto-filling fields...";
                        statusText.style.color = 'var(--success-color)';

                        // Auto-fill form fields
                        if (data.title) document.getElementById('assign-title').value = data.title;
                        if (data.description) document.getElementById('assign-desc').value = data.description;

                        if (data.constraints) {
                            if (data.constraints.noCopyPaste) document.getElementById('no-copy-paste').checked = true;
                            if (data.constraints.noSelection) document.getElementById('no-selection').checked = true;
                            if (data.constraints.allowPause === false) document.getElementById('allow-pause').checked = false;
                        }

                        if (data.guidelines && data.guidelines.length > 0) {
                            const descField = document.getElementById('assign-desc');
                            // Ensure guidelines aren't duplicated if re-uploading
                            const existingText = descField.value;
                            if (!existingText.includes("GUIDELINES:")) {
                                descField.value += "\n\nGUIDELINES:\n" + data.guidelines.join('\n');
                            }
                        }

                        // Rebuild Stages
                        stages = [];
                        if (data.stages) {
                            data.stages.forEach(stage => {
                                const stageData = {
                                    name: stage.name,
                                    substages: []
                                };
                                if (stage.substages) {
                                    stage.substages.forEach(sub => {
                                        stageData.substages.push({
                                            id: Date.now() + Math.random(),
                                            name: sub.name || 'Untitled Task',
                                            type: sub.type || 'open-ended',
                                            value: sub.value || '',
                                            marks: sub.marks || 0
                                        });
                                    });
                                }
                                stages.push(stageData);
                            });
                            currentStageIndex = 0;
                            renderTabs();
                        } else if (data.questions) {
                            // Fallback for flat structure
                            stages = [{
                                name: 'General',
                                substages: data.questions.map(q => ({
                                    id: Date.now() + Math.random(),
                                    name: q.text || 'Question',
                                    type: q.type || 'open-ended',
                                    value: q.text || '',
                                    marks: 0
                                }))
                            }];
                            currentStageIndex = 0;
                            renderTabs();
                        }

                    } else {
                        statusText.innerText = "Error parsing file: " + response.error;
                        statusText.style.color = 'var(--accent-color)';
                        console.error("Parse failure:", response.error);
                    }
                } catch (err) {
                    console.error("Upload handler error:", err);
                    statusText.innerText = "System Error: " + err.message;
                    statusText.style.color = 'var(--accent-color)';
                }
            };
            reader.onerror = () => {
                statusText.innerText = "Error reading file";
                console.error("FileReader error");
            };
            reader.readAsArrayBuffer(file);
        });
    } else {
        console.error("PDF upload input not found in DOM");
    }

    // View Navigation & Sidebar
    const views = {
        'dashboard': document.getElementById('view-create'),
        'my-assignments': document.getElementById('view-my-assignments'),
        'analytics': document.getElementById('view-analytics'),
        'submissions': document.getElementById('view-submissions-list'),
        'grading': document.getElementById('view-grading')
    };

    window.showSection = (sectionId) => {
        Object.values(views).forEach(view => {
            if (view) view.style.display = 'none';
        });
        if (views[sectionId]) views[sectionId].style.display = 'block';
    };

    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => {
            document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            Object.values(views).forEach(view => {
                if (view) view.style.display = 'none';
            });

            const text = item.querySelector('.nav-text').innerText;
            if (text === 'Dashboard') {
                if (views['dashboard']) views['dashboard'].style.display = 'block';
            } else if (text === 'My Assignments') {
                if (views['my-assignments']) {
                    views['my-assignments'].style.display = 'block';
                    loadProfessorAssignments('active');
                }
            } else if (text === 'Student Analytics') {
                if (views['analytics']) {
                    views['analytics'].style.display = 'block';
                    loadProfessorAssignments('past');
                }
            }
        });
    });

    async function loadProfessorAssignments(filter) {
        const assignments = await ipcRenderer.invoke('get-assignments');
        const containerId = filter === 'active' ? 'my-assignments-list' : 'analytics-list';
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = '';
        const now = new Date();

        const filtered = assignments.filter(a => {
            const deadline = a.deadline ? new Date(a.deadline) : null;
            if (!deadline) return filter === 'active';
            return filter === 'active' ? deadline > now : deadline < now;
        });

        // Update stats
        if (filter === 'active') {
            const activeCount = document.getElementById('active-count');
            const submissionsCount = document.getElementById('submissions-count');
            if (activeCount) activeCount.textContent = filtered.length;
            if (submissionsCount) submissionsCount.textContent = filtered.reduce((acc, a) => acc + (a.submissions || 0), 0);
        } else {
            const pastCount = document.getElementById('past-count');
            const gradedCount = document.getElementById('graded-count');
            if (pastCount) pastCount.textContent = filtered.length;
            if (gradedCount) gradedCount.textContent = filtered.filter(a => a.graded).length;
        }

        if (filtered.length === 0) {
            container.innerHTML = `
                <div class="empty-assignments">
                    <div class="empty-icon">📚</div>
                    <p class="empty-text">No ${filter === 'active' ? 'active' : 'past'} assignments found</p>
                    <p class="empty-subtext">${filter === 'active' ? 'Create a new assignment to get started' : 'Completed assignments will appear here'}</p>
                </div>
            `;
            return;
        }

        filtered.forEach(a => {
            const card = document.createElement('div');
            card.className = 'prof-assignment-card';

            const deadline = a.deadline ? new Date(a.deadline) : null;
            const daysLeft = deadline ? Math.ceil((deadline - now) / (1000 * 60 * 60 * 24)) : null;
            const isUrgent = daysLeft !== null && daysLeft <= 3 && daysLeft >= 0;

            const stagesCount = a.stages ? a.stages.length : 0;
            const totalTasks = a.stages ? a.stages.reduce((sum, stage) => sum + (stage.substages ? stage.substages.length : 0), 0) : 0;

            card.innerHTML = `
                <div class="prof-card-header">
                    <h3 class="prof-card-title">${a.title || 'Untitled Assignment'}</h3>
                    <div class="prof-card-meta">
                        ${deadline ? `
                            <div class="prof-meta-item ${isUrgent ? 'urgent' : ''}">
                                <span class="prof-meta-icon">📅</span>
                                <span>${isUrgent ? '⚠️ ' : ''}Due: ${deadline.toLocaleDateString()}</span>
                            </div>
                        ` : ''}
                        ${daysLeft !== null && daysLeft >= 0 ? `
                            <div class="prof-meta-item ${isUrgent ? 'urgent' : ''}">
                                <span class="prof-meta-icon">⏰</span>
                                <span>${daysLeft} day${daysLeft !== 1 ? 's' : ''} left</span>
                            </div>
                        ` : ''}
                        <div class="prof-meta-item">
                            <span class="prof-meta-icon">📝</span>
                            <span>Created: ${new Date(a.created_at).toLocaleDateString()}</span>
                        </div>
                    </div>
                </div>
                
                <div class="prof-card-body">
                    ${a.description ? `
                        <p class="prof-card-description">${a.description}</p>
                    ` : ''}
                    
                    <div class="prof-card-stats">
                        <div class="prof-stat-item">
                            <span class="prof-stat-value">${stagesCount}</span>
                            <span class="prof-stat-label">Stages</span>
                        </div>
                        <div class="prof-stat-item">
                            <span class="prof-stat-value">${totalTasks}</span>
                            <span class="prof-stat-label">Tasks</span>
                        </div>
                        <div class="prof-stat-item">
                            <span class="prof-stat-value">${a.submissions || 0}</span>
                            <span class="prof-stat-label">Submissions</span>
                        </div>
                    </div>
                </div>
                
                <div class="prof-card-footer">
                    <button class="prof-btn prof-btn-primary" onclick="viewSubmissions('${a.id}')">
                        <span>🎓</span> ${filter === 'active' ? 'View Submissions' : 'Grade'}
                    </button>
                    ${filter === 'active' ? `
                        <button class="prof-btn prof-btn-secondary" onclick="editAssignment('${a.id}')">
                            <span>✏️</span> Edit
                        </button>
                    ` : ''}
                    <button class="prof-btn prof-btn-secondary" onclick="exportAssignment('${a.id}')">
                        <span>💾</span> Export
                    </button>
                </div>
            `;
            container.appendChild(card);
        });
    }

    // --- GRADING & SUBMISSIONS LOGIC ---

    // View Submissions List for an Assignment
    window.viewSubmissions = async function (assignmentId) {
        showSection('submissions');

        const container = document.getElementById('submissions-container');
        const titleEl = document.getElementById('submissions-title');

        container.innerHTML = '<div class="loading-placeholder"><div class="loading-spinner"></div><p>Loading submissions...</p></div>';

        try {
            // Get Assignment Details
            const assignments = await ipcRenderer.invoke('get-assignments');
            const assignment = assignments.find(a => a.id === assignmentId);

            if (assignment) {
                titleEl.textContent = `Submissions: ${assignment.title}`;
            }

            // Get Final Submissions
            let submissions = await ipcRenderer.invoke('get-final-submissions', { assignmentId });

            // --- DUMMY DATA GENERATION IF EMPTY ---
            if (!submissions || submissions.length === 0) {
                console.log("No submissions found, generating dummy data for demo...");

                // Create a dummy completed assignment if needed
                const dummyStudentId = 'student_dummy_' + Date.now();
                const dummySubmission = {
                    studentId: '2023001',
                    assignmentId: assignmentId,
                    submittedAt: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
                    stages: assignment.stages ? assignment.stages.map(stage => ({
                        stageId: stage.id || 1,
                        stageTitle: stage.name,
                        status: 'completed',
                        tasks: stage.substages ? stage.substages.map(sub => ({
                            taskId: sub.id,
                            name: sub.name,
                            type: sub.type,
                            value: sub.type === 'code' ?
                                '// Student solution\nfunction solve() {\n  return "Perfect solution";\n}' :
                                'This is my answer to the question.',
                            marks: sub.marks
                        })) : []
                    })) : []
                };

                // Add to list strictly for display (or save it if preferred)
                submissions = [dummySubmission];

                // Save it for persistence during this demo session
                // await ipcRenderer.invoke('save-final-submission', dummySubmission);
            }
            // --------------------------------------

            container.innerHTML = '';

            if (submissions.length === 0) {
                container.innerHTML = `
                    <div class="empty-state">
                        <p>No submissions yet for this assignment.</p>
                    </div>
                `;
                return;
            }

            submissions.forEach(sub => {
                const card = document.createElement('div');
                card.className = 'submission-card';
                const date = new Date(sub.submittedAt).toLocaleDateString();
                const time = new Date(sub.submittedAt).toLocaleTimeString();

                card.innerHTML = `
                    <div class="submission-header">
                        <div class="sub-avatar">S</div>
                        <div class="sub-info">
                            <h3>Student ID: ${sub.studentId}</h3>
                            <p>Submitted: ${date} at ${time}</p>
                        </div>
                    </div>
                    <div class="submission-meta">
                        <span class="submission-status">Completed</span>
                        <span>View Details →</span>
                    </div>
                `;

                card.onclick = () => openGradingView(sub, assignment);
                container.appendChild(card);
            });

        } catch (e) {
            console.error("Error loading submissions:", e);
            container.innerHTML = `<p class="error-msg">Error loading submissions: ${e.message}</p>`;
        }
    };



    // Open Grading Interface
    window.openGradingView = function (submission, assignment) {
        showSection('grading');
        window.currentSubmission = submission;
        window.gradingDraft = {}; // Reset drafts
        document.getElementById('total-grade-display').textContent = "0";

        // Update Header
        const infoEl = document.getElementById('grading-student-info');
        infoEl.style.display = 'flex';
        infoEl.style.alignItems = 'center';
        infoEl.style.gap = '12px';
        infoEl.innerHTML = `
            <div class="sub-avatar" style="width: 40px; height: 40px; font-size: 16px; background: linear-gradient(135deg, #FF6B6B, #FF8E53);">S</div>
            <div>
                <h3 style="font-size: 16px; margin:0; color: white;">${submission.studentId}</h3>
                <p style="font-size: 12px; color: var(--text-muted); margin: 2px 0 0 0;">${assignment.title}</p>
            </div>
        `;

        // Render Navigation (Stages)
        const navContainer = document.getElementById('grading-nav');
        navContainer.innerHTML = '';

        const assignmentStages = assignment.stages || [];
        const submissionStages = submission.stages || [];

        assignmentStages.forEach((stage, sIdx) => {
            // Find corresponding stage in submission by matching stageId (1-based)
            const subStage = submissionStages.find(s => s.stageId === (sIdx + 1));

            // Calculate max marks for stage
            const maxMarks = (stage.substages || []).reduce((acc, t) => acc + (t.marks || 0), 0);

            const navItem = document.createElement('div');
            navItem.className = 'grading-nav-item'; // Re-using styles
            navItem.innerHTML = `
                <div class="grading-nav-title">${stage.name || `Stage ${sIdx + 1}`}</div>
                <div class="grading-nav-type">Max: ${maxMarks} pts</div>
            `;

            navItem.onclick = () => loadGradingStage(stage, subStage, navItem, sIdx + 1);
            navContainer.appendChild(navItem);

            // Load first stage by default
            if (sIdx === 0) {
                loadGradingStage(stage, subStage, navItem, sIdx + 1);
            }
        });
    };

    function loadGradingStage(stage, subStage, navItem, stageIndex) {
        // Highlight active
        document.querySelectorAll('.grading-nav-item').forEach(el => el.classList.remove('active'));
        if (navItem) navItem.classList.add('active');

        const contentArea = document.getElementById('grading-content');
        contentArea.innerHTML = ''; // Clear previous

        // Render Stage Header
        const header = document.createElement('div');
        header.innerHTML = `<h2 style="color:white; border-bottom:1px solid #444; padding-bottom:10px; margin-bottom:20px;">${stage.name}</h2>`;
        contentArea.appendChild(header);

        // Render Tasks
        const tasks = stage.substages || [];
        tasks.forEach((task, tIdx) => {
            // Find student answer from submission data
            let studentAnswer = 'No answer provided.';
            const taskId = tIdx + 1; // Task IDs are 1-based

            console.log(`Task ${taskId} (${task.name}):`, {
                type: task.type,
                subStage: subStage,
                hasVivaAnswers: subStage?.vivaAnswers ? 'yes' : 'no',
                hasCode: subStage?.code ? 'yes' : 'no'
            });

            if (subStage) {
                // Check for viva answers (open-ended questions)
                if (subStage.vivaAnswers && Array.isArray(subStage.vivaAnswers)) {
                    const vivaAnswer = subStage.vivaAnswers.find(a => a.taskId === taskId);
                    if (vivaAnswer && vivaAnswer.answer) {
                        studentAnswer = vivaAnswer.answer;
                        console.log(`  -> Found viva answer (${studentAnswer.length} chars)`);
                    }
                }

                // Check for code submissions
                if (subStage.code && typeof subStage.code === 'object') {
                    const codeData = subStage.code[taskId];
                    console.log(`  -> Checking code for taskId ${taskId}:`, codeData);
                    if (codeData && typeof codeData === 'object') {
                        // Code is stored as {filename: code}
                        const codeEntries = Object.entries(codeData);
                        if (codeEntries.length > 0) {
                            // Store filename for language detection
                            task._studentCodeFile = codeEntries[0][0];

                            // Combine all files if multiple
                            studentAnswer = codeEntries.map(([filename, code]) =>
                                codeEntries.length > 1 ? `// File: ${filename}\n${code}` : code
                            ).join('\n\n');
                            console.log(`  -> Found code (${studentAnswer.length} chars)`);
                        }
                    }
                }
            }

            // Render Task View (Read Only)
            const taskDiv = document.createElement('div');
            taskDiv.className = 'task-viewer';
            taskDiv.style.marginBottom = "30px";

            let answerHtml = '';
            if (task.type === 'code' || task.type === 'coding') {
                // Generate unique IDs for this task's terminal
                const terminalId = `term-${stageIndex}-${taskId}`;
                const statusId = `status-${stageIndex}-${taskId}`;
                const codeEditorId = `code-editor-${stageIndex}-${taskId}`;

                answerHtml = `
                    <div class="answer-section">
                        <div style="display:flex; justify-content:space-between; margin-bottom:10px; align-items:center;">
                            <span style="color:#aaa; font-weight: 500;">Student Code:</span>
                            <button class="btn btn-sm btn-primary" style="padding: 6px 16px; font-size: 0.85rem; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border: none; border-radius: 6px; cursor: pointer; transition: transform 0.2s;" 
                                onmouseover="this.style.transform='scale(1.05)'" 
                                onmouseout="this.style.transform='scale(1)'"
                                onclick="runStudentCode_${stageIndex}_${taskId}()">
                                ▶️ Run Code
                            </button>
                        </div>
                        <div id="${codeEditorId}" style="border: 1px solid #333; border-radius: 8px 8px 0 0; overflow: hidden;"></div>
                        
                        <!-- Terminal Area -->
                        <div style="background: #1e1e1e; border: 1px solid #333; border-top: none; border-radius: 0 0 8px 8px; padding: 12px; font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace; font-size: 0.9rem;">
                            <div style="display: flex; justify-content: space-between; border-bottom: 1px solid #333; padding-bottom: 8px; margin-bottom: 8px;">
                                <span style="color: #888; font-size: 0.85rem; font-weight: 500;">⚡ TERMINAL OUTPUT</span>
                                <span id="${statusId}" style="color: #666; font-size: 0.85rem;">Ready</span>
                            </div>
                            <div id="${terminalId}" style="min-height: 120px; max-height: 300px; overflow-y: auto; color: #ccc; line-height: 1.5;">
                                <div style="color: #555;">→ Click "Run Code" to execute...</div>
                            </div>
                        </div>
                    </div>`;
            } else {
                answerHtml = `
                    <div style="background:rgba(255,255,255,0.05); padding:15px; border-radius:6px;">
                        ${studentAnswer}
                    </div>`;
            }

            taskDiv.innerHTML = `
                <h4 style="color:var(--primary-color); margin-bottom:5px;">${task.name} <span style="font-size:0.8em; color:#888;">(${task.marks} pts)</span></h4>
                <div style="margin-bottom:10px; font-size:0.9em; color:#bbb;">${task.value || task.description || ''}</div>
                ${answerHtml}
             `;
            contentArea.appendChild(taskDiv);

            // Initialize CodeMirror for code tasks
            if (task.type === 'code' || task.type === 'coding') {
                const codeEditorId = `code-editor-${stageIndex}-${taskId}`;
                const terminalId = `term-${stageIndex}-${taskId}`;
                const statusId = `status-${stageIndex}-${taskId}`;

                setTimeout(() => {
                    const editorElement = document.getElementById(codeEditorId);
                    console.log('Initializing CodeMirror:', codeEditorId, editorElement ? 'found' : 'NOT FOUND');
                    console.log('CodeMirror available:', typeof CodeMirror !== 'undefined');
                    console.log('Student answer length:', studentAnswer.length);

                    if (editorElement) {
                        if (typeof CodeMirror !== 'undefined') {
                            try {
                                const mode = getCodeMirrorMode(task._studentCodeFile || task.type || 'python');
                                const editor = CodeMirror(editorElement, {
                                    value: studentAnswer,
                                    mode: mode,
                                    theme: 'monokai',
                                    lineNumbers: true,
                                    readOnly: true,
                                    lineWrapping: true,
                                    viewportMargin: Infinity
                                });

                                // Store code and create run function
                                window[`runStudentCode_${stageIndex}_${taskId}`] = function () {
                                    runStudentCode(editor.getValue(), terminalId, statusId);
                                };
                                console.log('CodeMirror initialized successfully');
                            } catch (e) {
                                console.error('CodeMirror error:', e);
                                // Fallback to plain pre/code
                                editorElement.innerHTML = `<pre style="background:#272822; color:#f8f8f2; padding:15px; border-radius:8px; overflow:auto; margin:0; max-height:500px;"><code>${studentAnswer.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre>`;
                                window[`runStudentCode_${stageIndex}_${taskId}`] = function () {
                                    runStudentCode(studentAnswer, terminalId, statusId);
                                };
                            }
                        } else {
                            console.warn('CodeMirror not loaded, using fallback');
                            // Fallback to plain pre/code
                            editorElement.innerHTML = `<pre style="background:#272822; color:#f8f8f2; padding:15px; border-radius:8px; overflow:auto; margin:0; max-height:500px; line-height:1.6; font-family: monospace; font-size:14px;"><code>${studentAnswer.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre>`;
                            window[`runStudentCode_${stageIndex}_${taskId}`] = function () {
                                runStudentCode(studentAnswer, terminalId, statusId);
                            };
                        }
                    }
                }, 100);
            }
        });

        // Render Stage Grading Box
        const maxMarks = tasks.reduce((acc, t) => acc + (t.marks || 0), 0);
        const stageId = 'stage_' + stageIndex; // Use 1-based stageIndex

        const gradingBox = document.createElement('div');
        gradingBox.className = 'grade-input-section';
        gradingBox.style.marginTop = "40px";
        gradingBox.style.borderTop = "2px solid #444";
        gradingBox.style.paddingTop = "20px";

        gradingBox.innerHTML = `
            <h3 style="color:#fca311; margin-bottom:15px;">Grade for ${stage.name}</h3>
            
            <label style="display:block; margin-bottom:5px;">Score (Max: ${maxMarks})</label>
            <input type="number" max="${maxMarks}" min="0" placeholder="0" 
                   id="grade-stage-${stageId}"
                   value="${(window.gradingDraft && window.gradingDraft[stageId] && window.gradingDraft[stageId].score) || ''}"
                   oninput="updateDraftGrade('${stageId}', 'score', this.value)"
                   style="background:rgba(0,0,0,0.3); border:1px solid #444; color:white; padding:12px; border-radius:4px; width:150px; font-size:1.2rem;">
            
            <br><br>
            
            <label style="display:block; margin-bottom:5px;">Feedback</label>
            <textarea rows="4" placeholder="Feedback for this stage..." 
                      id="feedback-stage-${stageId}"
                      oninput="updateDraftGrade('${stageId}', 'feedback', this.value)"
                      style="width:100%; background:rgba(0,0,0,0.3); border:1px solid #444; color:white; padding:12px; border-radius:4px;">${(window.gradingDraft && window.gradingDraft[stageId] && window.gradingDraft[stageId].feedback) || ''}</textarea>
        `;
        contentArea.appendChild(gradingBox);
    }

    // Helper to store draft grades in memory while navigating tasks
    window.updateDraftGrade = function (taskId, field, value) {
        if (!window.gradingDraft) window.gradingDraft = {};
        if (!window.gradingDraft[taskId]) window.gradingDraft[taskId] = {};

        window.gradingDraft[taskId][field] = value;

        // Calculate total
        calculateTotalScore();
    };

    function calculateTotalScore() {
        if (!window.gradingDraft) return;
        let total = 0;
        Object.values(window.gradingDraft).forEach(g => {
            if (g.score) total += parseFloat(g.score);
        });
        document.getElementById('total-grade-display').textContent = total;
    }

    // Submit Grade Handler
    const submitGradeBtn = document.getElementById('submit-grade-btn');
    if (submitGradeBtn) {
        console.log("Submit Grade Button Found, attaching listener.");

        submitGradeBtn.onclick = async () => {
            console.log("Submit Grade Clicked");

            if (!window.currentSubmission) {
                alert("Error: No submission loaded.");
                return;
            }

            // Calculate total one last time
            calculateTotalScore();

            const totalScore = parseFloat(document.getElementById('total-grade-display').textContent) || 0;

            // Create custom feedback modal instead of prompt
            const modalHTML = `
                <div id="feedback-modal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 10000;">
                    <div style="background: var(--bg-secondary); padding: 30px; border-radius: 12px; max-width: 500px; width: 90%; border: 1px solid var(--glass-border);">
                        <h3 style="color: white; margin-bottom: 15px;">Overall Feedback</h3>
                        <textarea id="feedback-input" rows="4" placeholder="Enter overall feedback for the student..." style="width: 100%; background: rgba(0,0,0,0.3); border: 1px solid #444; color: white; padding: 12px; border-radius: 8px; font-family: inherit; resize: vertical;">Well done</textarea>
                        <div style="display: flex; gap: 10px; margin-top: 20px; justify-content: flex-end;">
                            <button onclick="document.getElementById('feedback-modal').remove()" style="padding: 10px 20px; background: #555; color: white; border: none; border-radius: 6px; cursor: pointer;">Cancel</button>
                            <button id="submit-feedback-btn" style="padding: 10px 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">Submit Grade</button>
                        </div>
                    </div>
                </div>
            `;

            document.body.insertAdjacentHTML('beforeend', modalHTML);
            document.getElementById('feedback-input').focus();
            document.getElementById('feedback-input').select();

            document.getElementById('submit-feedback-btn').onclick = async function () {
                const overallFeedback = document.getElementById('feedback-input').value;
                document.getElementById('feedback-modal').remove();

                const payload = {
                    assignmentId: window.currentSubmission.assignmentId,
                    studentId: window.currentSubmission.studentId,
                    grade: totalScore,
                    feedback: overallFeedback || "Graded",
                    gradedAt: new Date().toISOString(),
                    details: window.gradingDraft || {}
                };

                try {
                    const result = await ipcRenderer.invoke('save-grade', payload);
                    if (result.success) {
                        // Show Success Modal
                        const successModal = document.createElement('div');
                        successModal.style.cssText = `
                        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                        background: rgba(0,0,0,0.85); backdrop-filter: blur(5px);
                        display: flex; justify-content: center; align-items: center; z-index: 10000;
                    `;
                        successModal.innerHTML = `
                        <div style="background: #1e1e2e; padding: 40px; border-radius: 12px; border: 1px solid #4ecdc4; text-align: center; box-shadow: 0 0 50px rgba(78, 205, 196, 0.2); animation: popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);">
                            <div style="font-size: 4rem; margin-bottom: 20px;">🎉</div>
                            <h2 style="color: #4ecdc4; margin-bottom: 10px;">Assignment Graded!</h2>
                            <p style="color: #bbb; margin-bottom: 30px;">The grades and feedback have been sent to the student.</p>
                            <button class="btn btn-primary" style="padding: 10px 30px; font-size: 1.1rem;" onclick="this.closest('div').parentElement.remove(); window.backToSubmissions();">
                                Return to Dashboard
                            </button>
                        </div>
                        <style>@keyframes popIn { from { transform: scale(0.8); opacity: 0; } to { transform: scale(1); opacity: 1; } }</style>
                    `;
                        document.body.appendChild(successModal);

                    } else {
                        alert("Error saving grades: " + result.error);
                    }
                } catch (e) {
                    alert("System Error: " + e.message);
                }
            };
        };
    }

    window.runStudentCode = function (code, terminalId, statusId) {
        if (!code || code === 'No answer provided.') {
            alert("No code to run!");
            return;
        }

        const terminal = document.getElementById(terminalId);
        const status = document.getElementById(statusId);

        if (!terminal || !status) {
            console.error("Terminal or status element not found", terminalId, statusId);
            return;
        }

        status.innerText = "Running...";
        status.style.color = "#fca311";
        terminal.innerHTML += `<div style="color: #ccc;">> Execution started...</div>`;

        try {
            // Send to backend via IPC
            ipcRenderer.send('run-code', { code, language: 'python' });

            const handler = (event, response) => {
                if (response.error) {
                    status.innerText = "Error";
                    status.style.color = "#ff6b6b";
                    terminal.innerHTML += `<div style="color: #ff6b6b;">${response.error}</div>`;
                } else {
                    status.innerText = "Completed";
                    status.style.color = "#6fcf97";
                    const outputLines = (response.output || "").split('\n').map(line =>
                        `<div>${line}</div>`
                    ).join('');
                    terminal.innerHTML += `<div style="color: #fff;">${outputLines}</div>`;
                }
                terminal.innerHTML += `<div style="color: #555;">=== Finished ===</div>`;
                terminal.scrollTop = terminal.scrollHeight;

                ipcRenderer.removeListener('code-output', handler);
            };

            ipcRenderer.on('code-output', handler);

        } catch (e) {
            status.innerText = "Failed";
            status.style.color = "#ff6b6b";
            terminal.innerHTML += `<div style="color: #ff6b6b;">System Error: ${e.message}</div>`;
        }
    };

    window.backToSubmissions = function () {
        // ID in index.html is 'view-submissions-list'
        if (typeof showSection === 'function') {
            showSection('view-submissions-list');
        } else {
            // Fallback if showSection logic is hidden/different
            document.querySelectorAll('.view-section').forEach(el => el.style.display = 'none');
            const target = document.getElementById('view-submissions-list');
            if (target) target.style.display = 'block';
        }
    };

    // View Assignment Details Modal
    window.viewAssignmentDetails = async function (id) {
        const assignments = await ipcRenderer.invoke('get-assignments');
        const assignment = assignments.find(a => a.id === id);

        if (!assignment) {
            alert('Assignment not found');
            return;
        }

        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.id = 'details-modal';

        const stagesInfo = assignment.stages ? assignment.stages.map((stage, idx) => `
            <div style="margin-bottom: 20px; padding: 15px; background: rgba(255,255,255,0.05); border-radius: 8px;">
                <h4 style="color: var(--primary-color); margin-bottom: 10px;">Stage ${idx + 1}: ${stage.name}</h4>
                ${stage.substages ? stage.substages.map((sub, subIdx) => `
                    <div style="margin-left: 20px; margin-bottom: 10px; padding: 10px; background: rgba(0,0,0,0.2); border-radius: 6px;">
                        <strong>${subIdx + 1}. ${sub.name}</strong> 
                        <span style="background: linear-gradient(135deg, #667eea, #764ba2); padding: 2px 8px; border-radius: 12px; font-size: 0.7rem; margin-left: 10px;">${sub.type}</span>
                        <span style="background: rgba(255, 217, 61, 0.2); padding: 2px 8px; border-radius: 12px; font-size: 0.7rem; margin-left: 5px; color: #ffd93d;">${sub.marks} pts</span>
                        <p style="margin-top: 8px; color: #ccc; font-size: 0.9rem;">${sub.value || 'No description'}</p>
                    </div>
                `).join('') : '<p style="margin-left: 20px; color: #888;">No tasks</p>'}
            </div>
        `).join('') : '<p>No stages defined</p>';

        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px; max-height: 85vh; overflow-y: auto;">
                <div class="modal-header">
                    <h3>Assignment Details</h3>
                    <button class="modal-close" onclick="closeDetailsModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <div style="margin-bottom: 20px;">
                        <h2 style="color: var(--primary-color); margin-bottom: 10px;">${assignment.title}</h2>
                        <p style="color: #aaa; margin-bottom: 20px;">${assignment.description || 'No description'}</p>
                    </div>
                    
                    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin-bottom: 25px;">
                        <div style="padding: 15px; background: rgba(255,255,255,0.05); border-radius: 8px;">
                            <span style="color: #888; font-size: 0.85rem;">Created</span>
                            <p style="font-weight: 600; color: white; margin-top: 5px;">${new Date(assignment.created_at).toLocaleString()}</p>
                        </div>
                        <div style="padding: 15px; background: rgba(255,255,255,0.05); border-radius: 8px;">
                            <span style="color: #888; font-size: 0.85rem;">Deadline</span>
                            <p style="font-weight: 600; color: white; margin-top: 5px;">${assignment.deadline ? new Date(assignment.deadline).toLocaleString() : 'No deadline'}</p>
                        </div>
                        <div style="padding: 15px; background: rgba(255,255,255,0.05); border-radius: 8px;">
                            <span style="color: #888; font-size: 0.85rem;">Total Stages</span>
                            <p style="font-weight: 600; color: white; margin-top: 5px;">${assignment.stages ? assignment.stages.length : 0}</p>
                        </div>
                        <div style="padding: 15px; background: rgba(255,255,255,0.05); border-radius: 8px;">
                            <span style="color: #888; font-size: 0.85rem;">Submissions</span>
                            <p style="font-weight: 600; color: white; margin-top: 5px;">${assignment.submissions || 0}</p>
                        </div>
                    </div>
                    
                    <h3 style="color: var(--primary-color); margin-bottom: 15px;">Constraints</h3>
                    <div style="margin-bottom: 25px; padding: 15px; background: rgba(255,255,255,0.05); border-radius: 8px;">
                        <p>🚫 Copy/Paste: ${assignment.constraints?.noCopyPaste ? 'Disabled' : 'Enabled'}</p>
                        <p>🖱️ Selection: ${assignment.constraints?.noSelection ? 'Disabled' : 'Enabled'}</p>
                        <p>⏸️ Pause/Resume: ${assignment.constraints?.allowPause ? 'Allowed' : 'Not Allowed'}</p>
                    </div>
                    
                    <h3 style="color: var(--primary-color); margin-bottom: 15px;">Stages & Tasks</h3>
                    ${stagesInfo}
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeDetailsModal()">Close</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    };

    window.closeDetailsModal = function () {
        const modal = document.getElementById('details-modal');
        if (modal) {
            modal.remove();
        }
    };

    window.editAssignment = async function (id) {
        const assignments = await ipcRenderer.invoke('get-assignments');
        const assignment = assignments.find(a => a.id === id);

        if (!assignment) {
            alert('Assignment not found');
            return;
        }

        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
        document.querySelector('.nav-item').classList.add('active');

        Object.values(views).forEach(view => {
            if (view) view.style.display = 'none';
        });
        if (views['dashboard']) views['dashboard'].style.display = 'block';

        currentAssignmentId = assignment.id; // Store ID for updating

        document.getElementById('assign-title').value = assignment.title || '';
        document.getElementById('assign-desc').value = assignment.description || '';

        // Set deadline - use existing or default to 7 days from now
        let deadline = assignment.deadline;
        if (!deadline || deadline.trim() === '') {
            const defaultDeadline = new Date();
            defaultDeadline.setDate(defaultDeadline.getDate() + 7);
            deadline = defaultDeadline.toISOString();
        }
        const deadlineDate = new Date(deadline);
        const localDateTime = new Date(deadlineDate.getTime() - deadlineDate.getTimezoneOffset() * 60000)
            .toISOString().slice(0, 16);
        document.getElementById('assign-deadline').value = localDateTime;

        if (assignment.constraints) {
            document.getElementById('no-copy-paste').checked = assignment.constraints.noCopyPaste || false;
            document.getElementById('no-selection').checked = assignment.constraints.noSelection || false;
            document.getElementById('allow-pause').checked = assignment.constraints.allowPause !== false;
        }

        stages = [];
        if (assignment.stages && assignment.stages.length > 0) {
            assignment.stages.forEach(stage => {
                const stageData = {
                    name: stage.name,
                    substages: []
                };

                if (stage.substages) {
                    stage.substages.forEach(sub => {
                        stageData.substages.push({
                            id: Date.now() + Math.random(),
                            name: sub.name || 'Untitled Task',
                            type: sub.type || 'open-ended',
                            value: sub.value || '',
                            marks: sub.marks || 0
                        });
                    });
                }

                stages.push(stageData);
            });

            currentStageIndex = 0;
            renderTabs();
        }

        currentStep = 2;
        updateUI();

        alert('Assignment loaded for editing. Make your changes and click "Publish Assignment" to update.');
    };

    window.exportAssignment = async function (id) {
        const assignments = await ipcRenderer.invoke('get-assignments');
        const assignment = assignments.find(a => a.id === id);

        if (!assignment) {
            alert('Assignment not found');
            return;
        }

        const dataStr = JSON.stringify(assignment, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });

        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${assignment.title.replace(/\s+/g, '_')}_${id}.json`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        const toast = document.createElement('div');
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #4ecdc4, #44a08d);
            color: white;
            padding: 16px 24px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 10000;
            animation: slideIn 0.3s ease;
        `;
        toast.textContent = `✅ Assignment exported: ${assignment.title}`;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    };

    // Helper function to get CodeMirror mode based on file extension or language
    function getCodeMirrorMode(fileOrType) {
        if (!fileOrType) return 'python';

        const lower = fileOrType.toLowerCase();

        // Check file extension
        if (lower.endsWith('.py')) return 'python';
        if (lower.endsWith('.js')) return 'javascript';
        if (lower.endsWith('.java')) return 'text/x-java';
        if (lower.endsWith('.cpp') || lower.endsWith('.c') || lower.endsWith('.h')) return 'text/x-c++src';

        // Check type
        if (lower.includes('python')) return 'python';
        if (lower.includes('javascript') || lower.includes('js')) return 'javascript';
        if (lower.includes('java')) return 'text/x-java';
        if (lower.includes('cpp') || lower.includes('c++')) return 'text/x-c++src';
        if (lower.includes('code') || lower.includes('coding')) return 'python'; // default

        return 'python'; // default fallback
    }

    // Publish Button Handler
    const publishBtn = document.getElementById('publish-btn');
    if (publishBtn) {
        publishBtn.addEventListener('click', async () => {
            const title = document.getElementById('assign-title').value;
            const description = document.getElementById('assign-desc').value;
            const deadline = document.getElementById('assign-deadline').value;

            const constraints = {
                noCopyPaste: document.getElementById('no-copy-paste').checked,
                noSelection: document.getElementById('no-selection').checked,
                allowPause: document.getElementById('allow-pause').checked
            };

            const questions = [];
            stages.forEach(stage => {
                const stageData = {
                    name: stage.name,
                    substages: []
                };

                if (stage.substages) {
                    stage.substages.forEach(sub => {
                        stageData.substages.push({
                            name: sub.name,
                            type: sub.type,
                            value: sub.value,
                            marks: sub.marks
                        });
                    });
                }

                questions.push(stageData);
            });

            const assignmentPayload = {
                title,
                description,
                deadline,
                constraints,
                stages: questions
            };

            // Only include ID if it's a valid existing assignment
            if (currentAssignmentId && currentAssignmentId !== null) {
                assignmentPayload.id = currentAssignmentId;
            }

            // Disable button to prevent double-click
            publishBtn.disabled = true;
            publishBtn.style.opacity = '0.5';
            publishBtn.innerText = 'Publishing...';

            try {
                console.log("Publishing:", assignmentPayload);
                const result = await ipcRenderer.invoke('save-assignment', assignmentPayload);

                if (result.success) {
                    alert("Assignment Published Successfully!");
                    // Optional: redirect or reset form here if needed
                } else {
                    alert("Failed to publish: " + result.error);
                }
            } catch (error) {
                console.error("Publish Error:", error);
                alert("An unexpected error occurred: " + error.message);
            } finally {
                // Re-enable button
                publishBtn.disabled = false;
                publishBtn.style.opacity = '1';
                publishBtn.innerText = 'Publish Assignment';
            }
        });
    }
});
