
const express = require("express");
const OpenAI = require("openai");

const router = express.Router();

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

// POST /api/history/explain
router.post("/explain", async (req, res) => {
    try {
        const { topic } = req.body;

        if (!topic || !topic.trim()) {
            return res.status(400).json({
                error: "Please enter a historical event."
            });
        }

        const response = await openai.chat.completions.create({
            model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
            messages: [
                {
                    role: "system",
                    content: `You are HistoryExplorer AI. Explain historical events
                    in simple and clear language for students.
                    Return valid JSON with these fields:
                    title, explanation, causes, major_events, impact.
                    causes and major_events should be arrays of strings.`
                },
                {
                    role: "user",
                    content: `Explain this historical topic: ${topic}`
                }
            ],
            response_format: { type: "json_object" }
        });

        const result = JSON.parse(
            response.choices[0].message.content
        );

        res.json(result);

    } catch (error) {
        console.error("History API Error:", error.message);

        res.status(500).json({
            error: "Unable to generate historical explanation.",
            details: error.message
        });
    }
});

module.exports = router;
