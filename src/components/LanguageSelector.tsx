import { useState } from "react";
import { Globe, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

const LANGUAGES = [
  { value: "telugu+english", label: "తెలుగు + English", flag: "🇮🇳" },
  { value: "english", label: "English", flag: "🇺🇸" },
  { value: "hindi+english", label: "हिंदी + English", flag: "🇮🇳" },
  { value: "telugu", label: "తెలుగు", flag: "🇮🇳" },
  { value: "hindi", label: "हिंदी", flag: "🇮🇳" },
  { value: "tamil+english", label: "தமிழ் + English", flag: "🇮🇳" },
  { value: "kannada+english", label: "ಕನ್ನಡ + English", flag: "🇮🇳" },
  { value: "spanish", label: "Español", flag: "🇪🇸" },
  { value: "french", label: "Français", flag: "🇫🇷" },
  { value: "german", label: "Deutsch", flag: "🇩🇪" },
  { value: "japanese", label: "日本語", flag: "🇯🇵" },
  { value: "chinese", label: "中文", flag: "🇨🇳" },
  { value: "arabic", label: "العربية", flag: "🇸🇦" },
];

interface LanguageSelectorProps {
  onSelect: (language: string) => void;
  currentLanguage?: string;
  isDialog?: boolean;
}

export function LanguageSelector({ onSelect, currentLanguage, isDialog = true }: LanguageSelectorProps) {
  const [selected, setSelected] = useState(currentLanguage || "telugu+english");

  const handleConfirm = () => {
    onSelect(selected);
  };

  return (
    <div className={isDialog ? "fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" : ""}>
      <div className={`bg-card border border-border rounded-2xl p-6 w-full ${isDialog ? "max-w-md mx-4 shadow-2xl" : "max-w-lg"}`}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
            <Globe className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isDialog ? "Welcome to ROI AI! 👋" : "Change Language"}
            </h2>
            <p className="text-xs text-muted-foreground">
              {isDialog ? "Choose your preferred response language" : "Select a new language for AI responses"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.value}
              onClick={() => setSelected(lang.value)}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm text-left transition-all ${
                selected === lang.value
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border bg-secondary/30 text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <span className="text-base">{lang.flag}</span>
              <span className="truncate flex-1">{lang.label}</span>
              {selected === lang.value && <Check className="w-4 h-4 text-primary flex-shrink-0" />}
            </button>
          ))}
        </div>

        <Button onClick={handleConfirm} className="w-full mt-4 rounded-xl">
          {isDialog ? "Get Started" : "Save Language"}
        </Button>

        {isDialog && (
          <p className="text-xs text-muted-foreground text-center mt-3">
            You can change this anytime from the header
          </p>
        )}
      </div>
    </div>
  );
}
