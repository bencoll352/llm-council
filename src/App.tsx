import { useState, useEffect } from 'react';
import { blink } from './lib/blink';
import { useAuth } from './hooks/useAuth';
import { Conversation, Message } from './types';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import { Button } from './components/ui/button';
import { ShieldCheck, MessageSquare, Layers, BrainCircuit } from 'lucide-react';

function App() {
  const { user, loading, isAuthenticated } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      loadConversations();
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (currentConversationId) {
      loadMessages(currentConversationId);
    } else {
      setMessages([]);
    }
  }, [currentConversationId]);

  const loadConversations = async () => {
    const data = await blink.db.conversations.list({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' }
    });
    setConversations(data as Conversation[]);
  };

  const loadMessages = async (id: string) => {
    const data = await blink.db.messages.list({
      where: { conversationId: id },
      orderBy: { createdAt: 'asc' }
    });
    setMessages(data as Message[]);
  };

  const handleNewConversation = async () => {
    const id = crypto.randomUUID();
    const newConv = await blink.db.conversations.create({
      id,
      userId: user.id,
      title: 'New Conversation'
    });
    setConversations([newConv as Conversation, ...conversations]);
    setCurrentConversationId(id);
  };

  const handleSendMessage = async (content: string) => {
    if (!currentConversationId || !content.trim()) return;

    setIsProcessing(true);
    
    // Create user message
    const userMsg = await blink.db.messages.create({
      id: crypto.randomUUID(),
      conversationId: currentConversationId,
      userId: user.id,
      role: 'user',
      content
    });
    
    setMessages(prev => [...prev, userMsg as Message]);

    // Update conversation title if it's the first message
    if (messages.length === 0) {
      const shortTitle = content.split(' ').slice(0, 5).join(' ') + (content.split(' ').length > 5 ? '...' : '');
      await blink.db.conversations.update(currentConversationId, { title: shortTitle });
      setConversations(prev => prev.map(c => c.id === currentConversationId ? { ...c, title: shortTitle } : c));
    }

    // Call edge function
    try {
      const token = await blink.auth.getValidToken();
      const response = await fetch('https://vzy3uo71--council-process.functions.blink.new', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          conversationId: currentConversationId,
          content
        })
      });

      if (!response.ok) throw new Error('Failed to start council process');

      const reader = response.body?.getReader();
      const decoder = new TextEncoder();
      
      // We'll show a temporary "deliberating" message in the UI
      const tempId = 'deliberating-' + Date.now();
      const tempMsg: any = {
        id: tempId,
        role: 'assistant',
        content: '',
        isStreaming: true,
        events: []
      };
      
      setMessages(prev => [...prev, tempMsg]);

      if (reader) {
        let done = false;
        const decoder = new TextDecoder();
        while (!done) {
          const { value, done: doneReading } = await reader.read();
          done = doneReading;
          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const event = JSON.parse(line.slice(6));
                
                setMessages(prev => {
                  const newMessages = [...prev];
                  const lastMsg = newMessages[newMessages.length - 1];
                  if (lastMsg.id === tempId) {
                    if (!lastMsg.events) lastMsg.events = [];
                    lastMsg.events = [...lastMsg.events, event];
                    
                    if (event.type === 'stage1_complete') {
                      lastMsg.stage1Data = JSON.stringify(event.data);
                    } else if (event.type === 'stage2_complete') {
                      lastMsg.stage2Data = JSON.stringify(event.data);
                    } else if (event.type === 'stage3_complete') {
                      lastMsg.content = event.data;
                      lastMsg.stage3Data = JSON.stringify(event.data);
                    }
                  }
                  return newMessages;
                });
              } catch (e) {}
            }
          }
        }
      }
      
      // Reload messages from DB to get the final saved message
      await loadMessages(currentConversationId);
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-background"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background overflow-hidden relative">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(13,148,136,0.1),transparent_50%)]" />
        <div className="z-10 text-center max-w-2xl animate-fade-in">
          <div className="mb-6 flex justify-center">
            <div className="p-4 bg-primary/10 rounded-2xl">
              <ShieldCheck className="w-16 h-16 text-primary" />
            </div>
          </div>
          <h1 className="text-5xl font-bold mb-4 tracking-tight">LLM Council</h1>
          <p className="text-xl text-muted-foreground mb-12">
            Consult multiple high-tier LLMs simultaneously. 
            Experience peer-reviewed, synthesized wisdom for your most complex queries.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 text-left">
            <div className="p-6 rounded-2xl bg-card border border-border shadow-sm hover:shadow-md transition-shadow">
              <MessageSquare className="w-8 h-8 text-primary mb-4" />
              <h3 className="font-semibold mb-2">Stage 1: Collect</h3>
              <p className="text-sm text-muted-foreground">Diverse responses from multiple top-tier models.</p>
            </div>
            <div className="p-6 rounded-2xl bg-card border border-border shadow-sm hover:shadow-md transition-shadow">
              <Layers className="w-8 h-8 text-primary mb-4" />
              <h3 className="font-semibold mb-2">Stage 2: Rank</h3>
              <p className="text-sm text-muted-foreground">Anonymous peer review and ranking between models.</p>
            </div>
            <div className="p-6 rounded-2xl bg-card border border-border shadow-sm hover:shadow-md transition-shadow">
              <BrainCircuit className="w-8 h-8 text-primary mb-4" />
              <h3 className="font-semibold mb-2">Stage 3: Synthesize</h3>
              <p className="text-sm text-muted-foreground">A Chairman model merges insights into one perfect answer.</p>
            </div>
          </div>
          
          <Button onClick={() => blink.auth.login()} size="lg" className="px-12 py-6 text-lg rounded-full shadow-lg hover:shadow-primary/20 transition-all">
            Enter the Chamber
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar 
        conversations={conversations}
        currentId={currentConversationId}
        onSelect={setCurrentConversationId}
        onNew={handleNewConversation}
        onLogout={() => blink.auth.signOut()}
        user={user}
      />
      <main className="flex-1 flex flex-col relative">
        <ChatInterface 
          messages={messages}
          onSend={handleSendMessage}
          isProcessing={isProcessing}
          currentConversationId={currentConversationId}
        />
      </main>
    </div>
  );
}

export default App;
