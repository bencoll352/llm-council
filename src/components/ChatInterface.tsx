import { useState, useRef, useEffect } from 'react';
import { Message } from '../types';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Send, Bot, User, ChevronDown, ChevronUp, Star, Award, Search, Info } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';

interface ChatInterfaceProps {
  messages: Message[];
  onSend: (content: string) => void;
  isProcessing: boolean;
  currentConversationId: string | null;
}

export default function ChatInterface({ messages, onSend, isProcessing, currentConversationId }: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isProcessing) return;
    onSend(input);
    setInput('');
  };

  if (!currentConversationId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-background/50">
        <div className="w-20 h-20 bg-primary/5 rounded-3xl flex items-center justify-center mb-6 animate-pulse">
          <Bot className="w-10 h-10 text-primary" />
        </div>
        <h2 className="text-2xl font-bold mb-2">The Council Awaits</h2>
        <p className="text-muted-foreground max-w-sm">Select an existing conversation or start a new one to consult the high-tier models.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-background">
      <header className="h-16 border-b flex items-center px-6 justify-between bg-card/50 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-3 py-1">
            <Search className="w-3 h-3 mr-1.5" />
            3-Stage Deliberation Active
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="rounded-full">
            <Info className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <ScrollArea className="flex-1" viewportRef={scrollRef}>
        <div className="max-w-4xl mx-auto p-6 space-y-8">
          {messages.map((msg, i) => (
            <MessageItem key={msg.id || i} message={msg} />
          ))}
          {isProcessing && messages[messages.length - 1]?.role !== 'assistant' && (
            <div className="flex gap-4 animate-in fade-in slide-in-from-bottom-2">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 border border-primary/20">
                <Bot className="w-5 h-5 text-primary animate-pulse" />
              </div>
              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-primary">LLM Council</span>
                  <Badge variant="secondary" className="text-[10px] uppercase tracking-widest px-1.5 h-4 flex items-center">Deliberating...</Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[1, 2, 3].map(s => (
                    <div key={s} className="p-4 rounded-xl border border-dashed border-primary/20 bg-primary/5 animate-pulse">
                      <div className="w-6 h-6 rounded-full bg-primary/20 text-[10px] flex items-center justify-center mb-2 font-bold">STG {s}</div>
                      <div className="h-2 w-full bg-primary/10 rounded-full mb-2" />
                      <div className="h-2 w-2/3 bg-primary/10 rounded-full" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-6 bg-gradient-to-t from-background via-background to-transparent pt-12">
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-accent/20 rounded-[2.2rem] blur opacity-25 group-focus-within:opacity-50 transition duration-1000 group-hover:duration-200"></div>
          <div className="relative flex items-end gap-3 p-2 rounded-[2rem] bg-card border border-border shadow-xl focus-within:ring-2 focus-within:ring-primary/20 transition-all">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Consult the council..."
              className="min-h-[60px] max-h-40 border-0 focus-visible:ring-0 resize-none bg-transparent px-4 py-3 text-base"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
            />
            <Button 
              type="submit" 
              disabled={!input.trim() || isProcessing}
              size="icon"
              className="h-12 w-12 rounded-full mb-1 mr-1 flex-shrink-0 shadow-lg"
            >
              {isProcessing ? (
                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </Button>
          </div>
          <p className="text-[10px] text-center mt-3 text-muted-foreground uppercase tracking-widest">
            Press Enter to Send • Shift + Enter for new line
          </p>
        </form>
      </div>
    </div>
  );
}

function MessageItem({ message }: { message: Message }) {
  const isUser = message.role === 'user';
  
  if (isUser) {
    return (
      <div className="flex gap-4 justify-end">
        <div className="max-w-[80%] space-y-1">
          <div className="flex justify-end gap-2 px-1">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">You</span>
          </div>
          <div className="p-4 rounded-2xl bg-secondary/80 text-foreground border border-border/50 shadow-sm">
            <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
          </div>
        </div>
        <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0 border border-border">
          <User className="w-5 h-5 text-muted-foreground" />
        </div>
      </div>
    );
  }

  const stage1Results = message.stage1Data ? JSON.parse(message.stage1Data) : null;
  const stage2ResultsData = message.stage2Data ? JSON.parse(message.stage2Data) : null;
  const stage2Results = stage2ResultsData?.stage2Results || null;
  const labelToModel = stage2ResultsData?.labelToModel || {};

  return (
    <div className="flex gap-4">
      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 border border-primary/20">
        <Bot className="w-5 h-5 text-primary" />
      </div>
      <div className="flex-1 space-y-4 max-w-[90%]">
        <div className="flex items-center gap-2 px-1">
          <span className="text-[10px] font-bold text-primary uppercase tracking-widest">LLM Council</span>
          <Badge variant="outline" className="text-[10px] px-1.5 h-4 flex items-center border-primary/30 text-primary/70">Synthesized Answer</Badge>
        </div>
        
        <div className="p-6 rounded-3xl bg-card border border-border/50 shadow-sm leading-relaxed text-lg font-medium text-foreground/90 animate-in fade-in duration-700">
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>

        {(stage1Results || stage2Results) && (
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="council-deliberation" className="border-none">
              <AccordionTrigger className="hover:no-underline py-2">
                <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  <Star className="w-3 h-3 text-primary" />
                  View Council Deliberation
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-4 space-y-6">
                {/* Stage 1 */}
                {stage1Results && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-5 rounded-full bg-primary/20 text-[10px] flex items-center justify-center font-bold text-primary">1</div>
                      <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Stage 1: Initial Responses</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {stage1Results.map((res: any, idx: number) => (
                        <div key={idx} className="p-4 rounded-2xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                          <div className="flex items-center justify-between mb-2">
                            <Badge variant="outline" className="text-[9px] uppercase tracking-tighter bg-background/50">{res.model.split('/').pop()}</Badge>
                            <span className="text-[10px] font-bold text-primary/50">#{idx + 1}</span>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-4 leading-relaxed italic">"{res.response}"</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Stage 2 */}
                {stage2Results && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-5 rounded-full bg-primary/20 text-[10px] flex items-center justify-center font-bold text-primary">2</div>
                      <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Stage 2: Peer Review & Ranking</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {stage2Results.map((res: any, idx: number) => (
                        <div key={idx} className="p-4 rounded-2xl bg-primary/5 border border-primary/10">
                          <div className="flex items-center gap-2 mb-3">
                            <Award className="w-3 h-3 text-primary" />
                            <span className="text-[10px] font-bold uppercase text-primary/80">{res.model.split('/').pop()}</span>
                          </div>
                          <div className="space-y-2">
                            {/* Simple ranking parsing could go here, or just show summary */}
                            <p className="text-[11px] text-muted-foreground leading-relaxed">
                              {res.ranking.split('FINAL RANKING:')[0].slice(0, 100)}...
                            </p>
                            {res.ranking.includes('FINAL RANKING:') && (
                              <div className="mt-2 pt-2 border-t border-primary/10">
                                <span className="text-[9px] font-bold uppercase text-primary tracking-widest">Final Rank:</span>
                                <p className="text-[10px] text-primary/70 font-mono mt-1">
                                  {res.ranking.split('FINAL RANKING:')[1].trim().split('\n').slice(0, 3).join(' > ')}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        )}
      </div>
    </div>
  );
}
