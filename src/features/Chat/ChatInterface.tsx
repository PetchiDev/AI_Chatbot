import React, { useEffect, useRef, useState } from 'react';
import { Send, Bot, User, Trash2 } from 'lucide-react';
import { Button } from '@/components/common/Button/Button';
import { Input } from '@/components/common/Input/Input';
import { MESSAGES, API_CONFIG, STORAGE_KEYS } from '@/config/constants';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const parseStreamChunk = (chunk: string): string | null => {
    if (!chunk.startsWith('0:')) return null;
    
    try {
      const jsonPart = chunk.substring(2);
      const parsed = JSON.parse(jsonPart);
      return typeof parsed === 'string' ? parsed : null;
    } catch {
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setIsLoading(true);

    const userMessageObj: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage,
    };

    const updatedMessages = [...messages, userMessageObj];
    setMessages(updatedMessages);

    const assistantMessageId = (Date.now() + 1).toString();
    const assistantMessageObj: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
    };

    setMessages([...updatedMessages, assistantMessageObj]);

    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.CHAT}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: updatedMessages.map(({ id, ...msg }) => msg) 
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      if (!reader) {
        throw new Error('Response body is null');
      }

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.trim()) {
            const textChunk = parseStreamChunk(line.trim());
            if (textChunk) {
              setMessages((prev) => 
                prev.map((msg) =>
                  msg.id === assistantMessageId
                    ? { ...msg, content: msg.content + textChunk }
                    : msg
                )
              );
            }
          }
        }
      }

      if (buffer.trim()) {
        const textChunk = parseStreamChunk(buffer.trim());
        if (textChunk) {
          setMessages((prev) => 
            prev.map((msg) =>
              msg.id === assistantMessageId
                ? { ...msg, content: msg.content + textChunk }
                : msg
            )
          );
        }
      }
    } catch (error) {
      console.error('❌ Failed to send message:', error);
      setMessages((prev) => 
        prev.filter((msg) => msg.id !== assistantMessageId)
      );
      setInput(userMessage);
    } finally {
      setIsLoading(false);
    }
  };



  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CHAT_HISTORY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const validMessages = Array.isArray(parsed) 
          ? parsed.filter((m: any) => m.role && m.content)
          : [];
        if (validMessages.length > 0) {
          setMessages(validMessages);
        }
      } catch (e) {
        console.error('Failed to parse chat history', e);
      }
    }
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(STORAGE_KEYS.CHAT_HISTORY, JSON.stringify(messages));
    }
  }, [messages]);

  const clearHistory = () => {
    setMessages([]);
    localStorage.removeItem(STORAGE_KEYS.CHAT_HISTORY);
  };

  return (
    <div className="w-full max-w-4xl flex flex-col h-[85vh] bg-gray-900/50 backdrop-blur-xl rounded-2xl border border-gray-800 shadow-2xl overflow-hidden">
      {/* Header */}
      <header className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-900/80">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-500/10 rounded-lg">
            <Bot className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <h1 className="font-semibold text-lg text-white">AI Assistant</h1>
            <p className="text-xs text-gray-400">Powered by Vercel AI SDK</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={clearHistory} title="Clear history">
          <Trash2 className="w-4 h-4" />
        </Button>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4 opacity-50">
            <Bot className="w-16 h-16 text-gray-600" />
            <p className="text-gray-400 max-w-sm">
              Hello! I'm your AI assistant. Ask me anything about coding, writing, or general knowledge.
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-4 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`flex max-w-[80%] gap-3 rounded-2xl p-4 ${
                  m.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-tr-sm'
                    : 'bg-gray-800/50 text-gray-100 border border-gray-700/50 rounded-tl-sm'
                }`}
              >
                <div className="flex-shrink-0 mt-1">
                  {m.role === 'user' ? (
                    <User className="w-5 h-5 opacity-70" />
                  ) : (
                    <Bot className="w-5 h-5 text-indigo-400" />
                  )}
                </div>
                <div className="prose prose-invert prose-sm whitespace-pre-wrap">
                  {m.content || (m.role === 'assistant' && isLoading ? '...' : '')}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-gray-900/80 border-t border-gray-800">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={input}
            onChange={handleInputChange}
            placeholder={MESSAGES.PLACEHOLDERS.CHAT_INPUT}
            className="flex-1"
            autoFocus
          />
          <Button type="submit" disabled={isLoading || !input.trim()}>
            <Send className="w-4 h-4 mr-2" />
            Send
          </Button>
        </form>
      </div>
   
    </div>
  );
}
