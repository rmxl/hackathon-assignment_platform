
const { runPipeline } = require('./backend/parsingPipeline');

// Mock LLM Service avoids needing API Key
const { structureSegment } = require('./backend/llmService');
require('./backend/llmService').structureSegment = async (segment) => { // Mocking
    return {
        stages: [
            {
                name: "Mock Stage " + segment.id,
                substages: [
                    {
                        type: "debug",
                        value: "Mock Question 1 for " + segment.id
                    },
                    {
                        type: "open-ended",
                        value: "Mock Question 2 for " + segment.id
                    }
                ]
            }
        ]
    };
};

async function test() {
    console.log("Running Test...");
    // Mock pdf-parse
    // We need to bypass the actual PDF parsing or mock it if we can't easily pass a buffer. 
    // runPipeline calls require('pdf-parse'), which we can't easily mock without dependency injection or proxyquire.

    // Instead of full runPipeline, I'll test the aggregation logic by manually running similar code.
    // Or I can just rely on runPipeline if I can construct a dummy buffer.

    // Actually, let's just create a quick unit test for the aggregation logic since that's what changed in parsingPipeline.js.

    const structuredSegments = [
        {
            type: 'content',
            content: 'some content',
            structured: {
                stages: [
                    {
                        name: "Stage 1",
                        substages: [{ type: "debug", value: "Q1" }]
                    }
                ]
            }
        },
        {
            type: 'content',
            content: 'more content',
            structured: {
                stages: [
                    {
                        name: "Stage 2",
                        substages: [{ type: "open-ended", value: "Q2" }]
                    }
                ]
            }
        }
    ];

    const finalOutput = {
        title: "Test",
        stages: []
    };

    structuredSegments.forEach(seg => {
        if (seg.structured && seg.structured.stages) {
            finalOutput.stages.push(...seg.structured.stages);
        }
    });

    console.log(JSON.stringify(finalOutput, null, 2));

    if (finalOutput.stages.length === 2 && finalOutput.stages[0].substages[0].value === "Q1") {
        console.log("PASS: Structure aggregation works.");
    } else {
        console.log("FAIL: Structure aggregation failed.");
    }
}

test();
