const path = require('path');

// Determine root directory from this file's location: src/config/paths.js
const ROOT = path.resolve(__dirname, '../../');
const DATABASE_DIR = path.join(ROOT, 'database');
const STORAGE_DIR = path.join(ROOT, 'storage');
const SUBMISSIONS_DIR = path.join(STORAGE_DIR, 'submissions');
const ASSIGNMENTS_DIR = path.join(STORAGE_DIR, 'assignments');

module.exports = {
    ROOT,
    DATABASE_DIR,
    STORAGE_DIR,
    SUBMISSIONS_DIR,
    ASSIGNMENTS_DIR,
    DB_PATHS: {
        ASSIGNMENTS: path.join(DATABASE_DIR, 'assignments_db.json'),
        SUBMISSIONS: path.join(DATABASE_DIR, 'submissions_db.json'),
        FINAL_SUBMISSIONS: path.join(DATABASE_DIR, 'final_submissions_db.json')
    }
};
