import { Conversation } from "@/types/chat";
import { Plus, MessageSquare, Trash2, X } from "lucide-react";
import roiaixLogo from "@/assets/roiaix-logo.jpeg";
import { Button } from "@/components/ui/button";

interface ChatSidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function ChatSidebar({
  conversations,
  activeId,
  onSelect,
  onCreate,
  onDelete,
  isOpen,
  onClose,
}: ChatSidebarProps) {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div className="fixed inset-0 bg-background/80 z-40 md:hidden" onClick={onClose} />
      )}

      <aside
        className={`fixed md:relative z-50 md:z-auto top-0 left-0 h-full w-72 bg-sidebar border-r border-sidebar-border flex flex-col transition-transform duration-200 ${
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="p-3 flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={onCreate}
            className="flex-1 justify-start gap-2 text-sidebar-foreground hover:bg-sidebar-accent"
          >
            <Plus className="w-4 h-4" />
            New chat
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden text-sidebar-foreground"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 space-y-0.5">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              className={`group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer text-sm transition-colors ${
                activeId === conv.id
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/50"
              }`}
              onClick={() => {
                onSelect(conv.id);
                onClose();
              }}
            >
              <MessageSquare className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1 truncate">{conv.title}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(conv.id);
                }}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-sidebar-border flex items-center gap-2">
          <img src={roiaixLogo} alt="ROI AIX" className="w-5 h-5 rounded" />
          <p className="text-xs text-sidebar-foreground/50">Powered by ROI AIX</p>
        </div>
      </aside>
    </>
  );
}
