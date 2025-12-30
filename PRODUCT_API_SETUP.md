# Product Recommendation API Setup

## Real E-commerce Products Integration

Product Recommendation feature la real products fetch panna, API keys setup pannanum.

### Option 1: SerpAPI (Recommended - Easiest)

SerpAPI use pannumbodhu, Google Shopping results la Amazon, Flipkart, and other e-commerce sites products fetch pannalam.

**Steps:**
1. Go to https://serpapi.com
2. Sign up pannu (free tier available - 100 searches/month)
3. API key get pannu
4. `.env` file la add pannu:

```env
SERPAPI_KEY=your_serpapi_key_here
```

**Benefits:**
- Easy setup
- Amazon, Flipkart, and other sites products
- Free tier available
- No complex authentication

### Option 2: Flipkart Affiliate API

Flipkart products directly fetch pannalam.

**Steps:**
1. Go to https://affiliate.flipkart.com
2. Sign up pannu
3. Affiliate ID and Token get pannu
4. `.env` file la add pannu:

```env
FLIPKART_AFFILIATE_ID=your_affiliate_id
FLIPKART_AFFILIATE_TOKEN=your_affiliate_token
```

### Option 3: Amazon Product Advertising API

Amazon products directly fetch pannalam (complex setup).

**Steps:**
1. Go to https://affiliate-program.amazon.in
2. Sign up pannu
3. Access Key, Secret Key, and Associate Tag get pannu
4. `.env` file la add pannu:

```env
AMAZON_ACCESS_KEY=your_access_key
AMAZON_SECRET_KEY=your_secret_key
AMAZON_ASSOCIATE_TAG=your_associate_tag
```

### Fallback Mode

API keys illana, fallback mode la sample products show pannum (mock data).

### Example .env File

```env
# Required
GROQ_API_KEY=your_groq_api_key

# Product Search APIs (Optional - at least one recommended)
SERPAPI_KEY=your_serpapi_key
FLIPKART_AFFILIATE_ID=your_flipkart_id
FLIPKART_AFFILIATE_TOKEN=your_flipkart_token
AMAZON_ACCESS_KEY=your_amazon_key
AMAZON_SECRET_KEY=your_amazon_secret
AMAZON_ASSOCIATE_TAG=your_amazon_tag
```

### Testing

1. Server start pannu: `npm run dev`
2. Product Recommendation page la search pannu
3. Real products display aagum if API keys set pannirundha

### Notes

- SerpAPI is the easiest option - recommended for quick setup
- Flipkart API requires affiliate account approval
- Amazon API requires complex authentication setup
- All APIs have rate limits - check their documentation

