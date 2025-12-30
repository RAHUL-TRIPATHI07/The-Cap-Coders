from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta
from sqlalchemy import func
from models.models import db, User, Portfolio, Transaction, Watchlist, MarketData
from utils.market_data import MarketDataFetcher

portfolio_bp = Blueprint('portfolio', __name__, url_prefix='/api/portfolio')
market_fetcher = MarketDataFetcher()

@portfolio_bp.route('/holdings', methods=['GET', 'OPTIONS'])
@jwt_required(optional=True)
def get_holdings():
    """Get user's portfolio holdings"""
    # Handle OPTIONS request for CORS
    if request.method == 'OPTIONS':
        return '', 200
    
    try:
        current_user_id = get_jwt_identity()
        if not current_user_id:
            return jsonify({'success': False, 'message': 'Authentication required'}), 401
        current_user_id = int(current_user_id)
        
        # Get all portfolio holdings
        holdings = Portfolio.query.filter_by(user_id=current_user_id).all()
        
        holdings_data = []
        total_invested = 0
        total_current_value = 0
        
        for holding in holdings:
            # Get current price
            if holding.asset_type == 'STOCK':
                stock_data = market_fetcher.get_stock_data(holding.asset_symbol)
                if stock_data:
                    holding.current_price = stock_data['current_price']
                    holding.current_value = holding.quantity * holding.current_price
                    holding.calculate_pnl()
            
            holding_dict = holding.to_dict()
            holdings_data.append(holding_dict)
            
            total_invested += holding.invested_amount
            total_current_value += holding.current_value
        
        # Calculate total P&L
        total_pnl = total_current_value - total_invested
        total_pnl_percent = (total_pnl / total_invested * 100) if total_invested > 0 else 0
        
        # Save updated holdings
        db.session.commit()
        
        return jsonify({
            'success': True,
            'holdings': holdings_data,
            'summary': {
                'total_invested': round(total_invested, 2),
                'total_current_value': round(total_current_value, 2),
                'total_pnl': round(total_pnl, 2),
                'total_pnl_percent': round(total_pnl_percent, 2),
                'total_holdings': len(holdings_data)
            }
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@portfolio_bp.route('/transactions', methods=['GET', 'OPTIONS'])
@jwt_required(optional=True)
def get_transactions():
    """Get user's transaction history"""
    # Handle OPTIONS request for CORS
    if request.method == 'OPTIONS':
        return '', 200
    
    try:
        current_user_id = get_jwt_identity()
        if not current_user_id:
            return jsonify({'success': False, 'message': 'Authentication required'}), 401
            
        current_user_id = int(current_user_id)
        
        # Get query parameters
        limit = request.args.get('limit', type=int)
        page = request.args.get('page', 1, type=int)
        per_page = limit if limit else request.args.get('per_page', 20, type=int)
        asset_type = request.args.get('asset_type', None)
        transaction_type = request.args.get('transaction_type', None)
        
        # Build query
        query = Transaction.query.filter_by(user_id=current_user_id)
        
        if asset_type:
            query = query.filter_by(asset_type=asset_type)
        if transaction_type:
            query = query.filter_by(transaction_type=transaction_type)
        
        # Order by timestamp descending (use timestamp instead of transaction_date)
        if hasattr(Transaction, 'timestamp'):
            query = query.order_by(Transaction.timestamp.desc())
        elif hasattr(Transaction, 'transaction_date'):
            query = query.order_by(Transaction.transaction_date.desc())
        
        # If limit is specified, just get that many records
        if limit:
            transactions = query.limit(limit).all()
            transactions_data = []
            for t in transactions:
                trans_dict = {
                    'id': t.id,
                    'asset_type': t.asset_type,
                    'asset_name': getattr(t, 'asset_name', ''),
                    'asset_symbol': getattr(t, 'asset_symbol', ''),
                    'transaction_type': t.transaction_type,
                    'quantity': t.quantity,
                    'price': t.price,
                    'total_amount': t.total_amount,
                    'timestamp': t.timestamp.isoformat() if hasattr(t, 'timestamp') and t.timestamp else None,
                    'status': getattr(t, 'status', 'completed')
                }
                transactions_data.append(trans_dict)
            
            return jsonify({
                'success': True,
                'transactions': transactions_data,
                'total': len(transactions_data)
            }), 200
        else:
            # Use pagination
            pagination = query.paginate(page=page, per_page=per_page, error_out=False)
            transactions = pagination.items
            
            transactions_data = []
            for t in transactions:
                trans_dict = {
                    'id': t.id,
                    'asset_type': t.asset_type,
                    'asset_name': getattr(t, 'asset_name', ''),
                    'asset_symbol': getattr(t, 'asset_symbol', ''),
                    'transaction_type': t.transaction_type,
                    'quantity': t.quantity,
                    'price': t.price,
                    'total_amount': t.total_amount,
                    'timestamp': t.timestamp.isoformat() if hasattr(t, 'timestamp') and t.timestamp else None,
                    'status': getattr(t, 'status', 'completed')
                }
                transactions_data.append(trans_dict)
            
            return jsonify({
                'success': True,
                'transactions': transactions_data,
                'page': page,
                'per_page': per_page,
                'total': pagination.total,
                'pages': pagination.pages
            }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@portfolio_bp.route('/watchlist', methods=['GET', 'OPTIONS'])
@jwt_required(optional=True)
def get_watchlist():
    """Get user's watchlist"""
    # Handle OPTIONS request for CORS
    if request.method == 'OPTIONS':
        return '', 200
    
    try:
        current_user_id = get_jwt_identity()
        if not current_user_id:
            return jsonify({'success': False, 'message': 'Authentication required'}), 401
        current_user_id = int(current_user_id)
        
        # Get watchlist items
        watchlist_items = Watchlist.query.filter_by(user_id=current_user_id).all()
        
        watchlist_data = []
        for item in watchlist_items:
            # Get current stock data
            stock_data = market_fetcher.get_stock_data(item.symbol)
            if stock_data:
                watchlist_data.append({
                    'id': item.id,
                    'symbol': item.symbol,
                    'name': stock_data['name'],
                    'current_price': stock_data['current_price'],
                    'change': stock_data['change'],
                    'change_percent': stock_data['change_percent'],
                    'target_price': item.target_price,
                    'notes': item.notes,
                    'added_date': item.added_date.isoformat() if item.added_date else None
                })
        
        return jsonify({
            'success': True,
            'watchlist': watchlist_data,
            'total': len(watchlist_data)
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@portfolio_bp.route('/watchlist/add', methods=['POST'])
@jwt_required()
def add_to_watchlist():
    """Add stock to watchlist"""
    try:
        current_user_id = int(get_jwt_identity())
        data = request.get_json()
        
        symbol = data.get('symbol', '').upper()
        target_price = data.get('target_price', None)
        notes = data.get('notes', '')
        
        if not symbol:
            return jsonify({'success': False, 'message': 'Symbol is required'}), 400
        
        # Check if already in watchlist
        existing = Watchlist.query.filter_by(
            user_id=current_user_id,
            symbol=symbol
        ).first()
        
        if existing:
            return jsonify({'success': False, 'message': 'Already in watchlist'}), 400
        
        # Add to watchlist
        watchlist_item = Watchlist(
            user_id=current_user_id,
            symbol=symbol,
            target_price=target_price,
            notes=notes,
            added_date=datetime.now()
        )
        
        db.session.add(watchlist_item)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'{symbol} added to watchlist',
            'watchlist_item': {
                'id': watchlist_item.id,
                'symbol': watchlist_item.symbol,
                'target_price': watchlist_item.target_price,
                'notes': watchlist_item.notes
            }
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@portfolio_bp.route('/watchlist/<int:item_id>', methods=['DELETE'])
@jwt_required()
def remove_from_watchlist(item_id):
    """Remove stock from watchlist"""
    try:
        current_user_id = int(get_jwt_identity())
        
        watchlist_item = Watchlist.query.filter_by(
            id=item_id,
            user_id=current_user_id
        ).first()
        
        if not watchlist_item:
            return jsonify({'success': False, 'message': 'Item not found'}), 404
        
        db.session.delete(watchlist_item)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Removed from watchlist'
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@portfolio_bp.route('/performance', methods=['GET'])
@jwt_required()
def get_portfolio_performance():
    """Get portfolio performance metrics"""
    try:
        current_user_id = int(get_jwt_identity())
        
        # Get time period
        period = request.args.get('period', '1M')  # 1D, 1W, 1M, 3M, 6M, 1Y, ALL
        
        # Calculate date range
        end_date = datetime.now()
        if period == '1D':
            start_date = end_date - timedelta(days=1)
        elif period == '1W':
            start_date = end_date - timedelta(weeks=1)
        elif period == '1M':
            start_date = end_date - timedelta(days=30)
        elif period == '3M':
            start_date = end_date - timedelta(days=90)
        elif period == '6M':
            start_date = end_date - timedelta(days=180)
        elif period == '1Y':
            start_date = end_date - timedelta(days=365)
        else:  # ALL
            start_date = datetime.min
        
        # Get transactions in period
        transactions = Transaction.query.filter(
            Transaction.user_id == current_user_id,
            Transaction.transaction_date >= start_date
        ).all()
        
        # Calculate metrics
        total_invested = sum(t.amount for t in transactions if t.transaction_type == 'BUY')
        total_sold = sum(t.amount for t in transactions if t.transaction_type == 'SELL')
        total_charges = sum(t.charges for t in transactions)
        
        # Get current portfolio value
        holdings = Portfolio.query.filter_by(user_id=current_user_id).all()
        current_value = sum(h.current_value for h in holdings)
        
        # Calculate returns
        net_invested = total_invested - total_sold
        absolute_return = current_value - net_invested
        return_percent = (absolute_return / net_invested * 100) if net_invested > 0 else 0
        
        # Asset allocation
        asset_allocation = {}
        sector_allocation = {}
        
        for holding in holdings:
            # By asset type
            if holding.asset_type not in asset_allocation:
                asset_allocation[holding.asset_type] = 0
            asset_allocation[holding.asset_type] += holding.current_value
            
            # By sector (for stocks)
            if holding.asset_type == 'STOCK' and holding.sector:
                if holding.sector not in sector_allocation:
                    sector_allocation[holding.sector] = 0
                sector_allocation[holding.sector] += holding.current_value
        
        # Convert to percentages
        if current_value > 0:
            asset_allocation = {k: round(v/current_value*100, 2) for k, v in asset_allocation.items()}
            sector_allocation = {k: round(v/current_value*100, 2) for k, v in sector_allocation.items()}
        
        return jsonify({
            'success': True,
            'performance': {
                'period': period,
                'total_invested': round(total_invested, 2),
                'total_sold': round(total_sold, 2),
                'net_invested': round(net_invested, 2),
                'current_value': round(current_value, 2),
                'absolute_return': round(absolute_return, 2),
                'return_percent': round(return_percent, 2),
                'total_charges': round(total_charges, 2),
                'asset_allocation': asset_allocation,
                'sector_allocation': sector_allocation,
                'transactions_count': len(transactions)
            }
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@portfolio_bp.route('/summary', methods=['GET'])
@jwt_required()
def get_portfolio_summary():
    """Get portfolio summary"""
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        # Get holdings
        holdings = Portfolio.query.filter_by(user_id=current_user_id).all()
        
        # Calculate totals
        total_stocks = sum(1 for h in holdings if h.asset_type == 'STOCK')
        total_mutual_funds = sum(1 for h in holdings if h.asset_type == 'MF')
        total_fds = sum(1 for h in holdings if h.asset_type == 'FD')
        total_bonds = sum(1 for h in holdings if h.asset_type == 'BOND')
        
        total_invested = sum(h.invested_amount for h in holdings)
        total_current_value = sum(h.current_value for h in holdings)
        total_pnl = total_current_value - total_invested
        
        # Get recent transactions
        recent_transactions = Transaction.query.filter_by(
            user_id=current_user_id
        ).order_by(Transaction.transaction_date.desc()).limit(5).all()
        
        # Get watchlist count
        watchlist_count = Watchlist.query.filter_by(user_id=current_user_id).count()
        
        return jsonify({
            'success': True,
            'summary': {
                'account_balance': round(user.account_balance, 2),
                'total_invested': round(total_invested, 2),
                'total_current_value': round(total_current_value, 2),
                'total_pnl': round(total_pnl, 2),
                'total_pnl_percent': round((total_pnl/total_invested*100) if total_invested > 0 else 0, 2),
                'holdings': {
                    'stocks': total_stocks,
                    'mutual_funds': total_mutual_funds,
                    'fixed_deposits': total_fds,
                    'bonds': total_bonds,
                    'total': len(holdings)
                },
                'watchlist_count': watchlist_count,
                'recent_transactions': [t.to_dict() for t in recent_transactions]
            }
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500
