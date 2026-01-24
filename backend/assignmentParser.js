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

module.exports = { parseAssignmentPDF, parseAssignmentText };
