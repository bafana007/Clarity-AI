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
      body: JSON.stringify({ error: "AI is not configured. Add GEMINI_API_KEY to Netlify environment variables to enable image text extraction." }),
    };
  }

  const mime = (event.headers["content-type"] || "image/png").split(";")[0];
  const project = String(event.queryStringParameters?.project || "General");
  const geminiModel = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  let base64;
  if (event.isBase64Encoded) {
    base64 = event.body;
  } else {
    base64 = Buffer.from(event.body, "latin1").toString("base64");
  }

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
      return { statusCode: 502, headers: corsHeaders, body: JSON.stringify({ error: payload?.error?.message || "The AI provider could not extract text from this image." }) };
    }
    const raw = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
    const result = JSON.parse(raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim());
    if (typeof result.extractedText !== "string") throw new Error("Unexpected AI response format");
    return { statusCode: 200, headers: { ...corsHeaders, "Content-Type": "application/json" }, body: JSON.stringify({ extractedText: result.extractedText, summary: result.summary || "", notes: result.notes || "" }) };
  } catch (error) {
    console.error("Image extraction error:", error);
    return { statusCode: 502, headers: corsHeaders, body: JSON.stringify({ error: "Could not extract text from the image. Check the server logs and try again." }) };
  }
};
