/**
 * llmService.js
 * Interfaces with Gemini to structure text segments into JSON.
 */
const { GoogleGenerativeAI } = require("@google/generative-ai");

async function structureSegment(segment, apiKey) {
    if (!apiKey) {
        console.warn("No API Key provided, skipping LLM enrichment.");
        return null;
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
    You are an expert educational assistant. Your task is to analyze a section of an assignment and extract structured learning tasks.
    
    Section Context: ${segment.id}
    Raw Text:
    """
    ${segment.content}
    """

    Analyze the text and extract the MAIN task or question described.
    If there are multiple sub-tasks, summarize them into the description or "hints".

    Output JSON Schema:
    {
        "title": "Concise title of this task (e.g. 'KDE Implementation')",
        "description": "Detailed description of what the student needs to do. Include specific requirements.",
        "type": "One of: 'interpretation' (theory/concepts), 'design' (architecture/planning), 'code' (implementation), 'edge' (testing/analysis), 'critical' (reflection)",
        "format": "One of: 'Text Input', 'Code Editor', 'Multiple Choice', 'File Upload'",
        "constraints": ["List of specific constraints (e.g. 'Use numpy only', 'No external libs')"],
        "hints": ["Key steps or hints mentioned in text (e.g. 'Use reparameterization trick')"]
    }

    Return ONLY the JSON object. No markdown formatting.
    `;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        let text = response.text();

        // Clean markdown code blocks if present
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();

        return JSON.parse(text);
    } catch (error) {
        console.error("LLM Error:", error);
        return null; // Fallback to raw text if LLM fails
    }
}

module.exports = { structureSegment };
