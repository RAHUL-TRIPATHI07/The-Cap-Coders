import random
import numpy as np
from datetime import datetime, timedelta
import logging

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class MockMarketDataFetcher:
    """Mock market data fetcher with reliable mock data"""
    
    def __init__(self):
        self.stock_data = {
            'RELIANCE': {
                'name': 'Reliance Industries Ltd',
                'price': 2456.75,
                'sector': 'Energy',
                'market_cap': 1657000000000
            },
            'TCS': {
                'name': 'Tata Consultancy Services',
                'price': 3845.20,
                'sector': 'Technology',
                'market_cap': 1402000000000
            },
            'INFY': {
                'name': 'Infosys Limited',
                'price': 1678.90,
                'sector': 'Technology',
                'market_cap': 697000000000
            },
            'HDFCBANK': {
                'name': 'HDFC Bank Limited',
                'price': 1598.45,
                'sector': 'Banking',
                'market_cap': 882000000000
            },
            'ITC': {
                'name': 'ITC Limited',
                'price': 445.30,
                'sector': 'FMCG',
                'market_cap': 552000000000
            },
            'WIPRO': {
                'name': 'Wipro Limited',
                'price': 485.75,
                'sector': 'Technology',
                'market_cap': 252000000000
            },
            'SBIN': {
                'name': 'State Bank of India',
                'price': 578.90,
                'sector': 'Banking',
                'market_cap': 516000000000
            },
            'BHARTIARTL': {
                'name': 'Bharti Airtel Limited',
                'price': 895.25,
                'sector': 'Telecom',
                'market_cap': 533000000000
            },
            'ICICIBANK': {
                'name': 'ICICI Bank Limited',
                'price': 987.65,
                'sector': 'Banking',
                'market_cap': 690000000000
            },
            'KOTAKBANK': {
                'name': 'Kotak Mahindra Bank',
                'price': 1756.80,
                'sector': 'Banking',
                'market_cap': 348000000000
            }
        }
    
    def search_stocks(self, query):
        """Search for stocks based on query"""
        all_stocks = []
        for symbol, data in self.stock_data.items():
            all_stocks.append({
                'symbol': symbol,
                'name': data['name']
            })
        
        if not query:
            return all_stocks[:10]
        
        query_lower = query.lower()
        results = [stock for stock in all_stocks if query_lower in stock['symbol'].lower() or query_lower in stock['name'].lower()]
        return results[:10]
        
    def get_stock_data(self, symbol):
        """Get mock stock data"""
        try:
            # Clean symbol
            symbol = symbol.replace('.NS', '').upper()
            
            # Check if we have data for this symbol
            if symbol not in self.stock_data:
                # Return data for a default stock
                symbol = 'RELIANCE'
            
            base_data = self.stock_data[symbol]
            base_price = base_data['price']
            
            # Generate random variations
            change_percent = random.uniform(-3, 3)
            change = base_price * (change_percent / 100)
            current_price = base_price + change
            
            # Generate OHLC data
            open_price = base_price + random.uniform(-20, 20)
            high_price = max(current_price, open_price) + random.uniform(0, 30)
            low_price = min(current_price, open_price) - random.uniform(0, 30)
            
            return {
                'symbol': symbol,
                'name': base_data['name'],
                'current_price': round(current_price, 2),
                'open': round(open_price, 2),
                'high': round(high_price, 2),
                'low': round(low_price, 2),
                'close': round(current_price, 2),
                'volume': random.randint(1000000, 50000000),
                'prev_close': round(base_price, 2),
                'change': round(change, 2),
                'change_percent': round(change_percent, 2),
                'market_cap': base_data['market_cap'],
                'pe_ratio': round(random.uniform(15, 35), 2),
                'dividend_yield': round(random.uniform(0.5, 3.5), 2),
                'week_52_high': round(base_price * 1.3, 2),
                'week_52_low': round(base_price * 0.7, 2),
                'sector': base_data['sector'],
                'industry': base_data['sector'],
                'fundamentals': self._get_mock_fundamentals(),
                'timestamp': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Error in mock stock data for {symbol}: {str(e)}")
            # Return default data
            return {
                'symbol': symbol,
                'name': 'Mock Stock',
                'current_price': 1000.00,
                'open': 995.00,
                'high': 1010.00,
                'low': 990.00,
                'close': 1000.00,
                'volume': 1000000,
                'prev_close': 995.00,
                'change': 5.00,
                'change_percent': 0.50,
                'market_cap': 100000000000,
                'pe_ratio': 20.00,
                'dividend_yield': 1.50,
                'week_52_high': 1200.00,
                'week_52_low': 800.00,
                'sector': 'Technology',
                'industry': 'Technology',
                'fundamentals': {},
                'timestamp': datetime.now().isoformat()
            }
    
    def _get_mock_fundamentals(self):
        """Get mock fundamental data"""
        return {
            'market_cap': random.randint(100000000000, 2000000000000),
            'enterprise_value': random.randint(100000000000, 2000000000000),
            'trailing_pe': round(random.uniform(15, 35), 2),
            'forward_pe': round(random.uniform(12, 30), 2),
            'peg_ratio': round(random.uniform(0.8, 2.5), 2),
            'price_to_book': round(random.uniform(1.5, 5.0), 2),
            'debt_to_equity': round(random.uniform(0.2, 1.5), 2),
            'return_on_equity': round(random.uniform(10, 30), 2),
            'return_on_assets': round(random.uniform(5, 15), 2),
            'profit_margin': round(random.uniform(5, 25), 2),
            'operating_margin': round(random.uniform(10, 30), 2),
            'revenue_growth': round(random.uniform(-5, 25), 2),
            'earnings_growth': round(random.uniform(-10, 30), 2),
            'current_ratio': round(random.uniform(1.0, 3.0), 2),
            'quick_ratio': round(random.uniform(0.8, 2.5), 2),
            'dividend_rate': round(random.uniform(0, 50), 2),
            'dividend_yield': round(random.uniform(0, 4), 2),
            'beta': round(random.uniform(0.5, 1.5), 2)
        }
    
    def get_historical_data(self, symbol, period='1y'):
        """Get mock historical data"""
        try:
            symbol = symbol.replace('.NS', '').upper()
            
            # Generate mock historical data
            data = []
            days = 365 if period == '1y' else 30
            base_price = 1000
            
            for i in range(days):
                date = datetime.now() - timedelta(days=days-i)
                price = base_price + random.uniform(-50, 50)
                data.append({
                    'date': date.isoformat(),
                    'open': round(price + random.uniform(-10, 10), 2),
                    'high': round(price + random.uniform(0, 20), 2),
                    'low': round(price - random.uniform(0, 20), 2),
                    'close': round(price, 2),
                    'volume': random.randint(1000000, 10000000)
                })
                base_price = price  # Use previous close as base for next day
                
            return data
            
        except Exception as e:
            logger.error(f"Error in mock historical data: {str(e)}")
            return []
    
    def get_mutual_fund_data(self, scheme_code):
        """Get mock mutual fund data"""
        fund_names = {
            'MF001': 'HDFC Equity Fund',
            'MF002': 'ICICI Prudential Bluechip Fund',
            'MF003': 'SBI Small Cap Fund',
            'MF004': 'Axis Midcap Fund',
            'MF005': 'Kotak Emerging Equity'
        }
        
        nav = round(random.uniform(50, 200), 2)
        prev_nav = round(nav * random.uniform(0.97, 1.03), 2)
        change = nav - prev_nav
        
        return {
            'scheme_code': scheme_code,
            'scheme_name': fund_names.get(scheme_code, f'Mutual Fund {scheme_code}'),
            'nav': nav,
            'prev_nav': prev_nav,
            'change': round(change, 2),
            'change_percent': round((change/prev_nav)*100, 2),
            'category': 'Equity',
            'sub_category': random.choice(['Large Cap', 'Mid Cap', 'Small Cap', 'Multi Cap']),
            'aum': round(random.uniform(1000, 10000), 2),
            'expense_ratio': round(random.uniform(0.5, 2.5), 2),
            'returns': {
                '1d': round(random.uniform(-2, 2), 2),
                '1w': round(random.uniform(-5, 5), 2),
                '1m': round(random.uniform(-10, 10), 2),
                '3m': round(random.uniform(-15, 15), 2),
                '6m': round(random.uniform(-20, 20), 2),
                '1y': round(random.uniform(-30, 30), 2),
                '3y': round(random.uniform(5, 25), 2),
                '5y': round(random.uniform(8, 20), 2)
            },
            'min_investment': 500,
            'min_sip': 500,
            'exit_load': '1% if redeemed within 1 year',
            'benchmark': 'Nifty 50',
            'fund_manager': 'John Doe',
            'inception_date': '2015-01-01',
            'risk_rating': random.choice(['Low', 'Moderate', 'High']),
            'timestamp': datetime.now().isoformat()
        }
    
    def get_fd_rates(self):
        """Get mock FD rates"""
        return [
            {
                'bank': 'State Bank of India',
                'tenure': '7-45 days',
                'rate_general': 3.00,
                'rate_senior': 3.50,
                'min_amount': 1000
            },
            {
                'bank': 'State Bank of India',
                'tenure': '1-2 years',
                'rate_general': 6.80,
                'rate_senior': 7.30,
                'min_amount': 1000
            },
            {
                'bank': 'HDFC Bank',
                'tenure': '1-2 years',
                'rate_general': 7.00,
                'rate_senior': 7.50,
                'min_amount': 5000
            },
            {
                'bank': 'ICICI Bank',
                'tenure': '1-2 years',
                'rate_general': 6.90,
                'rate_senior': 7.40,
                'min_amount': 10000
            }
        ]
    
    def get_bond_data(self):
        """Get mock bond data"""
        return [
            {
                'name': 'Government of India Bond 2030',
                'isin': 'IN0020200078',
                'coupon_rate': 6.10,
                'maturity_date': '2030-06-12',
                'face_value': 100,
                'current_price': 98.50,
                'ytm': 6.35,
                'rating': 'AAA',
                'type': 'Government',
                'min_investment': 1000
            },
            {
                'name': 'REC Limited Bond 2027',
                'isin': 'INE020B08135',
                'coupon_rate': 7.18,
                'maturity_date': '2027-10-11',
                'face_value': 1000,
                'current_price': 1015.00,
                'ytm': 6.85,
                'rating': 'AAA',
                'type': 'Corporate',
                'min_investment': 10000
            }
        ]
    
    def get_technical_indicators(self, symbol):
        """Get mock technical indicators"""
        return {
            'summary': {
                'RECOMMENDATION': random.choice(['STRONG_BUY', 'BUY', 'NEUTRAL', 'SELL', 'STRONG_SELL']),
                'BUY': random.randint(5, 15),
                'SELL': random.randint(3, 10),
                'NEUTRAL': random.randint(5, 10)
            },
            'oscillators': {'RECOMMENDATION': random.choice(['BUY', 'NEUTRAL', 'SELL'])},
            'moving_averages': {'RECOMMENDATION': random.choice(['BUY', 'NEUTRAL', 'SELL'])},
            'indicators': {
                'RSI': round(random.uniform(30, 70), 2),
                'MACD': round(random.uniform(-10, 10), 2),
                'SMA_20': round(random.uniform(900, 1100), 2),
                'SMA_50': round(random.uniform(950, 1050), 2),
                'SMA_200': round(random.uniform(900, 1100), 2)
            }
        }
