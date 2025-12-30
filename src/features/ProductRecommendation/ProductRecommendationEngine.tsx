import { useState } from 'react';
import { ShoppingBag, Search, TrendingUp, BarChart3, ExternalLink } from 'lucide-react';
import { Button } from '@/components/common/Button/Button';
import { Input } from '@/components/common/Input/Input';
import { API_CONFIG, STORAGE_KEYS, USE_CASES, PRODUCT_RECOMMENDATION } from '@/config/constants';
import { productService } from '@/services/productService';
import type { Product } from '@/services/productService';

interface RecommendationResult {
  products: Product[];
  searchQuery: string;
  context: string;
  competitiveAnalysis?: string;
}

export const ProductRecommendationEngine = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [userContext, setUserContext] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [recommendations, setRecommendations] = useState<RecommendationResult | null>(null);
  const [showCompetitiveAnalysis, setShowCompetitiveAnalysis] = useState(false);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleContextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setUserContext(e.target.value);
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

  const searchProducts = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);

    try {
      const fetchedProducts = await productService.searchProducts(searchQuery, userContext);
      
      const filteredProducts = fetchedProducts.filter(p => 
        p.similarityScore >= PRODUCT_RECOMMENDATION.MIN_SIMILARITY_SCORE
      );

      const systemPrompt = `Analyze these products for query "${searchQuery}": ${fetchedProducts.map(p => p.name).join(', ')}. Provide competitive analysis.`;

      const analysisResponse = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.CHAT}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `Analyze products for: ${searchQuery}` }
          ]
        }),
      });

      let competitiveAnalysis = '';
      if (analysisResponse.ok) {
        const reader = analysisResponse.body?.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        if (reader) {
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
                  competitiveAnalysis += textChunk;
                }
              }
            }
          }
        }
      }

      setRecommendations({
        products: filteredProducts,
        searchQuery,
        context: userContext || 'general',
        competitiveAnalysis,
      });

    } catch (error) {
      console.error('Failed to search products:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleCompetitiveAnalysis = async () => {
    if (!recommendations) return;

    setShowCompetitiveAnalysis(true);
    
    const analysisData = {
      query: recommendations.searchQuery,
      products: recommendations.products,
      timestamp: new Date().toISOString(),
    };
    
    localStorage.setItem(STORAGE_KEYS.PRODUCT_RECOMMENDATION_HISTORY, JSON.stringify(analysisData));
  };

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-4 h-[85vh]">
      <div className="bg-gray-900/50 backdrop-blur-xl rounded-2xl border border-gray-800 shadow-2xl overflow-hidden">
        <header className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-900/80">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 rounded-lg">
              <ShoppingBag className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="font-semibold text-lg text-white">{USE_CASES.PRODUCT_RECOMMENDATION.TITLE}</h1>
              <p className="text-xs text-gray-400">Context-aware product recommendations</p>
            </div>
          </div>
        </header>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Natural Language Search
            </label>
            <div className="flex gap-2">
              <Input
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="e.g., wireless headphones for running, budget laptop for students"
                className="flex-1"
                onKeyPress={(e) => e.key === 'Enter' && searchProducts()}
              />
              <Button
                onClick={searchProducts}
                disabled={!searchQuery.trim() || isSearching}
              >
                <Search className="w-4 h-4 mr-2" />
                {isSearching ? 'Searching...' : 'Search'}
              </Button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              User Context (Optional)
            </label>
            <textarea
              value={userContext}
              onChange={handleContextChange}
              placeholder="e.g., I'm a student looking for affordable tech products for online classes"
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              rows={3}
            />
          </div>
        </div>
      </div>

      {recommendations && (
        <div className="flex-1 grid grid-cols-3 gap-4 overflow-hidden">
          <div className="col-span-2 bg-gray-900/50 backdrop-blur-xl rounded-2xl border border-gray-800 p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-400" />
                Recommendations ({recommendations.products.length})
              </h3>
              <Button
                size="sm"
                variant="outline"
                onClick={handleCompetitiveAnalysis}
              >
                <BarChart3 className="w-4 h-4 mr-2" />
                Competitive Analysis
              </Button>
            </div>

            <div className="space-y-3">
              {recommendations.products.map((product) => (
                <div
                  key={product.id}
                  className="p-4 bg-gray-800/30 rounded-lg border border-gray-700 hover:border-indigo-500/50 transition-all"
                >
                  <div className="flex items-start gap-4">
                    {product.imageUrl && (
                      <img 
                        src={product.imageUrl} 
                        alt={product.name}
                        className="w-20 h-20 object-cover rounded-lg"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    )}
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="font-medium text-white mb-1">{product.name}</div>
                          <div className="text-sm text-gray-400 mb-2 line-clamp-2">{product.description}</div>
                          <div className="flex items-center gap-4 text-xs text-gray-500 flex-wrap">
                            <span className="px-2 py-1 bg-gray-700/50 rounded">{product.category}</span>
                            <span>⭐ {product.rating.toFixed(1)}</span>
                            <span className="font-semibold text-indigo-400">
                              ₹{product.price.toLocaleString()}
                            </span>
                            {product.source && (
                              <span className="px-2 py-1 bg-indigo-500/20 text-indigo-400 rounded text-xs">
                                {product.source}
                              </span>
                            )}
                            <span className="text-indigo-400">
                              {Math.round(product.similarityScore * 100)}% match
                            </span>
                          </div>
                        </div>
                      </div>
                      {product.productUrl && (
                        <a
                          href={product.productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 mt-2"
                        >
                          View Product <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-900/50 backdrop-blur-xl rounded-2xl border border-gray-800 p-4 overflow-y-auto">
            <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-400" />
              Analysis
            </h3>

            {showCompetitiveAnalysis && recommendations.competitiveAnalysis && (
              <div className="space-y-4">
                <div className="p-3 bg-gray-800/30 rounded-lg">
                  <div className="text-sm font-medium text-gray-300 mb-2">AI Analysis</div>
                  <div className="text-sm text-gray-400 whitespace-pre-wrap">
                    {recommendations.competitiveAnalysis}
                  </div>
                </div>
              </div>
            )}

            {!showCompetitiveAnalysis && (
              <div className="text-sm text-gray-400">
                Click "Competitive Analysis" to see AI-powered insights about the recommended products.
              </div>
            )}

            <div className="mt-4 p-3 bg-gray-800/30 rounded-lg">
              <div className="text-sm font-medium text-gray-300 mb-2">Search Stats</div>
              <div className="space-y-1 text-xs text-gray-400">
                <div>Query: {recommendations.searchQuery}</div>
                <div>Context: {recommendations.context}</div>
                <div>Results: {recommendations.products.length}</div>
                <div>Avg Match: {Math.round(
                  recommendations.products.reduce((sum, p) => sum + p.similarityScore, 0) / 
                  recommendations.products.length * 100
                )}%</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

