const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export const handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: corsHeaders, body: "" };
  }
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers: corsHeaders, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  if (!process.env.GEMINI_API_KEY) {
    return {
      statusCode: 503,
      headers: corsHeaders,
      body: JSON.stringify({ error: "AI is not configured. Add GEMINI_API_KEY to Netlify environment variables to enable live AI analysis." }),
    };
  }
  const geminiModel = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: "Invalid request body" }) };
  }

  const { text, project } = body || {};
  if (!text || typeof text !== "string" || text.trim().length < 8) {
    return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: "Add a little more note content before analysing." }) };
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
      return { statusCode: 502, headers: corsHeaders, body: JSON.stringify({ error: payload?.error?.message || "The AI provider could not analyse this note." }) };
    }
    const raw = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
    const result = JSON.parse(raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim());
    if (!result.summary || !Array.isArray(result.actions)) throw new Error("Unexpected AI response format");
    if (result.actions.length && result.actions[0]?.title) result.title = result.actions[0].title;
    return { statusCode: 200, headers: { ...corsHeaders, "Content-Type": "application/json" }, body: JSON.stringify(result) };
  } catch (error) {
    return { statusCode: 502, headers: corsHeaders, body: JSON.stringify({ error: "Could not complete AI analysis. Please try again." }) };
  }
};
