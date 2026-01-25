/**
 * database.js
 * Local JSON database manager for assignments.
 * REFACTORED: Now uses centralized paths and modular structure.
 */
const fs = require('fs');
const path = require('path');
const { DB_PATHS, SUBMISSIONS_DIR } = require('../config/paths');

// Use paths from config
const DB_PATH = DB_PATHS.ASSIGNMENTS;
const SUBMISSIONS_PATH = DB_PATHS.SUBMISSIONS;
const FINAL_SUBMISSIONS_PATH = DB_PATHS.FINAL_SUBMISSIONS;

// Ensure DB directories and files exist
function initializeDatabase() {
    const dirs = [
        path.dirname(DB_PATH),
        SUBMISSIONS_DIR
    ];

    dirs.forEach(dir => {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    });

    [DB_PATH, SUBMISSIONS_PATH, FINAL_SUBMISSIONS_PATH].forEach(filePath => {
        if (!fs.existsSync(filePath)) {
            fs.writeFileSync(filePath, JSON.stringify([], null, 2));
        }
    });
}

initializeDatabase();

function saveAssignment(assignmentData) {
    try {
        const data = fs.readFileSync(DB_PATH);
        const assignments = JSON.parse(data);

        // Check if updating existing assignment (valid ID provided)
        if (assignmentData.id && assignmentData.id !== null && assignmentData.id !== 'null') {
            const index = assignments.findIndex(a => a.id === assignmentData.id);
            if (index !== -1) {
                // Ensure deadline is valid when updating
                let deadline = assignmentData.deadline;
                if (!deadline || deadline.trim() === '') {
                    // Keep existing deadline or set default
                    deadline = assignments[index].deadline;
                    if (!deadline || deadline.trim() === '') {
                        const defaultDeadline = new Date();
                        defaultDeadline.setDate(defaultDeadline.getDate() + 7);
                        deadline = defaultDeadline.toISOString();
                        console.log(`⚠️  No deadline in update, setting default: ${deadline}`);
                    }
                }
                
                // Update existing assignment
                assignments[index] = {
                    ...assignments[index],
                    ...assignmentData,
                    deadline: deadline,
                    updated_at: new Date().toISOString()
                };
                fs.writeFileSync(DB_PATH, JSON.stringify(assignments, null, 2));
                return { success: true, id: assignmentData.id };
            }
        }

        // Create new assignment with generated ID
        // Handle empty or missing deadline - default to 7 days from now
        const createdAt = new Date();
        let deadline = assignmentData.deadline;
        if (!deadline || deadline.trim() === '') {
            const defaultDeadline = new Date(createdAt.getTime() + 7 * 24 * 60 * 60 * 1000);
            deadline = defaultDeadline.toISOString();
            console.log(`⚠️  No deadline provided, setting default: ${deadline}`);
        }

        const newAssignment = {
            ...assignmentData,
            id: 'assign_' + Date.now(),
            created_at: createdAt.toISOString(),
            deadline: deadline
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
 * Creates a proper directory structure: storage/submissions/{studentId}/{assignmentId}/stages/{stageId}/tasks/{taskId}/{files}
 */
function saveFinalSubmission(finalSubmission) {
    try {
        console.log('=== SAVING FINAL SUBMISSION ===');
        console.log('Submission data:', JSON.stringify(finalSubmission, null, 2));

        const { studentId, assignmentId, stages, submittedAt } = finalSubmission;

        if (!studentId || !assignmentId) {
            throw new Error('Missing studentId or assignmentId');
        }

        // Create directory structure
        const studentDir = path.join(SUBMISSIONS_DIR, studentId);
        const assignmentDir = path.join(studentDir, assignmentId);

        console.log('Submission directory:', assignmentDir);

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
        console.log('Reading final submissions from:', FINAL_SUBMISSIONS_PATH);
        const data = fs.readFileSync(FINAL_SUBMISSIONS_PATH);
        const finalSubmissions = JSON.parse(data);
        console.log('Current final submissions count:', finalSubmissions.length);

        // Remove old submission if exists
        const existingIdx = finalSubmissions.findIndex(
            s => s.assignmentId === assignmentId && s.studentId === studentId
        );

        console.log('Existing submission index:', existingIdx);

        const submissionRecord = {
            assignmentId,
            studentId,
            submittedAt,
            submissionPath: assignmentDir, // Keep path for file system reference
            stages: stages ? stages.map(s => ({
                stageId: s.stageId,
                stageTitle: s.stageTitle,
                status: s.status,
                vivaAnswers: s.vivaAnswers || [],
                code: s.code || {} // Include all code files content
            })) : []
        };

        if (existingIdx >= 0) {
            finalSubmissions[existingIdx] = submissionRecord;
        } else {
            finalSubmissions.push(submissionRecord);
        }

        console.log('Writing final submissions. Total count:', finalSubmissions.length);
        fs.writeFileSync(FINAL_SUBMISSIONS_PATH, JSON.stringify(finalSubmissions, null, 2));
        console.log('Final submission saved successfully!');

        return {
            success: true,
            submissionPath: assignmentDir,
            message: 'Submission saved successfully with file structure'
        };
    } catch (e) {
        console.error('DB Save Final Submission Error:', e);
        console.error('Error stack:', e.stack);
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
        // storage/submissions/{studentId}/{assignmentId}/stages/{stageId}/tasks/{taskId}/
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


/**
 * Save grading feedback and score for a submission
 */
function saveGrade(gradingData) {
    try {
        const { assignmentId, studentId, grade, feedback, gradedAt } = gradingData;

        if (!fs.existsSync(FINAL_SUBMISSIONS_PATH)) {
            return { success: false, error: "No submissions found DB" };
        }

        const data = fs.readFileSync(FINAL_SUBMISSIONS_PATH);
        const submissions = JSON.parse(data);

        const index = submissions.findIndex(
            s => s.assignmentId === assignmentId && s.studentId === studentId
        );

        if (index === -1) {
            return { success: false, error: "Submission not found" };
        }

        // Update submission with grading info
        submissions[index] = {
            ...submissions[index],
            status: 'graded',
            grade: grade,
            feedback: feedback,
            gradedAt: gradedAt || new Date().toISOString()
        };

        fs.writeFileSync(FINAL_SUBMISSIONS_PATH, JSON.stringify(submissions, null, 2));
        return { success: true };
    } catch (e) {
        console.error("Save Grade Error:", e);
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
    saveStudentFile,
    saveGrade
};
