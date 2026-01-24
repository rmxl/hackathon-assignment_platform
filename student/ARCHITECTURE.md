# Student Workspace - Refactored Architecture

## Overview

The student workspace has been completely refactored to support:
- **Individual code editors for each coding question**
- **Persistent file storage with proper directory structure**
- **File explorer to view and reuse code across tasks**
- **Modular, maintainable code architecture**

## New File Structure

### Frontend Modules

```
student/
├── assignment-workspace-new.html  # New HTML with updated layout
├── workspace-refactored.js        # Main workspace logic (refactored)
├── fileManager.js                 # File storage and management
├── editorManager.js               # CodeMirror editor management
├── fileExplorer.js                # File browser sidebar
├── workspace-new.css              # Updated styles
└── code-executor.js               # Code execution (unchanged)
```

### Backend Updates

```
backend/
└── database.js                    # Updated with file-based submission structure
```

### Storage Structure

#### LocalStorage Structure (Client-side)
```
assignment-{assignmentId}/
  stages/
    {stageId}/
      tasks/
        {taskId}/
          {filename}              # File data with content, language, metadata
          index                   # Directory index
```

#### File System Structure (Server-side)
```
student_submissions/
  {studentId}/
    {assignmentId}/
      submission_metadata.json
      stages/
        {stageId}/
          viva_answers.json
          tasks/
            {taskId}/
              main.py
              helper.js
              utils.cpp
              ...
```

## Key Features

### 1. Individual Editors Per Coding Question

Each coding task now has its own dedicated editor:

```javascript
// Each task gets its own editor instance
const editorId = `editor-${stageId}-${taskId}`;
const editor = editorManager.createEditor(editorId, language, initialCode);
```

**Benefits:**
- No more shared editor confusion
- Each question maintains its own code
- Can work on multiple problems without losing context

### 2. Persistent File Storage

Files are automatically saved with proper structure:

```javascript
// Save file to structured storage
fileManager.saveFile(stageId, taskId, fileName, content, language);

// Load file when needed
const fileData = fileManager.loadFile(stageId, taskId, fileName);
```

**Features:**
- Automatic saving every 30 seconds
- Manual save on button click
- Saves before code execution
- Maintains file history per task

### 3. File Explorer

View all saved files across all stages and tasks:

```javascript
// Toggle file explorer
toggleFileExplorer();

// Click on any file to load it into its editor
```

**Features:**
- Hierarchical view (Stage → Task → Files)
- Click to open files
- Visual indicators for file types
- Shows active file

### 4. Proper Submission Structure

Final submissions are now organized properly:

```javascript
{
  "studentId": "student-1",
  "assignmentId": "assign_123",
  "submittedAt": "2026-01-24T10:30:00Z",
  "stages": [
    {
      "stageId": 1,
      "stageTitle": "Implementation",
      "status": "completed",
      "vivaAnswers": [...],
      "code": {
        "1": {  // taskId
          "main.py": "# Python code...",
          "utils.py": "# Helper functions..."
        },
        "2": {
          "solution.js": "// JavaScript code..."
        }
      }
    }
  ]
}
```

Files are saved to disk in the proper directory structure.

## Usage Guide

### For Students

#### Working with Multiple Coding Questions

1. **Each question has its own editor** - scroll down to find each task
2. **Files are automatically saved** - but you can click "Save File" button
3. **Change language per task** - use the dropdown for each editor
4. **Name your files** - edit the filename input field
5. **Run code** - click the Run button under each editor

#### File Management

1. **Auto-save**: Files save every 30 seconds
2. **Manual save**: Click the 💾 button in coding controls
3. **View all files**: Open file explorer to see all your saved files
4. **Reuse code**: Click on a file in the explorer to open it

#### Submitting Assignment

1. Complete all stages
2. All files are automatically included
3. Click "Submit Assignment"
4. Files are organized and sent to backend

### For Developers

#### Using FileManager

```javascript
// Initialize
const fileManager = new FileManager(assignmentId, studentId);

// Create new file
fileManager.createFile(stageId, taskId, 'helper.py', 'python');

// Save file
fileManager.saveFile(stageId, taskId, 'main.py', code, 'python');

// Load file
const fileData = fileManager.loadFile(stageId, taskId, 'main.py');

// Get all files for a task
const files = fileManager.getTaskFiles(stageId, taskId);

// Get all files (for file explorer)
const allFiles = fileManager.getAllFiles();

// Export for submission
const submission = fileManager.exportForSubmission();
```

#### Using EditorManager

```javascript
// Initialize
const editorManager = new EditorManager();

// Create editor
const editor = editorManager.createEditor(containerId, 'python', initialCode);

// Register editor for a task
editorManager.registerEditor(taskId, stageId, editor, 'python');

// Get editor
const editorData = editorManager.getEditor(taskId, stageId);

// Set active editor
editorManager.setActive(taskId, stageId);

// Get/Set content
const code = editorManager.getContent(taskId, stageId);
editorManager.setContent(taskId, stageId, newCode);

// Change language
editorManager.changeLanguage(taskId, stageId, 'javascript');
```

#### Using FileExplorer

```javascript
// Initialize
const fileExplorer = new FileExplorer(fileManager, editorManager);

// Show/hide
fileExplorer.show();
fileExplorer.hide();
fileExplorer.toggle();

// Refresh file tree
fileExplorer.refresh();
```

## Migration Guide

### Switching from Old to New System

1. **Update HTML**: Use `assignment-workspace-new.html` instead of `assignment-workspace.html`
2. **Include new modules**: Add script tags for fileManager.js, editorManager.js, fileExplorer.js
3. **Update references**: Use `workspace-refactored.js` instead of `workspace.js`
4. **Add new CSS**: Include `workspace-new.css`

### For Existing Assignments

The new system is backward compatible with localStorage data. Old saved progress will work, but new features require the new structure.

To migrate old data:
```javascript
// Old structure code will still work
// New code automatically creates proper structure going forward
```

## Code Architecture

### Separation of Concerns

1. **fileManager.js**: Handles all file I/O and localStorage operations
2. **editorManager.js**: Manages CodeMirror instances and editor operations
3. **fileExplorer.js**: UI component for file browsing
4. **workspace-refactored.js**: Main application logic and coordination

### Benefits of Modular Design

- **Maintainability**: Each module has a single responsibility
- **Testability**: Can test modules independently
- **Reusability**: Modules can be used in other parts of the application
- **Scalability**: Easy to add new features without breaking existing code

## API Changes

### Backend Database API

New functions added to `backend/database.js`:

```javascript
// Save final submission with file structure
saveFinalSubmission(finalSubmission)
// Returns: { success, submissionPath, message }

// Get final submissions
getFinalSubmissions(assignmentId, studentId)
// Returns: Array of submission records
```

### IPC Handlers

New handlers in `main.js`:

```javascript
ipcMain.handle('save-final-submission', async (event, finalSubmission) => { ... });
ipcMain.handle('get-final-submissions', async (event, filters) => { ... });
```

## Best Practices

### For Students

1. **Save frequently**: Use Ctrl+S or click save button
2. **Name files descriptively**: Use clear, meaningful filenames
3. **Organize code**: Break large solutions into multiple files
4. **Test incrementally**: Run code frequently during development
5. **Use file explorer**: View and reuse code from other tasks

### For Developers

1. **Follow module pattern**: Keep related functionality together
2. **Use managers**: Don't directly manipulate editors or files
3. **Handle errors**: Always wrap I/O operations in try-catch
4. **Validate data**: Check for null/undefined before using objects
5. **Document changes**: Update this README when adding features

## Troubleshooting

### Common Issues

**Issue**: Editor not showing
- **Solution**: Check if CodeMirror scripts are loaded
- **Solution**: Verify container element exists before creating editor

**Issue**: Files not saving
- **Solution**: Check browser console for localStorage errors
- **Solution**: Ensure fileManager is initialized

**Issue**: Code not running
- **Solution**: Verify IPC is available (running in Electron)
- **Solution**: Check code executor is setup in main.js

**Issue**: File explorer not updating
- **Solution**: Call `fileExplorer.refresh()` after saving files
- **Solution**: Check fileManager.getAllFiles() returns data

## Future Enhancements

Potential improvements:

1. **Collaborative editing**: Real-time collaboration on code
2. **Version control**: Track file history and changes
3. **Code sharing**: Share code snippets between students
4. **AI assistance**: Integrated code suggestions
5. **Custom themes**: Editor theme customization
6. **Import/Export**: Download all files as ZIP
7. **Cloud sync**: Sync files across devices

## Testing

### Manual Testing Checklist

- [ ] Create new file in task
- [ ] Edit and save file
- [ ] Run code and see output
- [ ] Switch between tasks
- [ ] View files in explorer
- [ ] Click file in explorer to load
- [ ] Change language
- [ ] Complete stage
- [ ] Submit assignment
- [ ] Verify files saved to disk

### Unit Testing

```javascript
// Example test for FileManager
describe('FileManager', () => {
  it('should save and load files', () => {
    const fm = new FileManager('test-assignment', 'test-student');
    fm.saveFile(1, 1, 'test.py', 'print("hello")', 'python');
    const loaded = fm.loadFile(1, 1, 'test.py');
    expect(loaded.content).toBe('print("hello")');
  });
});
```

## Performance Considerations

- **Lazy loading**: Editors created only when task is visible
- **Debounced saving**: Auto-save throttled to avoid excessive I/O
- **Efficient rendering**: Only re-render changed parts of UI
- **Memory management**: Clean up editors on unmount

## Security Considerations

- **Input validation**: Sanitize filenames and paths
- **Code execution**: Run in isolated environment (temp directory)
- **Storage limits**: Monitor localStorage usage
- **Path traversal**: Validate paths to prevent directory traversal attacks

---

## Support

For issues or questions:
1. Check this README
2. Review code comments
3. Check browser console for errors
4. Contact development team

**Last Updated**: January 24, 2026
**Version**: 2.0.0
