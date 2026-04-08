import { Search, Code, Globe, Lightbulb, TrendingUp, BookOpen } from "lucide-react";
import roiaixLogo from "@/assets/roiaix-logo.jpeg";

interface WelcomeScreenProps {
  onSuggestionClick: (text: string) => void;
}

const suggestions = [
  { icon: Search, text: "What is quantum computing?" },
  { icon: Globe, text: "Compare React vs Vue" },
  { icon: Code, text: "How to add authentication?" },
  { icon: TrendingUp, text: "Latest AI trends" },
  { icon: Lightbulb, text: "Explain blockchain simply" },
  { icon: BookOpen, text: "Responsive design tips" },
];

export function WelcomeScreen({ onSuggestionClick }: WelcomeScreenProps) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4">
      <img
        src={roiaixLogo}
        alt="ROI AIX Logo"
        className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover mb-4"
      />
      <h1 className="text-xl sm:text-2xl font-semibold text-foreground mb-1">ROI AIX</h1>
      <p className="text-muted-foreground text-xs sm:text-sm mb-1 text-center">
        Ask anything — get smart answers instantly.
      </p>
      <p className="text-muted-foreground/60 text-[10px] sm:text-xs mb-6">
        Powered by ROI AIX • Free to use
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3 w-full max-w-3xl">
        {suggestions.map((s) => (
          <button
            key={s.text}
            onClick={() => onSuggestionClick(s.text)}
            className="flex items-center gap-2 p-2.5 sm:p-4 rounded-xl border border-border bg-card hover:bg-secondary hover:border-primary/30 transition-all text-left group"
          >
            <s.icon className="w-4 h-4 sm:w-5 sm:h-5 text-primary flex-shrink-0 group-hover:scale-110 transition-transform" />
            <span className="text-xs sm:text-sm text-foreground line-clamp-2">{s.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
