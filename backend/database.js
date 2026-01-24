/**
 * database.js
 * Simple local JSON database manager for assignments.
 */
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../assignments_db.json');

// Ensure DB file exists
if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify([], null, 2));
}

function saveAssignment(assignmentData) {
    try {
        const data = fs.readFileSync(DB_PATH);
        const assignments = JSON.parse(data);

        // Add ID and Timestamp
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

module.exports = { saveAssignment, getAssignments };
