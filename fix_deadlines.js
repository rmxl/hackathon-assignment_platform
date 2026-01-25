const fs = require('fs');
const path = require('path');

// Load assignments database
const dbPath = path.join(__dirname, 'database', 'assignments_db.json');
const assignments = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

console.log('🔍 Checking for assignments with empty deadlines...\n');

let fixedCount = 0;

assignments.forEach((assignment, index) => {
    if (!assignment.deadline || assignment.deadline.trim() === '') {
        console.log(`⚠️  Assignment ${index + 1}: "${assignment.title || 'Untitled'}" (ID: ${assignment.id})`);
        console.log(`   Created: ${assignment.created_at || 'Unknown'}`);
        
        // Calculate default deadline (7 days from creation or now)
        const createdDate = assignment.created_at ? new Date(assignment.created_at) : new Date();
        const defaultDeadline = new Date(createdDate.getTime() + 7 * 24 * 60 * 60 * 1000);
        
        assignment.deadline = defaultDeadline.toISOString();
        console.log(`   ✅ Fixed with deadline: ${assignment.deadline}\n`);
        fixedCount++;
    }
});

if (fixedCount > 0) {
    // Write back to database
    fs.writeFileSync(dbPath, JSON.stringify(assignments, null, 2));
    console.log(`\n✅ Fixed ${fixedCount} assignment(s) with empty deadlines.`);
    console.log(`📝 Database updated: ${dbPath}`);
} else {
    console.log('✅ All assignments have valid deadlines!');
}
