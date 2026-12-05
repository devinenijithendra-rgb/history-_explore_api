
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();
app.get("/", (req, res) => {
    res.send("HistoryExplorer AI Backend is Running Successfully!");
});
const port = process.env.PORT || 3000;

app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || true
}));

app.use(express.json({ limit: "20kb" }));

app.get("/api/health", (_req, res) => {
    res.json({
        ok: true,
        service: "HistoryExplorer AI API"
    });
});

app.post("/api/history/explain", async (req, res) => {

    const topic = String(req.body?.topic || "").trim();

    if (!topic || topic.length > 160) {
        return res.status(400).json({
            error: "Enter a topic of 1 to 160 characters."
        });
    }

    if (!process.env.OPENAI_API_KEY) {
        return res.status(503).json({
            error: "AI API key is not configured on the backend."
        });
    }

    try {

        const response = await fetch(
            "https://api.openai.com/v1/chat/completions",
            {
                method: "POST",

                headers: {
                    "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    model: process.env.OPENAI_MODEL || "gpt-4.1-mini",

                    temperature: 0.3,

                    messages: [
                        {
                            role: "system",

                            content: `You are a careful history tutor.
                            Explain historical topics accurately and neutrally.
                            Do not invent dates or people.
                            If details are disputed or uncertain, say so.
                            Return only valid JSON with keys:
                            title, years, region, summary, causes,
                            timeline, people, impact, significance.
                            Timeline must be an array of objects
                            with year and description.
                            Keep it suitable for students.`
                        },

                        {
                            role: "user",
                            content: `Explain this historical topic: ${topic}`
                        }
                    ],

                    response_format: {
                        type: "json_object"
                    }
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            return res.status(response.status).json({
                error: data.error?.message || "AI provider request failed."
            });
        }

        const content = data.choices?.[0]?.message?.content;

        if (!content) {
            return res.status(502).json({
                error: "The AI service returned an empty answer."
            });
        }

        res.json(JSON.parse(content));

    } catch (error) {

        console.error("History explanation error:", error);

        res.status(500).json({
            error: "Could not generate the explanation."
        });
    }
});

app.listen(port, () => {
    console.log(
        `HistoryExplorer API running at http://localhost:${port}`
    );
});
