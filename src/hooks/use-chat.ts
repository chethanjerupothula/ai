import { useState, useCallback, useRef } from "react";
import { Message, Conversation, FileAttachment } from "@/types/chat";
import { streamChat } from "@/lib/chat-stream";
import { createDocument, editImage, generateImage, editDocument } from "@/lib/file-processor";
import { useLocalConversations } from "@/hooks/use-local-storage";
import { toast } from "sonner";

const generateId = () => Math.random().toString(36).slice(2, 11);

export function useChat() {
  const { conversations, setConversations } = useLocalConversations();
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const assistantContentRef = useRef("");

  const activeConversation = conversations.find((c) => c.id === activeConversationId) ?? null;

  const createConversation = useCallback(() => {
    const newConv: Conversation = {
      id: generateId(),
      title: "New chat",
      messages: [],
      createdAt: new Date(),
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(newConv.id);
    return newConv.id;
  }, [setConversations]);

  const deleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) {
        setActiveConversationId(null);
      }
    },
    [activeConversationId, setConversations]
  );

  const addAssistantMessage = useCallback(
    (convId: string, content: string, extras?: Partial<Message>) => {
      const msg: Message = {
        id: generateId(),
        role: "assistant",
        content,
        timestamp: new Date(),
        ...extras,
      };
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, messages: [...c.messages, msg] } : c))
      );
    },
    [setConversations]
  );

  const handleSpecialActions = useCallback(
    async (
      fullResponse: string,
      convId: string,
      userImages?: string[],
      userFiles?: FileAttachment[]
    ): Promise<boolean> => {
      // CREATE_DOC — detect format from prompt
      const createDocMatch = fullResponse.match(/\[CREATE_DOC:\s*(.+?)\]/);
      if (createDocMatch) {
        const desc = createDocMatch[1];
        const cleanContent = fullResponse.replace(/\[CREATE_DOC:\s*.+?\]/, "").trim();
        const wantPdf = /pdf/i.test(desc);
        try {
          const result = await createDocument(desc, wantPdf ? "pdf" : "docx");
          if (result.success) {
            addAssistantMessage(convId, cleanContent || result.message, {
              fileUrl: result.fileUrl,
              fileName: result.fileName,
            });
          } else {
            addAssistantMessage(convId, "Sorry, I couldn't create the document. Please try again.");
          }
        } catch {
          addAssistantMessage(convId, "Error creating document. Please try again.");
        }
        return true;
      }

      // CREATE_IMG
      const createImgMatch = fullResponse.match(/\[CREATE_IMG:\s*(.+?)\]/);
      if (createImgMatch) {
        const cleanContent = fullResponse.replace(/\[CREATE_IMG:\s*.+?\]/, "").trim();
        try {
          const result = await generateImage(createImgMatch[1]);
          if (result.success && result.imageUrl) {
            addAssistantMessage(convId, cleanContent || result.message, {
              imageUrl: result.imageUrl,
              fileUrl: result.fileUrl,
              fileName: result.fileName,
            });
          } else {
            addAssistantMessage(convId, result.message || "Could not generate image.");
          }
        } catch {
          addAssistantMessage(convId, "Error generating image. Please try again.");
        }
        return true;
      }

      // EDIT_IMG
      const editImgMatch = fullResponse.match(/\[EDIT_IMG:\s*(.+?)\]/);
      if (editImgMatch && userImages && userImages.length > 0) {
        const cleanContent = fullResponse.replace(/\[EDIT_IMG:\s*.+?\]/, "").trim();
        try {
          const result = await editImage(userImages[0], editImgMatch[1]);
          if (result.success && result.imageUrl) {
            addAssistantMessage(convId, cleanContent || result.message, {
              imageUrl: result.imageUrl,
              fileUrl: result.fileUrl,
              fileName: result.fileName,
            });
          } else {
            addAssistantMessage(convId, result.message || "Could not edit image.");
          }
        } catch {
          addAssistantMessage(convId, "Error editing image. Please try again.");
        }
        return true;
      }

      // EDIT_DOC
      const editDocMatch = fullResponse.match(/\[EDIT_DOC:\s*(.+?)\]/);
      if (editDocMatch && userFiles && userFiles.length > 0) {
        const cleanContent = fullResponse.replace(/\[EDIT_DOC:\s*.+?\]/, "").trim();
        const desc = editDocMatch[1];
        const wantPdf = /pdf/i.test(desc);
        try {
          const file = userFiles[0];
          const result = await editDocument(file.data, desc, file.type, wantPdf ? "pdf" : "docx");
          if (result.success) {
            addAssistantMessage(convId, cleanContent || result.message, {
              fileUrl: result.fileUrl,
              fileName: result.fileName,
            });
          } else {
            addAssistantMessage(convId, "Could not edit document.");
          }
        } catch {
          addAssistantMessage(convId, "Error editing document. Please try again.");
        }
        return true;
      }

      return false;
    },
    [addAssistantMessage]
  );

  const sendMessage = useCallback(
    async (content: string, model?: string, language?: string, images?: string[], files?: FileAttachment[]) => {
      let convId = activeConversationId;
      if (!convId) {
        convId = createConversation();
      }

      const userMsg: Message = {
        id: generateId(),
        role: "user",
        content,
        images,
        files,
        timestamp: new Date(),
      };

      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== convId) return c;
          const title =
            c.messages.length === 0
              ? content.slice(0, 40) + (content.length > 40 ? "..." : "")
              : c.title;
          return { ...c, title, messages: [...c.messages, userMsg] };
        })
      );

      setIsLoading(true);
      assistantContentRef.current = "";

      const allMessages = [
        ...(conversations.find((c) => c.id === convId)?.messages ?? []),
        userMsg,
      ].map((m) => {
        if (m.images && m.images.length > 0) {
          return {
            role: m.role,
            content: [
              { type: "text" as const, text: m.content },
              ...m.images.map((img) => ({
                type: "image_url" as const,
                image_url: { url: img },
              })),
            ],
          };
        }
        if (m.files && m.files.length > 0) {
          const fileInfo = m.files.map((f) => `[Attached file: ${f.name} (${f.type})]`).join("\n");
          return { role: m.role, content: `${m.content}\n${fileInfo}` };
        }
        return { role: m.role, content: m.content };
      });

      const assistantId = generateId();
      let fullResponse = "";

      await streamChat({
        messages: allMessages,
        model,
        language,
        onDelta: (chunk) => {
          assistantContentRef.current += chunk;
          fullResponse = assistantContentRef.current;
          const currentContent = assistantContentRef.current;
          setConversations((prev) =>
            prev.map((c) => {
              if (c.id !== convId) return c;
              const lastMsg = c.messages[c.messages.length - 1];
              if (lastMsg?.role === "assistant" && lastMsg.id === assistantId) {
                return {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantId ? { ...m, content: currentContent } : m
                  ),
                };
              }
              return {
                ...c,
                messages: [
                  ...c.messages,
                  {
                    id: assistantId,
                    role: "assistant" as const,
                    content: currentContent,
                    timestamp: new Date(),
                  },
                ],
              };
            })
          );
        },
        onDone: async () => {
          const hasAction = await handleSpecialActions(fullResponse, convId!, images, files);
          if (hasAction) {
            setConversations((prev) =>
              prev.map((c) => {
                if (c.id !== convId) return c;
                return {
                  ...c,
                  messages: c.messages.filter((m) => m.id !== assistantId),
                };
              })
            );
          }
          setIsLoading(false);
        },
        onError: (error) => {
          setIsLoading(false);
          toast.error(error);
        },
      });
    },
    [activeConversationId, conversations, createConversation, handleSpecialActions, setConversations]
  );

  return {
    conversations,
    activeConversation,
    activeConversationId,
    setActiveConversationId,
    createConversation,
    deleteConversation,
    sendMessage,
    isLoading,
  };
}
