import { useState, useRef, useEffect } from "react";
import { Search, ArrowUp, ImagePlus, X, FileUp, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { VoiceButton } from "@/components/VoiceButton";
import { FileAttachment } from "@/types/chat";
import { fileToBase64 } from "@/lib/file-processor";

const AI_MODELS = [
  { value: "google/gemini-3-flash-preview", label: "Gemini Flash" },
  { value: "openai/gpt-5-mini", label: "GPT-5 Mini" },
  { value: "openai/gpt-5", label: "GPT-5" },
  { value: "google/gemini-2.5-pro", label: "Gemini Pro" },
  { value: "google/gemini-2.5-flash-lite", label: "Gemini Lite" },
  { value: "openai/gpt-5-nano", label: "GPT-5 Nano" },
];

interface ChatInputProps {
  onSend: (message: string, images?: string[], files?: FileAttachment[]) => void;
  onVoiceSend?: (message: string) => void;
  isLoading: boolean;
  model: string;
  onModelChange: (model: string) => void;
}

export function ChatInput({ onSend, onVoiceSend, isLoading, model, onModelChange }: ChatInputProps) {
  const [input, setInput] = useState("");
  const [images, setImages] = useState<{ file: File; preview: string }[]>([]);
  const [attachedFiles, setAttachedFiles] = useState<{ file: File; preview: string }[]>([]);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + "px";
    }
  }, [input]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newImages = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...newImages].slice(0, 4));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDocSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsProcessingFile(true);
    try {
      const processed = await Promise.all(
        files.map(async (file) => ({
          file,
          preview: await fileToBase64(file),
        }))
      );
      setAttachedFiles((prev) => [...prev, ...processed].slice(0, 3));
    } finally {
      setIsProcessingFile(false);
      if (docInputRef.current) docInputRef.current.value = "";
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const removeFile = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    if ((!input.trim() && images.length === 0 && attachedFiles.length === 0) || isLoading) return;

    const imageDataUrls = images.map((img) => img.preview);
    const fileAttachments: FileAttachment[] = attachedFiles.map((f) => ({
      name: f.file.name,
      type: f.file.type,
      data: f.preview,
      size: f.file.size,
    }));

    onSend(
      input.trim(),
      imageDataUrls.length > 0 ? imageDataUrls : undefined,
      fileAttachments.length > 0 ? fileAttachments : undefined
    );
    setInput("");
    setImages([]);
    setAttachedFiles([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };


  return (
    <div className="border-t border-border bg-background p-2 sm:p-4">
      <div className="max-w-3xl mx-auto">
        {/* Image previews */}
        {images.length > 0 && (
          <div className="flex gap-2 mb-2 flex-wrap">
            {images.map((img, i) => (
              <div key={i} className="relative group">
                <img
                  src={img.preview}
                  alt={`Upload ${i + 1}`}
                  className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-lg border border-border"
                />
                <button
                  onClick={() => removeImage(i)}
                  className="absolute -top-1.5 -right-1.5 bg-destructive text-destructive-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* File previews */}
        {attachedFiles.length > 0 && (
          <div className="flex gap-2 mb-2 flex-wrap">
            {attachedFiles.map((f, i) => (
              <div key={i} className="relative group flex items-center gap-2 bg-secondary/60 border border-border rounded-lg px-3 py-2 text-xs">
                <FileUp className="w-4 h-4 text-primary" />
                <span className="text-foreground truncate max-w-[120px]">{f.file.name}</span>
                <span className="text-muted-foreground">{(f.file.size / 1024).toFixed(0)}KB</span>
                <button
                  onClick={() => removeFile(i)}
                  className="ml-1 text-muted-foreground hover:text-destructive transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2 bg-chat-input border border-border rounded-xl p-2 sm:p-3 focus-within:border-primary/50 transition-colors">
          <Search className="w-5 h-5 text-muted-foreground flex-shrink-0 mb-1" />
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything... Create docs, edit images, or use voice 🎤"
            rows={1}
            className="flex-1 bg-transparent border-none outline-none resize-none text-foreground placeholder:text-muted-foreground text-sm leading-6"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleImageSelect}
            className="hidden"
          />
          <input
            ref={docInputRef}
            type="file"
            accept=".doc,.docx,.pdf,.txt,.rtf,.csv,.xlsx"
            multiple
            onChange={handleDocSelect}
            className="hidden"
          />
          {isProcessingFile && <Loader2 className="w-4 h-4 text-primary animate-spin flex-shrink-0" />}
          <VoiceButton onVoiceSend={(text) => onVoiceSend ? onVoiceSend(text) : onSend(text)} disabled={isLoading} />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => docInputRef.current?.click()}
            className="rounded-lg h-8 w-8 flex-shrink-0 text-muted-foreground hover:text-primary"
            title="Attach document"
          >
            <FileUp className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-lg h-8 w-8 flex-shrink-0 text-muted-foreground hover:text-primary"
            title="Attach images"
          >
            <ImagePlus className="w-4 h-4" />
          </Button>
          <Button
            size="icon"
            onClick={handleSubmit}
            disabled={(!input.trim() && images.length === 0 && attachedFiles.length === 0) || isLoading}
            className="rounded-lg h-8 w-8 flex-shrink-0"
          >
            <ArrowUp className="w-4 h-4" />
          </Button>
        </div>
        <div className="flex items-center justify-between mt-2">
          <Select value={model} onValueChange={onModelChange}>
            <SelectTrigger className="w-[140px] sm:w-[180px] h-7 text-[10px] sm:text-xs border-border/50 bg-secondary/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {AI_MODELS.map((m) => (
                <SelectItem key={m.value} value={m.value} className="text-xs">
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-[10px] sm:text-xs text-muted-foreground">
            ROI AIX • Docs • Images • Voice • Search
          </p>
        </div>
      </div>
    </div>
  );
}
