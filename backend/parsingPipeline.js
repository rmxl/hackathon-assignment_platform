/**
 * parsingPipeline.js
 * Orchestrates Extraction -> Structuring
 * REFACTORED: Now processes full text instead of segments.
 */
const { structureAssignment } = require('./llmService');

async function runPipeline(buffer, apiKey) {
    console.log("Starting Pipeline (Full PDF Mode)...");

    // 1. Extraction (Raw Text using pdf-parse directly)
    const pdf = require('pdf-parse');
    let rawText = "";

    try {
        const data = await pdf(buffer);
        rawText = data.text;
    } catch (e) {
        console.error("PDF Parsing Error:", e);
        return { error: "Failed to extract text from PDF" };
    }

    console.log("Raw Text Length:", rawText.length);

    // 2. Structuring (Single LLM Call)
    console.log("Structuring full assignment with LLM...");
    const structuredData = await structureAssignment(rawText, apiKey);

    // 3. Fallback / Default structure if LLM fails
    let finalOutput = {
        title: "Parsed Assignment",
        description: "",
        constraints: {
            noCopyPaste: false,
            noSelection: false,
            allowPause: true
        },
        stages: [],
        guidelines: []
    };

    if (structuredData) {
        if (structuredData.title) finalOutput.title = structuredData.title;
        if (structuredData.description) finalOutput.description = structuredData.description;
        if (structuredData.stages) finalOutput.stages = structuredData.stages;
        if (structuredData.guidelines) finalOutput.guidelines = structuredData.guidelines;
    } else {
        // Fallback: Just put everything in one big stage
        finalOutput.stages.push({
            name: "Unstructured Assignment",
            substages: [{
                type: "open-ended",
                value: rawText || "No text extracted."
            }]
        });
    }

    console.log("Pipeline Finished. Output stages count:", finalOutput.stages.length);
    return finalOutput;
}

module.exports = { runPipeline };
