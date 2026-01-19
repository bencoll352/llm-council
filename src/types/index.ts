export interface Conversation {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  stage1Data?: string; // JSON
  stage2Data?: string; // JSON
  stage3Data?: string; // JSON
  metadata?: string;    // JSON
  createdAt: string;
  // UI only fields
  isStreaming?: boolean;
  events?: CouncilEvent[];
}

export interface CouncilEvent {
  type: string;
  data: any;
  message?: string;
  metadata?: any;
}
