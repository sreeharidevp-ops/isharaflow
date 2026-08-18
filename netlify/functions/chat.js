// File location in your project: /api/chat.js
//
// SETUP:
// 1. Create a folder called "api" in the root of your website's project
//    (same level as your index.html / package.json) if you don't have one.
// 2. Save this file inside it as: api/chat.js  (overwrite the old Anthropic version)
// 3. Get a free API key at https://aistudio.google.com -> "Get API key"
// 4. In your Vercel project settings -> Environment Variables, add:
//      Name:  GEMINI_API_KEY
//      Value: <your key, starts with AIza...>
//    NEVER paste this key in chat, commit it to GitHub, or put it in
//    frontend code. Only ever paste it into Vercel's env variable field.
// 5. Commit + push / redeploy. Vercel turns this into a live endpoint at:
//      https://isharaflow.com/api/chat
// 6. In isharaflow-chat-widget.html, set:
//      const API_ENDPOINT = "https://isharaflow.com/api/chat";
//
// This uses Gemini 2.5 Flash on the free tier (no cost, rate-limited).

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  try {
    const { system, messages } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Missing or invalid 'messages'" });
    }

    // Gemini uses "user"/"model" roles (not "user"/"assistant"), and takes
    // the conversation as "contents" instead of "messages". We translate
    // the widget's format into Gemini's format here.
    const contents = messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" +
        process.env.GEMINI_API_KEY,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: contents,
          systemInstruction: {
            parts: [{ text: system || "" }],
          },
          generationConfig: {
            maxOutputTokens: 500,
            temperature: 0.7,
          },
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", data);
      return res.status(response.status).json({ error: data });
    }

    // Translate Gemini's response shape back into the same shape the
    // widget already expects (so the frontend never needs to change):
    // { content: [ { type: "text", text: "..." } ] }
    const replyText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Sorry, I couldn't generate a response. Please try WhatsApp at +91 8907 222 751.";

    return res.status(200).json({
      content: [{ type: "text", text: replyText }],
    });
  } catch (err) {
    console.error("Proxy error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
