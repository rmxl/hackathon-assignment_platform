// Load and display grades
async function loadGrades() {
    try {
        const studentId = 'student-1';
        const submissions = await ipcRenderer.invoke('get-final-submissions', { studentId });
        const assignments = await ipcRenderer.invoke('get-assignments');
        
        const gradedSubmissions = submissions.filter(s => s.status === 'graded' && s.grade !== undefined);
        
        const gradesContainer = document.getElementById('grades-list');
        
        if (gradedSubmissions.length === 0) {
            gradesContainer.innerHTML = `
                <div style="text-align: center; padding: 60px 20px; color: #888;">
                    <svg style="width: 80px; height: 80px; margin-bottom: 20px; opacity: 0.5;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"></path>
                        <path d="M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                    </svg>
                    <h3 style="color: #666;">No Grades Yet</h3>
                    <p style="color: #888;">Your graded assignments will appear here.</p>
                </div>
            `;
            
            document.getElementById('graded-count').textContent = '0';
            document.getElementById('average-grade').textContent = '--';
            document.getElementById('highest-grade').textContent = '--';
            return;
        }
        
        const grades = gradedSubmissions.map(s => parseFloat(s.grade) || 0);
        const average = (grades.reduce((a, b) => a + b, 0) / grades.length).toFixed(1);
        const highest = Math.max(...grades).toFixed(1);
        
        document.getElementById('graded-count').textContent = gradedSubmissions.length;
        document.getElementById('average-grade').textContent = average;
        document.getElementById('highest-grade').textContent = highest;
        
        gradesContainer.innerHTML = gradedSubmissions.map(submission => {
            const assignment = assignments.find(a => a.id === submission.assignmentId);
            const assignmentTitle = assignment ? assignment.title : 'Unknown Assignment';
            const grade = parseFloat(submission.grade) || 0;
            const gradedDate = submission.gradedAt ? new Date(submission.gradedAt).toLocaleDateString() : 'N/A';
            
            let gradeColor = '#6fcf97';
            if (grade < 50) gradeColor = '#ff6b6b';
            else if (grade < 70) gradeColor = '#ffa726';
            else if (grade < 85) gradeColor = '#ffd93d';
            
            return `
                <div class="grade-card" style="background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.05); border-radius: 12px; padding: 24px; margin-bottom: 16px; transition: all 0.3s ease;" 
                     onmouseover="this.style.background='rgba(255,255,255,0.05)'; this.style.borderColor='rgba(255,255,255,0.1)'" 
                     onmouseout="this.style.background='rgba(255,255,255,0.02)'; this.style.borderColor='rgba(255,255,255,0.05)'">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px;">
                        <div style="flex: 1;">
                            <h3 style="color: white; font-size: 1.2rem; margin-bottom: 8px;">${assignmentTitle}</h3>
                            <div style="display: flex; gap: 12px; align-items: center; color: #888; font-size: 0.9rem;">
                                <span>📅 ${gradedDate}</span>
                                <span>•</span>
                                <span>✅ Graded</span>
                            </div>
                        </div>
                        <div style="text-align: right;">
                            <div style="font-size: 2.5rem; font-weight: 700; color: ${gradeColor}; line-height: 1;">${grade}</div>
                            <div style="font-size: 0.9rem; color: #888; margin-top: 4px;">out of 100</div>
                        </div>
                    </div>
                    
                    ${submission.feedback ? `
                        <div style="background: rgba(0,0,0,0.2); padding: 16px; border-radius: 8px; border-left: 3px solid ${gradeColor};">
                            <div style="color: #aaa; font-size: 0.85rem; margin-bottom: 6px; font-weight: 600;">📝 Feedback</div>
                            <div style="color: #ddd; line-height: 1.6; font-size: 0.95rem;">${submission.feedback}</div>
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');
        
    } catch (error) {
        console.error('Error loading grades:', error);
        document.getElementById('grades-list').innerHTML = `
            <div style="text-align: center; padding: 40px; color: #ff6b6b;">
                <p>Error loading grades. Please try again.</p>
            </div>
        `;
    }
}
