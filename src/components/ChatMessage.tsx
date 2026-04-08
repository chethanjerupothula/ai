import { memo, useState, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import { Message } from "@/types/chat";
import { Bot, User, Copy, Check, FileDown, FileText, Image as ImageIcon } from "lucide-react";

interface ChatMessageProps {
  message: Message;
}

export const ChatMessage = memo(function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [message.content]);

  return (
    <div className={`py-4 sm:py-6 px-3 sm:px-4 md:px-0 ${isUser ? "bg-chat-user" : "bg-chat-assistant"}`}>
      <div className="max-w-3xl mx-auto flex gap-4">
        <div
          className={`flex-shrink-0 w-8 h-8 rounded-md flex items-center justify-center ${
            isUser ? "bg-primary/20 text-primary" : "bg-accent text-accent-foreground"
          }`}
        >
          {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-semibold text-muted-foreground">
              {isUser ? "You" : "ROI AIX"}
            </p>
            {!isUser && message.content && (
              <button
                onClick={handleCopy}
                className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded"
                title="Copy response"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>

          {/* User attached images */}
          {message.images && message.images.length > 0 && (
            <div className="flex gap-2 mb-2 flex-wrap">
              {message.images.map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt={`Attached ${i + 1}`}
                  className="max-w-[200px] max-h-[200px] object-cover rounded-lg border border-border"
                  loading="lazy"
                />
              ))}
            </div>
          )}

          {/* User attached files */}
          {message.files && message.files.length > 0 && (
            <div className="flex gap-2 mb-2 flex-wrap">
              {message.files.map((file, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 bg-secondary/60 border border-border rounded-lg px-3 py-2 text-xs"
                >
                  <FileText className="w-4 h-4 text-primary" />
                  <span className="text-foreground truncate max-w-[150px]">{file.name}</span>
                  <span className="text-muted-foreground">
                    {(file.size / 1024).toFixed(0)}KB
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* AI generated/edited image */}
          {message.imageUrl && (
            <div className="mb-3">
              <img
                src={message.imageUrl}
                alt="Generated/Edited"
                className="max-w-full max-h-[400px] rounded-lg border border-border shadow-sm"
                loading="lazy"
              />
            </div>
          )}

          {/* AI generated file download */}
          {message.fileUrl && (
            <a
              href={message.fileUrl}
              download={message.fileName}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-primary/10 hover:bg-primary/20 border border-primary/30 text-primary rounded-lg px-4 py-2.5 mb-3 transition-colors text-sm font-medium"
            >
              <FileDown className="w-4 h-4" />
              <span>Download {message.fileName || "file"}</span>
            </a>
          )}

          <div className="prose prose-invert prose-sm max-w-none text-foreground [&_pre]:bg-secondary [&_pre]:rounded-lg [&_pre]:p-3 [&_code]:text-primary [&_a]:text-primary [&_blockquote]:border-primary/40 [&_blockquote]:bg-primary/5 [&_blockquote]:rounded-r-lg [&_blockquote]:py-2 [&_table]:text-sm [&_th]:bg-secondary [&_th]:px-3 [&_th]:py-2 [&_td]:px-3 [&_td]:py-2">
            {isUser ? (
              <p className="whitespace-pre-wrap">{message.content}</p>
            ) : (
              <ReactMarkdown>{message.content}</ReactMarkdown>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
