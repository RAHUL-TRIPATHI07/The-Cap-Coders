from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta
from sqlalchemy import func
import pandas as pd
import numpy as np
from models.models import db, User, Portfolio, Transaction
from utils.market_data import MarketDataFetcher
from utils.portfolio_analyzer import PortfolioAnalyzer

analysis_bp = Blueprint('analysis', __name__, url_prefix='/api/analysis')
market_fetcher = MarketDataFetcher()

@analysis_bp.route('/asset/<asset_type>/<symbol>', methods=['GET'])
@jwt_required()
def get_asset_analysis(asset_type, symbol):
    """Get comprehensive analysis for an asset"""
    try:
        analysis_data = {}
        
        if asset_type.upper() == 'STOCK':
            # Get stock data
            stock_data = market_fetcher.get_stock_data(symbol)
            if not stock_data:
                return jsonify({'success': False, 'message': 'Asset not found'}), 404
            
            # Get historical data
            historical_1y = market_fetcher.get_historical_data(symbol, period='1y')
            historical_5y = market_fetcher.get_historical_data(symbol, period='5y')
            
            # Get technical indicators
            technical = market_fetcher.get_technical_indicators(symbol)
            
            # Calculate additional metrics
            if historical_1y:
                df = pd.DataFrame(historical_1y)
                df['date'] = pd.to_datetime(df['date'])
                df.set_index('date', inplace=True)
                
                # Calculate returns
                df['daily_return'] = df['close'].pct_change()
                df['cumulative_return'] = (1 + df['daily_return']).cumprod() - 1
                
                # Calculate volatility
                volatility = df['daily_return'].std() * np.sqrt(252)  # Annualized
                
                # Calculate moving averages
                df['ma_20'] = df['close'].rolling(window=20).mean()
                df['ma_50'] = df['close'].rolling(window=50).mean()
                df['ma_200'] = df['close'].rolling(window=200).mean()
                
                # RSI calculation
                delta = df['close'].diff()
                gain = (delta.where(delta > 0, 0)).rolling(window=14).mean()
                loss = (-delta.where(delta < 0, 0)).rolling(window=14).mean()
                rs = gain / loss
                df['rsi'] = 100 - (100 / (1 + rs))
                
                analysis_data = {
                    'basic_info': stock_data,
                    'historical_1y': historical_1y[-252:] if len(historical_1y) > 252 else historical_1y,
                    'historical_5y': historical_5y[-1260:] if historical_5y and len(historical_5y) > 1260 else historical_5y,
                    'technical_indicators': technical,
                    'metrics': {
                        'volatility': round(volatility * 100, 2),
                        'year_return': round(df['cumulative_return'].iloc[-1] * 100, 2) if not df.empty else 0,
                        'current_rsi': round(df['rsi'].iloc[-1], 2) if 'rsi' in df and not df['rsi'].empty else 50,
                        'ma_20': round(df['ma_20'].iloc[-1], 2) if 'ma_20' in df and not df['ma_20'].empty else 0,
                        'ma_50': round(df['ma_50'].iloc[-1], 2) if 'ma_50' in df and not df['ma_50'].empty else 0,
                        'ma_200': round(df['ma_200'].iloc[-1], 2) if 'ma_200' in df and not df['ma_200'].empty else 0
                    },
                    'fundamentals': stock_data.get('fundamentals', {})
                }
            else:
                analysis_data = {
                    'basic_info': stock_data,
                    'technical_indicators': technical,
                    'fundamentals': stock_data.get('fundamentals', {})
                }
        
        elif asset_type.upper() == 'MF':
            # Get mutual fund data
            mf_data = market_fetcher.get_mutual_fund_data(symbol)
            if not mf_data:
                return jsonify({'success': False, 'message': 'Mutual fund not found'}), 404
            
            analysis_data = {
                'basic_info': mf_data,
                'returns': mf_data.get('returns', {}),
                'risk_metrics': {
                    'risk_rating': mf_data.get('risk_rating', 'Moderate'),
                    'expense_ratio': mf_data.get('expense_ratio', 0),
                    'exit_load': mf_data.get('exit_load', ''),
                    'min_investment': mf_data.get('min_investment', 500),
                    'min_sip': mf_data.get('min_sip', 500)
                }
            }
        
        return jsonify({
            'success': True,
            'analysis': analysis_data
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@analysis_bp.route('/compare', methods=['POST'])
@jwt_required()
def compare_assets():
    """Compare two assets"""
    try:
        data = request.get_json()
        
        asset1_type = data.get('asset1_type', 'STOCK')
        asset1_symbol = data.get('asset1_symbol')
        asset2_type = data.get('asset2_type', 'STOCK')
        asset2_symbol = data.get('asset2_symbol')
        
        if not asset1_symbol or not asset2_symbol:
            return jsonify({'success': False, 'message': 'Both assets are required'}), 400
        
        comparison_data = {}
        
        # Get data for both assets
        if asset1_type == 'STOCK' and asset2_type == 'STOCK':
            # Stock to stock comparison
            comparison = market_fetcher.compare_assets(asset1_symbol, asset2_symbol)
            
            if not comparison:
                return jsonify({'success': False, 'message': 'Unable to compare assets'}), 400
            
            comparison_data = comparison
            
        elif asset1_type == 'STOCK' and asset2_type == 'MF':
            # Stock to mutual fund comparison
            stock_data = market_fetcher.get_stock_data(asset1_symbol)
            mf_data = market_fetcher.get_mutual_fund_data(asset2_symbol)
            
            if not stock_data or not mf_data:
                return jsonify({'success': False, 'message': 'Unable to fetch asset data'}), 400
            
            comparison_data = {
                'asset1': {
                    'type': 'STOCK',
                    'symbol': asset1_symbol,
                    'name': stock_data['name'],
                    'current_price': stock_data['current_price'],
                    'change_percent': stock_data['change_percent'],
                    'pe_ratio': stock_data.get('pe_ratio', 0),
                    'dividend_yield': stock_data.get('dividend_yield', 0),
                    'volatility': 'High',
                    'liquidity': 'High',
                    'min_investment': stock_data['current_price']
                },
                'asset2': {
                    'type': 'MUTUAL_FUND',
                    'symbol': asset2_symbol,
                    'name': mf_data['scheme_name'],
                    'nav': mf_data['nav'],
                    'returns_1y': mf_data['returns'].get('1y', 0),
                    'expense_ratio': mf_data['expense_ratio'],
                    'risk_rating': mf_data['risk_rating'],
                    'volatility': 'Moderate',
                    'liquidity': 'Moderate',
                    'min_investment': mf_data['min_investment']
                },
                'comparison_metrics': {
                    'risk': 'Stock has higher risk than Mutual Fund',
                    'returns': 'Stock may provide higher returns but with higher volatility',
                    'liquidity': 'Stock has better liquidity for quick exit',
                    'diversification': 'Mutual Fund provides better diversification',
                    'expertise_required': 'Stock requires more market knowledge',
                    'tax_efficiency': 'Both have similar tax treatment for long-term gains'
                }
            }
        
        elif asset1_type == 'STOCK' and asset2_type == 'FD':
            # Stock to FD comparison
            stock_data = market_fetcher.get_stock_data(asset1_symbol)
            fd_rates = market_fetcher.get_fd_rates()
            
            if not stock_data:
                return jsonify({'success': False, 'message': 'Unable to fetch stock data'}), 400
            
            # Get average FD rate
            avg_fd_rate = sum([fd['rate_general'] for fd in fd_rates]) / len(fd_rates) if fd_rates else 6.5
            
            comparison_data = {
                'asset1': {
                    'type': 'STOCK',
                    'symbol': asset1_symbol,
                    'name': stock_data['name'],
                    'current_price': stock_data['current_price'],
                    'change_percent': stock_data['change_percent'],
                    'expected_return': '12-15% (Variable)',
                    'risk': 'High',
                    'liquidity': 'High',
                    'capital_protection': 'No'
                },
                'asset2': {
                    'type': 'FIXED_DEPOSIT',
                    'name': 'Fixed Deposit',
                    'average_rate': avg_fd_rate,
                    'expected_return': f'{avg_fd_rate}% (Fixed)',
                    'risk': 'Very Low',
                    'liquidity': 'Low (penalty on premature withdrawal)',
                    'capital_protection': 'Yes'
                },
                'comparison_metrics': {
                    'risk_return': 'Stock offers higher returns but with significantly higher risk',
                    'predictability': 'FD returns are guaranteed, stock returns are variable',
                    'inflation_hedge': 'Stocks generally better hedge against inflation',
                    'tax_treatment': 'FD interest taxed as income, stocks have capital gains tax',
                    'suitable_for': 'FD for conservative investors, Stocks for growth-oriented investors'
                }
            }
        
        else:
            # Default comparison for other combinations
            comparison_data = {
                'message': 'Comparison between these asset types is not yet implemented'
            }
        
        return jsonify({
            'success': True,
            'comparison': comparison_data
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@analysis_bp.route('/portfolio/summary', methods=['GET'])
@jwt_required()
def get_portfolio_summary():
    """Get portfolio summary with P&L"""
    try:
        current_user_id = get_jwt_identity()
        
        # Get user's portfolio
        portfolio_items = Portfolio.query.filter_by(user_id=current_user_id).all()
        
        if not portfolio_items:
            return jsonify({
                'success': True,
                'portfolio': {
                    'total_invested': 0,
                    'current_value': 0,
                    'total_pnl': 0,
                    'total_pnl_percentage': 0,
                    'holdings': []
                }
            }), 200
        
        total_invested = 0
        total_current_value = 0
        holdings = []
        
        for item in portfolio_items:
            # Update current prices
            if item.asset_type == 'STOCK':
                stock_data = market_fetcher.get_stock_data(item.asset_symbol)
                if stock_data:
                    item.current_price = stock_data['current_price']
                    item.calculate_pnl()
            elif item.asset_type == 'MF':
                mf_data = market_fetcher.get_mutual_fund_data(item.asset_symbol)
                if mf_data:
                    item.nav = mf_data['nav']
                    item.current_price = mf_data['nav']
                    item.current_value = item.quantity * item.nav
                    item.calculate_pnl()
            
            total_invested += item.invested_amount
            total_current_value += item.current_value if item.current_value else item.invested_amount
            
            holdings.append({
                'asset_type': item.asset_type,
                'asset_symbol': item.asset_symbol,
                'asset_name': item.asset_name,
                'quantity': item.quantity,
                'average_price': item.average_price,
                'current_price': item.current_price,
                'invested_amount': item.invested_amount,
                'current_value': item.current_value,
                'unrealized_pnl': item.unrealized_pnl,
                'unrealized_pnl_percentage': item.unrealized_pnl_percentage,
                'sector': item.sector,
                'market_cap_category': item.market_cap_category
            })
        
        # Save updated prices
        db.session.commit()
        
        total_pnl = total_current_value - total_invested
        total_pnl_percentage = (total_pnl / total_invested * 100) if total_invested > 0 else 0
        
        # Get last 365 days transactions for yearly performance
        one_year_ago = datetime.now() - timedelta(days=365)
        yearly_transactions = Transaction.query.filter(
            Transaction.user_id == current_user_id,
            Transaction.transaction_date >= one_year_ago
        ).all()
        
        yearly_invested = sum([t.net_amount for t in yearly_transactions if t.transaction_type == 'BUY'])
        yearly_realized = sum([t.net_amount for t in yearly_transactions if t.transaction_type == 'SELL'])
        
        return jsonify({
            'success': True,
            'portfolio': {
                'total_invested': round(total_invested, 2),
                'current_value': round(total_current_value, 2),
                'total_pnl': round(total_pnl, 2),
                'total_pnl_percentage': round(total_pnl_percentage, 2),
                'yearly_invested': round(yearly_invested, 2),
                'yearly_realized': round(yearly_realized, 2),
                'holdings': holdings,
                'holdings_count': len(holdings)
            }
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@analysis_bp.route('/portfolio/sector-allocation', methods=['GET'])
@jwt_required()
def get_sector_allocation():
    """Get portfolio allocation by sectors"""
    try:
        current_user_id = get_jwt_identity()
        
        # Get user's portfolio
        portfolio_items = Portfolio.query.filter_by(user_id=current_user_id).all()
        
        if not portfolio_items:
            return jsonify({
                'success': True,
                'sector_allocation': []
            }), 200
        
        # Calculate sector allocation
        sector_data = {}
        total_value = 0
        
        for item in portfolio_items:
            sector = item.sector if item.sector else 'Others'
            value = item.current_value if item.current_value else item.invested_amount
            
            if sector not in sector_data:
                sector_data[sector] = 0
            
            sector_data[sector] += value
            total_value += value
        
        # Convert to percentage
        sector_allocation = []
        for sector, value in sector_data.items():
            sector_allocation.append({
                'sector': sector,
                'value': round(value, 2),
                'percentage': round((value / total_value * 100), 2) if total_value > 0 else 0
            })
        
        # Sort by value
        sector_allocation.sort(key=lambda x: x['value'], reverse=True)
        
        return jsonify({
            'success': True,
            'sector_allocation': sector_allocation,
            'total_value': round(total_value, 2)
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@analysis_bp.route('/portfolio/cap-allocation', methods=['GET'])
@jwt_required()
def get_cap_allocation():
    """Get portfolio allocation by market cap"""
    try:
        current_user_id = get_jwt_identity()
        
        # Get user's portfolio
        portfolio_items = Portfolio.query.filter_by(
            user_id=current_user_id,
            asset_type='STOCK'
        ).all()
        
        if not portfolio_items:
            return jsonify({
                'success': True,
                'cap_allocation': []
            }), 200
        
        # Calculate market cap allocation
        cap_data = {
            'LARGE': 0,
            'MID': 0,
            'SMALL': 0,
            'DEBT': 0  # For FD and Bonds
        }
        
        # Get FD and Bond investments
        fd_items = Portfolio.query.filter_by(
            user_id=current_user_id,
            asset_type='FD'
        ).all()
        
        for item in fd_items:
            cap_data['DEBT'] += item.invested_amount
        
        total_value = cap_data['DEBT']
        
        for item in portfolio_items:
            cap_category = item.market_cap_category if item.market_cap_category else 'MID'
            value = item.current_value if item.current_value else item.invested_amount
            
            cap_data[cap_category] += value
            total_value += value
        
        # Add mutual funds
        mf_items = Portfolio.query.filter_by(
            user_id=current_user_id,
            asset_type='MF'
        ).all()
        
        for item in mf_items:
            # Assume balanced allocation for mutual funds
            value = item.current_value if item.current_value else item.invested_amount
            cap_data['LARGE'] += value * 0.5
            cap_data['MID'] += value * 0.3
            cap_data['SMALL'] += value * 0.2
            total_value += value
        
        # Convert to list format
        cap_allocation = []
        for cap, value in cap_data.items():
            if value > 0:
                cap_allocation.append({
                    'category': cap,
                    'value': round(value, 2),
                    'percentage': round((value / total_value * 100), 2) if total_value > 0 else 0
                })
        
        return jsonify({
            'success': True,
            'cap_allocation': cap_allocation,
            'total_value': round(total_value, 2)
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@analysis_bp.route('/portfolio/performance', methods=['GET'])
@jwt_required()
def get_portfolio_performance():
    """Get portfolio performance metrics"""
    try:
        current_user_id = get_jwt_identity()
        
        # Get user's portfolio
        portfolio_items = Portfolio.query.filter_by(user_id=current_user_id).all()
        
        if not portfolio_items:
            return jsonify({
                'success': True,
                'performance': {
                    'rating': 'N/A',
                    'score': 0,
                    'metrics': {}
                }
            }), 200
        
        # Calculate performance metrics
        total_invested = sum([item.invested_amount for item in portfolio_items])
        total_current = sum([item.current_value if item.current_value else item.invested_amount for item in portfolio_items])
        
        # Get top performers
        performers = []
        for item in portfolio_items:
            if item.unrealized_pnl_percentage:
                performers.append({
                    'asset': item.asset_name,
                    'symbol': item.asset_symbol,
                    'pnl_percentage': item.unrealized_pnl_percentage,
                    'pnl_amount': item.unrealized_pnl
                })
        
        # Sort by performance
        top_performers = sorted(performers, key=lambda x: x['pnl_percentage'], reverse=True)[:5]
        worst_performers = sorted(performers, key=lambda x: x['pnl_percentage'])[:5]
        
        # Calculate portfolio score (0-100)
        returns = ((total_current - total_invested) / total_invested * 100) if total_invested > 0 else 0
        
        # Diversification score
        asset_types = set([item.asset_type for item in portfolio_items])
        sectors = set([item.sector for item in portfolio_items if item.sector])
        diversification_score = min((len(asset_types) * 10 + len(sectors) * 5), 40)
        
        # Returns score (max 40 points)
        returns_score = min(max(returns * 2, -20), 40)
        
        # Risk score (20 points for balanced allocation)
        equity_allocation = sum([item.invested_amount for item in portfolio_items if item.asset_type == 'STOCK'])
        equity_percentage = (equity_allocation / total_invested * 100) if total_invested > 0 else 0
        
        if 40 <= equity_percentage <= 60:
            risk_score = 20
        elif 30 <= equity_percentage <= 70:
            risk_score = 15
        else:
            risk_score = 10
        
        total_score = diversification_score + returns_score + risk_score
        
        # Determine rating
        if total_score >= 80:
            rating = 'Excellent'
        elif total_score >= 60:
            rating = 'Good'
        elif total_score >= 40:
            rating = 'Average'
        else:
            rating = 'Needs Improvement'
        
        return jsonify({
            'success': True,
            'performance': {
                'rating': rating,
                'score': round(total_score, 0),
                'metrics': {
                    'total_returns': round(returns, 2),
                    'diversification_score': round(diversification_score, 0),
                    'returns_score': round(returns_score, 0),
                    'risk_score': round(risk_score, 0),
                    'asset_types_count': len(asset_types),
                    'sectors_count': len(sectors),
                    'equity_allocation': round(equity_percentage, 2)
                },
                'top_performers': top_performers,
                'worst_performers': worst_performers,
                'recommendations': _get_portfolio_recommendations(returns, equity_percentage, len(asset_types), len(sectors))
            }
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

def _get_portfolio_recommendations(returns, equity_percentage, asset_types_count, sectors_count):
    """Generate portfolio recommendations"""
    recommendations = []
    
    if returns < 10:
        recommendations.append("Consider reviewing underperforming assets and rebalancing your portfolio")
    
    if equity_percentage > 80:
        recommendations.append("Your portfolio is heavily weighted towards equities. Consider adding debt instruments for stability")
    elif equity_percentage < 30:
        recommendations.append("Your portfolio is very conservative. Consider adding some equity exposure for growth")
    
    if asset_types_count < 3:
        recommendations.append("Diversify across more asset classes (Stocks, Mutual Funds, FDs, Bonds)")
    
    if sectors_count < 5:
        recommendations.append("Consider diversifying across more sectors to reduce concentration risk")
    
    if not recommendations:
        recommendations.append("Your portfolio is well-balanced. Continue monitoring and rebalancing periodically")
    
    return recommendations
# In backend/routes/analysis_routes.py, add these new functions at the end of the file:

@analysis_bp.route('/portfolio/holdings', methods=['GET'])
@jwt_required()
def get_portfolio_holdings():
    """Get user's portfolio holdings"""
    try:
        current_user_id = get_jwt_identity()
        portfolio_items = Portfolio.query.filter_by(user_id=current_user_id).all()
        
        holdings = [item.to_dict() for item in portfolio_items]
        
        return jsonify({'success': True, 'holdings': holdings}), 200
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@analysis_bp.route('/portfolio/transactions', methods=['GET'])
@jwt_required()
def get_portfolio_transactions():
    """Get user's transaction history"""
    try:
        current_user_id = get_jwt_identity()
        limit = request.args.get('limit', 10, type=int)
        
        transactions = Transaction.query.filter_by(user_id=current_user_id)\
            .order_by(Transaction.transaction_date.desc())\
            .limit(limit)\
            .all()
            
        transaction_list = [t.to_dict() for t in transactions]
        
        return jsonify({'success': True, 'transactions': transaction_list}), 200
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500