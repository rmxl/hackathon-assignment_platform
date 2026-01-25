// Import IPC Renderer for communication with backend
const { ipcRenderer } = require('electron');

// Sample data for assignments - will be populated from// DOM Elements
let assignmentsData = {
    current: [],
    upcoming: [],
    past: []
};

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('collapsed');
}

// Initialize the app
document.addEventListener('DOMContentLoaded', async () => {
    initializeNavigation();
    initializeTabs();
    await fetchAssignmentsFromDatabase();
    loadAssignments();
    updateStats();
    loadUserInfo();
});

function loadUserInfo() {
    const name = localStorage.getItem('user_name') || 'Student';
    const email = localStorage.getItem('user_email') || '2023XXXX';

    const nameEl = document.querySelector('.user-name');
    const idEl = document.querySelector('.user-id');
    const avatarEl = document.querySelector('.user-avatar');

    if (nameEl) nameEl.textContent = name;
    if (idEl) idEl.textContent = email;

    if (avatarEl) {
        // Create initials
        const initials = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
        avatarEl.textContent = initials;
    }
}

// Fetch assignments from database
async function fetchAssignmentsFromDatabase() {
    try {
        const assignments = await ipcRenderer.invoke('get-assignments');
        // Fetch submissions to see which are completed/graded
        const studentId = 'student-1'; // Mock ID for now
        const submissions = await ipcRenderer.invoke('get-final-submissions', { studentId });

        console.log('Fetched assignments:', assignments);
        console.log('Fetched submissions:', submissions);

        // Reset categories
        assignmentsData.current = [];
        assignmentsData.upcoming = [];
        assignmentsData.past = [];

        const now = new Date();
        now.setHours(0, 0, 0, 0); // Start of today

        // Transform and categorize assignments
        assignments.forEach(assignment => {
            // Calculate progress from localStorage
            let completedStages = 0;
            const progressKey = `assignment-${assignment.id}-progress`;
            const rawProgress = localStorage.getItem(progressKey);

            if (rawProgress) {
                try {
                    const progress = JSON.parse(rawProgress);
                    if (progress.stages && Array.isArray(progress.stages)) {
                        completedStages = progress.stages.filter(s => s.status === 'completed').length;
                    }
                } catch (e) {
                    console.error('Error parsing progress for assignment', assignment.id, e);
                }
            }

            const totalStages = assignment.stages ? assignment.stages.length : 1;
            const isCompleted = completedStages === totalStages && completedStages > 0;

            // Check if this assignment has been graded
            const submission = submissions.find(sub => sub.assignmentId === assignment.id);
            const isGraded = submission && submission.status === 'graded';
            const grade = isGraded ? submission.grade : null;
            const feedback = isGraded ? submission.feedback : null;

            // Parse deadline
            let deadline = assignment.deadline;
            if (!deadline) {
                // Default to 7 days from creation date
                const createdDate = assignment.created_at ? new Date(assignment.created_at) : new Date();
                deadline = new Date(createdDate.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
            }

            const deadlineDate = new Date(deadline);
            deadlineDate.setHours(23, 59, 59, 999); // End of deadline day

            const transformedAssignment = {
                id: assignment.id,
                course: assignment.course || 'General',
                title: assignment.title,
                description: assignment.description,
                deadline: deadline,
                stages: totalStages,
                completedStages: completedStages,
                assignmentData: assignment, // Store full data for workspace
                grade: grade, // Use actual grade from submission
                feedback: feedback, // Include feedback
                isCompleted: isCompleted,
                isGraded: isGraded
            };

            // Categorize based on deadline (not completion status)
            if (deadlineDate < now) {
                // Past: deadline has expired
                assignmentsData.past.push(transformedAssignment);
            } else if (assignment.postingDate && new Date(assignment.postingDate) > now) {
                // Upcoming: has posting date in future
                assignmentsData.upcoming.push(transformedAssignment);
            } else {
                // Current: active assignments with deadline not yet passed
                assignmentsData.current.push(transformedAssignment);
            }
        });

        // Sort by deadline
        assignmentsData.current.sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
        assignmentsData.upcoming.sort((a, b) => new Date(a.postingDate || a.deadline) - new Date(b.postingDate || b.deadline));
        assignmentsData.past.sort((a, b) => new Date(b.deadline) - new Date(a.deadline)); // Most recent first

    } catch (error) {
        console.error('Error fetching assignments:', error);
    }
}

// Navigation between pages
function initializeNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const pages = document.querySelectorAll('.page');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetPage = item.dataset.page;

            // Update active nav item
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            // Update active page
            pages.forEach(page => page.classList.remove('active'));
            document.getElementById(`${targetPage}-page`).classList.add('active');

            // Load grades when grades page is opened
            if (targetPage === 'grades') {
                loadGrades();
            }
        });
    });
}

// Tab switching for assignments
function initializeTabs() {
    const tabs = document.querySelectorAll('.tab');
    const tabContents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetTab = tab.dataset.tab;

            // Update active tab
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            // Update active tab content
            tabContents.forEach(content => content.classList.remove('active'));
            document.getElementById(`${targetTab}-tab`).classList.add('active');
        });
    });
}

// Load and render assignments
function loadAssignments() {
    renderCurrentAssignments();
    renderUpcomingAssignments();
    renderPastAssignments();
}

function renderCurrentAssignments() {
    const container = document.getElementById('current-assignments');

    if (assignmentsData.current.length === 0) {
        container.innerHTML = createEmptyState('📚', 'No current assignments', 'All caught up!');
        return;
    }

    container.innerHTML = assignmentsData.current.map(assignment => `
        <div class="assignment-card ${assignment.isCompleted ? 'assignment-card-completed' : ''}">
            <div class="assignment-header">
                <div class="assignment-course">${assignment.course}</div>
                <h3 class="assignment-title">${assignment.title}</h3>
                ${assignment.isCompleted ? '<span class="status-badge status-completed">✅ Completed</span>' : ''}
            </div>
            
            <div class="assignment-meta">
                <div class="meta-item">
                    <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                    <span class="meta-label">Deadline:</span>
                    <span class="meta-value ${isDeadlineUrgent(assignment.deadline) ? 'deadline-urgent' : ''}">
                        ${formatDate(assignment.deadline)}
                    </span>
                </div>
                <div class="meta-item">
                    <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M22 11.08V12a10 10 0 11-5.93-9.14"></path>
                        <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                    <span class="meta-label">Progress:</span>
                    <span class="meta-value">${assignment.completedStages}/${assignment.stages} stages</span>
                </div>
            </div>
            
            <div class="assignment-actions">
                <button class="btn btn-primary" onclick="attemptAssignment('${assignment.id}')">
                    ${assignment.completedStages > 0 ? (assignment.completedStages === assignment.stages ? 'Review' : 'Continue') : 'Start'} Assignment
                </button>
            </div>
        </div>
    `).join('');
}

function renderUpcomingAssignments() {
    const container = document.getElementById('upcoming-assignments');

    if (assignmentsData.upcoming.length === 0) {
        container.innerHTML = createEmptyState('🎯', 'No upcoming assignments', 'New assignments will appear here when posted');
        return;
    }

    container.innerHTML = assignmentsData.upcoming.map(assignment => {
        const postingDate = assignment.postingDate ? formatDate(assignment.postingDate) : 'TBA';
        const deadline = assignment.deadline ? formatDate(assignment.deadline) : 'TBA';

        return `
        <div class="assignment-card assignment-card-upcoming">
            <div class="assignment-header">
                <div class="assignment-course">${assignment.course}</div>
                <h3 class="assignment-title">${assignment.title}</h3>
                <span class="status-badge status-upcoming">Coming Soon</span>
            </div>
            
            <div class="assignment-meta">
                <div class="meta-item">
                    <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                    <span class="meta-label">Available:</span>
                    <span class="meta-value">${postingDate}</span>
                </div>
                <div class="meta-item">
                    <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                    <span class="meta-label">Deadline:</span>
                    <span class="meta-value">${deadline}</span>
                </div>
                <div class="meta-item">
                    <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="9 11 12 14 22 4"></polyline>
                        <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"></path>
                    </svg>
                    <span class="meta-label">Stages:</span>
                    <span class="meta-value">${assignment.stages} stages</span>
                </div>
            </div>
            
            <div class="assignment-actions">
                <button class="btn btn-secondary" disabled>
                    📅 Available Soon
                </button>
            </div>
        </div>
    `;
    }).join('');
}

function renderPastAssignments() {
    const container = document.getElementById('past-assignments');

    if (assignmentsData.past.length === 0) {
        container.innerHTML = createEmptyState('📝', 'No past assignments', 'Completed and expired assignments will appear here');
        return;
    }

    container.innerHTML = assignmentsData.past.map(assignment => {
        const isCompleted = assignment.completedStages === assignment.stages;
        
        // Determine status based on completion and grading
        let statusClass, statusText;
        if (assignment.isGraded) {
            statusClass = 'status-completed';
            statusText = '✅ Graded';
        } else if (isCompleted) {
            statusClass = 'status-warning';
            statusText = '⏳ Awaiting Grade';
        } else {
            statusClass = 'status-expired';
            statusText = '⏰ Incomplete';
        }
        
        const progress = `${assignment.completedStages}/${assignment.stages}`;

        return `
        <div class="assignment-card assignment-card-past">
            <div class="assignment-header">
                <div class="assignment-course">${assignment.course}</div>
                <h3 class="assignment-title">${assignment.title}</h3>
                <span class="status-badge ${statusClass}">${statusText}</span>
            </div>
            
            <div class="assignment-meta" style="flex-direction: column; align-items: flex-start; gap: 10px;">
                <div class="meta-item">
                    <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                    <span class="meta-label">Deadline:</span>
                    <span class="meta-value">${formatDate(assignment.deadline)}</span>
                </div>
                <div class="meta-item">
                    <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M22 11.08V12a10 10 0 11-5.93-9.14"></path>
                        <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                    <span class="meta-label">Progress:</span>
                    <span class="meta-value">${progress} stages</span>
                </div>
                ${assignment.isGraded ? `
                <div class="meta-item">
                    <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                        <line x1="12" y1="18" x2="12" y2="12"></line>
                        <line x1="9" y1="15" x2="15" y2="15"></line>
                    </svg>
                    <span class="meta-label">Grade:</span>
                    <span class="meta-value">
                        <span class="${getGradeClass(assignment.grade)}">
                            ${assignment.grade}/100
                        </span>
                    </span>
                </div>
                ${assignment.feedback ? `
                <div style="margin-top: 8px; font-size: 0.85rem; color: #aaa; background: rgba(0,0,0,0.2); padding: 8px; border-radius: 4px; width: 100%;">
                    <strong>Feedback:</strong> ${assignment.feedback}
                </div>` : ''}
                ` : ''}
            </div>
            
            <div class="assignment-actions">
                <button class="btn btn-secondary" onclick="viewAssignment('${assignment.id}')">
                    📄 View Submission
                </button>
            </div>
        </div>
    `;
    }).join('');
}

// Update statistics
function updateStats() {
    document.getElementById('current-count').textContent = assignmentsData.current.length;
    document.getElementById('upcoming-count').textContent = assignmentsData.upcoming.length;
    document.getElementById('completed-count').textContent = assignmentsData.past.length;
}

// Helper functions
function formatDate(dateString) {
    if (!dateString) return 'Not set';
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return 'Invalid date';
        const options = { month: 'short', day: 'numeric', year: 'numeric' };
        return date.toLocaleDateString('en-US', options);
    } catch (e) {
        return 'Invalid date';
    }
}

function isDeadlineUrgent(deadline) {
    const today = new Date();
    const deadlineDate = new Date(deadline);
    const daysUntilDeadline = Math.ceil((deadlineDate - today) / (1000 * 60 * 60 * 24));
    return daysUntilDeadline <= 3;
}

function getGradeClass(grade) {
    if (grade >= 90) return 'grade-badge grade-excellent';
    if (grade >= 75) return 'grade-badge grade-good';
    return 'grade-badge grade-average';
}

function createEmptyState(icon, title, subtitle) {
    return `
        <div class="empty-state">
            <div class="empty-state-icon">${icon}</div>
            <div class="empty-state-text">${title}</div>
            <div class="empty-state-subtext">${subtitle}</div>
        </div>
    `;
}

// Action handlers - Make them globally accessible
window.attemptAssignment = function (id) {
    console.log(`Attempting assignment with id: ${id} (type: ${typeof id})`);
    // Find the assignment and save full data to localStorage
    const assignment = assignmentsData.current.find(a => String(a.id) === String(id));
    if (assignment) {
        console.log('Found assignment:', assignment);
        // Store the original assignment data, not the transformed version
        const assignmentToStore = assignment.assignmentData || assignment;
        localStorage.setItem('currentAssignment', JSON.stringify(assignmentToStore));
        console.log('Stored assignment data:', assignmentToStore);

        // Navigate to assignment workspace
        window.location.href = 'assignment-workspace.html';
    } else {
        console.error('Assignment not found with id:', id);
        console.log('Available assignments:', assignmentsData.current.map(a => ({ id: a.id, title: a.title })));
        alert('Error: Assignment not found. Please try again.');
    }
}

window.viewAssignment = function (id) {
    console.log(`Viewing assignment ${id}`);

    // Check if it's a graded assignment
    // Check if it's a graded assignment (or any past assignment)
    const pastAssignment = assignmentsData.past.find(a => a.id == id);

    if (pastAssignment) {
        let title, contentHtml;

        if (pastAssignment.status === 'graded') {
            title = "Assignment Results";
            contentHtml = `
                <div style="font-size: 3rem; font-weight: bold; color: #4ecdc4; margin-bottom: 5px;">
                    ${pastAssignment.grade}<span style="font-size: 1.5rem; color: #888;">/100</span>
                </div>
                <p style="color: #aaa; margin-bottom: 20px;">Total Score</p>
                <div style="text-align: left; background: rgba(255,255,255,0.05); padding: 15px; border-radius: 8px;">
                    <strong style="display:block; margin-bottom: 5px; color: white;">Feedback:</strong>
                    <p style="color: #ddd; line-height: 1.5;">${pastAssignment.feedback || "Good job!"}</p>
                </div>`;
        } else {
            title = "Submission Status";
            contentHtml = `
                <div style="font-size: 3rem; margin-bottom: 10px;">⏳</div>
                <h3 style="color: #fca311; margin-bottom: 15px;">Pending Evaluation</h3>
                <p style="color: #ddd; line-height: 1.5;">
                    Your assignment has been submitted effectively.<br>
                    It is currently waiting for review by the professor.
                </p>
                <div style="margin-top: 20px; font-size: 0.9rem; color: #888;">
                    Submitted on: ${new Date(pastAssignment.assignmentData.submittedAt || Date.now()).toLocaleDateString()}
                </div>`;
        }

        const modalHtml = `
            <div id="grade-modal" class="modal" style="
                display: flex; 
                visibility: visible; 
                opacity: 1; 
                position: fixed;
                top: 0; left: 0; width: 100%; height: 100%;
                background: rgba(0, 0, 0, 0.85);
                backdrop-filter: blur(5px);
                justify-content: center;
                align-items: center;
                z-index: 1000;
            ">
                <div class="modal-content" style="
                    background: #1e1e2e;
                    border: 1px solid #444;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.5);
                    border-radius: 12px;
                    width: 90%;
                    max-width: 450px;
                    overflow: hidden;
                    animation: slideUp 0.3s ease-out;
                ">
                    <div class="modal-header" style="
                        background: #252538;
                        padding: 15px 20px;
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        border-bottom: 1px solid #333;
                    ">
                        <h3 style="margin: 0; font-size: 1.2rem; color: #fff;">${title}</h3>
                        <button onclick="document.getElementById('grade-modal').remove()" style="
                            background: none;
                            border: none;
                            color: #aaa;
                            font-size: 1.5rem;
                            cursor: pointer;
                            line-height: 1;
                            padding: 0 5px;
                        ">&times;</button>
                    </div>
                    <div class="modal-body" style="text-align: center; padding: 30px 20px;">
                        ${contentHtml}
                    </div>
                    <div class="modal-footer" style="
                        padding: 15px 20px;
                        background: #252538;
                        border-top: 1px solid #333;
                        display: flex;
                        justify-content: flex-end;
                        gap: 10px;
                    ">
                        <button class="btn btn-secondary" onclick="document.getElementById('grade-modal').remove()">Close</button>
                    </div>
                </div>
            </div>
            <style>
                @keyframes slideUp {
                    from { transform: translateY(20px); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
            </style>
        `;
        const div = document.createElement('div');
        div.innerHTML = modalHtml;
        document.body.appendChild(div.firstElementChild);
    } else {
        openWorkspace(id);
    }
}

// Helper to open workspace with correct data
window.openWorkspace = function (id) {
    console.log(`Opening workspace for assignment ${id}`);

    // Find assignment data from either Current or Past lists
    // Note: ID mismatch check (loose equality) handles string vs number
    let assignment = assignmentsData.current.find(a => a.id == id);
    if (!assignment) {
        assignment = assignmentsData.past.find(a => a.id == id);
    }

    if (assignment) {
        // Save the correct assignment data so workspace.js loads THIS one
        // We use 'assignmentData' property if it exists (wrapper), otherwise the object itself
        const dataToSave = assignment.assignmentData || assignment;
        localStorage.setItem('currentAssignment', JSON.stringify(dataToSave));
        localStorage.setItem('viewAssignmentId', id);

        // Navigate
        window.location.href = 'assignment-workspace.html?mode=view';
    } else {
        console.error("Assignment data not found for ID:", id);
        alert("Error loading assignment data.");
    }
}

window.logout = function () {
    localStorage.removeItem('user_role');
    localStorage.removeItem('user_email');
    localStorage.removeItem('user_name');
    window.location.href = '../auth/login.html';
}
