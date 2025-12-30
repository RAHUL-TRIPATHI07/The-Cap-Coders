from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta
import uuid
from models.models import db, User, Portfolio, Transaction, MarketData
from utils.market_data import MarketDataFetcher
from utils.validators import validate_amount, validate_stock_symbol
from config.config import Config

trading_bp = Blueprint('trading', __name__, url_prefix='/api/trading')
market_fetcher = MarketDataFetcher()

# Curated universe (approx NIFTY50 + large caps) without .NS suffix
SYMBOL_UNIVERSE = [
    'RELIANCE','TCS','INFY','HDFCBANK','WIPRO','ITC','SBIN','BHARTIARTL','ICICIBANK','KOTAKBANK',
    'LT','AXISBANK','BAJFINANCE','MARUTI','TITAN','SUNPHARMA','TATAMOTORS','TATASTEEL','POWERGRID','NTPC',
    'HCLTECH','ULTRACEMCO','HINDUNILVR','COALINDIA','ASIANPAINT','NESTLEIND','DIVISLAB','CIPLA','GRASIM','TECHM',
    'UPL','ONGC','BPCL','HINDALCO','JSWSTEEL','HEROMOTOCO','EICHERMOT','BRITANNIA','ADANIENT','ADANIPORTS',
    'DRREDDY','APOLLOHOSP','BAJAJFINSV','SBILIFE','HDFCLIFE','TATACONSUM','INDUSINDBK','ICICIPRULI','DLF','LTIM',
    'LTTS','PIDILITIND','SIEMENS','BANKBARODA','PNB','IOC','M&M','COFORGE','DABUR','GODREJCP'
]

@trading_bp.route('/stocks', methods=['GET'])
@jwt_required()
def get_stocks_list():
    """Get list of available stocks (default curated or search)"""
    try:
        # Get query parameters
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        search = request.args.get('search', '').strip()
        
        # Default recommended stocks - Top NSE stocks
        default_stocks = [
            'RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'WIPRO',
            'ITC', 'SBIN', 'BHARTIARTL', 'ICICIBANK', 'KOTAKBANK'
        ]
        
        stocks_data = []
        
        if search:
            # Search for specific stocks
            search_results = market_fetcher.search_stocks(search)
            for stock in search_results:
                stock_info = market_fetcher.get_stock_data(stock['symbol'])
                if stock_info:
                    stocks_data.append(stock_info)
        else:
            # Get default stocks
            for symbol in default_stocks:
                stock_info = market_fetcher.get_stock_data(symbol)
                if stock_info:
                    stocks_data.append(stock_info)
        
        return jsonify({
            'success': True,
            'stocks': stocks_data,
            'page': page,
            'per_page': per_page,
            'total': len(stocks_data)
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@trading_bp.route('/stocks/all', methods=['GET'])
@jwt_required()
def get_all_stocks_paginated():
    """Get a paginated list of many stocks with real-time quotes."""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 50, type=int)
        search = request.args.get('search', '').strip()

        # Use curated symbol universe
        if search:
            q = search.lower()
            symbol_list = [s for s in SYMBOL_UNIVERSE if q in s.lower()]
        else:
            symbol_list = SYMBOL_UNIVERSE

        # Pagination on symbol list
        total = len(symbol_list)
        start = (page - 1) * per_page
        end = start + per_page
        page_symbols = symbol_list[start:end]

        stocks_data = []
        for sym in page_symbols:
            data = market_fetcher.get_stock_data(sym)
            if data:
                # Normalize symbol without .NS for frontend
                data['symbol'] = data['symbol'].replace('.NS','')
                stocks_data.append(data)

        return jsonify({
            'success': True,
            'stocks': stocks_data,
            'page': page,
            'per_page': per_page,
            'total': total,
            'pages': (total + per_page - 1) // per_page
        }), 200

    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@trading_bp.route('/symbols', methods=['GET'])
@jwt_required()
def list_symbols():
    """Return a lightweight list of symbols and names for typeahead."""
    try:
        search = request.args.get('search', '').strip()
        limit = request.args.get('limit', 200, type=int)
        symbols = []
        if search:
            results = market_fetcher.search_stocks(search)
            symbols = [{ 'symbol': r['symbol'].replace('.NS',''), 'name': r.get('name') } for r in results]
        else:
            # Return first N from curated universe
            symbols = [{ 'symbol': s, 'name': s } for s in SYMBOL_UNIVERSE[:limit]]
        return jsonify({ 'success': True, 'symbols': symbols, 'total': len(symbols) }), 200
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@trading_bp.route('/stocks/<symbol>', methods=['GET'])
@jwt_required()
def get_stock_detail(symbol):
    """Get detailed information about a specific stock"""
    try:
        # Get stock data
        stock_data = market_fetcher.get_stock_data(symbol)
        
        if not stock_data:
            return jsonify({'success': False, 'message': 'Stock not found'}), 404
        
        # Get historical data
        historical_data = market_fetcher.get_historical_data(symbol, period='1y')
        
        # Get technical indicators
        technical_indicators = market_fetcher.get_technical_indicators(symbol)
        
        return jsonify({
            'success': True,
            'stock': stock_data,
            'historical': historical_data,
            'technical': technical_indicators
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@trading_bp.route('/buy', methods=['POST'])
@jwt_required()
def buy_stock():
    """Buy stocks"""
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        data = request.get_json()
        
        symbol = data.get('symbol', '').upper()
        quantity = data.get('quantity', 0)
        trade_type = data.get('trade_type', 'DELIVERY')  # INTRADAY or DELIVERY
        
        # Validate inputs
        if not validate_stock_symbol(symbol):
            return jsonify({'success': False, 'message': 'Invalid stock symbol'}), 400
        
        try:
            quantity = int(quantity)
            if quantity <= 0:
                raise ValueError
        except:
            return jsonify({'success': False, 'message': 'Invalid quantity'}), 400
        
        # Get current stock price
        stock_data = market_fetcher.get_stock_data(symbol)
        if not stock_data:
            return jsonify({'success': False, 'message': 'Unable to fetch stock price'}), 400
        
        current_price = stock_data['current_price']
        
        # Calculate transaction amount
        amount = current_price * quantity
        charges = amount * (Config.EQUITY_BROKERAGE / 100)
        total_amount = amount + charges
        
        # Check if user has sufficient balance
        if user.account_balance < total_amount:
            return jsonify({'success': False, 'message': 'Insufficient balance'}), 400
        
        # Create transaction
        transaction = Transaction(
            user_id=current_user_id,
            transaction_type='BUY',
            asset_type='STOCK',
            asset_symbol=symbol,
            asset_name=stock_data.get('name', symbol),
            quantity=quantity,
            price=current_price,
            amount=amount,
            charges=charges,
            net_amount=total_amount,
            status='COMPLETED',
            trade_type=trade_type,
            order_id=str(uuid.uuid4())
        )
        
        # Update user balance
        user.account_balance -= total_amount
        
        # Update or create portfolio entry
        portfolio = Portfolio.query.filter_by(
            user_id=current_user_id,
            asset_symbol=symbol,
            asset_type='STOCK'
        ).first()
        
        if portfolio:
            # Update existing position
            total_quantity = portfolio.quantity + quantity
            total_invested = portfolio.invested_amount + amount
            portfolio.quantity = total_quantity
            portfolio.average_price = total_invested / total_quantity
            portfolio.invested_amount = total_invested
            portfolio.current_price = current_price
            portfolio.calculate_pnl()
        else:
            # Create new position
            portfolio = Portfolio(
                user_id=current_user_id,
                asset_type='STOCK',
                asset_symbol=symbol,
                asset_name=stock_data.get('name', symbol),
                quantity=quantity,
                average_price=current_price,
                current_price=current_price,
                invested_amount=amount,
                current_value=amount,
                sector=stock_data.get('sector', 'Unknown'),
                market_cap_category=_get_market_cap_category(stock_data.get('market_cap', 0))
            )
            db.session.add(portfolio)
        
        # Save to database
        db.session.add(transaction)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'Successfully bought {quantity} shares of {symbol}',
            'transaction': transaction.to_dict(),
            'new_balance': user.account_balance
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@trading_bp.route('/sell', methods=['POST'])
@jwt_required()
def sell_stock():
    """Sell stocks"""
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        data = request.get_json()
        
        symbol = data.get('symbol', '').upper()
        quantity = data.get('quantity', 0)
        
        # Validate inputs
        if not validate_stock_symbol(symbol):
            return jsonify({'success': False, 'message': 'Invalid stock symbol'}), 400
        
        try:
            quantity = int(quantity)
            if quantity <= 0:
                raise ValueError
        except:
            return jsonify({'success': False, 'message': 'Invalid quantity'}), 400
        
        # Check if user has the stock in portfolio
        portfolio = Portfolio.query.filter_by(
            user_id=current_user_id,
            asset_symbol=symbol,
            asset_type='STOCK'
        ).first()
        
        if not portfolio or portfolio.quantity < quantity:
            return jsonify({'success': False, 'message': 'Insufficient shares in portfolio'}), 400
        
        # Get current stock price
        stock_data = market_fetcher.get_stock_data(symbol)
        if not stock_data:
            return jsonify({'success': False, 'message': 'Unable to fetch stock price'}), 400
        
        current_price = stock_data['current_price']
        
        # Calculate transaction amount
        amount = current_price * quantity
        charges = amount * (Config.EQUITY_BROKERAGE / 100)
        net_amount = amount - charges
        
        # Calculate profit/loss
        cost_basis = portfolio.average_price * quantity
        profit_loss = net_amount - cost_basis
        
        # Create transaction
        transaction = Transaction(
            user_id=current_user_id,
            transaction_type='SELL',
            asset_type='STOCK',
            asset_symbol=symbol,
            asset_name=stock_data.get('name', symbol),
            quantity=quantity,
            price=current_price,
            amount=amount,
            charges=charges,
            net_amount=net_amount,
            status='COMPLETED',
            order_id=str(uuid.uuid4())
        )
        
        # Update user balance
        user.account_balance += net_amount
        
        # Update portfolio
        portfolio.quantity -= quantity
        if portfolio.quantity == 0:
            # Remove from portfolio if all shares sold
            db.session.delete(portfolio)
        else:
            # Update portfolio metrics
            portfolio.invested_amount = portfolio.average_price * portfolio.quantity
            portfolio.current_price = current_price
            portfolio.calculate_pnl()
        
        # Save to database
        db.session.add(transaction)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'Successfully sold {quantity} shares of {symbol}',
            'transaction': transaction.to_dict(),
            'profit_loss': round(profit_loss, 2),
            'new_balance': user.account_balance
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@trading_bp.route('/mutual-funds/list', methods=['GET'])
@jwt_required()
def get_mutual_funds_list():
    """Get list of available mutual funds"""
    try:
        # Sample mutual funds data
        mutual_funds = []
        
        # Generate sample mutual fund data
        fund_codes = ['MF001', 'MF002', 'MF003', 'MF004', 'MF005']
        fund_names = [
            'HDFC Equity Fund', 'ICICI Prudential Bluechip Fund',
            'SBI Small Cap Fund', 'Axis Midcap Fund', 'Kotak Emerging Equity'
        ]
        
        for i, code in enumerate(fund_codes):
            mf_data = market_fetcher.get_mutual_fund_data(code)
            if mf_data:
                mf_data['scheme_name'] = fund_names[i]
                mutual_funds.append(mf_data)
        
        return jsonify({
            'success': True,
            'mutual_funds': mutual_funds
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@trading_bp.route('/mutual-funds/buy', methods=['POST'])
@jwt_required()
def buy_mutual_fund():
    """Buy mutual fund (Lumpsum or SIP)"""
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        data = request.get_json()
        
        scheme_code = data.get('scheme_code')
        investment_type = data.get('investment_type', 'LUMPSUM')  # LUMPSUM or SIP
        amount = data.get('amount', 0)
        sip_date = data.get('sip_date', 1)  # Day of month for SIP
        
        # Validate amount
        try:
            amount = float(amount)
            if amount < 500:  # Minimum investment
                return jsonify({'success': False, 'message': 'Minimum investment is ₹500'}), 400
        except:
            return jsonify({'success': False, 'message': 'Invalid amount'}), 400
        
        # Get mutual fund data
        mf_data = market_fetcher.get_mutual_fund_data(scheme_code)
        if not mf_data:
            return jsonify({'success': False, 'message': 'Mutual fund not found'}), 400
        
        nav = mf_data['nav']
        units = amount / nav
        
        # Check balance
        if user.account_balance < amount:
            return jsonify({'success': False, 'message': 'Insufficient balance'}), 400
        
        # Create transaction
        transaction = Transaction(
            user_id=current_user_id,
            transaction_type='BUY',
            asset_type='MF',
            asset_symbol=scheme_code,
            asset_name=mf_data['scheme_name'],
            quantity=units,
            price=nav,
            amount=amount,
            charges=amount * (Config.MUTUAL_FUND_CHARGE / 100),
            net_amount=amount,
            status='COMPLETED',
            order_id=str(uuid.uuid4())
        )
        
        # Update user balance
        user.account_balance -= amount
        
        # Update or create portfolio entry
        portfolio = Portfolio.query.filter_by(
            user_id=current_user_id,
            asset_symbol=scheme_code,
            asset_type='MF'
        ).first()
        
        if portfolio:
            # Update existing position
            portfolio.quantity += units
            portfolio.invested_amount += amount
            portfolio.average_price = portfolio.invested_amount / portfolio.quantity
            portfolio.nav = nav
            portfolio.current_value = portfolio.quantity * nav
            portfolio.calculate_pnl()
        else:
            # Create new position
            portfolio = Portfolio(
                user_id=current_user_id,
                asset_type='MF',
                asset_symbol=scheme_code,
                asset_name=mf_data['scheme_name'],
                quantity=units,
                average_price=nav,
                current_price=nav,
                invested_amount=amount,
                current_value=amount,
                nav=nav,
                sip_amount=amount if investment_type == 'SIP' else None,
                sip_date=sip_date if investment_type == 'SIP' else None
            )
            db.session.add(portfolio)
        
        # Save to database
        db.session.add(transaction)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'Successfully invested ₹{amount} in {mf_data["scheme_name"]}',
            'transaction': transaction.to_dict(),
            'units_allotted': round(units, 4),
            'new_balance': user.account_balance
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@trading_bp.route('/fd/rates', methods=['GET'])
@jwt_required()
def get_fd_rates():
    """Get FD rates from various banks"""
    try:
        fd_rates = market_fetcher.get_fd_rates()
        
        return jsonify({
            'success': True,
            'fd_rates': fd_rates
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@trading_bp.route('/fd/create', methods=['POST'])
@jwt_required()
def create_fd():
    """Create a Fixed Deposit"""
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        data = request.get_json()
        
        bank = data.get('bank')
        amount = data.get('amount', 0)
        tenure_months = data.get('tenure_months', 12)
        interest_rate = data.get('interest_rate', 0)
        
        # Validate amount
        try:
            amount = float(amount)
            if amount < 1000:
                return jsonify({'success': False, 'message': 'Minimum FD amount is ₹1000'}), 400
        except:
            return jsonify({'success': False, 'message': 'Invalid amount'}), 400
        
        # Check balance
        if user.account_balance < amount:
            return jsonify({'success': False, 'message': 'Insufficient balance'}), 400
        
        # Calculate maturity amount
        maturity_amount = amount * (1 + (interest_rate / 100) * (tenure_months / 12))
        maturity_date = datetime.now() + timedelta(days=tenure_months * 30)
        
        # Create transaction
        transaction = Transaction(
            user_id=current_user_id,
            transaction_type='BUY',
            asset_type='FD',
            asset_symbol=f'FD_{bank}_{tenure_months}M',
            asset_name=f'{bank} FD - {tenure_months} months',
            quantity=1,
            price=amount,
            amount=amount,
            charges=0,
            net_amount=amount,
            status='COMPLETED',
            order_id=str(uuid.uuid4())
        )
        
        # Update user balance
        user.account_balance -= amount
        
        # Create portfolio entry
        portfolio = Portfolio(
            user_id=current_user_id,
            asset_type='FD',
            asset_symbol=f'FD_{bank}_{tenure_months}M_{uuid.uuid4().hex[:8]}',
            asset_name=f'{bank} FD - {tenure_months} months',
            quantity=1,
            average_price=amount,
            current_price=amount,
            invested_amount=amount,
            current_value=maturity_amount,
            interest_rate=interest_rate,
            maturity_date=maturity_date
        )
        
        # Save to database
        db.session.add(transaction)
        db.session.add(portfolio)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'Successfully created FD of ₹{amount} with {bank}',
            'transaction': transaction.to_dict(),
            'maturity_amount': round(maturity_amount, 2),
            'maturity_date': maturity_date.isoformat(),
            'new_balance': user.account_balance
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@trading_bp.route('/bonds/list', methods=['GET'])
@jwt_required()
def get_bonds_list():
    """Get list of available bonds"""
    try:
        bonds = market_fetcher.get_bond_data()
        
        return jsonify({
            'success': True,
            'bonds': bonds
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@trading_bp.route('/p2p/create-loan', methods=['POST'])
@jwt_required()
def create_p2p_loan():
    """Create a P2P lending offer"""
    try:
        from ..models.models import P2PLoan
        
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        data = request.get_json()
        
        principal_amount = data.get('principal_amount', 0)
        interest_rate = data.get('interest_rate', 0)
        tenure_months = data.get('tenure_months', 12)
        borrower_salary = data.get('borrower_salary', 0)
        loan_purpose = data.get('loan_purpose', '')
        
        # Validate amount
        try:
            principal_amount = float(principal_amount)
            if principal_amount < 10000:
                return jsonify({'success': False, 'message': 'Minimum loan amount is ₹10,000'}), 400
        except:
            return jsonify({'success': False, 'message': 'Invalid amount'}), 400
        
        # Check balance
        if user.account_balance < principal_amount:
            return jsonify({'success': False, 'message': 'Insufficient balance'}), 400
        
        # Create P2P loan
        loan = P2PLoan(
            lender_id=current_user_id,
            principal_amount=principal_amount,
            interest_rate=interest_rate,
            tenure_months=tenure_months,
            borrower_salary=borrower_salary,
            loan_purpose=loan_purpose,
            status='PENDING'
        )
        
        # Calculate EMI
        loan.calculate_emi()
        
        # Update user balance (money is locked until loan is disbursed)
        user.account_balance -= principal_amount
        
        # Save to database
        db.session.add(loan)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'P2P loan offer created successfully',
            'loan': {
                'id': loan.id,
                'principal_amount': loan.principal_amount,
                'interest_rate': loan.interest_rate,
                'tenure_months': loan.tenure_months,
                'monthly_emi': round(loan.monthly_emi, 2),
                'total_payable': round(loan.total_payable, 2),
                'status': loan.status
            },
            'new_balance': user.account_balance
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

def _get_market_cap_category(market_cap):
    """Determine market cap category"""
    if market_cap >= 200000000000:  # 2 Lakh Crore
        return 'LARGE'
    elif market_cap >= 50000000000:  # 50K Crore
        return 'MID'
    else:
        return 'SMALL'