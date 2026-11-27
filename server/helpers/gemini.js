const axios = require("axios");

// Main model first, the fallback model once if the main one fails (each about 500 free requests a day).
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];

async function ask(model, prompt) {
  const { data } = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      contents: [{ parts: [{ text: prompt }] }],
      // A short summary needs no reasoning; minimal thinking is the fastest.
      generationConfig: { thinkingConfig: { thinkingLevel: "MINIMAL" } },
    },
    // The key goes in a header, not in the URL, so it never shows up in logs. 10 s is the shortest timeout Gemini accepts.
    { headers: { "x-goog-api-key": process.env.GEMINI_API_KEY }, timeout: 10000 }
  );

  const parts = data.candidates?.[0]?.content?.parts || [];
  const text = parts
    .filter((el) => !el.thought)
    .map((el) => el.text || "")
    .join("")
    .trim();
  if (!text) throw new Error("Empty answer from Gemini");
  return text;
}

async function generateText(prompt) {
  try {
    return await ask(MODELS[0], prompt);
  } catch (err) {
    return ask(MODELS[1], prompt);
  }
}

module.exports = { generateText };
