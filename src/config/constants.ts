// API Configuration
export const API_CONFIG = {
    BASE_URL: 'http://localhost:3001',
    TIMEOUT: 30000,
    ENDPOINTS: {
        CHAT: '/api/chat',
        LEAD_QUALIFICATION: '/api/lead-qualification',
        EMAIL_CAMPAIGN: '/api/email-campaign',
        PRODUCT_RECOMMENDATION: '/api/product-recommendation',
    }
};

// App Configuration
export const APP_CONFIG = {
    APP_NAME: 'AI Business Suite',
    VERSION: '1.0.0',
    LANGUAGE: 'en',
    THEME: 'dark'
};

// Use Cases
export const USE_CASES = {
    LEAD_QUALIFICATION: {
        ID: 'lead-qualification',
        TITLE: 'Lead Qualification Bot',
        DESCRIPTION: 'Chat with website visitors, qualify leads, schedule meetings, and integrate with CRM',
        FEATURES: ['Chat with visitors', 'Qualify leads', 'Schedule meetings', 'CRM integration'],
    },
    EMAIL_CAMPAIGN: {
        ID: 'email-campaign',
        TITLE: 'Personalized Email Campaigns',
        DESCRIPTION: 'AI-generated email content, A/B testing, and sentiment-based follow-ups',
        FEATURES: ['AI-generated emails', 'A/B testing', 'Sentiment analysis', 'Follow-ups'],
    },
    PRODUCT_RECOMMENDATION: {
        ID: 'product-recommendation',
        TITLE: 'Product Recommendations',
        DESCRIPTION: 'Context-aware suggestions, natural language search, and competitive analysis',
        FEATURES: ['Context-aware suggestions', 'Natural language search', 'Competitive analysis'],
    },
};

// UI Messaging
export const MESSAGES = {
    SUCCESS: {
        SENT: 'Message sent successfully!',
    },
    ERROR: {
        GENERIC: 'Something went wrong. Please try again.',
        NETWORK: 'Network error. Is the server running?',
    },
    PLACEHOLDERS: {
        CHAT_INPUT: 'Ask me anything...',
    }
};

// Storage Keys
export const STORAGE_KEYS = {
    CHAT_HISTORY: 'ai_chat_history',
    LEAD_QUALIFICATION_HISTORY: 'lead_qualification_history',
    EMAIL_CAMPAIGN_HISTORY: 'email_campaign_history',
    PRODUCT_RECOMMENDATION_HISTORY: 'product_recommendation_history',
    THEME: 'app_theme',
    SELECTED_USE_CASE: 'selected_use_case',
};

// Lead Qualification Constants
export const LEAD_QUALIFICATION = {
    QUALIFICATION_QUESTIONS: [
        'What is your company size?',
        'What is your budget range?',
        'What is your timeline?',
        'What are your main pain points?',
    ],
    QUALIFICATION_SCORE_THRESHOLD: 70,
    CRM_INTEGRATION_ENABLED: true,
};

// Email Campaign Constants
export const EMAIL_CAMPAIGN = {
    MAX_SUBJECT_LENGTH: 50,
    MAX_BODY_LENGTH: 5000,
    A_B_TEST_VARIANTS: 2,
    SENTIMENT_THRESHOLDS: {
        POSITIVE: 0.7,
        NEGATIVE: 0.3,
    },
};

// Product Recommendation Constants
export const PRODUCT_RECOMMENDATION = {
    MAX_RECOMMENDATIONS: 10,
    MIN_SIMILARITY_SCORE: 0.6,
    SEARCH_RESULT_LIMIT: 20,
};

// UI Constants
export const UI = {
    TOAST_DURATION: 3000,
    MAX_MESSAGE_HISTORY: 50,
};
