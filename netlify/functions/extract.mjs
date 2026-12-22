export const config = { path: "/api/extract" };

export default async (req) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { text } = body || {};

  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return Response.json({ error: "Note is empty. Add some text before analysing." }, { status: 400 });
  }

  if (text.length > 20000) {
    return Response.json({ error: "Note is too long. Keep it under 20,000 characters." }, { status: 400 });
  }

  if (!process.env.GEMINI_API_KEY) {
    return Response.json({ error: "AI is not configured. Add GEMINI_API_KEY to Netlify environment variables to enable live AI analysis." }, { status: 503 });
  }

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const project = String(body.project || "General");

  const prompt = `You are Clarity, a precise personal productivity assistant. Analyse the note below.
Return ONLY valid JSON with this exact shape:
{
  "title": "the single most important main task, written as a clear action",
  "summary": "2-3 concise, grammatically correct complete sentences that explain the note",
  "keyPoints": ["short point", "short point"],
  "actions": [
    {"title":"clear action beginning with a verb","owner":"person's name or Unassigned","dueDate":"YYYY-MM-DD or null","priority":"high|medium|low","project":"${String(project || "General").replace(/"/g, "'")}"}
  ]
}
Rules:
- Extract only actions that are explicitly requested, promised, or clearly implied by the note. Do not invent tasks.
- Put the main task first in the actions array and use its action title for the title field. If there are no actions, use a short descriptive title instead.
- Write the summary in natural, correct grammar with complete sentences, correct capitalization, and punctuation. Do not use fragments, awkward phrasing, or repeat the title verbatim.
- Only assign an owner or due date if the note provides enough information. Otherwise use "Unassigned" and null.
- Convert relative dates using today's date: ${new Date().toISOString().slice(0,10)}.
- Set priority from urgency and importance in the text; default to medium.
- Keep the summary factual. If there are no action items, return an empty actions array.
- Do not add markdown fences.

NOTE:
${text.slice(0, 20000)}`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json" }
      })
    });
    const payload = await response.json();
    if (!response.ok) {
      return Response.json({ error: payload?.error?.message || "The AI provider could not analyse this note." }, { status: 502 });
    }
    const raw = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
    const result = JSON.parse(raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim());
    if (!result.summary || !Array.isArray(result.actions)) throw new Error("Unexpected AI response format");
    if (result.actions.length && result.actions[0]?.title) result.title = result.actions[0].title;
    return Response.json(result, { status: 200 });
  } catch (error) {
    return Response.json({ error: "Could not complete AI analysis. Please try again." }, { status: 502 });
  }
};
