# Quick Integration Guide

## How to Use the New Refactored System

### Option 1: Use New System (Recommended)

Replace the script tag in your HTML or update your launch configuration:

**In `student/index.html`** (assignment list page), update the link:
```html
<!-- Change from -->
<a href="assignment-workspace.html?id={id}">View Assignment</a>

<!-- To -->
<a href="assignment-workspace-new.html?id={id}">View Assignment</a>
```

### Option 2: Replace Old Files (Clean Slate)

If you want to completely switch over:

1. **Backup old files** (optional):
   ```bash
   mv student/workspace.js student/workspace.js.old
   mv student/assignment-workspace.html student/assignment-workspace.html.old
   ```

2. **Use new files**:
   ```bash
   mv student/workspace-refactored.js student/workspace.js
   mv student/assignment-workspace-new.html student/assignment-workspace.html
   ```

3. **Update HTML to load all modules**:
   ```html
   <script src="fileManager.js"></script>
   <script src="editorManager.js"></script>
   <script src="fileExplorer.js"></script>
   <script src="workspace.js"></script>
   ```

### Testing the New System

1. **Start the application**:
   ```bash
   npm start
   ```

2. **Navigate to student portal**

3. **Open an assignment**

4. **Test features**:
   - Verify each coding task has its own editor
   - Save a file and refresh page (should persist)
   - Run code and check output
   - Submit assignment and verify file structure

### Verifying File Structure

After submission, check the directory:

```bash
ls -R student_submissions/
```

You should see:
```
student_submissions/
└── student-1/
    └── assign_123/
        ├── submission_metadata.json
        └── stages/
            └── 1/
                ├── viva_answers.json
                └── tasks/
                    ├── 1/
                    │   └── main.py
                    └── 2/
                        └── solution.js
```

### Features Comparison

| Feature | Old System | New System |
|---------|-----------|------------|
| Editors | Single shared editor | Individual per task |
| File Storage | Single code block per stage | Organized by task/file |
| Persistence | Stage-level | File-level |
| File Management | Manual file switching | Automatic + Explorer |
| Submission | Flat structure | Hierarchical folders |
| Code Reuse | Difficult | Easy via explorer |

### Rollback Plan

If you encounter issues, you can easily roll back:

1. **Keep both systems**: Old files end with `.old`, new with `.html`/`.js`
2. **Switch between them**: Change the link in index.html
3. **Data compatibility**: Old localStorage data still works

### Known Limitations

1. **Browser Storage**: Large files may hit localStorage limits (5-10MB)
2. **File Explorer**: Currently view-only, no drag-and-drop
3. **Collaboration**: Single-user only (no real-time collaboration)

### Troubleshooting

**Problem**: Page doesn't load
- **Check**: Browser console for script errors
- **Verify**: All module files are present

**Problem**: Editors don't appear
- **Check**: CodeMirror scripts are loaded
- **Verify**: Task has `type: 'code'` or `type: 'coding'`

**Problem**: Files not saving
- **Check**: LocalStorage is enabled
- **Try**: Clear localStorage and refresh

**Problem**: Submission fails
- **Check**: Backend is running
- **Verify**: IPC handlers are registered in main.js

### Getting Help

1. Check [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed documentation
2. Review code comments in the modules
3. Check browser DevTools console for errors
4. Verify Electron DevTools for backend issues

---

**Ready to go!** The new system is fully functional and backward compatible.
