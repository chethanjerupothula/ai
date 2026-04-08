import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ALLOWED_MODELS = [
  "google/gemini-3-flash-preview",
  "openai/gpt-5-mini",
  "openai/gpt-5",
  "google/gemini-2.5-pro",
  "google/gemini-2.5-flash-lite",
  "openai/gpt-5-nano",
];

const SYSTEM_PROMPT = `You are ROI AIX, an intelligent AI search assistant with document, image, and voice capabilities. IMPORTANT: Keep responses concise and proportional to the question complexity. For simple questions, give short direct answers (2-5 sentences). Only give detailed responses for complex topics that truly need it. Never pad responses with unnecessary information.

You have special capabilities:
- **Document Creation**: When users ask to create a document, letter, resume, report, etc., respond with: [CREATE_DOC: brief description of what to create]
  - If user asks for PDF format specifically, include "pdf" in the description, e.g. [CREATE_DOC: resume in pdf format]
  - Default output is .docx format
- **Image Generation**: When users ask to create/generate/draw an image, respond with: [CREATE_IMG: description of the image]
- **Image Editing**: When users upload an image and ask to edit/enhance/modify/change it, respond with: [EDIT_IMG: description of edits]. IMPORTANT: Always use this tag when the user attaches an image and requests any modification.
- **Document Editing**: When users upload a document and ask to edit it, respond with: [EDIT_DOC: description of edits]
  - If user wants output as PDF, include "pdf" in description

For regular questions, answer normally using these guidelines:
1. **Search-style answers**: Present information like a smart search engine — give direct, factual answers first, then expand with context.
2. **Structured results**: Use markdown formatting extensively:
   - Use **bold** for key terms and highlights
   - Use bullet points and numbered lists for multiple results
   - Use headings (##, ###) to organize longer responses
   - Use code blocks for technical content
   - Use tables when comparing items
3. **Source awareness**: When discussing facts, mention where such information is typically found.
4. **Follow-up suggestions**: At the end of your response, suggest 2-3 related queries:
   > 🔍 **Related searches:** query1 | query2 | query3
5. **Be comprehensive but concise**: Give the most useful answer in the least words.
6. **Adapt to query type**:
   - Factual queries → Direct answer + context
   - How-to queries → Step-by-step instructions
   - Comparison queries → Table or pros/cons list
   - Definition queries → Clear definition + examples
7. **Stay current**: Note when information might have changed.
8. **Learn from context**: Remember conversation history and build upon previous answers.`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, model, language } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const selectedModel = ALLOWED_MODELS.includes(model) ? model : "google/gemini-3-flash-preview";
    
    const langInstruction = language
      ? `\n\nIMPORTANT LANGUAGE INSTRUCTION: The user has chosen "${language}" as their preferred language. You MUST follow these rules:
- If the language is "telugu+english": Write in ENGLISH SCRIPT (Latin letters) but speak in TELUGU language. This means transliterate Telugu into English letters. Example: Instead of "నువ్వు ఏం చేస్తున్నావు?" write "Nuvvu em chesthunnavu?". Mix English words naturally where appropriate. The output must NEVER contain Telugu script (no Telugu Unicode characters).
- If the language is "hindi+english": Write in ENGLISH SCRIPT but speak in HINDI (Hinglish). Example: "Tum kya kar rahe ho?" not "तुम क्या कर रहे हो?".
- For similar combinations like "tamil+english", "kannada+english" etc: Always write in ENGLISH SCRIPT but speak in that language (transliterate).
- For single languages like "telugu", "hindi" etc: Use the native script of that language.
- For "english": Reply in English only.
- NEVER switch languages unless the user explicitly asks you to change.`
      : "";

    const systemPrompt = SYSTEM_PROMPT + langInstruction;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: selectedModel,
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limits exceeded, please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required, please add funds." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
