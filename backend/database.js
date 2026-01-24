/**
 * database.js
 * Simple local JSON database manager for assignments.
 */
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../assignments_db.json');
const SUBMISSIONS_PATH = path.join(__dirname, '../submissions_db.json');

// Ensure DB file exists
if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify([], null, 2));
}

// Ensure submissions file exists
if (!fs.existsSync(SUBMISSIONS_PATH)) {
    fs.writeFileSync(SUBMISSIONS_PATH, JSON.stringify([], null, 2));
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

module.exports = { saveAssignment, getAssignments, saveSubmission, getSubmissions };
