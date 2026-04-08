import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function makeDocxXml(htmlContent: string): Uint8Array {
  const docHtml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<?mso-application progid="Word.Document"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8">
<xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml>
<style>
  @page { size: 8.5in 11in; margin: 1in; }
  body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; line-height: 1.6; }
  h1 { font-size: 22pt; color: #1a1a2e; margin-bottom: 12pt; }
  h2 { font-size: 16pt; color: #16213e; margin-bottom: 10pt; }
  h3 { font-size: 13pt; color: #0f3460; margin-bottom: 8pt; }
  p { margin-bottom: 8pt; }
  table { border-collapse: collapse; width: 100%; margin: 12pt 0; }
  td, th { border: 1px solid #ccc; padding: 6pt 8pt; text-align: left; }
  th { background-color: #f0f0f0; font-weight: bold; }
  ul, ol { margin-bottom: 8pt; }
  li { margin-bottom: 4pt; }
</style>
</head>
<body>${htmlContent}</body>
</html>`;
  return new TextEncoder().encode(docHtml);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { action, fileData, mimeType, prompt, imageData, outputFormat } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const aiCall = async (model: string, messages: unknown[], extras?: Record<string, unknown>) => {
      const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ model, messages, ...extras }),
      });
      if (!resp.ok) {
        const t = await resp.text();
        console.error("AI error:", t);
        throw new Error("AI processing failed");
      }
      return resp.json();
    };

    const upload = async (name: string, data: Uint8Array, contentType: string) => {
      const { error } = await supabase.storage.from("chat-files").upload(name, data, { contentType });
      if (error) throw new Error(`Upload failed: ${error.message}`);
      const { data: urlData } = supabase.storage.from("chat-files").getPublicUrl(name);
      return urlData.publicUrl;
    };

    // ─── CREATE DOCX or PDF ───
    if (action === "create-docx" || action === "create-pdf") {
      const wantPdf = action === "create-pdf" || outputFormat === "pdf";
      
      const aiData = await aiCall("google/gemini-3-flash-preview", [
        {
          role: "system",
          content: `You are a professional document creator. Generate content in clean HTML format.
Use proper HTML tags: <h1>, <h2>, <h3>, <p>, <ul>, <ol>, <li>, <table>, <tr>, <td>, <th>, <strong>, <em>.
Do NOT include <html>, <head>, <body> tags. Make it well-structured and professional.`,
        },
        { role: "user", content: prompt },
      ]);

      const htmlContent = aiData.choices?.[0]?.message?.content || "";
      const docBytes = makeDocxXml(htmlContent);
      const ext = wantPdf ? "doc" : "docx";
      const outputName = `document_${Date.now()}.${ext}`;
      const contentType = wantPdf
        ? "application/msword"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

      const fileUrl = await upload(outputName, docBytes, contentType);

      return new Response(
        JSON.stringify({
          success: true,
          fileUrl,
          fileName: outputName,
          message: `${wantPdf ? "PDF" : "Document"} created successfully! Click below to download.`,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ─── EDIT IMAGE ───
    if (action === "edit-image") {
      if (!imageData) throw new Error("No image data provided");

      const aiData = await aiCall(
        "google/gemini-3.1-flash-image-preview",
        [
          {
            role: "user",
            content: [
              { type: "text", text: prompt || "Enhance this image, improve quality and colors" },
              { type: "image_url", image_url: { url: imageData } },
            ],
          },
        ],
        { modalities: ["image", "text"] }
      );

      const editedUrl = aiData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      const textResponse = aiData.choices?.[0]?.message?.content || "Image edited successfully!";

      if (editedUrl) {
        const base64Data = editedUrl.includes(",") ? editedUrl.split(",")[1] : editedUrl;
        const imageBytes = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
        const outputName = `edited_${Date.now()}.png`;
        const fileUrl = await upload(outputName, imageBytes, "image/png");

        return new Response(
          JSON.stringify({ success: true, fileUrl, fileName: outputName, imageUrl: fileUrl, message: textResponse }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ success: false, message: "Could not edit image. " + textResponse }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ─── GENERATE IMAGE ───
    if (action === "generate-image") {
      const aiData = await aiCall(
        "google/gemini-3.1-flash-image-preview",
        [{ role: "user", content: prompt }],
        { modalities: ["image", "text"] }
      );

      const genUrl = aiData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      const textResponse = aiData.choices?.[0]?.message?.content || "";

      if (genUrl) {
        const base64Data = genUrl.includes(",") ? genUrl.split(",")[1] : genUrl;
        const imageBytes = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
        const outputName = `image_${Date.now()}.png`;
        const fileUrl = await upload(outputName, imageBytes, "image/png");

        return new Response(
          JSON.stringify({ success: true, fileUrl, fileName: outputName, imageUrl: fileUrl, message: textResponse }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ success: false, message: "Could not generate image." }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ─── EDIT DOCUMENT ───
    if (action === "edit-document") {
      if (!fileData) throw new Error("No file data provided");

      const wantPdf = outputFormat === "pdf";

      const aiData = await aiCall("google/gemini-3-flash-preview", [
        {
          role: "system",
          content: `You are a document editor. The user provides a document and edit instructions.
Return the edited content in clean HTML. Use <h1>, <h2>, <p>, <ul>, <ol>, <li>, <table>, <strong>, <em>.
Do NOT include <html>, <head>, <body> wrappers.`,
        },
        {
          role: "user",
          content: [
            { type: "text", text: `Edit instructions: ${prompt}\n\nHere is the document:` },
            ...(mimeType?.startsWith("image/")
              ? [{ type: "image_url" as const, image_url: { url: fileData } }]
              : [{ type: "text" as const, text: fileData }]),
          ],
        },
      ]);

      const editedContent = aiData.choices?.[0]?.message?.content || "";
      const docBytes = makeDocxXml(editedContent);
      const ext = wantPdf ? "doc" : "docx";
      const outputName = `edited_doc_${Date.now()}.${ext}`;
      const contentType = wantPdf
        ? "application/msword"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

      const fileUrl = await upload(outputName, docBytes, contentType);

      return new Response(
        JSON.stringify({
          success: true,
          fileUrl,
          fileName: outputName,
          message: "Document edited successfully! Download below.",
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: `Unknown action: ${action}` }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("process-file error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
