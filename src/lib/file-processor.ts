const PROCESS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/process-file`;

interface ProcessResult {
  success: boolean;
  fileUrl?: string;
  fileName?: string;
  imageUrl?: string;
  message: string;
  error?: string;
}

async function callProcessFile(body: Record<string, unknown>): Promise<ProcessResult> {
  const resp = await fetch(PROCESS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const errData = await resp.json().catch(() => ({ error: "Request failed" }));
    throw new Error(errData.error || "Processing failed");
  }

  return resp.json();
}

export async function createDocument(prompt: string, format: "docx" | "pdf" = "docx"): Promise<ProcessResult> {
  return callProcessFile({
    action: format === "pdf" ? "create-pdf" : "create-docx",
    prompt,
    outputFormat: format,
  });
}

export async function editImage(imageData: string, prompt: string): Promise<ProcessResult> {
  return callProcessFile({ action: "edit-image", imageData, prompt });
}

export async function generateImage(prompt: string): Promise<ProcessResult> {
  return callProcessFile({ action: "generate-image", prompt });
}

export async function editDocument(
  fileData: string,
  prompt: string,
  mimeType: string,
  outputFormat: "docx" | "pdf" = "docx"
): Promise<ProcessResult> {
  return callProcessFile({ action: "edit-document", fileData, prompt, mimeType, outputFormat });
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
