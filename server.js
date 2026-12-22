import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const geminiModel = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
});

app.post("/api/analyze", async (req, res) => {
  const { text, project } = req.body || {};
  if (!text || typeof text !== "string" || text.trim().length < 8) {
    return res.status(400).json({ error: "Add a little more note content before analysing." });
  }
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ error: "AI is not configured. Add GEMINI_API_KEY to your server environment to enable live AI analysis." });
  }

  const prompt = `You are Clarity, a precise personal productivity assistant. Analyse the note below.
Return ONLY valid JSON with this exact shape:
{
  "title": "the single most important main task, written as a short clear action (max 2 lines)",
  "summary": "2-3 concise, grammatically correct complete sentences that explain the note",
  "keyPoints": ["short point", "short point"],
  "actions": [
    {"title":"clear short action beginning with a verb, max 2 lines","owner":"person's name or Unassigned","dueDate":"YYYY-MM-DD or null","priority":"high|medium|low","project":"${String(project || "General").replace(/"/g, "'")}"}
  ]
}
Rules:
- Keep every task title short — one line, max two lines. Never use full paragraphs as task titles.
- Extract only actions that are explicitly requested, promised, or clearly implied by the note. Do not invent tasks.
- Put the main task first in the actions array and use its action title for the title field. If there are no actions, use a short descriptive title instead.
- Write the summary in natural, correct grammar with complete sentences, correct capitalization, and punctuation. Do not use fragments, awkward phrasing, or repeat the title verbatim.
- Only assign an owner or due date if the note provides enough information. Otherwise use "Unassigned" and null.
- Convert relative dates using today's date: ${new Date().toISOString().slice(0,10)}.
- Set priority from urgency and importance in the text; default to medium.
- Keep the summary factual. If there are no action items, return an empty actions array.
- Do not add markdown fences.

NOTE:
${text.slice(0, 18000)}`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json" }
      })
    });
    const payload = await response.json();
    if (!response.ok) {
      return res.status(502).json({ error: payload?.error?.message || "The AI provider could not analyse this note." });
    }
    const raw = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
    const result = JSON.parse(raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim());
    if (!result.summary || !Array.isArray(result.actions)) throw new Error("Unexpected AI response format");
    if (result.actions.length && result.actions[0]?.title) result.title = result.actions[0].title;
    res.json(result);
  } catch (error) {
    console.error("Analysis error:", error);
    res.status(502).json({ error: "Could not complete AI analysis. Please try again." });
  }
});

app.post("/api/analyze-image", express.raw({ type: ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/heic", "image/heif"], limit: "12mb" }), async (req, res) => {
  const project = String(req.query.project || "General");
  if (!req.body || req.body.length === 0) {
    return res.status(400).json({ error: "No image was uploaded. Try attaching a clearer image." });
  }
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ error: "AI is not configured. Add GEMINI_API_KEY to your server environment to enable image text extraction." });
  }

  const mime = (req.headers["content-type"] || "image/png").split(";")[0];
  const base64 = req.body.toString("base64");
  const prompt = `You are Clarity, a precise personal productivity assistant. Extract all readable text from the image below.

The image may contain handwritten notes, screenshots, scanned documents, diagrams, charts, or tables.

Return ONLY valid JSON with this exact shape:
{
  "extractedText": "all readable text from the image, preserving reading order and structure as faithfully as possible. Render tables as Markdown tables. Describe diagrams, charts and flowcharts in plain text (elements, labels, arrows, values).",
  "summary": "2-3 concise, grammatically correct complete sentences summarising the extracted information",
  "notes": "any observations about handwriting legibility, image quality, or unclear parts, otherwise an empty string"
}
Rules:
- Transcribe handwritten notes as accurately as possible; mark words you cannot read with [unclear]
- Preserve table structure using Markdown table syntax
- Describe diagrams, charts and flowcharts in plain text (elements, labels, arrows, values)
- Do not invent content that is not visible in the image
- Write the summary in natural, correct grammar with complete sentences
- Do not add markdown fences

IMAGE (provided as inline attachment)`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType: mime, data: base64 } }] }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json" }
      })
    });
    const payload = await response.json();
    if (!response.ok) {
      return res.status(502).json({ error: payload?.error?.message || "The AI provider could not extract text from this image." });
    }
    const raw = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
    const result = JSON.parse(raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim());
    if (typeof result.extractedText !== "string") throw new Error("Unexpected AI response format");
    res.json({ extractedText: result.extractedText, summary: result.summary || "", notes: result.notes || "" });
  } catch (error) {
    console.error("Image extraction error:", error);
    res.status(502).json({ error: "Could not extract text from the image. Please try again." });
  }
});

app.use(express.static(path.join(__dirname, "dist")));
app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "dist", "index.html")));

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Clarity server listening on ${port}`));
