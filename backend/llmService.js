/**
 * llmService.js
 * Interfaces with Gemini to structure text segments into JSON.
 */
const { GoogleGenerativeAI } = require("@google/generative-ai");

async function structureAssignment(fullText, apiKey) {
    if (!apiKey) {
        console.warn("No API Key provided, skipping LLM enrichment.");
        return null;
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });

    const prompt = `
    You are an expert educational assistant. Your task is to analyze an ENTIRE assignment PDF text and extract structured learning tasks.
    
    Raw Text:
    """
    ${fullText}
    """

    Analyze the text and extract the MAIN stages described (e.g., "Linear Regression", "K-Means", "PCA").
    Extract any general instructions or submission policies found anywhere in the text into "guidelines".
    Break down the content of each stage into "substages".
    IMPORTANT: Remove any numbering (e.g. "1.", "2.1", "a)") from the start of the "value" text.

    Output JSON Schema:
    {
        "title": "A short, descriptive title for the assignment extracted from the text",
        "description": "A brief summary of the assignment's goal",
        "stages": [
            {
                "name": "Name of the stage (e.g. 'Linear Regression')",
                "substages": [
                    {
                        "name": "Short title of the substage (e.g. 'Implement fit function')",
                        "type": "One of: 'debug', 'open-ended', 'coding'",
                        "value": "The actual question or instruction, WITHOUT number prefixes.",
                        "marks": "Number of marks (e.g. 10) or 0 if not specified"
                    }
                ]
            }
        ],
        "guidelines": ["List of general submission policies or rules found in the document"]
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
        return null; // Fallback? Or maybe throw error? For now return null.
    }
}

async function suggestTask(assignmentContext, stageName, taskType, userInstructions) {
    if (!assignmentContext) return null;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return null;

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });

    const instructionsPrompt = userInstructions ? `SPECIFIC USER INSTRUCTIONS: "${userInstructions}". FOLLOW THESE EXACTLY.` : '';

    const taskDefinitions = {
        "debug": "Provide a code snippet with intentional bugs (syntax or logic) that the student needs to fix.",
        "coding": "Provide a programming problem statement where the student needs to write code from scratch.",
        "open-ended": "Provide a theoretical or conceptual question requiring a text-based explanation."
    };

    const typeDefinition = taskDefinitions[taskType] || "General coding task.";

    const prompt = `
    You are an expert educational coding assistant.
    Context:
    Assignment Title: ${assignmentContext.title}
    Description: ${assignmentContext.description}
    Current Stage: ${stageName}
    Requested Task Type: ${taskType || 'Any'}
    Type Definition: ${typeDefinition}
    ${instructionsPrompt}

    Your task is to suggest a SINGLE specific, high-quality learning task or question for this stage.
    It should be relevant to the assignment's goal and the specific stage.
    IT MUST BE OF TYPE: "${taskType}".
    
    Output JSON Schema:
    {
        "name": "Short, descriptive title",
        "type": "${taskType}", 
        "value": "The actual question content. ${taskType === 'debug' ? 'Provide the buggy code block.' : 'Clear actionable question.'}",
        "marks": "Suggested marks (integer)"
    }
    Return ONLY the JSON object.
    `;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        let text = response.text();
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(text);
    } catch (error) {
        console.error("LLM Suggestion Error:", error);
        return null;
    }
}

module.exports = { structureAssignment, suggestTask };
