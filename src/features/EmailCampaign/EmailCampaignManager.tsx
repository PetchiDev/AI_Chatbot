import { useState } from 'react';
import { Mail, Send, TrendingUp, FileText, Sparkles } from 'lucide-react';
import { Button } from '@/components/common/Button/Button';
import { Input } from '@/components/common/Input/Input';
import { API_CONFIG, STORAGE_KEYS, USE_CASES, EMAIL_CAMPAIGN } from '@/config/constants';

interface EmailVariant {
  id: string;
  subject: string;
  body: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  sentimentScore: number;
  openRate?: number;
  clickRate?: number;
}

export const EmailCampaignManager = () => {
  const [campaignTopic, setCampaignTopic] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [variants, setVariants] = useState<EmailVariant[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<string | null>(null);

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

  const analyzeSentiment = (text: string): { sentiment: 'positive' | 'neutral' | 'negative', score: number } => {
    const positiveWords = ['great', 'excellent', 'amazing', 'wonderful', 'fantastic', 'love', 'best', 'perfect'];
    const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'worst', 'disappointed', 'poor'];
    
    const lowerText = text.toLowerCase();
    let positiveCount = 0;
    let negativeCount = 0;
    
    positiveWords.forEach(word => {
      if (lowerText.includes(word)) positiveCount++;
    });
    
    negativeWords.forEach(word => {
      if (lowerText.includes(word)) negativeCount++;
    });
    
    const score = (positiveCount - negativeCount) / Math.max(text.split(' ').length, 1);
    
    if (score > EMAIL_CAMPAIGN.SENTIMENT_THRESHOLDS.POSITIVE) {
      return { sentiment: 'positive', score };
    } else if (score < EMAIL_CAMPAIGN.SENTIMENT_THRESHOLDS.NEGATIVE) {
      return { sentiment: 'negative', score: Math.abs(score) };
    }
    return { sentiment: 'neutral', score: Math.abs(score) };
  };

  const generateEmailVariants = async () => {
    if (!campaignTopic.trim() || !targetAudience.trim()) return;

    setIsGenerating(true);
    const generatedVariants: EmailVariant[] = [];

    try {
      for (let i = 0; i < EMAIL_CAMPAIGN.A_B_TEST_VARIANTS; i++) {
        const systemPrompt = `Generate email variant ${i + 1} for topic: "${campaignTopic}" targeting: "${targetAudience}". 
        Create a compelling subject line (max ${EMAIL_CAMPAIGN.MAX_SUBJECT_LENGTH} chars) and email body (max ${EMAIL_CAMPAIGN.MAX_BODY_LENGTH} chars).
        Make it ${i === 0 ? 'professional and direct' : 'conversational and engaging'}.`;

        const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.CHAT}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: `Generate email variant ${i + 1}` }
            ]
          }),
        });

        if (!response.ok) continue;

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let fullContent = '';

        if (!reader) continue;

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
                fullContent += textChunk;
              }
            }
          }
        }

        if (buffer.trim()) {
          const textChunk = parseStreamChunk(buffer.trim());
          if (textChunk) fullContent += textChunk;
        }

        const subjectMatch = fullContent.match(/Subject[:\s]+(.+?)(?:\n|Body|$)/i);
        const bodyMatch = fullContent.match(/Body[:\s]+(.+?)$/is) || fullContent.match(/(.+)/);
        
        const subject = subjectMatch ? subjectMatch[1].trim().slice(0, EMAIL_CAMPAIGN.MAX_SUBJECT_LENGTH) : 
          `Email about ${campaignTopic}`.slice(0, EMAIL_CAMPAIGN.MAX_SUBJECT_LENGTH);
        const body = bodyMatch ? bodyMatch[1].trim().slice(0, EMAIL_CAMPAIGN.MAX_BODY_LENGTH) : fullContent.slice(0, EMAIL_CAMPAIGN.MAX_BODY_LENGTH);
        
        const sentimentAnalysis = analyzeSentiment(subject + ' ' + body);

        generatedVariants.push({
          id: Date.now().toString() + i,
          subject,
          body,
          sentiment: sentimentAnalysis.sentiment,
          sentimentScore: sentimentAnalysis.score,
        });
      }

      setVariants(generatedVariants);
      if (generatedVariants.length > 0) {
        setSelectedVariant(generatedVariants[0].id);
      }
    } catch (error) {
      console.error('Failed to generate emails:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendTest = (variantId: string) => {
    const variant = variants.find(v => v.id === variantId);
    if (variant) {
      alert(`Test email sent!\nSubject: ${variant.subject}\n\nThis would be sent to your test group for A/B testing.`);
    }
  };

  const handleSendCampaign = (variantId: string) => {
    const variant = variants.find(v => v.id === variantId);
    if (variant) {
      const campaignData = {
        variant,
        topic: campaignTopic,
        audience: targetAudience,
        timestamp: new Date().toISOString(),
      };
      
      localStorage.setItem(STORAGE_KEYS.EMAIL_CAMPAIGN_HISTORY, JSON.stringify(campaignData));
      alert(`Campaign sent to ${targetAudience}!\n\nSubject: ${variant.subject}`);
    }
  };

  const selectedVariantData = variants.find(v => v.id === selectedVariant);

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-4 h-[85vh]">
      <div className="bg-gray-900/50 backdrop-blur-xl rounded-2xl border border-gray-800 shadow-2xl overflow-hidden">
        <header className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-900/80">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 rounded-lg">
              <Mail className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="font-semibold text-lg text-white">{USE_CASES.EMAIL_CAMPAIGN.TITLE}</h1>
              <p className="text-xs text-gray-400">AI-generated email campaigns with A/B testing</p>
            </div>
          </div>
        </header>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Campaign Topic
              </label>
              <Input
                value={campaignTopic}
                onChange={(e) => setCampaignTopic(e.target.value)}
                placeholder="e.g., Product Launch, Newsletter, Promotion"
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Target Audience
              </label>
              <Input
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g., Enterprise customers, Small businesses"
                className="w-full"
              />
            </div>
          </div>

          <Button
            onClick={generateEmailVariants}
            disabled={!campaignTopic.trim() || !targetAudience.trim() || isGenerating}
            className="w-full flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            {isGenerating ? 'Generating Variants...' : 'Generate Email Variants'}
          </Button>
        </div>
      </div>

      {variants.length > 0 && (
        <div className="flex-1 grid grid-cols-2 gap-4 overflow-hidden">
          <div className="bg-gray-900/50 backdrop-blur-xl rounded-2xl border border-gray-800 p-4 overflow-y-auto">
            <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-400" />
              A/B Test Variants
            </h3>
            <div className="space-y-3">
              {variants.map((variant) => (
                <div
                  key={variant.id}
                  className={`p-4 rounded-lg border cursor-pointer transition-all ${
                    selectedVariant === variant.id
                      ? 'border-indigo-500 bg-indigo-500/10'
                      : 'border-gray-700 bg-gray-800/30'
                  }`}
                  onClick={() => setSelectedVariant(variant.id)}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="font-medium text-white text-sm mb-1">
                        {variant.subject}
                      </div>
                      <div className="text-xs text-gray-400 line-clamp-2">
                        {variant.body.slice(0, 100)}...
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <span className={`text-xs px-2 py-1 rounded ${
                      variant.sentiment === 'positive' ? 'bg-green-500/20 text-green-400' :
                      variant.sentiment === 'negative' ? 'bg-red-500/20 text-red-400' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>
                      {variant.sentiment}
                    </span>
                    {variant.openRate && (
                      <span className="text-xs text-gray-500">
                        Open: {variant.openRate}%
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-900/50 backdrop-blur-xl rounded-2xl border border-gray-800 p-4 overflow-y-auto">
            {selectedVariantData && (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-white flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-indigo-400" />
                    Preview & Actions
                  </h3>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleSendTest(selectedVariantData.id)}
                    >
                      Send Test
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleSendCampaign(selectedVariantData.id)}
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Send Campaign
                    </Button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Subject Line
                    </label>
                    <div className="p-3 bg-gray-800/50 rounded-lg text-white border border-gray-700">
                      {selectedVariantData.subject}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {selectedVariantData.subject.length} / {EMAIL_CAMPAIGN.MAX_SUBJECT_LENGTH} characters
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Email Body
                    </label>
                    <div className="p-4 bg-gray-800/50 rounded-lg text-gray-100 border border-gray-700 whitespace-pre-wrap max-h-96 overflow-y-auto">
                      {selectedVariantData.body}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {selectedVariantData.body.length} / {EMAIL_CAMPAIGN.MAX_BODY_LENGTH} characters
                    </div>
                  </div>

                  <div className="p-3 bg-gray-800/30 rounded-lg">
                    <div className="text-sm text-gray-300 mb-2">Sentiment Analysis</div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-1 rounded ${
                        selectedVariantData.sentiment === 'positive' ? 'bg-green-500/20 text-green-400' :
                        selectedVariantData.sentiment === 'negative' ? 'bg-red-500/20 text-red-400' :
                        'bg-gray-500/20 text-gray-400'
                      }`}>
                        {selectedVariantData.sentiment}
                      </span>
                      <span className="text-xs text-gray-500">
                        Score: {(selectedVariantData.sentimentScore * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

