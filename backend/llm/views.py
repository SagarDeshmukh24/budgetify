# Django Backend - Groq AI Integration with DEBUG logging
# Add this to your Django views.py file

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
import requests
import json
import os
import logging

# Set up logger
logger = logging.getLogger(__name__)


class GenerateAISuggestionsView(APIView):
    """
    API View to generate AI-powered financial suggestions using Groq API.
    """
    
    def post(self, request):
        """
        Handle POST request to generate financial suggestions.
        """
        try:
            logger.info("=== AI Suggestions Request Started ===")
            logger.info(f"User: {request.user}")
            
            financial_data = request.data
            logger.info(f"Received data keys: {financial_data.keys() if financial_data else 'None'}")
            logger.info(f"Full data: {json.dumps(financial_data, indent=2)}")
            
            # Validate request data
            if not financial_data:
                logger.error("No financial data provided")
                return Response(
                    {'error': 'No financial data provided'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Generate suggestions using Groq
            logger.info("Calling Groq API...")
            suggestions = self.generate_with_groq(financial_data)
            logger.info("Successfully generated suggestions from Groq")
            logger.info(f"Suggestions response: {json.dumps(suggestions, indent=2)}")
            
            return Response(suggestions, status=status.HTTP_200_OK)
            
        except ValueError as e:
            # API key or validation error
            logger.error(f"Validation error: {str(e)}")
            logger.info("Using fallback suggestions")
            fallback = self.generate_fallback_suggestions(financial_data)
            return Response(fallback, status=status.HTTP_200_OK)
            
        except Exception as e:
            # Fallback to rule-based suggestions if API fails
            logger.error(f"Groq API error: {str(e)}", exc_info=True)
            logger.info("Using fallback suggestions")
            fallback = self.generate_fallback_suggestions(financial_data)
            return Response(fallback, status=status.HTTP_200_OK)
    
    def generate_with_groq(self, financial_data):
        """
        Use Groq's free API with Llama 3.1 model.
        """
        
        # Get API key from environment variable
        GROQ_API_KEY = os.getenv('GROQ_API_KEY', '')
        
        logger.info(f"API Key present: {bool(GROQ_API_KEY)}")
        logger.info(f"API Key length: {len(GROQ_API_KEY) if GROQ_API_KEY else 0}")
        
        if not GROQ_API_KEY:
            logger.error("GROQ_API_KEY not found in environment variables")
            raise ValueError("GROQ_API_KEY not found in environment variables")
        
        prompt = self.create_financial_prompt(financial_data)
        logger.info(f"Created prompt (length: {len(prompt)} chars)")
        
        payload = {
            'model': 'llama-3.1-8b-instant',
            'messages': [
                {
                    'role': 'system',
                    'content': 'You are an expert financial advisor. Provide actionable, personalized advice based on user data. Always respond with valid JSON only, no markdown formatting.'
                },
                {
                    'role': 'user',
                    'content': prompt
                }
            ],
            'temperature': 0.7,
            'max_tokens': 2048
        }
        
        logger.info("Sending request to Groq API...")
        logger.info(f"API URL: https://api.groq.com/openai/v1/chat/completions")
        logger.info(f"Model: {payload['model']}")
        
        try:
            response = requests.post(
                'https://api.groq.com/openai/v1/chat/completions',
                headers={
                    'Authorization': f'Bearer {GROQ_API_KEY}',
                    'Content-Type': 'application/json'
                },
                json=payload,
                timeout=30
            )
            
            logger.info(f"Groq API Response Status: {response.status_code}")
            logger.info(f"Groq API Response Headers: {dict(response.headers)}")
            
            if response.status_code != 200:
                logger.error(f"Groq API Error Response: {response.text}")
                response.raise_for_status()
            
            result = response.json()
            logger.info(f"Groq API Response: {json.dumps(result, indent=2)}")
            
            # Extract and parse the AI response
            ai_text = result['choices'][0]['message']['content']
            logger.info(f"AI generated text (length: {len(ai_text)} chars)")
            logger.info(f"AI text preview: {ai_text[:500]}")
            
            parsed = self.parse_llm_response(ai_text)
            logger.info("Successfully parsed AI response")
            
            return parsed
            
        except requests.exceptions.Timeout:
            logger.error("Groq API request timeout")
            raise
        except requests.exceptions.RequestException as e:
            logger.error(f"Groq API request failed: {str(e)}")
            raise
    
    def create_financial_prompt(self, data):
        """Create a detailed prompt for Groq AI based on financial data."""
        
        stats = data.get('stats', {})
        patterns = data.get('patterns', {})
        categories = data.get('categoryBreakdown', [])
        health_score = data.get('healthScore', 0)
        
        logger.info(f"Stats: {stats}")
        logger.info(f"Patterns: {patterns}")
        logger.info(f"Categories count: {len(categories)}")
        logger.info(f"Health score: {health_score}")
        
        # Build category summary
        category_text = ""
        for cat in categories[:5]:  # Top 5 categories
            category_text += f"- {cat.get('name', 'Unknown')}: ₹{cat.get('amount', 0):.2f} ({cat.get('percentage', 0):.1f}%)\n"
        
        prompt = f"""You are a financial advisor AI. Analyze this financial data and provide personalized suggestions.

Financial Summary:
- Net Balance: ₹{stats.get('netBalance', 0):.2f}
- Total Income: ₹{stats.get('totalIncome', 0):.2f}
- Total Expenses: ₹{stats.get('totalExpenses', 0):.2f}
- Savings Rate: {stats.get('savingsRate', 0):.1f}%
- Financial Health Score: {health_score}/100

Top Spending Categories:
{category_text if category_text else "No spending data available"}

Transaction Patterns:
- Total Transactions: {patterns.get('totalTransactions', 0)}
- Average Transaction: ₹{patterns.get('averageTransaction', 0):.2f}
- Largest Expense: ₹{patterns.get('largestExpense', 0):.2f}

Based on this data, provide a response in valid JSON format (no markdown, just JSON):

{{
  "summary": "2-3 sentence overview of their financial situation",
  "suggestions": [
    {{
      "title": "Clear, actionable suggestion title",
      "description": "Detailed explanation (2-3 sentences)",
      "category": "savings|spending|budgeting|investment|debt",
      "priority": "high|medium|low",
      "potentialSavings": 0,
      "actionSteps": "Specific steps they can take immediately"
    }}
  ],
  "budgetRecommendations": [
    {{
      "category": "Needs (Housing, Food, Bills)",
      "percentage": 50,
      "amount": {stats.get('totalIncome', 0) * 0.5:.2f}
    }},
    {{
      "category": "Wants (Entertainment, Shopping)",
      "percentage": 30,
      "amount": {stats.get('totalIncome', 0) * 0.3:.2f}
    }},
    {{
      "category": "Savings & Investments",
      "percentage": 20,
      "amount": {stats.get('totalIncome', 0) * 0.2:.2f}
    }}
  ],
  "keyInsights": [
    "Insight about their spending pattern",
    "Insight about their savings",
    "Insight about financial health"
  ],
  "goals": [
    {{
      "type": "emergency|savings|investment|debt",
      "title": "Realistic goal title",
      "description": "Why this goal matters",
      "targetAmount": 0,
      "timeframe": "realistic timeframe"
    }}
  ]
}}

Provide 3-5 suggestions focusing on their specific situation. If savings rate is low, prioritize savings. If spending is high in one category, address that. Be specific and actionable."""

        return prompt
    
    def parse_llm_response(self, ai_text):
        """Parse and validate Groq AI response."""
        
        try:
            logger.info("Parsing AI response...")
            
            # Remove markdown code blocks if present
            cleaned = ai_text.strip()
            if '```json' in cleaned:
                logger.info("Removing ```json markdown")
                cleaned = cleaned.split('```json')[1].split('```')[0]
            elif '```' in cleaned:
                logger.info("Removing ``` markdown")
                cleaned = cleaned.split('```')[1].split('```')[0]
            
            cleaned = cleaned.strip()
            logger.info(f"Cleaned text (length: {len(cleaned)} chars)")
            
            # Parse JSON
            parsed = json.loads(cleaned)
            logger.info(f"Successfully parsed JSON with keys: {parsed.keys()}")
            
            # Validate structure
            if not isinstance(parsed.get('suggestions'), list):
                raise ValueError("Invalid suggestions format")
            
            logger.info(f"Found {len(parsed.get('suggestions', []))} suggestions")
            
            return parsed
            
        except (json.JSONDecodeError, ValueError) as e:
            logger.error(f"Failed to parse Groq response: {e}")
            logger.error(f"Raw response: {ai_text[:500]}")
            raise
    
    def generate_fallback_suggestions(self, financial_data):
        """
        Rule-based fallback suggestions when Groq API fails.
        """
        
        logger.info("Generating fallback suggestions...")
        
        stats = financial_data.get('stats', {})
        categories = financial_data.get('categoryBreakdown', [])
        health_score = financial_data.get('healthScore', 0)
        
        net_balance = stats.get('netBalance', 0)
        total_income = stats.get('totalIncome', 0)
        total_expenses = stats.get('totalExpenses', 0)
        savings_rate = stats.get('savingsRate', 0)
        
        logger.info(f"Fallback - Net Balance: {net_balance}, Savings Rate: {savings_rate}")
        
        suggestions = []
        
        # Suggestion 1: Savings rate
        if savings_rate < 10:
            suggestions.append({
                "title": "Increase Your Savings Rate",
                "description": f"Your current savings rate is {savings_rate:.1f}%. Financial experts recommend saving at least 20% of your income for long-term financial security.",
                "category": "savings",
                "priority": "high",
                "potentialSavings": total_income * 0.1,
                "actionSteps": "Set up automatic transfers of 10% of your income to a savings account. Start small and increase gradually."
            })
        
        # Suggestion 2: Spending control
        if net_balance < 0:
            suggestions.append({
                "title": "Address Overspending",
                "description": "You're spending more than you earn. This can lead to debt accumulation and financial stress.",
                "category": "spending",
                "priority": "high",
                "potentialSavings": abs(net_balance),
                "actionSteps": "Review all subscriptions and memberships. Cut non-essential expenses by 15%. Track daily spending for one month."
            })
        
        # Suggestion 3: Category-specific
        if categories:
            top_category = categories[0]
            if top_category.get('percentage', 0) > 30:
                suggestions.append({
                    "title": f"Optimize {top_category.get('name', 'Top')} Spending",
                    "description": f"{top_category.get('name', 'This category')} accounts for {top_category.get('percentage', 0):.0f}% of your expenses. Reducing this could significantly improve your finances.",
                    "category": "budgeting",
                    "priority": "medium",
                    "potentialSavings": top_category.get('amount', 0) * 0.2,
                    "actionSteps": f"Set a monthly budget for {top_category.get('name', 'this category')}. Look for cost-effective alternatives."
                })
        
        # Suggestion 4: Emergency fund
        emergency_target = total_expenses * 3
        if net_balance < emergency_target:
            suggestions.append({
                "title": "Build an Emergency Fund",
                "description": "An emergency fund covering 3-6 months of expenses protects you from unexpected financial shocks.",
                "category": "savings",
                "priority": "high",
                "potentialSavings": 0,
                "actionSteps": f"Save ₹{emergency_target / 12:.0f} monthly to reach 3 months of expenses in one year."
            })
        
        # Good performance suggestion
        if savings_rate >= 20:
            suggestions.append({
                "title": "Excellent Savings Habits!",
                "description": f"You're saving {savings_rate:.1f}% of your income - well above the recommended 20%. Consider investing for growth.",
                "category": "investment",
                "priority": "low",
                "potentialSavings": 0,
                "actionSteps": "Explore low-risk investment options like index funds or SIPs to grow your savings."
            })
        
        logger.info(f"Generated {len(suggestions)} fallback suggestions")
        
        result = {
            "summary": f"Your financial health score is {health_score}/100. {'You have good savings habits.' if savings_rate > 15 else 'Focus on increasing your savings rate.'} {'Your spending is under control.' if net_balance >= 0 else 'Work on reducing expenses.'}",
            "suggestions": suggestions[:5],  # Max 5 suggestions
            "budgetRecommendations": [
                {
                    "category": "Needs (Housing, Food, Bills)",
                    "percentage": 50,
                    "amount": total_income * 0.5
                },
                {
                    "category": "Wants (Entertainment, Shopping)",
                    "percentage": 30,
                    "amount": total_income * 0.3
                },
                {
                    "category": "Savings & Investments",
                    "percentage": 20,
                    "amount": total_income * 0.2
                }
            ],
            "keyInsights": [
                f"You have tracked {financial_data.get('patterns', {}).get('totalTransactions', 0)} transactions",
                f"Your savings rate is {savings_rate:.1f}%",
                f"Financial health score: {health_score}/100"
            ],
            "goals": [
                {
                    "type": "emergency",
                    "title": "Emergency Fund Goal",
                    "description": "Build a safety net covering 3 months of expenses",
                    "targetAmount": emergency_target,
                    "timeframe": "12 months"
                }
            ]
        }
        
        logger.info("Fallback suggestions generated successfully")
        return result