// Professor Portal Logic
let currentStep = 1;
const totalSteps = 2;

function logout() {
    localStorage.removeItem('user_role');
    window.location.href = '../auth/login.html';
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
        nextBtn.innerText = "Finish Review";
    } else {
        nextBtn.innerText = "Next Step";
    }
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

// Dynamic Question Adding
// Dynamic Question Adding
function addQuestion(type, initialText = '', stageName = '', name = '', marks = 0) {
    const container = document.getElementById('design-questions'); // Re-using design-questions for now as the main container

    // Actually, let's look at the HTML. There are multiple containers. 
    // To respect stages, we should probably append to a single list or maintain the existing type-based separation if desirable. 
    // BUT, the user wants "stages". So let's create a visual grouping for stages.

    // For this refactor, I'll modify how questions are added.
    // I'll check if a container for the stage exists, if not create it.

    let stageContainer = document.getElementById(`stage-${stageName.replace(/\s+/g, '-')}`);
    if (!stageContainer) {
        // Create stage section
        // Get parent of existing lists
        stageContainer = document.createElement('div');
        stageContainer.id = `stage-${stageName.replace(/\s+/g, '-')}`;
        stageContainer.className = 'stage-section';
        stageContainer.innerHTML = `
            <div class="stage-header" style="margin-top: 20px; border-bottom: 1px solid #444; padding-bottom: 10px;">
                <input type="text" value="${stageName}" style="font-size: 1.2em; font-weight: bold; background: transparent; border: none; color: white;" placeholder="Stage Name">
            </div>
            <div class="stage-items"></div>
        `;
        // Insert before the existing containers or append? 
        // The existing HTML structure might need a wrapper. 
        // Let's just append to the end of the step-content.

        // Looking at updateUI, we don't know which step is which content. 
        // Let's assume we append to 'design-questions' parent for now which is likely the container.
        document.getElementById('design-questions').appendChild(stageContainer);
    }

    const itemsContainer = stageContainer.querySelector('.stage-items');

    if (!container) return; // Guard clause

    // Create a generic question card
    const card = document.createElement('div');
    card.className = 'question-card';

    // Dropdown for type
    const typeOptions = `
        <option value="debug" ${type === 'debug' ? 'selected' : ''}>Debug</option>
        <option value="open-ended" ${type === 'open-ended' ? 'selected' : ''}>Open Ended</option>
        <option value="code" ${type === 'code' ? 'selected' : ''}>Code Task</option>
    `;

    card.innerHTML = `
        <div class="stage-items" style="display: grid; grid-template-columns: 2fr 1fr; gap: 10px; margin-bottom: 10px;">
             <div class="form-group" style="margin-bottom:0;">
                <label>Substage Name</label>
                <input type="text" placeholder="e.g. Implement Function X" value="${name || ''}">
            </div>
             <div class="form-group" style="margin-bottom:0;">
                <label>Marks</label>
                <input type="number" placeholder="0" value="${marks || 0}">
            </div>
        </div>
        <div class="form-group">
             <label>Type:</label>
             <select>${typeOptions}</select>
        </div>
        <div class="form-group">
            <label>Question / Task:</label>
            <textarea rows="2" placeholder="Value...">${initialText}</textarea>
        </div>
        <div class="question-header">
            <button class="btn-outline" style="border:none; padding:5px; color:var(--accent-color)" onclick="this.parentElement.parentElement.remove()">Remove</button>
        </div>
    `;

    itemsContainer.appendChild(card);
}

// Initial UI Update
updateUI();

// Document Ready
document.addEventListener('DOMContentLoaded', () => {
    // Check auth
    const role = localStorage.getItem('user_role');
    if (role !== 'professor') {
        // window.location.href = '../auth/login.html'; 
    }

    // File Upload Handler
    const fileInput = document.getElementById('pdf-upload');
    const statusText = document.getElementById('upload-status');
    const { ipcRenderer } = require('electron');

    if (fileInput) {
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            statusText.innerText = `Reading ${file.name}...`;

            const reader = new FileReader();
            reader.onload = async () => {
                try {
                    statusText.innerText = `Parsing ${file.name}...`;
                    // Send as Uint8Array (which Electron serializes efficiently)
                    const buffer = new Uint8Array(reader.result);
                    const apiKeyInput = document.getElementById('gemini-api-key');
                    const apiKey = apiKeyInput ? apiKeyInput.value : null;

                    const response = await ipcRenderer.invoke('parse-pdf', buffer, apiKey);

                    if (response.success) {
                        const data = response.data;
                        statusText.innerText = "Parsed successfully! Auto-filling fields...";

                        // Auto-fill Title & Desc
                        if (data.title) document.getElementById('assign-title').value = data.title;
                        if (data.description) document.getElementById('assign-desc').value = data.description;

                        // Auto-fill Constraints
                        if (data.constraints.noCopyPaste) document.getElementById('no-copy-paste').checked = true;
                        if (data.constraints.noSelection) document.getElementById('no-selection').checked = true;
                        if (!data.constraints.allowPause) document.getElementById('allow-pause').checked = false;

                        // Display Guidelines
                        if (data.guidelines && data.guidelines.length > 0) {
                            const descField = document.getElementById('assign-desc');
                            descField.value += "\n\nGUIDELINES:\n" + data.guidelines.join('\n');
                        }

                        // Auto-fill Questions
                        // Clear existing?
                        document.getElementById('design-questions').innerHTML = '';

                        if (data.stages) {
                            data.stages.forEach(stage => {
                                if (stage.substages) {
                                    stage.substages.forEach(sub => {
                                        addQuestion(sub.type, sub.value, stage.name, sub.name, sub.marks);
                                    });
                                }
                            });
                        } else if (data.questions) {
                            // Fallback for old format
                            data.questions.forEach(q => {
                                addQuestion(q.type, q.text, "General");
                            });
                        }

                    } else {
                        statusText.innerText = "Error parsing file: " + response.error;
                    }
                } catch (err) {
                    console.error(err);
                    statusText.innerText = "System Error: " + err.message;
                }
            };
            reader.onerror = () => {
                statusText.innerText = "Error reading file";
            };
            reader.readAsArrayBuffer(file);
        });
    }
    // Publish Button Handler
    const publishBtn = document.getElementById('publish-btn');
    if (publishBtn) {
        publishBtn.addEventListener('click', async () => {
            const title = document.getElementById('assign-title').value;
            const description = document.getElementById('assign-desc').value;
            const constraints = {
                noCopyPaste: document.getElementById('no-copy-paste').checked,
                noSelection: document.getElementById('no-selection').checked,
                allowPause: document.getElementById('allow-pause').checked
            };

            // Collect questions/stages
            const questions = [];

            const stageSections = document.querySelectorAll('.stage-section');
            stageSections.forEach(section => {
                const stageName = section.querySelector('input').value;
                const cards = section.querySelectorAll('.question-card');

                const stageData = {
                    name: stageName,
                    substages: []
                };

                cards.forEach(card => {
                    const typeSelect = card.querySelector('select');
                    const textArea = card.querySelector('textarea');
                    const nameInput = card.querySelectorAll('input')[0]; // First input in the grid is name
                    const marksInput = card.querySelectorAll('input')[1]; // Second input in the grid is marks

                    stageData.substages.push({
                        name: nameInput ? nameInput.value : '',
                        type: typeSelect.value,
                        value: textArea.value,
                        marks: marksInput ? parseInt(marksInput.value) : 0
                    });
                });
                questions.push(stageData);
            });

            const assignmentPayload = {
                title,
                description,
                constraints,
                stages: questions
            };

            console.log("Publishing:", assignmentPayload);
            const result = await ipcRenderer.invoke('save-assignment', assignmentPayload);

            if (result.success) {
                alert("Assignment Published Successfully!");
            } else {
                alert("Failed to publish: " + result.error);
            }
        });
    }
});
