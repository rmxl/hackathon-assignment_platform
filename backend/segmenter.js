/**
 * Segmenter.js
 * Splits raw assignment text into logical chunks (Introduction, Questions, Tasks).
 */

function segmentText(rawText) {
    const segments = [];
    const lines = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 0);

    // 1. Extract Introduction / Context
    // Everything before the first "Question 1" or "Task 1" or "Step 1"
    let introBuffer = [];
    let i = 0;
    // Regex to match Top-Level sections only:
    // 1. "Question 1", "Task 1", "Step 1"
    // 2. "1. Title" (Match "1." but NOT "1.1")
    // 3. "Section 1"
    // 4. Roman numerals? Maybe.
    // Adjusted regex to exclude typical substage patterns like 1.1, 2.1.
    // Matches "1." or "1 " followed by text, but ensures no following dot immediatey.
    const questionRegex = /^((question|task|step|part|section|stage)\s*\d+[:.]?)|(^(\d+|[ivx]+)\s*[:.)](?!\d))/i;

    while (i < lines.length) {
        if (questionRegex.test(lines[i])) break;
        introBuffer.push(lines[i]);
        i++;
    }

    if (introBuffer.length > 0) {
        segments.push({
            id: 'context',
            type: 'intro',
            content: introBuffer.join('\n')
        });
    }

    // 2. Extract Questions
    let currentChunk = [];
    let currentId = 'unknown';

    for (; i < lines.length; i++) {
        const line = lines[i];

        // Check if this line starts a new question
        if (questionRegex.test(line)) {
            // Push previous chunk if exists
            if (currentChunk.length > 0) {
                segments.push({
                    id: currentId,
                    type: 'question',
                    content: currentChunk.join('\n')
                });
            }
            // Start new chunk
            currentId = line.split(':')[0] || line.split('.')[0]; // e.g., "Question 1"
            currentChunk = [line];
        } else {
            currentChunk.push(line);
        }
    }

    // Push final chunk
    if (currentChunk.length > 0) {
        segments.push({
            id: currentId,
            type: 'question',
            content: currentChunk.join('\n')
        });
    }

    return segments;
}

module.exports = { segmentText };
