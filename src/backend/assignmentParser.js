const pdf = require('pdf-parse');
const fs = require('fs');

async function parseAssignmentPDF(input) {
    let dataBuffer;
    if (typeof input === 'string') {
        dataBuffer = fs.readFileSync(input);
    } else {
        dataBuffer = Buffer.from(input); // Ensure it's a Buffer
    }
    const data = await pdf(dataBuffer);
    const text = data.text;
    return parseAssignmentText(text);
}

function parseAssignmentText(text) {
    const result = {
        title: '',
        description: '',
        constraints: {
            noCopyPaste: false,
            noSelection: false,
            allowPause: true
        },
        questions: []
    };

    // Heuristic Parsing Logic

    // 1. Title (First line or line starting with "Assignment" or "Title")
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length > 0) {
        result.title = lines[0];
    }

    // 2. Description (Text until "Rules" or "Steps")
    let desc = [];
    let i = 1;
    while (i < lines.length) {
        const line = lines[i];
        if (line.match(/rules|constraints|steps|instructions/i)) break;
        desc.push(line);
        i++;
    }
    result.description = desc.join('\n');

    // 3. Constraints
    const fullText = text.toLowerCase();
    if (fullText.includes('no copy') || fullText.includes('disable copy')) result.constraints.noCopyPaste = true;
    if (fullText.includes('no selection')) result.constraints.noSelection = true;
    if (fullText.includes('no pause')) result.constraints.allowPause = false;

    // 4. Questions / Steps extraction
    // Look for patterns like "Step 1:", "Task:", "Question:"
    let currentCategory = 'interpretation'; // Default

    for (; i < lines.length; i++) {
        const line = lines[i];

        // Detect Category Change
        if (line.match(/design|flowchart|diagram/i)) currentCategory = 'design';
        else if (line.match(/code|implement|program/i)) currentCategory = 'code';
        else if (line.match(/edge case|test|break/i)) currentCategory = 'edge';
        else if (line.match(/critical|reflection|trade-off/i)) currentCategory = 'critical';

        // Detect Question
        if (line.match(/^(step|task|question)\s*\d+[:.]/i) || line.endsWith('?')) {
            result.questions.push({
                type: currentCategory,
                text: line,
                format: 'Text Input' // Default
            });
        }
    }

    // Fallback: If no questions found, add a generic one
    if (result.questions.length === 0) {
        result.questions.push({
            type: 'interpretation',
            text: 'Summarize the main objective of this assignment.',
            format: 'Text Input'
        });
    }

    return result;
}

/**
 * Robustly parses the input JSON object (e.g. from del.json)
 * and normalizes it into the application's expected Assignment structure.
 */
function parseAssignmentJSON(jsonData) {
    try {
        const raw = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;

        // generated ID if not present
        const id = raw.id || `assign_${Date.now()}_debug`;

        // Normalize stages/substages to stages/tasks
        const stages = (raw.stages || []).map((stage, sIdx) => {
            const stageId = stage.id || (sIdx + 1);

            // "substages" in del.json or "tasks" in advanced_assignment.json
            // Map both to "substages" internally for frontend compatibility
            const tasksSource = stage.tasks || stage.substages || [];
            
            const tasks = tasksSource.map((sub, tIdx) => {
                const taskId = sub.id || (tIdx + 1);
                
                // Determine task type based on available fields or explicit type
                let type = sub.type || 'text';
                
                // Map complex types to simple internal types supported by frontend badges
                // Frontend badges: code, mcq, open-ended
                // New types: debugging, reasoning, code-completion, edge-case-generation -> map to open-ended or code
                if (['code-completion', 'debugging', 'code-fix', 'implementation'].includes(type) || sub.originalType === 'code') {
                    type = 'code';
                } else if (['reasoning', 'design', 'theory', 'ordering', 'edge-case-generation', 'interpretation', 'scenario'].includes(type)) {
                    // Logic/Theory questions
                    type = 'open-ended'; 
                }

                // Map content fields
                // advanced_assignment.json uses 'description' and 'starterCode'
                // del.json used 'value', 'codeTemplate', 'hints'
                
                const questionText = sub.description || sub.value || sub.question || '';
                const codeSnippet = sub.starterCode || sub.codeTemplate || '';

                return {
                    id: taskId,
                    name: sub.title || sub.name || `Task ${taskId}`,
                    title: sub.title || sub.name || `Task ${taskId}`,
                    type: type, // Derived simple type for badge
                    originalType: sub.type, // Keep original specific type
                    
                    value: questionText,
                    question: questionText,
                    
                    codeTemplate: codeSnippet,
                    
                    marks: sub.marks || 0,
                    hints: sub.hints || sub.metadata?.hints || [],
                    explanation: sub.explanation || '',
                    language: sub.language || sub.metadata?.language || 'python',
                    validation: sub.validation || null,
                    
                    // Store extra metadata if needed
                    testCases: sub.testCases || [],
                    solutionCode: sub.solutionCode || ''
                };
            });

            return {
                id: stageId,
                name: stage.name || `Stage ${stageId}`, // Ensure 'name' property exists for frontend
                title: stage.name || `Stage ${stageId}`,
                description: stage.description || '',
                status: sIdx === 0 ? 'active' : 'locked', // First stage active
                substages: tasks // Map tasks back to substages property for frontend compatibility
            };
        });

        // Construct final object
        const assignment = {
            id: id,
            title: raw.title || 'Untitled Assignment',
            description: raw.description || '',
            course: raw.course || 'Debug Course',
            deadline: raw.deadline || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // +7 days
            constraints: {
                noCopyPaste: raw.constraints?.noCopyPaste || false,
                noSelection: raw.constraints?.noSelection || false,
                allowPause: raw.constraints?.allowPause !== false // default true
            },
            stages: stages,
            createdAt: new Date().toISOString()
        };

        return assignment;
    } catch (e) {
        console.error("Error in parseAssignmentJSON:", e);
        throw new Error("Failed to parse JSON assignment structure: " + e.message);
    }
}

module.exports = { 
    parseAssignmentPDF, 
    parseAssignmentText,
    parseAssignmentJSON
};
