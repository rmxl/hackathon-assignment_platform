// Professor Portal Logic
let currentStep = 1;
const totalSteps = 7;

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
function addQuestion(type) {
    const containerId = `${type}-questions`;
    const container = document.getElementById(containerId);

    // Create a generic question card
    // In a real app, this would change based on 'type' (e.g., code editor vs mcq)
    const card = document.createElement('div');
    card.className = 'question-card';

    let typeLabel = "Question";
    if (type === 'design') typeLabel = "Design/Logic Task";
    if (type === 'code') typeLabel = "Coding Challenge";
    if (type === 'interpretation') typeLabel = "Scenario";

    card.innerHTML = `
        <div class="question-header">
            <strong>${typeLabel}</strong>
            <button class="btn-outline" style="border:none; padding:5px; color:var(--accent-color)" onclick="this.parentElement.parentElement.remove()">Remove</button>
        </div>
        <div class="form-group">
            <input type="text" placeholder="Question / Prompt...">
        </div>
        <div class="form-group">
            <select>
                <option>Text Input</option>
                <option>Multiple Choice</option>
                <option>Code Editor</option>
                <option>File Upload</option>
                <option>Diagram/Flowchart</option>
            </select>
        </div>
        <div class="form-group">
            <textarea rows="2" placeholder="Correct Answer / Grading Criteria / Hidden Test Cases"></textarea>
        </div>
    `;

    container.appendChild(card);
}

// Initial UI Update
updateUI();

// Document Ready
document.addEventListener('DOMContentLoaded', () => {
    // Check auth
    const role = localStorage.getItem('user_role');
    if (role !== 'professor') {
        // Simple protection, redirect back if not professor
        // window.location.href = '../auth/login.html'; 
        // commented out for dev ease currently
    }
});
