# VibeCheck - Student Assignment Workspace

## Overview
The student assignment workspace is an interactive coding environment that enforces conceptual understanding through a stage-based learning approach. Students must demonstrate comprehension before writing code.

## Features Implemented

### 📝 Assignment Workspace
- **Stage-Based Navigation**: Assignments broken into logical stages
- **Progress Tracking**: Visual progress indicators for overall and per-stage completion
- **Mini Vivas**: Conceptual checkpoint questions before coding
- **Code Editor**: Monaco Editor (VS Code) with syntax highlighting
- **Multi-Language Support**: C++, Python, Java, JavaScript

### 🖥️ Code Editor Features
- Full Monaco Editor integration
- Syntax highlighting and IntelliSense
- Multiple file tabs support
- Format code functionality
- Language switching

### ⚙️ Local Compilation System
- **C++ Compilation**: Using g++ with C++17 standard
- **Python Execution**: Python 3 support
- **Java Compilation**: javac and java runtime
- **JavaScript**: Node.js execution
- Real-time output console with error handling
- 5-second execution timeout for safety

### 🎯 Workflow
1. Student selects "Attempt Assignment"
2. Stage 1 opens with description and viva questions
3. Answer conceptual questions to unlock coding section
4. Write and test code with integrated compiler
5. Complete stage and move to next
6. Submit when all stages completed

## File Structure
```
student/
├── index.html              # Main student portal
├── styles.css             # Sunset theme styling
├── app.js                 # Portal functionality
├── assignment-workspace.html  # Assignment workspace UI
├── workspace-styles.css   # Workspace styling
├── workspace.js           # Workspace logic & editor
├── code-executor.js       # Backend compilation system
└── main.js               # Electron entry point
```

## Requirements

### System Dependencies
The code executor requires the following to be installed:

- **C++**: g++ compiler (GNU Compiler Collection)
- **Python**: Python 3.x
- **Java**: JDK with javac and java commands
- **Node.js**: For JavaScript execution

### Check Installation
Run these commands to verify:
```bash
g++ --version
python3 --version
javac -version
node --version
```

## Running the Application

### Start Student Portal
```bash
npm start
```

### Start with Specific Script
```bash
npm run start:student
```

## Usage Guide

### For Students

1. **View Assignments**: See all current, upcoming, and past assignments
2. **Attempt Assignment**: Click "Attempt Assignment" on any current assignment
3. **Answer Vivas**: Respond to conceptual questions with key concepts
4. **Write Code**: Once vivas pass, access the code editor
5. **Run Code**: Test your implementation with the "Run Code" button
6. **Complete Stages**: Progress through all stages
7. **Submit**: Final submission when all stages complete

### Viva Question System
- Questions focus on "why" and understanding
- Keyword-based validation (can be enhanced with AI)
- Must demonstrate conceptual clarity to proceed
- Hints available for guidance

### Code Execution
- Write code in Monaco editor
- Click "Run Code" to compile and execute
- View output in console
- Errors displayed in real-time
- Automatic cleanup of temporary files

## Security Features

- Code execution timeout (5 seconds)
- Temporary file cleanup after execution
- Isolated execution environment
- No file system access from student code

## Auto-Save
- Code automatically saved every 30 seconds
- Manual save via "Save Progress" button
- Progress persisted to localStorage

## Theming
Sunset color palette:
- Deep purples and blues for background
- Coral, orange, and yellow gradients for accents
- Professional, modern design
- Consistent with VibeCheck branding

## Future Enhancements
- AI-powered viva evaluation
- Real-time collaboration
- Advanced test case runner
- Code quality metrics
- Plagiarism detection integration
- Video recording of coding sessions

## Troubleshooting

### Compiler Not Found
Ensure compilers are installed and in system PATH.

### Monaco Editor Not Loading
Check internet connection (CDN-based).

### Code Won't Run
- Check syntax errors
- Verify language selection matches code
- Check console for error messages

## Technologies Used
- **Electron**: Desktop application framework
- **Monaco Editor**: VS Code editor component
- **Node.js**: Backend execution and IPC
- **Child Process**: Compiler/interpreter execution
- **HTML5/CSS3/JavaScript**: Frontend

---

**Note**: This is the student-side implementation. Teacher portal will be in a separate `/teacher` directory.
