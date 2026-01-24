/**
 * database.js
 * Simple local JSON database manager for assignments.
 */
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../assignments_db.json');
const SUBMISSIONS_PATH = path.join(__dirname, '../submissions_db.json');
const FINAL_SUBMISSIONS_PATH = path.join(__dirname, '../final_submissions_db.json');
const SUBMISSIONS_DIR = path.join(__dirname, '../student_submissions');

// Ensure DB file exists
if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify([], null, 2));
}

// Ensure submissions file exists
if (!fs.existsSync(SUBMISSIONS_PATH)) {
    fs.writeFileSync(SUBMISSIONS_PATH, JSON.stringify([], null, 2));
}

// Ensure final submissions file exists
if (!fs.existsSync(FINAL_SUBMISSIONS_PATH)) {
    fs.writeFileSync(FINAL_SUBMISSIONS_PATH, JSON.stringify([], null, 2));
}

// Ensure submissions directory exists
if (!fs.existsSync(SUBMISSIONS_DIR)) {
    fs.mkdirSync(SUBMISSIONS_DIR, { recursive: true });
}

function saveAssignment(assignmentData) {
    try {
        const data = fs.readFileSync(DB_PATH);
        const assignments = JSON.parse(data);

        if (assignmentData.id) {
            // Update existing
            const index = assignments.findIndex(a => a.id === assignmentData.id);
            if (index !== -1) {
                assignments[index] = {
                    ...assignments[index],
                    ...assignmentData,
                    updated_at: new Date().toISOString()
                };
                fs.writeFileSync(DB_PATH, JSON.stringify(assignments, null, 2));
                return { success: true, id: assignmentData.id };
            }
        }

        // Create new
        const newAssignment = {
            id: 'assign_' + Date.now(),
            created_at: new Date().toISOString(),
            ...assignmentData
        };

        assignments.push(newAssignment);
        fs.writeFileSync(DB_PATH, JSON.stringify(assignments, null, 2));

        return { success: true, id: newAssignment.id };
    } catch (e) {
        console.error("DB Save Error:", e);
        return { success: false, error: e.message };
    }
}

function getAssignments() {
    try {
        if (!fs.existsSync(DB_PATH)) return [];
        const data = fs.readFileSync(DB_PATH);
        return JSON.parse(data);
    } catch (e) {
        console.error("DB Read Error:", e);
        return [];
    }
}

function saveSubmission(assignmentId, submission) {
    try {
        if (!fs.existsSync(SUBMISSIONS_PATH)) {
            fs.writeFileSync(SUBMISSIONS_PATH, JSON.stringify([], null, 2));
        }

        const data = fs.readFileSync(SUBMISSIONS_PATH);
        const submissions = JSON.parse(data);

        // Find existing submission for this student and assignment
        const studentId = submission.studentId || 'student-1';
        const existingIdx = submissions.findIndex(
            s => s.assignmentId === assignmentId && s.studentId === studentId && s.stageId === submission.stageId
        );

        const submissionRecord = {
            assignmentId,
            studentId,
            stageId: submission.stageId,
            answers: submission.answers,
            timestamp: new Date().toISOString()
        };

        if (existingIdx >= 0) {
            // Update existing submission
            submissions[existingIdx] = submissionRecord;
        } else {
            // Add new submission
            submissions.push(submissionRecord);
        }

        fs.writeFileSync(SUBMISSIONS_PATH, JSON.stringify(submissions, null, 2));
        return { success: true };
    } catch (e) {
        console.error('DB Save Submission Error:', e);
        return { success: false, error: e.message };
    }
}

function getSubmissions(assignmentId = null, studentId = null) {
    try {
        if (!fs.existsSync(SUBMISSIONS_PATH)) return [];
        const data = fs.readFileSync(SUBMISSIONS_PATH);
        let submissions = JSON.parse(data);

        // Filter by assignmentId if provided
        if (assignmentId) {
            submissions = submissions.filter(s => s.assignmentId === assignmentId);
        }

        // Filter by studentId if provided
        if (studentId) {
            submissions = submissions.filter(s => s.studentId === studentId);
        }

        return submissions;
    } catch (e) {
        console.error('DB Read Submissions Error:', e);
        return [];
    }
}

/**
 * Save final submission with file structure
 * Creates a proper directory structure: student_submissions/{studentId}/{assignmentId}/stages/{stageId}/tasks/{taskId}/{files}
 */
function saveFinalSubmission(finalSubmission) {
    try {
        const { studentId, assignmentId, stages, submittedAt } = finalSubmission;
        
        // Create directory structure
        const studentDir = path.join(SUBMISSIONS_DIR, studentId);
        const assignmentDir = path.join(studentDir, assignmentId);
        
        if (!fs.existsSync(assignmentDir)) {
            fs.mkdirSync(assignmentDir, { recursive: true });
        }
        
        // Save files for each stage and task
        if (stages && Array.isArray(stages)) {
            stages.forEach(stage => {
                const stageDir = path.join(assignmentDir, 'stages', String(stage.stageId));
                
                if (!fs.existsSync(stageDir)) {
                    fs.mkdirSync(stageDir, { recursive: true });
                }
                
                // Save viva answers if present
                if (stage.vivaAnswers && stage.vivaAnswers.length > 0) {
                    const vivaPath = path.join(stageDir, 'viva_answers.json');
                    fs.writeFileSync(vivaPath, JSON.stringify(stage.vivaAnswers, null, 2));
                }
                
                // Save code files for each task
                if (stage.code && typeof stage.code === 'object') {
                    Object.entries(stage.code).forEach(([taskId, taskFiles]) => {
                        if (typeof taskFiles === 'object' && taskFiles !== null) {
                            const taskDir = path.join(stageDir, 'tasks', String(taskId));
                            
                            if (!fs.existsSync(taskDir)) {
                                fs.mkdirSync(taskDir, { recursive: true });
                            }
                            
                            // Save each file
                            Object.entries(taskFiles).forEach(([fileName, content]) => {
                                const filePath = path.join(taskDir, fileName);
                                fs.writeFileSync(filePath, content);
                            });
                        }
                    });
                }
            });
        }
        
        // Save metadata
        const metadataPath = path.join(assignmentDir, 'submission_metadata.json');
        fs.writeFileSync(metadataPath, JSON.stringify({
            studentId,
            assignmentId,
            submittedAt,
            stageCount: stages ? stages.length : 0
        }, null, 2));
        
        // Also save to final submissions database for quick reference
        const data = fs.readFileSync(FINAL_SUBMISSIONS_PATH);
        const finalSubmissions = JSON.parse(data);
        
        // Remove old submission if exists
        const existingIdx = finalSubmissions.findIndex(
            s => s.assignmentId === assignmentId && s.studentId === studentId
        );
        
        const submissionRecord = {
            assignmentId,
            studentId,
            submittedAt,
            submissionPath: assignmentDir,
            stages: stages ? stages.map(s => ({
                stageId: s.stageId,
                stageTitle: s.stageTitle,
                status: s.status
            })) : []
        };
        
        if (existingIdx >= 0) {
            finalSubmissions[existingIdx] = submissionRecord;
        } else {
            finalSubmissions.push(submissionRecord);
        }
        
        fs.writeFileSync(FINAL_SUBMISSIONS_PATH, JSON.stringify(finalSubmissions, null, 2));
        
        return { 
            success: true, 
            submissionPath: assignmentDir,
            message: 'Submission saved successfully with file structure'
        };
    } catch (e) {
        console.error('DB Save Final Submission Error:', e);
        return { success: false, error: e.message };
    }
}

/**
 * Get final submissions
 */
function getFinalSubmissions(assignmentId = null, studentId = null) {
    try {
        if (!fs.existsSync(FINAL_SUBMISSIONS_PATH)) return [];
        const data = fs.readFileSync(FINAL_SUBMISSIONS_PATH);
        let submissions = JSON.parse(data);
        
        if (assignmentId) {
            submissions = submissions.filter(s => s.assignmentId === assignmentId);
        }
        
        if (studentId) {
            submissions = submissions.filter(s => s.studentId === studentId);
        }
        
        return submissions;
    } catch (e) {
        console.error('DB Read Final Submissions Error:', e);
        return [];
    }
}

/**
 * Save a single working file to the student submissions directory
 * This allows students to see their files in their local system during development
 */
function saveStudentFile(fileData) {
    try {
        const { studentId, assignmentId, stageId, taskId, fileName, content } = fileData;
        
        if (!studentId || !assignmentId || !stageId || !taskId) {
            throw new Error('Missing required file path parameters');
        }

        // Create directory structure
        // student_submissions/{studentId}/{assignmentId}/stages/{stageId}/tasks/{taskId}/
        const taskDir = path.join(
            SUBMISSIONS_DIR, 
            studentId, 
            assignmentId, 
            'stages', 
            String(stageId), 
            'tasks', 
            String(taskId)
        );
        
        if (!fs.existsSync(taskDir)) {
            fs.mkdirSync(taskDir, { recursive: true });
        }
        
        const filePath = path.join(taskDir, fileName);
        fs.writeFileSync(filePath, content);
        
        return { success: true, filePath };
    } catch (e) {
        console.error('Save File Error:', e);
        return { success: false, error: e.message };
    }
}

module.exports = { 
    saveAssignment, 
    getAssignments, 
    saveSubmission, 
    getSubmissions,
    saveFinalSubmission,
    getFinalSubmissions,
    saveStudentFile
};
