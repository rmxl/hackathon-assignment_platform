# VibeCheck 

**Ensuring Conceptual Clarity in Coding Assignments**

[![Electron](https://img.shields.io/badge/Electron-31.0.0-blue.svg)](https://www.electronjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-Backend-green.svg)](https://nodejs.org/)
[![License: ISC](https://img.shields.io/badge/License-ISC-yellow.svg)](https://opensource.org/licenses/ISC)

---

## 🚨 The Problem

The rise of Large Language Models (LLMs) has created a new generation of **"vibecoders"** — students who successfully complete coding assignments and secure grades without truly understanding the underlying mechanics.

### The Learning Gap
Students finish complex assignments in courses like:
- **Distributed Systems**
- **Operating Systems and Networks**
- **Machine Learning**
- **Design and Analysis of Software Systems**
- **Data Structures and Algorithms**

...but struggle to explain:
- Core concepts and principles
- Design trade-offs and decisions
- System architecture choices
- The "why" behind their implementation

### The Evaluation Gap
- **TAs cannot manually verify 300+ lines of code per student**
- Traditional submission-only grading misses the learning process
- No mechanism to verify conceptual understanding alongside code

---

## 💡 The Solution

**VibeCheck** is a desktop-based interactive assignment environment that mandates **conceptual clarity before and during the coding process**.

Instead of a single submission box, assignments are broken into **logical stages with conceptual gates**. Students must answer:
- **Mini Vivas** (reasoning questions)
- **Open-ended design questions**
- **Architecture and trade-off questions**

...before going to the next stage of coding tasks.

### Philosophy
> "We don't want to block the usage of AI; we leverage AI and the assessment path to make better developers."

While other platforms focus on detecting "cheating," **VibeCheck focuses on enforcing understanding**, transforming assignments from **result-oriented tasks** into **process-oriented learning journeys**.

---

## 🎯 Target Audience

### Educators & TAs
Who need a better way to ensure students are actually learning, not just submitting code.

### Target Courses
- Statistical Methods in AI
- Distributed Systems
- Introduction to Software Systems
- Operating Systems and Networks
- Design and Analysis of Software Systems
- Machine Learning
- Data Structures and Algorithms

### Students
Who want to build deep understanding rather than just "finishing" homework.

---

## 🛠️ Tech Stack

### Core Framework
- **Electron 31.0.0** - Desktop application framework
  - Direct access to local file system
  - Native code compilation and execution
  - Real-time output capture

### Backend
- **Node.js** - Assignment parsing and stage management
- **Child Process** - Code execution engine

### AI Integration
- **Google Generative AI (Gemini 2.5)** - Assignment parsing and question generation
- **pdf-parse** - PDF text extraction

### Frontend
- **HTML5/CSS3** - Modern, responsive UI
- **CodeMirror 5** - Professional code editor with syntax highlighting
- **Vanilla JavaScript** - Lightweight, no framework overhead

### Storage
- **JSON-based Database** - Lightweight, file-based storage for assignments and submissions

---

## ✨ Key Features

### 🎓 For Professors

#### 1. **PDF Assignment Parser**
- Upload assignment PDFs and automatically break them into logical stages
- AI-powered extraction of:
  - Assignment title and description
  - Major stages and substages
  - Question types (reasoning, open-ended, coding)
  - Marks distribution
  - Guidelines and constraints

#### 2. **Interactive Assignment Builder**
- Manual assignment creation with drag-and-drop stage management
- Three task types:
  - **Reasoning Questions** - Conceptual understanding checks
  - **Open-ended Questions** - Design and architecture queries
  - **Coding Tasks** - Implementation challenges with code templates
- AI-powered task suggestion based on context

#### 3. **Comprehensive Grading System**
- View all student submissions in one interface
- Side-by-side comparison of:
  - Student answers to reasoning questions
  - Submitted code with syntax highlighting
- Integrated code execution in grading view
- Grade assignment with feedback modal
- Track graded vs pending submissions

#### 4. **Assignment Management**
- Active vs Past assignments based on deadlines
- View all submissions per assignment
- Course-based organization
- Assignment constraints configuration:
  - No copy-paste
  - No text selection
  - Pause allowance

### 👨‍🎓 For Students

#### 5. **Stage-Gated Workspace**
- Visual progress tracking across stages
- Locked stages until prerequisites are met
- Task completion indicators

#### 6. **Integrated Code Editor**
- **CodeMirror** integration with Monokai theme
- Multi-language support:
  - Java
  - Python
  - C++
  - JavaScript
- Auto-extraction of code templates from assignment questions
- Syntax highlighting and auto-completion

#### 7. **Real-time Code Execution**
- In-app compilation and execution
- Multi-compiler support:
  - C++: `clang++`, `g++`
  - Python: Python 3
  - Java: `javac` + `java`
  - JavaScript: Node.js
- Live output console with error handling
- 30-second timeout protection

#### 8. **File Management System**
- Auto-save functionality
- Multiple files per task
- Language-specific default templates
- File persistence across sessions

#### 9. **My Grades Dashboard**
- View all graded assignments
- Detailed feedback from TAs
- Assignment status tracking:
  - ✅ Graded
  - ⏳ Awaiting Grade
  - ⏰ Incomplete

#### 10. **Submission System**
- Multi-stage submission tracking
- Answer persistence for reasoning questions
- Code file saving per task
- Final submission with timestamp
- Student ID-based organization

### 🔧 Technical Features

#### 11. **Intelligent Assignment Parser**
- PDF text extraction pipeline
- LLM-powered structure detection
- Automatic code block extraction from questions
- Question type classification
- Marks and hints extraction

#### 12. **Database Architecture**
- `assignments_db.json` - Assignment definitions
- `final_submissions_db.json` - Completed submissions with grades
- File-based storage for student code files

#### 13. **Security & Constraints**
- Optional copy-paste blocking

#### 14. **Cross-Platform Support**
- macOS
- Windows
- Linux

---

## 📁 Project Structure

```
hackiiit-2026-anchor/
├── src/
│   ├── main.js                      # Electron main process
│   ├── backend/
│   │   ├── assignmentParser.js     # PDF parsing logic
│   │   ├── codeExecutor.js         # Multi-language code execution
│   │   ├── database.js             # JSON database operations
│   │   ├── llmService.js           # AI integration (Gemini)
│   │   ├── parsingPipeline.js      # Assignment extraction pipeline
│   │   └── segmenter.js            # Text segmentation utilities
│   └── renderer/
│       ├── auth/                    # Login system
│       ├── professor/               # Professor portal
│       │   ├── index.html          # Assignment management UI
│       │   └── app.js              # Professor interface logic
│       └── student/                 # Student portal
│           ├── index.html          # Assignment listing
│           ├── assignment-workspace.html  # Interactive workspace
│           ├── workspace.js        # Stage navigation & editor
│           ├── editorManager.js    # CodeMirror integration
│           ├── fileManager.js      # File persistence
│           └── code-executor.js    # Code execution handler
├── database/
│   ├── assignments_db.json         # Assignment definitions
│   ├── submissions_db.json         # Student progress
│   └── final_submissions_db.json   # Final grades
├── student_submissions/            # Student code files
└── package.json                    # Dependencies
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** (v16 or higher)
- **npm** (comes with Node.js)
- Required compilers for code execution:
  - C++: `clang++` or `g++`
  - Python: Python 3
  - Java: JDK with `javac` and `java`
  - JavaScript: Node.js

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/OSDG-IIITH/hackiiit-2026-anchor.git
   cd hackiiit-2026-anchor
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables** (Optional for AI features)
   Create a `.env` file:
   ```
   GEMINI_API_KEY=your_google_gemini_api_key
   ```

4. **Run the application**
   ```bash
   npm start
   ```

---

## 📖 Usage Guide

### For Professors

1. **Login** as professor (role selection on auth page)
2. **Create New Assignment**:
   - Click "New Assignment" button
   - Upload PDF (auto-parse with AI) OR
   - Manually create stages and tasks
3. **Configure Assignment**:
   - Set title, description, course
   - Define deadline
   - Add constraints (no copy-paste, etc.)
4. **Grade Submissions**:
   - Click "View Submissions" on assignment cards
   - Review student answers and code
   - Execute code to verify functionality
   - Assign grade and provide feedback

### For Students

1. **Login** as student with student ID
2. **View Active Assignments**:
   - See all assignments before deadline
3. **Start Assignment**:
   - Click "Start Assignment" button
   - Read stage descriptions carefully
4. **Complete Stages Sequentially**:
   - Answer reasoning questions
   - Respond to open-ended queries
   - Write code in integrated editor
   - Run and test your code
   - Submit each stage
5. **View Grades**:
   - Navigate to "My Grades" tab
   - Check feedback and scores

---

## 🎯 Core Workflow

```
┌─────────────────────────────────────────────────────────────┐
│  1. Faculty Upload                                          │
│     └─> Professor uploads assignment PDF                   │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│  2. Deconstruction (AI-Powered)                            │
│     └─> System breaks assignment into stages/substages     │
│     └─> Classifies question types                          │
│     └─> Extracts code templates                            │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│  3. Conceptual Gate                                         │
│     └─> Student answers viva questions                     │
│     └─> Explains design decisions                          │
│     └─> Demonstrates understanding                         │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│  4. Implementation                                          │
│     └─> Student writes code in integrated editor           │
│     └─> Runs and tests locally                             │
│     └─> Submits code files                                 │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│  5. Validation                                              │
│     └─> TA reviews both concept AND code                   │
│     └─> Grades assignment with feedback                    │
│     └─> Stage marked "Complete" when both align            │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔬 Technical Highlights

### Assignment Parser
- **LLM-powered PDF parsing** using Google Gemini
- **Automatic question type detection**:
  - Reasoning (conceptual questions)
  - Open-ended (design questions)
  - Coding (implementation tasks)

### Code Editor Integration
- **Language-aware syntax highlighting**
- **Auto-template extraction** from assignment questions
- **File persistence** with saving progress
- **Language selector** with dynamic mode switching
- **Output console** with execution results

---

## 📊 Data Flow

```
Assignment Creation:
Professor → Assignment Builder → LLM Parser → assignments_db.json

Student Work:
Student → Workspace → submissions_db.json (auto-save)
                  → student_submissions/ (code files)

Submission:
Student → Final Submit → final_submissions_db.json

Grading:
Professor → Grading View → final_submissions_db.json (with grade)
```

---

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📝 License

This project is licensed under the ISC License.

---

## 👥 Team

Developed by Team **Anchor** for HackIIIT 2026
| Member | Student ID |
|--------|-----------|
| Sanyam Agrawal | 2023101038 |
| Ayush Roy | 2023101056 |
| Atharva Kulkarni | 2023101072 |
| Krishiv Gupta | 2023101073 |

---

##  Acknowledgments

- **Google Generative AI** for assignment parsing capabilities
- **CodeMirror** for the excellent code editor
- **Electron** for enabling cross-platform desktop development
- **IIIT Hyderabad** for organizing HackIIIT 2026


---

<div align="center">

**Built with ❤️ to make coding education more meaningful**

*Transform your assignments from result-oriented tasks into process-oriented learning journeys*

</div>
