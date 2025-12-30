from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta
from models.models import db, User, Portfolio, Transaction
import uuid

# Create blueprint for investment routes
investment_bp = Blueprint('investments', __name__)

# ============= MUTUAL FUNDS ROUTES =============

@investment_bp.route('/api/mutual-funds', methods=['GET'])
@jwt_required()
def get_mutual_funds():
    """Get list of available mutual funds"""
    try:
        # Mock mutual funds data
        funds = [
            {
                'id': 'MF001',
                'name': 'Axis Bluechip Fund',
                'category': 'Large Cap',
                'aum': '35,421 Cr',
                'nav': 45.23,
                'returns': {'1Y': 18.5, '3Y': 14.2, '5Y': 15.8},
                'risk': 'Moderate',
                'minSIP': 500,
                'minLumpsum': 5000,
                'exitLoad': '1% if redeemed within 1 year',
                'expenseRatio': 1.45
            },
            {
                'id': 'MF002',
                'name': 'HDFC Mid-Cap Opportunities',
                'category': 'Mid Cap',
                'aum': '28,312 Cr',
                'nav': 89.45,
                'returns': {'1Y': 22.3, '3Y': 16.8, '5Y': 18.2},
                'risk': 'High',
                'minSIP': 500,
                'minLumpsum': 5000,
                'exitLoad': '1% if redeemed within 1 year',
                'expenseRatio': 1.75
            }
        ]
        
        return jsonify({'funds': funds}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@investment_bp.route('/api/mutual-funds/sip', methods=['POST'])
@jwt_required()
def start_sip():
    """Start a new SIP investment"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        
        # Create SIP transaction
        sip_id = str(uuid.uuid4())
        
        # Add to portfolio
        portfolio = Portfolio.query.filter_by(user_id=user_id).first()
        if not portfolio:
            portfolio = Portfolio(user_id=user_id)
            db.session.add(portfolio)
        
        # Create transaction record
        transaction = Transaction(
            user_id=user_id,
            asset_type='mutual_fund',
            asset_name=data.get('fund_name'),
            transaction_type='SIP',
            quantity=1,  # SIP count
            price=data.get('monthly_amount'),
            total_amount=data.get('monthly_amount'),
            status='Active'
        )
        db.session.add(transaction)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'sip_id': sip_id,
            'message': 'SIP started successfully'
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@investment_bp.route('/api/mutual-funds/invest', methods=['POST'])
@jwt_required()
def invest_lumpsum():
    """Make a lumpsum investment in mutual fund"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        
        # Create transaction
        transaction = Transaction(
            user_id=user_id,
            asset_type='mutual_fund',
            asset_name=data.get('fund_name'),
            transaction_type='buy',
            quantity=data.get('units'),
            price=data.get('nav'),
            total_amount=data.get('amount'),
            status='Completed'
        )
        db.session.add(transaction)
        
        # Update portfolio
        portfolio = Portfolio.query.filter_by(user_id=user_id).first()
        if not portfolio:
            portfolio = Portfolio(user_id=user_id, total_value=0)
            db.session.add(portfolio)
        
        portfolio.total_value += data.get('amount', 0)
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'transaction_id': transaction.id,
            'message': 'Investment successful'
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@investment_bp.route('/api/mutual-funds/investments', methods=['GET'])
@jwt_required()
def get_mf_investments():
    """Get user's mutual fund investments"""
    try:
        user_id = get_jwt_identity()
        
        transactions = Transaction.query.filter_by(
            user_id=user_id,
            asset_type='mutual_fund'
        ).all()
        
        investments = []
        for trans in transactions:
            investments.append({
                'id': trans.id,
                'fund_name': trans.asset_name,
                'type': trans.transaction_type,
                'amount': trans.total_amount,
                'units': trans.quantity,
                'date': trans.timestamp.isoformat() if trans.timestamp else None,
                'status': trans.status
            })
        
        return jsonify({'investments': investments}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ============= BONDS ROUTES =============

@investment_bp.route('/api/bonds', methods=['GET'])
@jwt_required()
def get_bonds():
    """Get list of available bonds"""
    try:
        bonds = [
            {
                'id': 'BOND001',
                'name': 'Government of India 10Y Bond',
                'issuer': 'Government of India',
                'type': 'Government',
                'couponRate': 7.26,
                'maturityDate': '2034-01-15',
                'faceValue': 1000,
                'currentPrice': 985.50,
                'yieldToMaturity': 7.45,
                'rating': 'AAA',
                'minInvestment': 10000,
                'frequency': 'Semi-Annual',
                'nextCouponDate': '2025-07-15',
                'isin': 'IN0020240024',
                'taxStatus': 'Taxable'
            },
            {
                'id': 'BOND002',
                'name': 'HDFC Corporate Bond',
                'issuer': 'HDFC Limited',
                'type': 'Corporate',
                'couponRate': 8.75,
                'maturityDate': '2029-06-30',
                'faceValue': 1000,
                'currentPrice': 1015.25,
                'yieldToMaturity': 8.42,
                'rating': 'AA+',
                'minInvestment': 25000,
                'frequency': 'Annual',
                'nextCouponDate': '2025-06-30',
                'isin': 'INE001A08262',
                'taxStatus': 'Taxable'
            }
        ]
        
        return jsonify({'bonds': bonds}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@investment_bp.route('/api/bonds/buy', methods=['POST'])
@jwt_required()
def buy_bond():
    """Buy bonds"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        
        # Create transaction
        transaction = Transaction(
            user_id=user_id,
            asset_type='bond',
            asset_name=data.get('bond_name'),
            transaction_type='buy',
            quantity=data.get('quantity'),
            price=data.get('price'),
            total_amount=data.get('total_amount'),
            status='Completed'
        )
        db.session.add(transaction)
        
        # Update portfolio
        portfolio = Portfolio.query.filter_by(user_id=user_id).first()
        if not portfolio:
            portfolio = Portfolio(user_id=user_id, total_value=0)
            db.session.add(portfolio)
        
        portfolio.total_value += data.get('total_amount', 0)
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'transaction_id': transaction.id,
            'message': 'Bond purchased successfully'
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@investment_bp.route('/api/bonds/portfolio', methods=['GET'])
@jwt_required()
def get_bond_portfolio():
    """Get user's bond portfolio"""
    try:
        user_id = get_jwt_identity()
        
        transactions = Transaction.query.filter_by(
            user_id=user_id,
            asset_type='bond',
            transaction_type='buy'
        ).all()
        
        bonds = []
        for trans in transactions:
            bonds.append({
                'id': trans.id,
                'bond_name': trans.asset_name,
                'quantity': trans.quantity,
                'price': trans.price,
                'currentPrice': trans.price * 1.02,  # Mock current price
                'couponRate': 7.5,  # Mock coupon rate
                'maturityDate': '2030-12-31',  # Mock maturity
                'nextCouponDate': '2025-06-30',  # Mock next coupon
                'faceValue': 1000,
                'frequency': 'Semi-Annual'
            })
        
        return jsonify({'bonds': bonds}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ============= FIXED DEPOSITS ROUTES =============

@investment_bp.route('/api/fixed-deposits', methods=['GET'])
@jwt_required()
def get_fixed_deposits():
    """Get list of available FD options"""
    try:
        fds = [
            {
                'id': 'FD001',
                'bankName': 'State Bank of India',
                'type': 'Regular FD',
                'minAmount': 1000,
                'maxAmount': 10000000,
                'tenures': [
                    {'months': 12, 'rate': 6.10},
                    {'months': 24, 'rate': 6.30},
                    {'months': 36, 'rate': 6.25},
                    {'months': 60, 'rate': 6.20}
                ],
                'seniorCitizenBonus': 0.50,
                'compoundingFrequency': 'Quarterly',
                'prematureWithdrawalPenalty': 1.00,
                'autoRenewalAvailable': True,
                'loanAgainstFD': 90,
                'rating': 'AAA'
            },
            {
                'id': 'FD002',
                'bankName': 'HDFC Bank',
                'type': 'Regular FD',
                'minAmount': 5000,
                'maxAmount': 10000000,
                'tenures': [
                    {'months': 12, 'rate': 6.60},
                    {'months': 24, 'rate': 6.80},
                    {'months': 36, 'rate': 6.75},
                    {'months': 60, 'rate': 6.70}
                ],
                'seniorCitizenBonus': 0.50,
                'compoundingFrequency': 'Quarterly',
                'prematureWithdrawalPenalty': 1.00,
                'autoRenewalAvailable': True,
                'loanAgainstFD': 90,
                'rating': 'AAA'
            }
        ]
        
        return jsonify({'fds': fds}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@investment_bp.route('/api/fixed-deposits/open', methods=['POST'])
@jwt_required()
def open_fd():
    """Open a new fixed deposit"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        
        # Calculate maturity date
        tenure_months = data.get('tenure_months', 12)
        maturity_date = datetime.now() + timedelta(days=tenure_months * 30)
        
        # Create FD record
        fd_id = f"FD{datetime.now().strftime('%Y%m%d%H%M%S')}"
        
        # Create transaction
        transaction = Transaction(
            user_id=user_id,
            asset_type='fixed_deposit',
            asset_name=f"{data.get('bank_name')} FD",
            transaction_type='deposit',
            quantity=1,
            price=data.get('amount'),
            total_amount=data.get('amount'),
            status='Active'
        )
        db.session.add(transaction)
        
        # Update portfolio
        portfolio = Portfolio.query.filter_by(user_id=user_id).first()
        if not portfolio:
            portfolio = Portfolio(user_id=user_id, total_value=0)
            db.session.add(portfolio)
        
        portfolio.total_value += data.get('amount', 0)
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'fd_id': fd_id,
            'maturity_date': maturity_date.isoformat(),
            'message': 'Fixed Deposit opened successfully'
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@investment_bp.route('/api/fixed-deposits/portfolio', methods=['GET'])
@jwt_required()
def get_fd_portfolio():
    """Get user's FD portfolio"""
    try:
        user_id = get_jwt_identity()
        
        transactions = Transaction.query.filter_by(
            user_id=user_id,
            asset_type='fixed_deposit',
            transaction_type='deposit'
        ).all()
        
        fds = []
        for trans in transactions:
            # Calculate maturity details
            start_date = trans.timestamp or datetime.now()
            maturity_date = start_date + timedelta(days=365)  # Default 1 year
            
            fds.append({
                'id': trans.id,
                'bank_name': trans.asset_name.replace(' FD', ''),
                'amount': trans.total_amount,
                'interest_rate': 6.5,  # Mock interest rate
                'tenure_months': 12,  # Mock tenure
                'start_date': start_date.isoformat(),
                'maturity_date': maturity_date.isoformat(),
                'maturity_amount': trans.total_amount * 1.065,  # Mock calculation
                'status': trans.status,
                'auto_renewal': False
            })
        
        return jsonify({'fds': fds}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@investment_bp.route('/api/fixed-deposits/<int:fd_id>/auto-renewal', methods=['PUT'])
@jwt_required()
def toggle_auto_renewal(fd_id):
    """Enable or disable auto-renewal for an FD"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        
        transaction = Transaction.query.filter_by(
            id=fd_id,
            user_id=user_id,
            asset_type='fixed_deposit'
        ).first()
        
        if not transaction:
            return jsonify({'error': 'FD not found'}), 404
        
        # Update auto-renewal status (would be stored in a separate field in production)
        # For now, just return success
        
        return jsonify({
            'success': True,
            'auto_renewal': data.get('auto_renewal', False),
            'message': 'Auto-renewal status updated'
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ============= P2P LENDING ROUTES =============

@investment_bp.route('/api/p2p/loans', methods=['GET'])
@jwt_required()
def get_p2p_loans():
    """Get available P2P lending opportunities"""
    try:
        loans = [
            {
                'id': 'P2P001',
                'borrower_name': 'Small Business Owner',
                'purpose': 'Business Expansion',
                'amount': 50000,
                'interest_rate': 12,
                'tenure': 12,
                'risk_rating': 'B',
                'funded_percentage': 65,
                'monthly_emi': 4442
            },
            {
                'id': 'P2P002',
                'borrower_name': 'Salaried Professional',
                'purpose': 'Debt Consolidation',
                'amount': 100000,
                'interest_rate': 10,
                'tenure': 24,
                'risk_rating': 'A',
                'funded_percentage': 80,
                'monthly_emi': 4614
            }
        ]
        
        return jsonify({'loans': loans}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@investment_bp.route('/api/p2p/lend', methods=['POST'])
@jwt_required()
def lend_money():
    """Lend money in P2P platform"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        
        # Create lending transaction
        transaction = Transaction(
            user_id=user_id,
            asset_type='p2p_lending',
            asset_name=f"P2P Loan - {data.get('loan_id')}",
            transaction_type='lend',
            quantity=1,
            price=data.get('amount'),
            total_amount=data.get('amount'),
            status='Active'
        )
        db.session.add(transaction)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'transaction_id': transaction.id,
            'message': 'Lending successful'
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@investment_bp.route('/api/p2p/portfolio', methods=['GET'])
@jwt_required()
def get_p2p_portfolio():
    """Get user's P2P lending portfolio"""
    try:
        user_id = get_jwt_identity()
        
        transactions = Transaction.query.filter_by(
            user_id=user_id,
            asset_type='p2p_lending'
        ).all()
        
        loans = []
        for trans in transactions:
            loans.append({
                'id': trans.id,
                'loan_name': trans.asset_name,
                'amount_lent': trans.total_amount,
                'interest_rate': 11,  # Mock interest rate
                'tenure': 12,  # Mock tenure
                'monthly_income': trans.total_amount * 0.11 / 12,  # Mock calculation
                'status': trans.status
            })
        
        return jsonify({'loans': loans}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ============= PORTFOLIO SUMMARY =============

@investment_bp.route('/api/investments/summary', methods=['GET'])
@jwt_required()
def get_investment_summary():
    """Get overall investment summary across all asset classes"""
    try:
        user_id = get_jwt_identity()
        
        # Get all transactions
        transactions = Transaction.query.filter_by(user_id=user_id).all()
        
        summary = {
            'mutual_funds': {'invested': 0, 'current_value': 0, 'returns': 0},
            'bonds': {'invested': 0, 'current_value': 0, 'income': 0},
            'fixed_deposits': {'invested': 0, 'maturity_value': 0, 'interest': 0},
            'p2p_lending': {'lent': 0, 'expected_returns': 0, 'monthly_income': 0},
            'total': {'invested': 0, 'current_value': 0, 'returns': 0}
        }
        
        for trans in transactions:
            if trans.asset_type == 'mutual_fund':
                summary['mutual_funds']['invested'] += trans.total_amount
                summary['mutual_funds']['current_value'] += trans.total_amount * 1.12  # Mock 12% return
            elif trans.asset_type == 'bond':
                summary['bonds']['invested'] += trans.total_amount
                summary['bonds']['current_value'] += trans.total_amount * 1.02
                summary['bonds']['income'] += trans.total_amount * 0.075  # Mock 7.5% coupon
            elif trans.asset_type == 'fixed_deposit':
                summary['fixed_deposits']['invested'] += trans.total_amount
                summary['fixed_deposits']['maturity_value'] += trans.total_amount * 1.065
                summary['fixed_deposits']['interest'] += trans.total_amount * 0.065
            elif trans.asset_type == 'p2p_lending':
                summary['p2p_lending']['lent'] += trans.total_amount
                summary['p2p_lending']['expected_returns'] += trans.total_amount * 0.11
                summary['p2p_lending']['monthly_income'] += trans.total_amount * 0.11 / 12
        
        # Calculate totals
        summary['total']['invested'] = (
            summary['mutual_funds']['invested'] +
            summary['bonds']['invested'] +
            summary['fixed_deposits']['invested'] +
            summary['p2p_lending']['lent']
        )
        
        summary['total']['current_value'] = (
            summary['mutual_funds']['current_value'] +
            summary['bonds']['current_value'] +
            summary['fixed_deposits']['maturity_value'] +
            summary['p2p_lending']['lent']
        )
        
        summary['total']['returns'] = summary['total']['current_value'] - summary['total']['invested']
        
        # Calculate returns for each asset class
        summary['mutual_funds']['returns'] = summary['mutual_funds']['current_value'] - summary['mutual_funds']['invested']
        
        return jsonify(summary), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
