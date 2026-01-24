// Sample data for assignments
const assignmentsData = {
    current: [
        {
            id: 1,
            course: "Distributed Systems",
            title: "Implement Raft Consensus Algorithm",
            description: "Build a distributed consensus system using the Raft algorithm with leader election and log replication.",
            deadline: "2026-01-28",
            stages: 5,
            completedStages: 2
        },
        {
            id: 2,
            course: "Operating Systems",
            title: "Custom Shell Implementation",
            description: "Create a Unix-like shell with command parsing, process management, and I/O redirection.",
            deadline: "2026-01-30",
            stages: 4,
            completedStages: 1
        },
        {
            id: 3,
            course: "Machine Learning",
            title: "Neural Network from Scratch",
            description: "Implement a feedforward neural network with backpropagation without using ML libraries.",
            deadline: "2026-02-05",
            stages: 6,
            completedStages: 3
        }
    ],
    upcoming: [
        {
            id: 4,
            course: "Design & Analysis of Algorithms",
            title: "Dynamic Programming Solutions",
            description: "Solve advanced DP problems and analyze time complexity with detailed explanations.",
            postingDate: "2026-02-01",
            stages: 5
        },
        {
            id: 5,
            course: "Software Systems",
            title: "RESTful API Design",
            description: "Design and implement a scalable REST API with authentication and rate limiting.",
            postingDate: "2026-02-03",
            stages: 4
        }
    ],
    past: [
        {
            id: 6,
            course: "Data Structures",
            title: "Advanced Tree Implementations",
            description: "Implement AVL trees, Red-Black trees, and B-trees with full balancing operations.",
            deadline: "2026-01-15",
            grade: 95,
            stages: 5,
            completedStages: 5
        },
        {
            id: 7,
            course: "Distributed Systems",
            title: "MapReduce Framework",
            description: "Build a simplified MapReduce system for distributed data processing.",
            deadline: "2026-01-10",
            grade: 88,
            stages: 4,
            completedStages: 4
        },
        {
            id: 8,
            course: "Operating Systems",
            title: "Memory Management Simulator",
            description: "Simulate different memory allocation strategies and page replacement algorithms.",
            deadline: "2026-01-05",
            grade: 92,
            stages: 6,
            completedStages: 6
        }
    ]
};

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    initializeNavigation();
    initializeTabs();
    loadAssignments();
    updateStats();
});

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
        <div class="assignment-card">
            <div class="assignment-header">
                <div class="assignment-course">${assignment.course}</div>
                <h3 class="assignment-title">${assignment.title}</h3>
                <p class="assignment-description">${assignment.description}</p>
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
                <button class="btn btn-primary" onclick="attemptAssignment(${assignment.id})">
                    Attempt Assignment
                </button>
            </div>
        </div>
    `).join('');
}

function renderUpcomingAssignments() {
    const container = document.getElementById('upcoming-assignments');
    
    if (assignmentsData.upcoming.length === 0) {
        container.innerHTML = createEmptyState('🎯', 'No upcoming assignments', 'Check back later for new assignments');
        return;
    }
    
    container.innerHTML = assignmentsData.upcoming.map(assignment => `
        <div class="assignment-card">
            <div class="assignment-header">
                <div class="assignment-course">${assignment.course}</div>
                <h3 class="assignment-title">${assignment.title}</h3>
                <p class="assignment-description">${assignment.description}</p>
            </div>
            
            <div class="assignment-meta">
                <div class="meta-item">
                    <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                    <span class="meta-label">Posting Date:</span>
                    <span class="meta-value">${formatDate(assignment.postingDate)}</span>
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
                    Available Soon
                </button>
            </div>
        </div>
    `).join('');
}

function renderPastAssignments() {
    const container = document.getElementById('past-assignments');
    
    if (assignmentsData.past.length === 0) {
        container.innerHTML = createEmptyState('📝', 'No past assignments', 'Completed assignments will appear here');
        return;
    }
    
    container.innerHTML = assignmentsData.past.map(assignment => `
        <div class="assignment-card">
            <div class="assignment-header">
                <div class="assignment-course">${assignment.course}</div>
                <h3 class="assignment-title">${assignment.title}</h3>
                <p class="assignment-description">${assignment.description}</p>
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
                    <span class="meta-value">${formatDate(assignment.deadline)}</span>
                </div>
                <div class="meta-item">
                    <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                        <line x1="12" y1="18" x2="12" y2="12"></line>
                        <line x1="9" y1="15" x2="15" y2="15"></line>
                    </svg>
                    <span class="meta-label">Grade:</span>
                    <span class="meta-value">
                        <span class="${getGradeClass(assignment.grade)}">${assignment.grade}%</span>
                    </span>
                </div>
            </div>
            
            <div class="assignment-actions">
                <button class="btn btn-secondary" onclick="viewAssignment(${assignment.id})">
                    View Assignment
                </button>
            </div>
        </div>
    `).join('');
}

// Update statistics
function updateStats() {
    document.getElementById('current-count').textContent = assignmentsData.current.length;
    document.getElementById('upcoming-count').textContent = assignmentsData.upcoming.length;
    document.getElementById('completed-count').textContent = assignmentsData.past.length;
}

// Helper functions
function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    return date.toLocaleDateString('en-US', options);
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

// Action handlers
function attemptAssignment(id) {
    console.log(`Attempting assignment ${id}`);
    // Save assignment ID to localStorage
    localStorage.setItem('currentAssignmentId', id);
    // Navigate to assignment workspace
    window.location.href = 'assignment-workspace.html';
}

function viewAssignment(id) {
    console.log(`Viewing assignment ${id}`);
    // Save assignment ID to localStorage
    localStorage.setItem('viewAssignmentId', id);
    // Navigate to assignment workspace in view-only mode
    window.location.href = 'assignment-workspace.html?mode=view';
}
