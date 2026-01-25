# Submission Data Parsing Guide for Professor Portal

## Data Structure Overview

### 1. Final Submissions DB (`database/final_submissions_db.json`)

This is the main file for viewing student submissions.

```json
[
  {
    "assignmentId": "assign_1769261861157",
    "studentId": "student-1",
    "submittedAt": "2026-01-25T03:56:09.607Z",
    "submissionPath": "/storage/submissions/student-1/assign_1769261861157",
    "stages": [
      {
        "stageId": 1,
        "stageTitle": "Stage Title",
        "status": "completed",
        "vivaAnswers": [
          { "taskId": 1, "answer": "Answer text" }
        ],
        "code": {
          "2": {
            "main.py": "print('code content')"
          }
        }
      }
    ]
  }
]
```

## Parsing Examples

### Get All Submissions for an Assignment

```javascript
async function getAssignmentSubmissions(assignmentId) {
  const data = await ipcRenderer.invoke('get-final-submissions', { 
    assignmentId 
  });
  return data;
}
```

### Display Student Submission

```javascript
function displaySubmission(submission) {
  const html = `
    <div class="submission-card">
      <h3>Student: ${submission.studentId}</h3>
      <p>Submitted: ${new Date(submission.submittedAt).toLocaleString()}</p>
      
      ${submission.stages.map(stage => `
        <div class="stage-section">
          <h4>Stage ${stage.stageId}: ${stage.stageTitle}</h4>
          <span class="status-${stage.status}">${stage.status}</span>
          
          <!-- Viva/Text Answers -->
          ${stage.vivaAnswers.map(answer => `
            <div class="answer">
              <strong>Task ${answer.taskId}:</strong>
              <p>${answer.answer}</p>
            </div>
          `).join('')}
          
          <!-- Code Submissions -->
          ${Object.entries(stage.code || {}).map(([taskId, files]) => `
            <div class="code-section">
              <h5>Task ${taskId} - Code Files:</h5>
              ${Object.entries(files).map(([filename, content]) => `
                <div class="code-file">
                  <strong>${filename}</strong>
                  <pre><code>${escapeHtml(content)}</code></pre>
                </div>
              `).join('')}
            </div>
          `).join('')}
        </div>
      `).join('')}
    </div>
  `;
  return html;
}
```

### Filter and Search

```javascript
// Get submissions by student
function getStudentSubmissions(studentId) {
  const allSubmissions = JSON.parse(
    fs.readFileSync('database/final_submissions_db.json')
  );
  return allSubmissions.filter(s => s.studentId === studentId);
}

// Get submissions by assignment
function getAssignmentSubmissions(assignmentId) {
  const allSubmissions = JSON.parse(
    fs.readFileSync('database/final_submissions_db.json')
  );
  return allSubmissions.filter(s => s.assignmentId === assignmentId);
}

// Get submissions in date range
function getSubmissionsByDateRange(startDate, endDate) {
  const allSubmissions = JSON.parse(
    fs.readFileSync('database/final_submissions_db.json')
  );
  return allSubmissions.filter(s => {
    const subDate = new Date(s.submittedAt);
    return subDate >= startDate && subDate <= endDate;
  });
}
```

### Export Submissions for Grading

```javascript
function exportSubmissionsToCSV(assignmentId) {
  const submissions = getAssignmentSubmissions(assignmentId);
  
  const csv = submissions.map(sub => {
    const totalStages = sub.stages.length;
    const completedStages = sub.stages.filter(s => s.status === 'completed').length;
    
    return {
      studentId: sub.studentId,
      submittedAt: sub.submittedAt,
      totalStages,
      completedStages,
      completionRate: `${(completedStages/totalStages*100).toFixed(1)}%`
    };
  });
  
  return csv;
}
```

## IPC Handlers Available

In `src/main.js`, these handlers are already set up:

```javascript
// Get all final submissions
ipcRenderer.invoke('get-final-submissions', { assignmentId, studentId })

// Get filtered submissions
ipcRenderer.invoke('get-final-submissions', { 
  assignmentId: 'assign_123' 
})

// Get specific student submissions
ipcRenderer.invoke('get-final-submissions', { 
  studentId: 'student-1' 
})
```

## Database Functions Available

In `src/backend/database.js`:

```javascript
// Get final submissions with filters
getFinalSubmissions(assignmentId = null, studentId = null)

// Returns array of submission objects
```

## Key Data Points

### Per Submission
- `assignmentId` - Which assignment
- `studentId` - Which student  
- `submittedAt` - Timestamp (ISO 8601)
- `submissionPath` - File system path (backup)
- `stages[]` - Array of stage submissions

### Per Stage
- `stageId` - Stage number
- `stageTitle` - Stage name
- `status` - "completed", "active", "locked"
- `vivaAnswers[]` - Text/open-ended answers
- `code{}` - Object with taskId -> files mapping

### Per Viva Answer
- `taskId` - Which task in the stage
- `answer` - Student's text answer

### Per Code Task
- Key: `taskId` (string number)
- Value: Object with filename -> code content

## Example Usage in Professor Portal

```javascript
// In professor portal app.js
async function loadSubmissions() {
  const assignmentId = getCurrentAssignmentId();
  const submissions = await ipcRenderer.invoke('get-final-submissions', {
    assignmentId
  });
  
  // Display in table
  const tableHTML = submissions.map(sub => `
    <tr>
      <td>${sub.studentId}</td>
      <td>${new Date(sub.submittedAt).toLocaleString()}</td>
      <td>${sub.stages.length} stages</td>
      <td>
        <button onclick="viewSubmission('${sub.studentId}', '${assignmentId}')">
          View
        </button>
      </td>
    </tr>
  `).join('');
  
  document.getElementById('submissions-table').innerHTML = tableHTML;
}

function viewSubmission(studentId, assignmentId) {
  // Fetch and display full submission details
  ipcRenderer.invoke('get-final-submissions', {
    assignmentId,
    studentId
  }).then(submissions => {
    if (submissions.length > 0) {
      showSubmissionModal(submissions[0]);
    }
  });
}
```

## Notes

1. **All data is in JSON** - No need to read files from disk (though they exist as backup)
2. **Code is stored as strings** - Already contains full file content
3. **Easy to parse** - Standard JSON structure
4. **Timestamps are ISO 8601** - Use `new Date(timestamp)` to parse
5. **Task IDs are consistent** - Match the task IDs from assignment definition
