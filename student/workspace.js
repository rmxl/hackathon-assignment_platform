// Sample assignment data structure
const assignmentData = {
    id: 1,
    course: "Machine Learning",
    title: "K-Nearest Neighbors (KNN) Classifier",
    description: "Implement a K-Nearest Neighbors classifier from scratch without using ML libraries.",
    stages: [
        {
            id: 1,
            title: "Setup and Algorithm Design",
            description: "Understand the KNN algorithm, distance metrics, and implement the basic data structure. Learn how KNN makes predictions based on nearest neighbors.",
            status: "completed", // Set to completed to show coding section directly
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
        },
        {
            id: 2,
            title: "Distance Calculation Implementation",
            description: "Implement distance metrics and find K nearest neighbors.",
            status: "locked",
            vivaQuestions: [
                {
                    id: 1,
                    question: "How does the value of K affect model performance?",
                    expectedKeywords: ["overfitting", "underfitting", "bias", "variance"]
                },
                {
                    id: 2,
                    question: "What is the time complexity of KNN prediction?",
                    expectedKeywords: ["O(n)", "linear", "distance calculation"]
                }
            ],
            hints: [
                "Use sorted arrays to find K nearest neighbors",
                "Test with different K values to see the effect",
                "Consider using a heap for efficiency"
            ]
        }
    ]
};

// Monaco Editor instance
let editor = null;
let currentStageIndex = 0;
let startTime = Date.now();
let timerInterval = null;
let vivaAnswers = {};
let monacoLoaded = false;
let monacoInitAttempts = 0;

// Initialize Monaco Editor
function initMonacoEditor() {
    const editorContainer = document.getElementById('code-editor');
    if (!editorContainer) {
        console.error('Editor container not found');
        return;
    }
    
    if (typeof monaco === 'undefined') {
        monacoInitAttempts++;
        if (monacoInitAttempts > 100) { // 10 seconds timeout
            console.warn('Monaco failed to load, falling back to simple editor');
            // initSimpleEditor(); // Disable backup for now to see why it fails
            return;
        }
        console.log('Monaco not loaded yet, waiting...');
        setTimeout(initMonacoEditor, 100);
        return;
    }
    
    if (monacoLoaded) {
        console.log('Monaco already initialized');
        return;
    }
    
    // Create Monaco editor
    try {
        editor = monaco.editor.create(editorContainer, {
            value: `# Welcome to VibeCheck Assignment Workspace
# KNN Classifier Implementation

import math

def euclidean_distance(point1, point2):
    """Calculate Euclidean distance between two points"""
    # TODO: Implement distance calculation
    pass

def knn_predict(train_data, train_labels, test_point, k=3):
    """Predict label for test_point using KNN"""
    # TODO: Implement KNN prediction
    pass

# Example usage
train_data = [[1, 2], [2, 3], [3, 4], [6, 7], [7, 8], [8, 9]]
train_labels = [0, 0, 0, 1, 1, 1]
test_point = [4, 5]

print("KNN Prediction Demo")
`,
            language: 'python',
            theme: 'vs-dark',
            fontSize: 14,
            minimap: { enabled: true },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 4,
            insertSpaces: true
        });
        
        monacoLoaded = true;
        console.log('Monaco editor initialized successfully');
        setTimeout(() => {
            addConsoleMessage('Code editor ready.', 'info');
        }, 500);
    } catch (e) {
        console.error('Error creating Monaco editor:', e);
        initSimpleEditor();
    }
}

function initSimpleEditor() {
    const editorContainer = document.getElementById('code-editor');
    if (!editorContainer) return;
    
    editorContainer.innerHTML = '';
    const textarea = document.createElement('textarea');
    textarea.className = 'simple-code-editor';
    textarea.style.cssText = `
        width: 100%;
        height: 100%;
        background-color: #1e1e1e;
        color: #d4d4d4;
        font-family: 'Consolas', 'Monaco', monospace;
        font-size: 14px;
        padding: 10px;
        border: none;
        resize: none;
        outline: none;
    `;
    
    textarea.value = `# Welcome to VibeCheck Assignment Workspace
# KNN Classifier Implementation (Simple Editor)

import math

def euclidean_distance(point1, point2):
    """Calculate Euclidean distance between two points"""
    # TODO: Implement distance calculation
    pass

def knn_predict(train_data, train_labels, test_point, k=3):
    """Predict label for test_point using KNN"""
    # TODO: Implement KNN prediction
    pass

print("KNN Prediction Demo")`;
    
    editorContainer.appendChild(textarea);
    
    // Mock editor interface
    editor = {
        getValue: () => textarea.value,
        setValue: (v) => { textarea.value = v; },
        getModel: () => null,
        layout: () => {}
    };
    
    monacoLoaded = true;
    addConsoleMessage('Using simple code editor.', 'info');
}

// Load Monaco Editor
function loadMonaco() {
    if (window.monaco) {
        initMonacoEditor();
        return;
    }

    // Save Node require
    const nodeRequire = window.require;
    if (window.require) window.require = undefined;

    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/vs/loader.min.js';
    
    script.onload = () => {
        // Capture AMD require
        const amdRequire = window.require;
        // Restore Node require
        window.require = nodeRequire;

        if (amdRequire) {
            amdRequire.config({
                paths: { 'vs': 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/vs' }
            });

            window.MonacoEnvironment = {
                getWorkerUrl: function(workerId, label) {
                    return `data:text/javascript;charset=utf-8,${encodeURIComponent(`
                        self.MonacoEnvironment = {
                            baseUrl: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/'
                        };
                        importScripts('https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/vs/base/worker/workerMain.min.js');
                    `)}`;
                }
            };

            amdRequire(['vs/editor/editor.main'], function() {
                console.log('Monaco initialized via loader');
                initMonacoEditor();
            });
        }
    };
    script.onerror = () => {
         console.error("Failed to load loader.js");
         window.require = nodeRequire; // Restore just in case
         initSimpleEditor();
    };

    document.body.appendChild(script);
}

// Start loading
loadMonaco();

// Initialize the workspace
function initWorkspace() {
    console.log('=== Initializing workspace ===');
    console.log('Assignment data:', assignmentData);
    
    // Force update all elements multiple times to ensure they load
    loadAssignmentInfo();
    loadStages();
    loadCurrentStage();
    
    // Force update again after a short delay
    setTimeout(() => {
        console.log('=== Second pass initialization ===');
        loadCurrentStage();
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
    
    if (stage.status === 'active') {
        console.log('→ Stage is ACTIVE, showing viva questions');
        vivaSection.style.display = 'block';
        codingSection.style.display = 'none';
        loadVivaQuestions(stage.vivaQuestions);
    } else if (stage.status === 'completed') {
        console.log('→ Stage is COMPLETED, showing coding section');
        vivaSection.style.display = 'none';
        codingSection.style.display = 'flex';
        
        // Initialize editor after a delay
        setTimeout(() => {
            if (!monacoLoaded) {
                initMonacoEditor();
            }
        }, 500);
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
    
    questions.forEach((q, index) => {
        console.log(`Creating question ${index + 1}:`, q.question);
        const questionDiv = document.createElement('div');
        questionDiv.className = 'viva-question';
        questionDiv.innerHTML = `
            <label class="question-label">Question ${index + 1}: ${q.question}</label>
            <textarea 
                class="question-input" 
                id="viva-answer-${q.id}" 
                placeholder="Type your answer here..."
            ></textarea>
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
        answers.push({ question: q.question, answer, keywords: q.expectedKeywords });
    });
    
    // Simple keyword-based validation (in real app, use AI)
    let passed = true;
    const feedback = [];
    
    answers.forEach((ans, index) => {
        const hasKeywords = ans.keywords.some(keyword => 
            ans.answer.toLowerCase().includes(keyword.toLowerCase())
        );
        
        feedback.push({
            question: ans.question,
            answer: ans.answer,
            passed: hasKeywords,
            message: hasKeywords ? 
                "✅ Good answer! You've covered the key concepts." : 
                "⚠️ Try to include key concepts like: " + ans.keywords.join(', ')
        });
        
        if (!hasKeywords) passed = false;
    });
    
    showVivaFeedback(feedback, passed);
    
    if (passed) {
        // Unlock coding section
        setTimeout(() => {
            document.getElementById('viva-section').style.display = 'none';
            document.getElementById('coding-section').style.display = 'flex';
        }, 2000);
    }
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

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

function changeLanguage() {
    const language = document.getElementById('language-selector').value;
    
    const languageMap = {
        'cpp': 'cpp',
        'python': 'python',
        'java': 'java',
        'javascript': 'javascript'
    };
    
    const templates = {
        cpp: `// KNN Implementation in C++
#include <iostream>
#include <vector>
#include <cmath>

using namespace std;

int main() {
    cout << "KNN Classifier in C++" << endl;
    // TODO: Implement KNN
    return 0;
}`,
        python: `# KNN Implementation in Python
import math

def euclidean_distance(point1, point2):
    # TODO: Implement
    pass

def knn_predict(train_data, train_labels, test_point, k=3):
    # TODO: Implement
    pass

print("KNN Classifier in Python")`,
        java: `// KNN Implementation in Java
import java.util.*;

public class KNN {
    public static void main(String[] args) {
        System.out.println("KNN Classifier in Java");
        // TODO: Implement KNN
    }
}`,
        javascript: `// KNN Implementation in JavaScript
function euclideanDistance(point1, point2) {
    // TODO: Implement
}

function knnPredict(trainData, trainLabels, testPoint, k = 3) {
    // TODO: Implement
}

console.log("KNN Classifier in JavaScript");`
    };
    
    if (editor && templates[language]) {
        editor.setValue(templates[language]);
        if (typeof monaco !== 'undefined' && editor.getModel) {
            monaco.editor.setModelLanguage(editor.getModel(), languageMap[language]);
        }
        addConsoleMessage(`Switched to ${language.toUpperCase()}`, 'info');
    }
}

function runCode() {
    if (!editor) {
        addConsoleMessage('Error: Editor not initialized', 'error');
        return;
    }
    
    const code = editor.getValue();
    const language = document.getElementById('language-selector').value;
    
    if (!code.trim()) {
        addConsoleMessage('Error: No code to execute', 'error');
        return;
    }
    
    addConsoleMessage(`Running ${language.toUpperCase()}...`, 'info');
    
    // Check if electron IPC is available
    if (typeof require === 'undefined') {
        addConsoleMessage('Error: Electron not available', 'error');
        return;
    }
    
    try {
        const { ipcRenderer } = require('electron');
        
        // Listen for response
        ipcRenderer.once('code-execution-result', (event, result) => {
            if (result.success) {
                if (result.output) {
                    addConsoleMessage(result.output, 'output');
                }
                addConsoleMessage('✓ Execution completed successfully', 'success');
            } else {
                addConsoleMessage(result.error || 'Execution failed', 'error');
            }
        });
        
        // Send code to main process
        ipcRenderer.send('run-code', { code, language });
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
    if (editor) {
        editor.getAction('editor.action.formatDocument').run();
        addConsoleMessage('Code formatted successfully', 'success');
    }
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

// Listen for code execution results
if (typeof require !== 'undefined') {
    try {
        const { ipcRenderer } = require('electron');
        
        ipcRenderer.on('code-output', (event, data) => {
            if (data.error) {
                addConsoleMessage(data.error, 'error');
            } else {
                addConsoleMessage('Output:', 'success');
                addConsoleMessage(data.output, 'info');
            }
        });
    } catch (error) {
        console.log('Not in Electron environment or IPC not available');
    }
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
