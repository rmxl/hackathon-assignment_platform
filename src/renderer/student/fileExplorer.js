/**
 * fileExplorer.js
 * File explorer component for viewing all saved files across stages and tasks
 */

class FileExplorer {
    constructor(fileManager, editorManager) {
        this.fileManager = fileManager;
        this.editorManager = editorManager;
        this.isVisible = false;
    }

    /**
     * Toggle file explorer visibility
     */
    toggle() {
        const explorer = document.getElementById('file-explorer');
        if (!explorer) return;
        
        this.isVisible = !this.isVisible;
        
        if (this.isVisible) {
            explorer.classList.add('open');
            this.refresh();
        } else {
            explorer.classList.remove('open');
        }
    }

    /**
     * Show file explorer
     */
    show() {
        const explorer = document.getElementById('file-explorer');
        if (explorer) {
            this.isVisible = true;
            explorer.classList.add('open');
            this.refresh();
        }
    }

    /**
     * Hide file explorer
     */
    hide() {
        const explorer = document.getElementById('file-explorer');
        if (explorer) {
            this.isVisible = false;
            explorer.classList.remove('open');
        }
    }

    /**
     * Refresh file tree
     */
    refresh() {
        const content = document.getElementById('explorer-content');
        if (!content) return;
        
        const allFiles = this.fileManager.getAllFiles();
        content.innerHTML = this.renderFileTree(allFiles);
    }

    /**
     * Render file tree HTML
     */
    renderFileTree(filesStructure) {
        if (Object.keys(filesStructure).length === 0) {
            return '<div style="color: #888; text-align: center; padding: 2rem;">No files yet</div>';
        }

        let html = '<div class="file-tree">';
        
        // Sort stages numerically
        const stageIds = Object.keys(filesStructure).sort((a, b) => Number(a) - Number(b));
        
        stageIds.forEach(stageId => {
            html += `
                <div class="file-tree-folder">
                    <div class="folder-header">
                        📁 Stage ${stageId}
                    </div>
                    <div class="folder-content">
            `;
            
            const tasks = filesStructure[stageId];
            const taskIds = Object.keys(tasks).sort((a, b) => Number(a) - Number(b));
            
            taskIds.forEach(taskId => {
                const files = tasks[taskId];
                
                if (files && files.length > 0) {
                    html += `
                        <div class="file-tree-subfolder">
                            <div class="subfolder-header">
                                📂 Task ${taskId}
                            </div>
                            <div class="subfolder-content">
                    `;
                    
                    files.forEach(fileData => {
                        const icon = this.getFileIcon(fileData.language || fileData.fileName);
                        const isActive = this.fileManager.activeFile === fileData.fileName &&
                                       this.fileManager.activeStage === stageId &&
                                       this.fileManager.activeTask === taskId;
                        
                        html += `
                            <div class="file-tree-item ${isActive ? 'active' : ''}" 
                                 onclick="openFileFromExplorer(${stageId}, ${taskId}, '${fileData.fileName}')">
                                ${icon} ${fileData.fileName}
                            </div>
                        `;
                    });
                    
                    html += `
                            </div>
                        </div>
                    `;
                }
            });
            
            html += `
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
        return html;
    }

    /**
     * Get icon for file type
     */
    getFileIcon(fileNameOrLanguage) {
        const icons = {
            'py': '🐍',
            'python': '🐍',
            'js': '📜',
            'javascript': '📜',
            'java': '☕',
            'cpp': '⚙️',
            'c': '⚙️',
            'ts': '📘',
            'go': '🔵',
            'rs': '🦀'
        };
        
        // Try to match by extension
        const ext = fileNameOrLanguage.split('.').pop().toLowerCase();
        if (icons[ext]) return icons[ext];
        
        // Try to match by language
        if (icons[fileNameOrLanguage.toLowerCase()]) {
            return icons[fileNameOrLanguage.toLowerCase()];
        }
        
        return '📄';
    }
}

/**
 * Global function to open file from explorer
 * This will be called from the onclick in HTML
 */
function openFileFromExplorer(stageId, taskId, fileName) {
    if (!fileManager || !editorManager) {
        console.error('Managers not initialized');
        return;
    }
    
    // Check if we need to switch stages
    if (typeof currentStageIndex !== 'undefined' && typeof assignmentData !== 'undefined') {
        const currentStageId = assignmentData.stages[currentStageIndex].id;
        if (Number(stageId) !== Number(currentStageId)) {
            // Find the index of the target stage
            const targetIndex = assignmentData.stages.findIndex(s => Number(s.id) === Number(stageId));
            if (targetIndex !== -1) {
                // Switch stage first
                if (typeof switchToStage === 'function') {
                    switchToStage(targetIndex);
                    // Wait for DOM update
                    setTimeout(() => {
                        openFileInEditor(stageId, taskId, fileName);
                    }, 500); // Give enough time for editors to initialize
                    return;
                }
            }
        }
    }
    
    openFileInEditor(stageId, taskId, fileName);
}

function openFileInEditor(stageId, taskId, fileName) {
    // Load the file
    const fileData = fileManager.loadFile(stageId, taskId, fileName);
    if (!fileData) {
        console.error(`File not found: ${fileName}`);
        return;
    }
    
    // Find the editor for this task
    const editorData = editorManager.getEditor(taskId, stageId);
    if (editorData && editorData.editor) {
        // Set the content
        editorData.editor.setValue(fileData.content);
        editorData.editor.refresh(); // Ensure it redraws
        
        // Update active file
        fileManager.setActive(stageId, taskId, fileName);
        editorManager.setActive(taskId, stageId);
        
        // Update filename input
        const filenameInput = document.getElementById(`filename-${taskId}`);
        if (filenameInput) {
            filenameInput.value = fileName;
        }
        
        // Update language selector if possible
        if (fileData.language) {
             const langSelector = document.getElementById(`language-${taskId}`);
             if (langSelector) {
                 langSelector.value = fileData.language;
                 editorManager.changeLanguage(taskId, stageId, fileData.language);
             }
        }
        
        // Scroll to the task
        const taskElement = document.getElementById(`task-${taskId}`);
        if (taskElement) {
            taskElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            // Flash the element to indicate it was selected
            const originalBg = taskElement.style.backgroundColor;
            taskElement.style.transition = 'background-color 0.5s';
            taskElement.style.backgroundColor = '#2a2a35';
            setTimeout(() => {
                taskElement.style.backgroundColor = originalBg || '';
            }, 1000);
        }
        
        console.log(`Opened file: ${fileName} for task ${taskId}`);
        
        // Close explorer on mobile/small screens or if preferred
        // toggleFileExplorer(); 
    } else {
        console.error(`No editor found for task ${taskId} in stage ${stageId}`);
    }
}

/**
 * Toggle file explorer from UI
 */
function toggleFileExplorer() {
    if (window.fileExplorer) {
        window.fileExplorer.toggle();
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FileExplorer;
}
