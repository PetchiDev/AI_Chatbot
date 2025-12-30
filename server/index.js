import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { streamText } from 'ai';
import { groq } from '@ai-sdk/groq';

dotenv.config();

const validateEnvironment = () => {
  if (!process.env.GROQ_API_KEY) {
    console.error('❌ GROQ_API_KEY is not set in environment variables');
    process.exit(1);
  }
};

validateEnvironment();

const app = express();
app.use(cors());
app.use(express.json());

// Test endpoint to verify server is working
app.get('/api/test', (req, res) => {
  res.json({ message: 'Server is running!', timestamp: new Date().toISOString() });
});

const validateMessages = (messages) => {
  if (!messages || !Array.isArray(messages)) return { valid: false, error: 'Messages must be an array' };
  if (messages.length === 0) return { valid: false, error: 'Messages array cannot be empty' };
  const invalidMessages = messages.filter(msg => !msg.role || !msg.content);
  if (invalidMessages.length > 0) return { valid: false, error: 'All messages must have role and content' };
  return { valid: true };
};

app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body || {};
    const validation = validateMessages(messages);

    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const msgs = Array.isArray(messages) ? messages : [];
    const modelMessages = msgs.map(({ id, ...msg }) => msg);

    const result = streamText({
      model: groq('llama-3.3-70b-versatile'),
      messages: modelMessages,
    });

    // Manual Data Stream Protocol Implementation
    res.writeHead(200, {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'X-Vercel-AI-Data-Stream': 'v1',
    });

    console.log('✅ Stream started. Manually wrapping textStream into Data Protocol...');

    // Use textStream which is standard AsyncIterable in almost all versions
    if (result.textStream) {
      for await (const textPart of result.textStream) {
        // Data Stream Protocol: 0:{JSON-string-of-text}\n
        const chunk = '0:' + JSON.stringify(textPart) + '\n';
        res.write(chunk);
        if (res.flush) res.flush();
      }
      res.end();
      console.log('✅ Stream complete');
    } else {
      throw new Error('result.textStream is missing');
    }

  } catch (error) {
    console.error('❌ Error in chat API:', error);
    if (!res.headersSent) {
      res.status(500).json({
        error: 'Internal Server Error',
        details: error.message
      });
    }
  }
});

app.post('/api/product-recommendation', async (req, res) => {
  console.log('✅ Product recommendation endpoint hit!');
  try {
    const { query, context } = req.body || {};
    
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Query is required' });
    }

    console.log(`🔍 Searching products for: ${query}`);

    const products = await searchEcommerceProducts(query, context);
    
    res.json({ products });
  } catch (error) {
    console.error('❌ Error in product recommendation API:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      details: error.message
    });
  }
});

const searchEcommerceProducts = async (query, context) => {
  const products = [];
  
  try {
    if (process.env.SERPAPI_KEY) {
      const serpApiProducts = await searchViaSerpAPI(query);
      products.push(...serpApiProducts);
    }
    
    if (process.env.AMAZON_ACCESS_KEY && process.env.AMAZON_SECRET_KEY) {
      const amazonProducts = await searchViaAmazonAPI(query);
      products.push(...amazonProducts);
    }
    
    if (process.env.FLIPKART_AFFILIATE_ID && process.env.FLIPKART_AFFILIATE_TOKEN) {
      const flipkartProducts = await searchViaFlipkartAPI(query);
      products.push(...flipkartProducts);
    }
    
    if (products.length === 0) {
      return generateFallbackProducts(query);
    }
    
    return products.slice(0, 10);
  } catch (error) {
    console.error('Error searching products:', error);
    return generateFallbackProducts(query);
  }
};

const searchViaSerpAPI = async (query) => {
  try {
    const apiKey = process.env.SERPAPI_KEY;
    if (!apiKey) {
      console.log('⚠️ SERPAPI_KEY not set. Get free API key from https://serpapi.com');
      return [];
    }
    
    const url = `https://serpapi.com/search.json?engine=google_shopping&q=${encodeURIComponent(query)}&api_key=${apiKey}&num=10`;
    
    const response = await fetch(url);
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'SerpAPI request failed');
    }
    
    const data = await response.json();
    const shoppingResults = data.shopping_results || [];
    
    return shoppingResults.map((item, index) => {
      const priceText = item.price || '0';
      const priceMatch = priceText.match(/[\d,]+\.?\d*/);
      const price = priceMatch ? parseFloat(priceMatch[0].replace(/,/g, '')) : 0;
      
      return {
        id: item.product_id || `serp-${Date.now()}-${index}`,
        name: item.title || 'Product',
        description: item.source || item.title || '',
        category: extractCategory(item.title || ''),
        price: price,
        rating: parseFloat(item.rating) || 4.0,
        similarityScore: 0.7 + (index * 0.02),
        imageUrl: item.thumbnail,
        productUrl: item.link,
        source: item.source?.toLowerCase().includes('amazon') ? 'amazon' : 
                item.source?.toLowerCase().includes('flipkart') ? 'flipkart' : 'google',
      };
    });
  } catch (error) {
    console.error('SerpAPI error:', error.message);
    return [];
  }
};

const searchViaAmazonAPI = async (query) => {
  try {
    console.log('⚠️ Amazon API requires complex setup. Using SerpAPI for Amazon products via Google Shopping.');
    return [];
  } catch (error) {
    console.error('Amazon API error:', error);
    return [];
  }
};

const searchViaFlipkartAPI = async (query) => {
  try {
    const affiliateId = process.env.FLIPKART_AFFILIATE_ID;
    const token = process.env.FLIPKART_AFFILIATE_TOKEN;
    
    if (!affiliateId || !token) {
      console.log('⚠️ Flipkart API credentials not set');
      return [];
    }
    
    const url = `https://affiliate-api.flipkart.net/affiliate/search/json?query=${encodeURIComponent(query)}&resultCount=10`;
    
    const response = await fetch(url, {
      headers: {
        'Fk-Affiliate-Id': affiliateId,
        'Fk-Affiliate-Token': token,
      },
    });
    
    if (!response.ok) throw new Error('Flipkart API request failed');
    
    const data = await response.json();
    const products = data.productInfoList || [];
    
    return products.map((item, index) => ({
      id: item.productBaseInfo?.productIdentifier?.productId || `flipkart-${Date.now()}-${index}`,
      name: item.productBaseInfo?.productAttributes?.title || 'Product',
      description: item.productBaseInfo?.productAttributes?.productDescription || '',
      category: item.productBaseInfo?.productAttributes?.categoryPath || 'General',
      price: parseFloat(item.productBaseInfo?.productAttributes?.sellingPrice?.amount || 0),
      rating: parseFloat(item.productBaseInfo?.productAttributes?.averageRating || 4.0),
      similarityScore: 0.75 + (index * 0.02),
      imageUrl: item.productBaseInfo?.productAttributes?.imageUrls?.['800x800'],
      productUrl: item.productBaseInfo?.productAttributes?.productUrl,
      source: 'flipkart',
    }));
  } catch (error) {
    console.error('Flipkart API error:', error);
    return [];
  }
};

const extractCategory = (title) => {
  const categories = {
    'laptop': 'Electronics',
    'phone': 'Electronics',
    'headphone': 'Electronics',
    'shirt': 'Clothing',
    'shoes': 'Clothing',
    'book': 'Books',
    'watch': 'Accessories',
  };
  
  const lowerTitle = title.toLowerCase();
  for (const [key, category] of Object.entries(categories)) {
    if (lowerTitle.includes(key)) return category;
  }
  return 'General';
};

const generateFallbackProducts = (query) => {
  const categories = ['Electronics', 'Clothing', 'Home & Garden', 'Sports', 'Books'];
  const products = [];
  
  for (let i = 0; i < 10; i++) {
    const category = categories[Math.floor(Math.random() * categories.length)];
    const similarity = 0.6 + Math.random() * 0.3;
    
    products.push({
      id: `fallback-${Date.now()}-${i}`,
      name: `${query} - Product ${i + 1}`,
      description: `High-quality ${query} product from e-commerce marketplace`,
      category,
      price: Math.floor(Math.random() * 500) + 10,
      rating: 3.5 + Math.random() * 1.5,
      similarityScore: similarity,
      source: 'fallback',
    });
  }
  
  return products.sort((a, b) => b.similarityScore - a.similarityScore);
};

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`🔑 Groq API Key: ${process.env.GROQ_API_KEY ? '✅ Set' : '❌ Missing'}`);
  console.log(`🔍 Product Search APIs:`);
  console.log(`   SerpAPI: ${process.env.SERPAPI_KEY ? '✅ Set' : '❌ Not set (using fallback)'}`);
  console.log(`   Amazon: ${process.env.AMAZON_ACCESS_KEY ? '✅ Set' : '❌ Not set'}`);
  console.log(`   Flipkart: ${process.env.FLIPKART_AFFILIATE_ID ? '✅ Set' : '❌ Not set'}`);
  console.log(`\n📡 Available endpoints:`);
  console.log(`   POST /api/chat`);
  console.log(`   POST /api/product-recommendation`);
  console.log(`   GET  /api/test`);
});

// Keep process alive
setInterval(() => { }, 10000);
