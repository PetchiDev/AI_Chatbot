import React, { useEffect, useRef, useState } from 'react';
import { Send, Bot, User, Calendar, Database, TrendingUp } from 'lucide-react';
import { Button } from '@/components/common/Button/Button';
import { Input } from '@/components/common/Input/Input';
import { API_CONFIG, STORAGE_KEYS, USE_CASES, LEAD_QUALIFICATION } from '@/config/constants';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface LeadData {
  companySize?: string;
  budget?: string;
  timeline?: string;
  painPoints?: string[];
  qualificationScore?: number;
}

export const LeadQualificationBot = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [leadData, setLeadData] = useState<LeadData>({});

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

  const extractLeadData = (content: string): LeadData => {
    const extracted: LeadData = {};
    
    const companySizeMatch = content.match(/company size[:\s]+([^\n,\.]+)/i);
    if (companySizeMatch) extracted.companySize = companySizeMatch[1].trim();
    
    const budgetMatch = content.match(/budget[:\s]+([^\n,\.]+)/i);
    if (budgetMatch) extracted.budget = budgetMatch[1].trim();
    
    const timelineMatch = content.match(/timeline[:\s]+([^\n,\.]+)/i);
    if (timelineMatch) extracted.timeline = timelineMatch[1].trim();
    
    return extracted;
  };

  const calculateQualificationScore = (data: LeadData): number => {
    let score = 0;
    if (data.companySize) score += 25;
    if (data.budget) score += 25;
    if (data.timeline) score += 25;
    if (data.painPoints && data.painPoints.length > 0) score += 25;
    return score;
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
      const systemPrompt = `You are a lead qualification bot. Ask questions about company size, budget, timeline, and pain points. Be conversational and friendly.`;
      
      const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.CHAT}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: [
            { role: 'system', content: systemPrompt },
            ...updatedMessages.map(({ id, ...msg }) => msg)
          ]
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullResponse = '';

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
              fullResponse += textChunk;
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
          fullResponse += textChunk;
          setMessages((prev) => 
            prev.map((msg) =>
              msg.id === assistantMessageId
                ? { ...msg, content: msg.content + textChunk }
                : msg
            )
          );
        }
      }

      const extractedData = extractLeadData(fullResponse);
      const updatedLeadData = { ...leadData, ...extractedData };
      const score = calculateQualificationScore(updatedLeadData);
      updatedLeadData.qualificationScore = score;
      setLeadData(updatedLeadData);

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

  const handleScheduleMeeting = () => {
    alert('Meeting scheduling feature - Would integrate with calendar API (Google Calendar, Outlook, etc.)');
  };

  const handleCRMIntegration = async () => {
    try {
      const crmData = {
        leadData,
        messages: messages.filter(m => m.role === 'user'),
        timestamp: new Date().toISOString(),
      };
      
      localStorage.setItem('crm_lead_data', JSON.stringify(crmData));
      alert('Lead data saved to CRM!');
    } catch (error) {
      console.error('Failed to save to CRM:', error);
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
    const saved = localStorage.getItem(STORAGE_KEYS.LEAD_QUALIFICATION_HISTORY);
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
      localStorage.setItem(STORAGE_KEYS.LEAD_QUALIFICATION_HISTORY, JSON.stringify(messages));
    }
  }, [messages]);

  const clearHistory = () => {
    setMessages([]);
    setLeadData({});
    localStorage.removeItem(STORAGE_KEYS.LEAD_QUALIFICATION_HISTORY);
  };

  const isQualified = (leadData.qualificationScore || 0) >= LEAD_QUALIFICATION.QUALIFICATION_SCORE_THRESHOLD;

  return (
    <div className="w-full max-w-6xl mx-auto flex gap-4 h-[85vh]">
      <div className="flex-1 flex flex-col bg-gray-900/50 backdrop-blur-xl rounded-2xl border border-gray-800 shadow-2xl overflow-hidden">
        <header className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-900/80">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 rounded-lg">
              <Bot className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="font-semibold text-lg text-white">{USE_CASES.LEAD_QUALIFICATION.TITLE}</h1>
              <p className="text-xs text-gray-400">Qualify leads automatically</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={clearHistory}>
            Clear
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4 opacity-50">
              <Bot className="w-16 h-16 text-gray-600" />
              <p className="text-gray-400 max-w-sm">
                Start a conversation to qualify leads. I'll ask about company size, budget, timeline, and pain points.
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

        <div className="p-4 bg-gray-900/80 border-t border-gray-800">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              value={input}
              onChange={handleInputChange}
              placeholder="Tell me about your company..."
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

      <div className="w-80 flex flex-col gap-4">
        <div className="bg-gray-900/50 backdrop-blur-xl rounded-2xl border border-gray-800 p-4">
          <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-400" />
            Qualification Score
          </h3>
          <div className="text-3xl font-bold text-indigo-400 mb-2">
            {leadData.qualificationScore || 0}%
          </div>
          <div className={`text-sm ${isQualified ? 'text-green-400' : 'text-yellow-400'}`}>
            {isQualified ? '✓ Qualified Lead' : 'Needs More Info'}
          </div>
        </div>

        <div className="bg-gray-900/50 backdrop-blur-xl rounded-2xl border border-gray-800 p-4">
          <h3 className="font-semibold text-white mb-4">Lead Data</h3>
          <div className="space-y-2 text-sm text-gray-300">
            {leadData.companySize && (
              <div><span className="text-gray-500">Company Size:</span> {leadData.companySize}</div>
            )}
            {leadData.budget && (
              <div><span className="text-gray-500">Budget:</span> {leadData.budget}</div>
            )}
            {leadData.timeline && (
              <div><span className="text-gray-500">Timeline:</span> {leadData.timeline}</div>
            )}
            {!leadData.companySize && !leadData.budget && !leadData.timeline && (
              <div className="text-gray-500 text-xs">No data collected yet</div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Button 
            onClick={handleScheduleMeeting}
            className="w-full flex items-center justify-center gap-2"
            disabled={!isQualified}
          >
            <Calendar className="w-4 h-4" />
            Schedule Meeting
          </Button>
          <Button 
            onClick={handleCRMIntegration}
            variant="outline"
            className="w-full flex items-center justify-center gap-2"
            disabled={!isQualified}
          >
            <Database className="w-4 h-4" />
            Save to CRM
          </Button>
        </div>
      </div>
    </div>
  );
};

