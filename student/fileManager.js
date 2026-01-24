/**
 * fileManager.js
 * Manages file structure and persistent storage for student assignments
 * Directory structure: assignments/{assignmentId}/stages/{stageId}/tasks/{taskId}/{files}
 */

class FileManager {
    constructor(assignmentId, studentId) {
        this.assignmentId = assignmentId;
        this.studentId = studentId || 'student-1';
        this.baseKey = `assignment-${assignmentId}`;
        this.files = {}; // Cache of file contents
        this.activeFile = null;
        this.activeStage = null;
        this.activeTask = null;
    }

    /**
     * Get storage key for a specific file
     */
    getFileKey(stageId, taskId, fileName) {
        return `${this.baseKey}/stages/${stageId}/tasks/${taskId}/${fileName}`;
    }

    /**
     * Get storage key for task directory
     */
    getTaskKey(stageId, taskId) {
        return `${this.baseKey}/stages/${stageId}/tasks/${taskId}`;
    }

    /**
     * Get storage key for stage directory
     */
    getStageKey(stageId) {
        return `${this.baseKey}/stages/${stageId}`;
    }

    /**
     * Save a file to persistent storage
     */
    saveFile(stageId, taskId, fileName, content, language = 'python') {
        const fileKey = this.getFileKey(stageId, taskId, fileName);
        const fileData = {
            content,
            language,
            fileName,
            stageId,
            taskId,
            lastModified: new Date().toISOString()
        };
        
        localStorage.setItem(fileKey, JSON.stringify(fileData));
        
        // Update directory index
        this.updateDirectoryIndex(stageId, taskId, fileName);
        
        console.log(`File saved: ${fileKey}`);
        return fileData;
    }

    /**
     * Load a file from persistent storage
     */
    loadFile(stageId, taskId, fileName) {
        const fileKey = this.getFileKey(stageId, taskId, fileName);
        const raw = localStorage.getItem(fileKey);
        
        if (!raw) return null;
        
        try {
            return JSON.parse(raw);
        } catch (e) {
            console.error(`Failed to parse file ${fileKey}:`, e);
            return null;
        }
    }

    /**
     * Get all files for a specific task
     */
    getTaskFiles(stageId, taskId) {
        const indexKey = `${this.getTaskKey(stageId, taskId)}/index`;
        const raw = localStorage.getItem(indexKey);
        
        if (!raw) return [];
        
        try {
            const index = JSON.parse(raw);
            return index.files || [];
        } catch (e) {
            console.error('Failed to parse task index:', e);
            return [];
        }
    }

    /**
     * Update directory index with new file
     */
    updateDirectoryIndex(stageId, taskId, fileName) {
        const indexKey = `${this.getTaskKey(stageId, taskId)}/index`;
        let index = { files: [] };
        
        const raw = localStorage.getItem(indexKey);
        if (raw) {
            try {
                index = JSON.parse(raw);
            } catch (e) {
                console.error('Failed to parse existing index:', e);
            }
        }
        
        if (!index.files.includes(fileName)) {
            index.files.push(fileName);
            localStorage.setItem(indexKey, JSON.stringify(index));
        }
    }

    /**
     * Create a new file for a task
     */
    createFile(stageId, taskId, fileName, language = 'python') {
        const extension = this.getExtensionForLanguage(language);
        const fullFileName = fileName.includes('.') ? fileName : `${fileName}.${extension}`;
        
        const template = this.getTemplateForLanguage(language);
        return this.saveFile(stageId, taskId, fullFileName, template, language);
    }

    /**
     * Delete a file
     */
    deleteFile(stageId, taskId, fileName) {
        const fileKey = this.getFileKey(stageId, taskId, fileName);
        localStorage.removeItem(fileKey);
        
        // Update directory index
        const indexKey = `${this.getTaskKey(stageId, taskId)}/index`;
        const raw = localStorage.getItem(indexKey);
        if (raw) {
            try {
                const index = JSON.parse(raw);
                index.files = index.files.filter(f => f !== fileName);
                localStorage.setItem(indexKey, JSON.stringify(index));
            } catch (e) {
                console.error('Failed to update index after deletion:', e);
            }
        }
    }

    /**
     * Get all files across all stages and tasks (for file explorer)
     */
    getAllFiles() {
        const structure = {};
        
        // Iterate through localStorage to find all files for this assignment
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(this.baseKey) && !key.endsWith('/index')) {
                try {
                    const parts = key.split('/');
                    if (parts.length >= 6 && parts[2] === 'stages' && parts[4] === 'tasks') {
                        const stageId = parts[3];
                        const taskId = parts[5];
                        const fileName = parts.slice(6).join('/');
                        
                        if (!structure[stageId]) {
                            structure[stageId] = {};
                        }
                        if (!structure[stageId][taskId]) {
                            structure[stageId][taskId] = [];
                        }
                        
                        const fileData = this.loadFile(stageId, taskId, fileName);
                        if (fileData) {
                            structure[stageId][taskId].push(fileData);
                        }
                    }
                } catch (e) {
                    console.error('Error parsing key:', key, e);
                }
            }
        }
        
        return structure;
    }

    /**
     * Export all files for submission
     */
    exportForSubmission() {
        const allFiles = this.getAllFiles();
        const submission = {
            studentId: this.studentId,
            assignmentId: this.assignmentId,
            timestamp: new Date().toISOString(),
            files: allFiles
        };
        
        return submission;
    }

    /**
     * Clear all files for this assignment
     */
    clearAllFiles() {
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(this.baseKey)) {
                keys.push(key);
            }
        }
        
        keys.forEach(key => localStorage.removeItem(key));
        console.log(`Cleared ${keys.length} files for assignment ${this.assignmentId}`);
    }

    /**
     * Get file extension for language
     */
    getExtensionForLanguage(language) {
        const extensions = {
            'python': 'py',
            'javascript': 'js',
            'java': 'java',
            'cpp': 'cpp',
            'c': 'c',
            'typescript': 'ts',
            'go': 'go',
            'rust': 'rs'
        };
        return extensions[language.toLowerCase()] || 'txt';
    }

    /**
     * Get code template for language
     */
    getTemplateForLanguage(language) {
        const templates = {
            'python': '# Python code\n\ndef main():\n    pass\n\nif __name__ == "__main__":\n    main()\n',
            'javascript': '// JavaScript code\n\nfunction main() {\n    \n}\n\nmain();\n',
            'java': 'public class Main {\n    public static void main(String[] args) {\n        \n    }\n}\n',
            'cpp': '#include <iostream>\n\nint main() {\n    \n    return 0;\n}\n',
            'c': '#include <stdio.h>\n\nint main() {\n    \n    return 0;\n}\n'
        };
        return templates[language.toLowerCase()] || '// Start coding...\n';
    }

    /**
     * Set active file context
     */
    setActive(stageId, taskId, fileName) {
        this.activeStage = stageId;
        this.activeTask = taskId;
        this.activeFile = fileName;
    }

    /**
     * Get active file
     */
    getActive() {
        if (!this.activeFile) return null;
        return this.loadFile(this.activeStage, this.activeTask, this.activeFile);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FileManager;
}
