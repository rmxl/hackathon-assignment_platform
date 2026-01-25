/**
 * editorManager.js
 * Manages multiple CodeMirror editors for different coding tasks
 */

class EditorManager {
    constructor() {
        this.editors = {}; // Map of taskId -> editor instance
        this.activeEditor = null;
        this.activeTaskId = null;
    }

    /**
     * Create a new editor for a coding task
     */
    createEditor(containerId, language = 'python', initialCode = '') {
        const container = document.getElementById(containerId);
        if (!container) {
            console.error(`Container ${containerId} not found`);
            return null;
        }

        const editor = CodeMirror(container, {
            value: initialCode,
            mode: this.getModeForLanguage(language),
            theme: 'material-darker',
            lineNumbers: true,
            matchBrackets: true,
            autoCloseBrackets: true,
            indentUnit: 4,
            tabSize: 4,
            lineWrapping: true,
            extraKeys: {
                "Ctrl-Space": "autocomplete",
                "Cmd-Space": "autocomplete"
            }
        });

        // Disable copy, cut, and paste
        editor.on('copy', (cm, e) => e.preventDefault());
        editor.on('cut', (cm, e) => e.preventDefault());
        editor.on('paste', (cm, e) => e.preventDefault());

        return editor;
    }

    /**
     * Register an editor for a task
     */
    registerEditor(taskId, stageId, editor, language) {
        const key = `${stageId}-${taskId}`;
        this.editors[key] = {
            editor,
            taskId,
            stageId,
            language
        };
    }

    /**
     * Get editor for a task
     */
    getEditor(taskId, stageId) {
        const key = `${stageId}-${taskId}`;
        return this.editors[key];
    }

    /**
     * Set active editor
     */
    setActive(taskId, stageId) {
        const key = `${stageId}-${taskId}`;
        const editorData = this.editors[key];
        
        if (editorData) {
            this.activeEditor = editorData.editor;
            this.activeTaskId = taskId;
            this.activeStageId = stageId;
            
            // Refresh editor to ensure proper display
            setTimeout(() => {
                if (this.activeEditor) {
                    this.activeEditor.refresh();
                }
            }, 100);
        }
    }

    /**
     * Get active editor
     */
    getActive() {
        return {
            editor: this.activeEditor,
            taskId: this.activeTaskId,
            stageId: this.activeStageId
        };
    }

    /**
     * Update editor content
     */
    setContent(taskId, stageId, content) {
        const editorData = this.getEditor(taskId, stageId);
        if (editorData && editorData.editor) {
            editorData.editor.setValue(content);
        }
    }

    /**
     * Get editor content
     */
    getContent(taskId, stageId) {
        const editorData = this.getEditor(taskId, stageId);
        if (editorData && editorData.editor) {
            return editorData.editor.getValue();
        }
        return '';
    }

    /**
     * Change language mode for an editor
     */
    changeLanguage(taskId, stageId, language) {
        const editorData = this.getEditor(taskId, stageId);
        if (editorData && editorData.editor) {
            editorData.editor.setOption('mode', this.getModeForLanguage(language));
            editorData.language = language;
        }
    }

    /**
     * Get CodeMirror mode for language
     */
    getModeForLanguage(language) {
        const modes = {
            'python': 'python',
            'javascript': 'javascript',
            'java': 'text/x-java',
            'cpp': 'text/x-c++src',
            'c': 'text/x-csrc'
        };
        return modes[language.toLowerCase()] || 'text/plain';
    }

    /**
     * Dispose all editors
     */
    disposeAll() {
        Object.values(this.editors).forEach(({ editor }) => {
            if (editor && editor.toTextArea) {
                editor.toTextArea();
            }
        });
        this.editors = {};
        this.activeEditor = null;
        this.activeTaskId = null;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EditorManager;
}
