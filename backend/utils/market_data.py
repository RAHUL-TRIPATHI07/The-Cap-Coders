import yfinance as yf
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import requests
import json
try:
    from tradingview_ta import TA_Handler, Interval, Exchange
    TRADINGVIEW_AVAILABLE = True
except ImportError:
    TRADINGVIEW_AVAILABLE = False
import logging
from .mock_market_data import MockMarketDataFetcher

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class MarketDataFetcher:
    """Class to fetch real-time market data from various sources"""
    
    def __init__(self):
        self.default_stocks = ['TCS.NS', 'RELIANCE.NS', 'INFY.NS', 'HDFCBANK.NS', 'WIPRO.NS', 
                               'ITC.NS', 'SBIN.NS', 'BHARTIARTL.NS', 'ICICIBANK.NS', 'HDFC.NS']
        self.nifty50_symbol = '^NSEI'
        self.mock_fetcher = MockMarketDataFetcher()  # Fallback mock data
    
    def search_stocks(self, query):
        """Search for stocks based on query"""
        # Popular NSE stocks for search
        all_stocks = [
            {'symbol': 'RELIANCE.NS', 'name': 'Reliance Industries'},
            {'symbol': 'TCS.NS', 'name': 'Tata Consultancy Services'},
            {'symbol': 'INFY.NS', 'name': 'Infosys Limited'},
            {'symbol': 'HDFCBANK.NS', 'name': 'HDFC Bank'},
            {'symbol': 'ITC.NS', 'name': 'ITC Limited'},
            {'symbol': 'WIPRO.NS', 'name': 'Wipro Limited'},
            {'symbol': 'SBIN.NS', 'name': 'State Bank of India'},
            {'symbol': 'BHARTIARTL.NS', 'name': 'Bharti Airtel'},
            {'symbol': 'ICICIBANK.NS', 'name': 'ICICI Bank'},
            {'symbol': 'KOTAKBANK.NS', 'name': 'Kotak Mahindra Bank'},
            {'symbol': 'LT.NS', 'name': 'Larsen & Toubro'},
            {'symbol': 'AXISBANK.NS', 'name': 'Axis Bank'},
            {'symbol': 'BAJFINANCE.NS', 'name': 'Bajaj Finance'},
            {'symbol': 'MARUTI.NS', 'name': 'Maruti Suzuki'},
            {'symbol': 'TITAN.NS', 'name': 'Titan Company'},
            {'symbol': 'SUNPHARMA.NS', 'name': 'Sun Pharmaceutical'},
            {'symbol': 'TATAMOTORS.NS', 'name': 'Tata Motors'},
            {'symbol': 'TATASTEEL.NS', 'name': 'Tata Steel'},
            {'symbol': 'POWERGRID.NS', 'name': 'Power Grid Corporation'},
            {'symbol': 'NTPC.NS', 'name': 'NTPC Limited'},
        ]
        
        if not query:
            return all_stocks[:10]  # Return top 10 if no query
        
        query_lower = query.lower()
        results = [stock for stock in all_stocks if query_lower in stock['symbol'].lower() or query_lower in stock['name'].lower()]
        return results[:10]  # Return top 10 matches
        
    def get_stock_data(self, symbol, period='1d', interval='1m'):
        """Fetch real stock data using yfinance"""
        try:
            # Add .NS for NSE stocks if not present
            if not symbol.endswith('.NS') and not symbol.startswith('^'):
                symbol = f"{symbol}.NS"
                
            stock = yf.Ticker(symbol)
            
            # Get current info
            info = stock.info
            
            # Get real-time quote
            try:
                # Try to get fast_info for quicker response
                fast_info = stock.fast_info
                current_price = fast_info.get('lastPrice', 0)
                prev_close = fast_info.get('previousClose', 0)
                volume = fast_info.get('lastVolume', 0)
            except:
                # Fallback to regular info
                current_price = info.get('currentPrice', info.get('regularMarketPrice', 0))
                prev_close = info.get('previousClose', info.get('regularMarketPreviousClose', 0))
                volume = info.get('volume', info.get('regularMarketVolume', 0))
            
            # If we still don't have price, try history
            if current_price == 0:
                hist = stock.history(period='1d')
                if not hist.empty:
                    latest = hist.iloc[-1]
                    current_price = latest['Close']
                    volume = latest['Volume']
                else:
                    # Return None if we can't get any data
                    return None
            
            # Calculate change
            change = current_price - prev_close if prev_close else 0
            change_percent = (change / prev_close) * 100 if prev_close else 0
            
            return {
                'symbol': symbol,
                'name': info.get('longName', info.get('shortName', symbol)),
                'current_price': round(current_price, 2),
                'open': round(info.get('open', info.get('regularMarketOpen', current_price)), 2),
                'high': round(info.get('dayHigh', info.get('regularMarketDayHigh', current_price)), 2),
                'low': round(info.get('dayLow', info.get('regularMarketDayLow', current_price)), 2),
                'close': round(current_price, 2),
                'volume': int(volume) if volume else 0,
                'prev_close': round(prev_close, 2) if prev_close else 0,
                'change': round(change, 2),
                'change_percent': round(change_percent, 2),
                'market_cap': info.get('marketCap', 0),
                'pe_ratio': round(info.get('trailingPE', 0), 2) if info.get('trailingPE') else 0,
                'dividend_yield': round(info.get('dividendYield', 0) * 100, 2) if info.get('dividendYield') else 0,
                'week_52_high': round(info.get('fiftyTwoWeekHigh', 0), 2) if info.get('fiftyTwoWeekHigh') else 0,
                'week_52_low': round(info.get('fiftyTwoWeekLow', 0), 2) if info.get('fiftyTwoWeekLow') else 0,
                'sector': info.get('sector', 'Unknown'),
                'industry': info.get('industry', 'Unknown'),
                'fundamentals': {},
                'timestamp': datetime.now().isoformat()
            }
            
            # Get historical data
            hist = stock.history(period=period, interval=interval)
            
            if hist.empty:
                return None
                
            latest = hist.iloc[-1]
            prev_close = info.get('previousClose', latest['Close'])
            
            # Calculate change
            change = latest['Close'] - prev_close
            change_percent = (change / prev_close) * 100 if prev_close else 0
            
            # Get additional fundamental data
            fundamentals = self._get_fundamentals(stock)
            
            return {
                'symbol': symbol,
                'name': info.get('longName', symbol),
                'current_price': round(latest['Close'], 2),
                'open': round(latest['Open'], 2),
                'high': round(latest['High'], 2),
                'low': round(latest['Low'], 2),
                'close': round(latest['Close'], 2),
                'volume': int(latest['Volume']),
                'prev_close': round(prev_close, 2),
                'change': round(change, 2),
                'change_percent': round(change_percent, 2),
                'market_cap': info.get('marketCap', 0),
                'pe_ratio': info.get('trailingPE', 0),
                'dividend_yield': info.get('dividendYield', 0),
                'week_52_high': info.get('fiftyTwoWeekHigh', 0),
                'week_52_low': info.get('fiftyTwoWeekLow', 0),
                'sector': info.get('sector', 'Unknown'),
                'industry': info.get('industry', 'Unknown'),
                'fundamentals': fundamentals,
                'timestamp': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Error fetching stock data for {symbol}: {str(e)}")
            logger.info(f"Using mock data for {symbol}")
            return self.mock_fetcher.get_stock_data(symbol)
    
    def _get_fundamentals(self, stock):
        """Get fundamental analysis data"""
        try:
            info = stock.info
            
            # Get financial statements
            financials = stock.financials
            balance_sheet = stock.balance_sheet
            cash_flow = stock.cashflow
            
            fundamentals = {
                'market_cap': info.get('marketCap', 0),
                'enterprise_value': info.get('enterpriseValue', 0),
                'trailing_pe': info.get('trailingPE', 0),
                'forward_pe': info.get('forwardPE', 0),
                'peg_ratio': info.get('pegRatio', 0),
                'price_to_book': info.get('priceToBook', 0),
                'debt_to_equity': info.get('debtToEquity', 0),
                'return_on_equity': info.get('returnOnEquity', 0),
                'return_on_assets': info.get('returnOnAssets', 0),
                'profit_margin': info.get('profitMargins', 0),
                'operating_margin': info.get('operatingMargins', 0),
                'revenue_growth': info.get('revenueGrowth', 0),
                'earnings_growth': info.get('earningsGrowth', 0),
                'current_ratio': info.get('currentRatio', 0),
                'quick_ratio': info.get('quickRatio', 0),
                'dividend_rate': info.get('dividendRate', 0),
                'dividend_yield': info.get('dividendYield', 0),
                'payout_ratio': info.get('payoutRatio', 0),
                'beta': info.get('beta', 0),
                'trailing_eps': info.get('trailingEps', 0),
                'forward_eps': info.get('forwardEps', 0),
                'book_value': info.get('bookValue', 0),
                'price_to_sales': info.get('priceToSalesTrailing12Months', 0),
                'revenue_per_share': info.get('revenuePerShare', 0),
                'free_cash_flow': info.get('freeCashflow', 0),
                'operating_cash_flow': info.get('operatingCashflow', 0),
                'shares_outstanding': info.get('sharesOutstanding', 0),
                'float_shares': info.get('floatShares', 0),
                'avg_volume': info.get('averageVolume', 0),
                'avg_10_volume': info.get('averageVolume10days', 0)
            }
            
            # Add revenue and profit data if available
            if not financials.empty:
                latest_financials = financials.iloc[:, 0]
                fundamentals['total_revenue'] = latest_financials.get('Total Revenue', 0)
                fundamentals['gross_profit'] = latest_financials.get('Gross Profit', 0)
                fundamentals['operating_income'] = latest_financials.get('Operating Income', 0)
                fundamentals['net_income'] = latest_financials.get('Net Income', 0)
                fundamentals['ebitda'] = latest_financials.get('EBITDA', 0)
            
            return fundamentals
            
        except Exception as e:
            logger.error(f"Error getting fundamentals: {str(e)}")
            return {}
    
    def get_historical_data(self, symbol, period='1y'):
        """Get historical price data for charts"""
        try:
            if not symbol.endswith('.NS') and not symbol.startswith('^'):
                symbol = f"{symbol}.NS"
                
            stock = yf.Ticker(symbol)
            hist = stock.history(period=period)
            
            if hist.empty:
                return None
                
            # Convert to list of dicts for easy JSON serialization
            data = []
            for date, row in hist.iterrows():
                data.append({
                    'date': date.isoformat(),
                    'open': round(row['Open'], 2),
                    'high': round(row['High'], 2),
                    'low': round(row['Low'], 2),
                    'close': round(row['Close'], 2),
                    'volume': int(row['Volume'])
                })
                
            return data
            
        except Exception as e:
            logger.error(f"Error fetching historical data for {symbol}: {str(e)}")
            logger.info(f"Using mock historical data for {symbol}")
            return self.mock_fetcher.get_historical_data(symbol, period)
    
    def get_mutual_fund_data(self, scheme_code):
        """Fetch mutual fund data (using AMFI or other APIs)"""
        try:
            # This would typically use AMFI API or other MF data sources
            # For demo, returning sample data
            return {
                'scheme_code': scheme_code,
                'scheme_name': f'Sample Mutual Fund {scheme_code}',
                'nav': round(np.random.uniform(50, 200), 2),
                'prev_nav': round(np.random.uniform(50, 200), 2),
                'change': round(np.random.uniform(-5, 5), 2),
                'change_percent': round(np.random.uniform(-3, 3), 2),
                'category': 'Equity',
                'sub_category': 'Large Cap',
                'aum': round(np.random.uniform(1000, 10000), 2),
                'expense_ratio': round(np.random.uniform(0.5, 2.5), 2),
                'returns': {
                    '1d': round(np.random.uniform(-2, 2), 2),
                    '1w': round(np.random.uniform(-5, 5), 2),
                    '1m': round(np.random.uniform(-10, 10), 2),
                    '3m': round(np.random.uniform(-15, 15), 2),
                    '6m': round(np.random.uniform(-20, 20), 2),
                    '1y': round(np.random.uniform(-30, 30), 2),
                    '3y': round(np.random.uniform(5, 25), 2),
                    '5y': round(np.random.uniform(8, 20), 2)
                },
                'min_investment': 500,
                'min_sip': 500,
                'exit_load': '1% if redeemed within 1 year',
                'benchmark': 'Nifty 50',
                'fund_manager': 'John Doe',
                'inception_date': '2015-01-01',
                'risk_rating': 'Moderate',
                'timestamp': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Error fetching mutual fund data: {str(e)}")
            return None
    
    def get_fd_rates(self):
        """Get Fixed Deposit rates from various banks"""
        # Sample FD rates data
        fd_rates = [
            {
                'bank': 'State Bank of India',
                'tenure': '7-45 days',
                'rate_general': 3.00,
                'rate_senior': 3.50,
                'min_amount': 1000
            },
            {
                'bank': 'State Bank of India',
                'tenure': '46-179 days',
                'rate_general': 4.50,
                'rate_senior': 5.00,
                'min_amount': 1000
            },
            {
                'bank': 'State Bank of India',
                'tenure': '180-364 days',
                'rate_general': 5.75,
                'rate_senior': 6.25,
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
                'tenure': '7-45 days',
                'rate_general': 3.50,
                'rate_senior': 4.00,
                'min_amount': 5000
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
        
        return fd_rates
    
    def get_bond_data(self):
        """Get Government and Corporate bond data"""
        bonds = [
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
            },
            {
                'name': 'NHAI Tax Free Bond 2031',
                'isin': 'INE906B07DF3',
                'coupon_rate': 8.20,
                'maturity_date': '2031-01-25',
                'face_value': 1000,
                'current_price': 1250.00,
                'ytm': 5.50,
                'rating': 'AAA',
                'type': 'Tax-Free',
                'min_investment': 10000
            }
        ]
        
        return bonds
    
    def get_technical_indicators(self, symbol):
        """Get technical analysis indicators using TradingView"""
        if not TRADINGVIEW_AVAILABLE:
            logger.info(f"TradingView not available, using mock indicators for {symbol}")
            return self.mock_fetcher.get_technical_indicators(symbol)
            
        try:
            # Remove .NS suffix for TradingView
            tv_symbol = symbol.replace('.NS', '')
            
            handler = TA_Handler(
                symbol=tv_symbol,
                exchange="NSE",
                screener="india",
                interval=Interval.INTERVAL_1_DAY
            )
            
            analysis = handler.get_analysis()
            
            return {
                'summary': analysis.summary,
                'oscillators': analysis.oscillators,
                'moving_averages': analysis.moving_averages,
                'indicators': analysis.indicators
            }
            
        except Exception as e:
            logger.error(f"Error getting technical indicators: {str(e)}")
            # Return mock indicators if TradingView fails
            return self.mock_fetcher.get_technical_indicators(symbol)
    
    def compare_assets(self, asset1, asset2):
        """Compare two assets"""
        try:
            data1 = self.get_stock_data(asset1)
            data2 = self.get_stock_data(asset2)
            
            if not data1 or not data2:
                return None
                
            comparison = {
                'asset1': {
                    'symbol': asset1,
                    'name': data1['name'],
                    'price': data1['current_price'],
                    'change_percent': data1['change_percent'],
                    'pe_ratio': data1['pe_ratio'],
                    'market_cap': data1['market_cap'],
                    'dividend_yield': data1['dividend_yield'],
                    'week_52_high': data1['week_52_high'],
                    'week_52_low': data1['week_52_low'],
                    'fundamentals': data1['fundamentals']
                },
                'asset2': {
                    'symbol': asset2,
                    'name': data2['name'],
                    'price': data2['current_price'],
                    'change_percent': data2['change_percent'],
                    'pe_ratio': data2['pe_ratio'],
                    'market_cap': data2['market_cap'],
                    'dividend_yield': data2['dividend_yield'],
                    'week_52_high': data2['week_52_high'],
                    'week_52_low': data2['week_52_low'],
                    'fundamentals': data2['fundamentals']
                },
                'analysis': self._generate_comparison_analysis(data1, data2)
            }
            
            return comparison
            
        except Exception as e:
            logger.error(f"Error comparing assets: {str(e)}")
            return None
    
    def _generate_comparison_analysis(self, data1, data2):
        """Generate comparison analysis between two assets"""
        analysis = {
            'risk_comparison': 'Equal Risk',
            'return_comparison': 'Similar Returns',
            'valuation_comparison': 'Fairly Valued',
            'recommendation': 'Both are good investments'
        }
        
        # Compare PE ratios
        if data1['pe_ratio'] and data2['pe_ratio']:
            if data1['pe_ratio'] < data2['pe_ratio'] * 0.8:
                analysis['valuation_comparison'] = f"{data1['name']} is relatively undervalued"
            elif data2['pe_ratio'] < data1['pe_ratio'] * 0.8:
                analysis['valuation_comparison'] = f"{data2['name']} is relatively undervalued"
        
        # Compare returns (simplified)
        if abs(data1['change_percent']) > abs(data2['change_percent']) * 1.5:
            analysis['return_comparison'] = f"{data1['name']} has shown better recent performance"
        elif abs(data2['change_percent']) > abs(data1['change_percent']) * 1.5:
            analysis['return_comparison'] = f"{data2['name']} has shown better recent performance"
        
        return analysis
    
    def search_stocks(self, query):
        """Search for stocks by name or symbol"""
        try:
            # For demo, return predefined list
            # In production, this would search through NSE/BSE listings
            all_stocks = [
                {'symbol': 'RELIANCE.NS', 'name': 'Reliance Industries Ltd'},
                {'symbol': 'TCS.NS', 'name': 'Tata Consultancy Services'},
                {'symbol': 'INFY.NS', 'name': 'Infosys Limited'},
                {'symbol': 'HDFCBANK.NS', 'name': 'HDFC Bank Limited'},
                {'symbol': 'ITC.NS', 'name': 'ITC Limited'},
                {'symbol': 'SBIN.NS', 'name': 'State Bank of India'},
                {'symbol': 'BHARTIARTL.NS', 'name': 'Bharti Airtel Limited'},
                {'symbol': 'ICICIBANK.NS', 'name': 'ICICI Bank Limited'},
                {'symbol': 'WIPRO.NS', 'name': 'Wipro Limited'},
                {'symbol': 'ADANIENT.NS', 'name': 'Adani Enterprises Limited'},
                {'symbol': 'ADANIGREEN.NS', 'name': 'Adani Green Energy Limited'},
                {'symbol': 'JIOFINSERV.NS', 'name': 'Jio Financial Services'},
                {'symbol': 'HINDALCO.NS', 'name': 'Hindalco Industries'},
                {'symbol': 'LT.NS', 'name': 'Larsen & Toubro Limited'}
            ]
            
            query_lower = query.lower()
            results = [s for s in all_stocks if query_lower in s['symbol'].lower() or query_lower in s['name'].lower()]
            
            return results[:10]  # Return top 10 matches
            
        except Exception as e:
            logger.error(f"Error searching stocks: {str(e)}")
            return []
