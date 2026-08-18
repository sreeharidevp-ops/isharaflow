// File location in your project: netlify/functions/chat.js
//
// SETUP:
// 1. Get a free API key at https://aistudio.google.com -> "Get API key"
// 2. In your Netlify site settings -> Environment variables, add:
//      Key:   GEMINI_API_KEY
//      Value: <your key, starts with AIza...>
//    NEVER paste this key in chat, commit it to GitHub, or put it in
//    frontend code. Only ever paste it into Netlify's environment variable field.
// 3. Commit + push / redeploy. Netlify turns this into a live endpoint at:
//      https://isharaflow.com/.netlify/functions/chat
// 4. In isharaflow-chat-widget.html, set:
//      const API_ENDPOINT = "https://isharaflow.com/.netlify/functions/chat";
//
// This uses Gemini 2.5 Flash on the free tier (no cost, rate-limited).

export default async (req, context) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }

  try {
    const body = await req.json();
    const { system, messages } = body;

    if (!messages || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid 'messages'" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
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
      return new Response(JSON.stringify({ error: data }), {
        status: response.status,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    // Translate Gemini's response shape back into the same shape the
    // widget already expects (so the frontend never needs to change):
    // { content: [ { type: "text", text: "..." } ] }
    const replyText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Sorry, I couldn't generate a response. Please try WhatsApp at +91 8907 222 751.";

    return new Response(
      JSON.stringify({ content: [{ type: "text", text: replyText }] }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (err) {
    console.error("Proxy error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }
};