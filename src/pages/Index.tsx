import { useState, useRef, useEffect, useCallback } from "react";
import { Menu, Loader2, Globe } from "lucide-react";
import { FileAttachment } from "@/types/chat";
import { Button } from "@/components/ui/button";
import { ChatSidebar } from "@/components/ChatSidebar";
import { speakText } from "@/components/VoiceButton";
import { ChatMessage } from "@/components/ChatMessage";
import { ChatInput } from "@/components/ChatInput";
import { WelcomeScreen } from "@/components/WelcomeScreen";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useChat } from "@/hooks/use-chat";
import { useDevicePreferences } from "@/hooks/use-device-preferences";
import roiaixLogo from "@/assets/roiaix-logo.jpeg";

const Index = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [model, setModel] = useState("google/gemini-3-flash-preview");
  const [showLangPicker, setShowLangPicker] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { preferences, isFirstVisit, loading, saveLanguage } = useDevicePreferences();

  const {
    conversations,
    activeConversation,
    activeConversationId,
    setActiveConversationId,
    createConversation,
    deleteConversation,
    sendMessage,
    isLoading,
  } = useChat();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.messages]);

  const [voiceMode, setVoiceMode] = useState(false);

  const handleSend = (content: string, images?: string[], files?: FileAttachment[]) => {
    setVoiceMode(false);
    sendMessage(content, model, preferences?.language || "telugu+english", images, files);
  };

  const handleVoiceSend = (content: string) => {
    setVoiceMode(true);
    sendMessage(content, model, preferences?.language || "telugu+english");
  };

  // When AI finishes responding in voice mode, speak the response
  useEffect(() => {
    if (!voiceMode || isLoading || !activeConversation) return;
    const msgs = activeConversation.messages;
    const lastMsg = msgs[msgs.length - 1];
    if (lastMsg?.role === "assistant" && lastMsg.content) {
      speakText(lastMsg.content);
      setVoiceMode(false);
    }
  }, [isLoading, voiceMode, activeConversation]);

  const handleLanguageSelect = (language: string) => {
    saveLanguage(language);
    setShowLangPicker(false);
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (isFirstVisit && !preferences) {
    return <LanguageSelector onSelect={handleLanguageSelect} isDialog />;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <ChatSidebar
        conversations={conversations}
        activeId={activeConversationId}
        onSelect={setActiveConversationId}
        onCreate={createConversation}
        onDelete={deleteConversation}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-3 border-b border-border">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden h-8 w-8"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </Button>
          <img src={roiaixLogo} alt="ROI AIX" className="w-6 h-6 rounded" />
          <h2 className="text-sm font-medium text-foreground truncate flex-1">
            {activeConversation?.title ?? "ROI AIX"}
          </h2>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-xs text-muted-foreground hover:text-foreground h-7 px-2"
            onClick={() => setShowLangPicker(true)}
          >
            <Globe className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{preferences?.language || "telugu+english"}</span>
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto">
          {activeConversation && activeConversation.messages.length > 0 ? (
            <>
              {activeConversation.messages.map((msg) => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
              {isLoading && activeConversation.messages[activeConversation.messages.length - 1]?.role === "user" && (
                <div className="py-4 sm:py-6 px-3 sm:px-4 bg-chat-assistant">
                  <div className="max-w-3xl mx-auto flex gap-3 items-center">
                    <Loader2 className="w-4 h-4 text-primary animate-spin" />
                    <span className="text-xs sm:text-sm text-muted-foreground">Searching...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          ) : (
            <WelcomeScreen onSuggestionClick={handleSend} />
          )}
        </div>

        <ChatInput onSend={handleSend} onVoiceSend={handleVoiceSend} isLoading={isLoading} model={model} onModelChange={setModel} />
      </main>

      {showLangPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl p-4 sm:p-6 w-full max-w-md mx-4 shadow-2xl">
            <LanguageSelector
              onSelect={handleLanguageSelect}
              currentLanguage={preferences?.language}
              isDialog={false}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Index;
