import { useState, useRef, useCallback } from "react";
import { Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";

interface VoiceButtonProps {
  onVoiceSend: (text: string) => void;
  disabled?: boolean;
}

export function VoiceButton({ onVoiceSend, disabled }: VoiceButtonProps) {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef("");

  const toggleListening = useCallback(() => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";
    transcriptRef.current = "";

    recognition.onresult = (event: any) => {
      let text = "";
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          text += event.results[i][0].transcript;
        }
      }
      transcriptRef.current = text.trim();
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      if (transcriptRef.current) {
        onVoiceSend(transcriptRef.current);
        transcriptRef.current = "";
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }, [isListening, onVoiceSend]);

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleListening}
      disabled={disabled}
      className={`rounded-lg h-8 w-8 flex-shrink-0 transition-colors ${
        isListening
          ? "text-destructive bg-destructive/10 hover:bg-destructive/20 animate-pulse"
          : "text-muted-foreground hover:text-primary"
      }`}
      title={isListening ? "Listening... (tap to cancel)" : "Voice input — speak and auto-send"}
    >
      {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
    </Button>
  );
}

// TTS utility: speak AI response aloud
export function speakText(text: string) {
  if (!("speechSynthesis" in window)) return;
  // Cancel any ongoing speech
  window.speechSynthesis.cancel();

  // Strip markdown formatting for cleaner speech
  const clean = text
    .replace(/```[\s\S]*?```/g, "") // code blocks
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // links
    .replace(/[#*_~>`]/g, "") // markdown chars
    .replace(/\n{2,}/g, ". ") // paragraph breaks
    .replace(/\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!clean) return;

  // Split into chunks (speechSynthesis has a ~200 char limit on some browsers)
  const chunks = clean.match(/.{1,180}[.!?,;:\s]|.{1,200}/g) || [clean];
  
  chunks.forEach((chunk) => {
    const utterance = new SpeechSynthesisUtterance(chunk.trim());
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    window.speechSynthesis.speak(utterance);
  });
}
