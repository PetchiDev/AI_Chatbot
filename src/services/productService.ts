import { API_CONFIG } from '@/config/constants';

export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  rating: number;
  similarityScore: number;
  imageUrl?: string;
  productUrl?: string;
  source?: 'amazon' | 'flipkart' | 'google';
}

export const productService = {
  async searchProducts(query: string, context?: string): Promise<Product[]> {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCT_RECOMMENDATION}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, context }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.products || [];
    } catch (error) {
      console.error('Failed to fetch products:', error);
      return [];
    }
  },
};

