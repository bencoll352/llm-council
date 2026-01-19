import { Conversation } from '../types';
import { Button } from './ui/button';
import { Plus, MessageSquare, LogOut, Settings, User, Layers } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';

interface SidebarProps {
  conversations: Conversation[];
  currentId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onLogout: () => void;
  user: any;
}

export default function Sidebar({ conversations, currentId, onSelect, onNew, onLogout, user }: SidebarProps) {
  return (
    <aside className="w-72 border-r bg-secondary/30 flex flex-col h-full">
      <div className="p-4 border-b flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-lg text-primary">
          <div className="p-1.5 bg-primary/10 rounded-lg">
            <Layers className="w-5 h-5" />
          </div>
          LLM Council
        </div>
        <Button variant="ghost" size="icon" onClick={onNew} className="rounded-xl hover:bg-primary/10 hover:text-primary">
          <Plus className="w-5 h-5" />
        </Button>
      </div>

      <ScrollArea className="flex-1 p-2">
        <div className="space-y-1">
          {conversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => onSelect(conv.id)}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-all ${
                currentId === conv.id 
                  ? 'bg-primary text-primary-foreground shadow-md' 
                  : 'hover:bg-secondary text-muted-foreground hover:text-foreground'
              }`}
            >
              <MessageSquare className={`w-4 h-4 flex-shrink-0 ${currentId === conv.id ? 'text-primary-foreground' : 'text-primary'}`} />
              <span className="truncate text-sm font-medium">{conv.title}</span>
            </button>
          ))}
          {conversations.length === 0 && (
            <div className="p-4 text-center text-sm text-muted-foreground italic">
              No conversations yet
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 border-t mt-auto space-y-4">
        <div className="flex items-center gap-3 p-2 bg-card/50 rounded-2xl border border-border/50">
          <Avatar className="w-10 h-10 border-2 border-primary/20">
            <AvatarImage src={user.avatarUrl} />
            <AvatarFallback className="bg-primary/5 text-primary">
              <User className="w-5 h-5" />
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{user.displayName || user.email}</p>
            <p className="text-[10px] text-muted-foreground truncate uppercase tracking-widest font-bold">Council Member</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="flex-1 rounded-xl" onClick={onLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
          <Button variant="outline" size="icon" className="rounded-xl">
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </aside>
  );
}
