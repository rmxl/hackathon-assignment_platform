/**
 * parsingPipeline.js
 * Orchestrates Extraction -> Segmentation -> Structuring
 */
const { parseAssignmentPDF } = require('./assignmentParser'); // Reusing the pdf-parse wrapper
const { segmentText } = require('./segmenter');
const { structureSegment } = require('./llmService');

async function runPipeline(buffer, apiKey) {
    console.log("Starting Pipeline...");

    // 1. Extraction
    const rawResult = await parseAssignmentPDF(buffer);
    const fullText = rawResult.description + "\n" + rawResult.questions.map(q => q.text).join("\n"); // Reconstruct full text for better segmentation if needed, or just use raw text if available. 
    // Actually, let's use the raw text from pdf-parse directly if possible, but assignmentParser returns processed object.
    // Let's modify assignmentParser to return raw text too, or just use what we have.
    // For now, let's assume we pass the buffer to a new extractor or reuse existing one but we need raw text.
    // Let's modify assignmentParser.js to export a raw text extractor.

    // Wait, assignmentParser.js does: data = await pdf(buffer); return parseAssignmentText(data.text);
    // We can just import pdf-parse here directly for raw text to be safe.
    const pdf = require('pdf-parse');
    const data = await pdf(buffer);
    const rawText = data.text;
    console.log("Raw Text Preview:", rawText.substring(0, 500));
    console.log("Total Text Length:", rawText.length);

    // 2. Segmentation
    console.log("Segmenting...");
    const segments = segmentText(rawText);
    console.log(`Found ${segments.length} segments.`);

    // 3. Structuring (Parallel LLM Calls)
    console.log("Structuring with LLM...");
    const structuredSegments = await Promise.all(segments.map(async (seg) => {
        if (seg.type === 'intro') return seg; // Keep intro as is or structure it differently

        const structured = await structureSegment(seg, apiKey);
        if (structured) {
            return {
                ...seg,
                structured: structured
            };
        }
        return seg;
    }));

    // 4. Aggregation
    const finalOutput = {
        title: rawResult.title || "Parsed Assignment",
        description: rawResult.description || "",
        constraints: rawResult.constraints || {
            noCopyPaste: false,
            noSelection: false,
            allowPause: true
        },
        questions: []
    };

    structuredSegments.forEach(seg => {
        if (seg.type === 'intro') {
            finalOutput.description = seg.content;
        } else {
            // Use structured data if available, else fallback
            if (seg.structured) {
                finalOutput.questions.push({
                    text: seg.structured.title + ": " + seg.structured.description,
                    type: seg.structured.type || 'interpretation',
                    format: seg.structured.format || 'Text Input'
                });
            } else {
                finalOutput.questions.push({
                    text: seg.content,
                    type: 'interpretation',
                    format: 'Text Input'
                });
            }
        }
    });

    console.log("Pipeline Finished. Output:", JSON.stringify(finalOutput, null, 2));
    return finalOutput;
}

module.exports = { runPipeline };
