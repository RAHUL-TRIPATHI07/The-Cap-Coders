from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, User, Portfolio, Transaction
from datetime import datetime, timedelta
import uuid

p2p_bp = Blueprint('p2p', __name__, url_prefix='/api/p2p')

# Mock data for P2P loans
LOAN_REQUESTS = []
ACTIVE_LOANS = []

@p2p_bp.route('/loan-requests', methods=['GET'])
@jwt_required()
def get_loan_requests():
    """Get all available loan requests"""
    try:
        # Filter out user's own requests
        current_user = get_jwt_identity()
        available_requests = [req for req in LOAN_REQUESTS 
                             if req['borrower_id'] != current_user and 
                             req['status'] == 'pending']
        
        return jsonify({
            'success': True,
            'loan_requests': available_requests
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@p2p_bp.route('/loan-requests/create', methods=['POST'])
@jwt_required()
def create_loan_request():
    """Create a new loan request"""
    try:
        data = request.get_json()
        user_id = get_jwt_identity()
        
        # Validate required fields
        required_fields = ['amount', 'interest_rate', 'duration', 'purpose']
        for field in required_fields:
            if field not in data:
                return jsonify({'success': False, 'error': f'Missing field: {field}'}), 400
        
        # Create loan request
        loan_request = {
            'id': str(uuid.uuid4()),
            'borrower_id': user_id,
            'amount': float(data['amount']),
            'interest_rate': float(data['interest_rate']),
            'duration': int(data['duration']),  # in months
            'purpose': data['purpose'],
            'description': data.get('description', ''),
            'status': 'pending',
            'created_at': datetime.now().isoformat(),
            'monthly_payment': calculate_monthly_payment(
                float(data['amount']), 
                float(data['interest_rate']), 
                int(data['duration'])
            )
        }
        
        LOAN_REQUESTS.append(loan_request)
        
        return jsonify({
            'success': True,
            'message': 'Loan request created successfully',
            'loan_request': loan_request
        }), 201
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@p2p_bp.route('/lend', methods=['POST'])
@jwt_required()
def lend_money():
    """Lend money to a borrower"""
    try:
        data = request.get_json()
        lender_id = get_jwt_identity()
        
        if 'loan_request_id' not in data:
            return jsonify({'success': False, 'error': 'Missing loan_request_id'}), 400
        
        # Find the loan request
        loan_request = None
        for req in LOAN_REQUESTS:
            if req['id'] == data['loan_request_id']:
                loan_request = req
                break
        
        if not loan_request:
            return jsonify({'success': False, 'error': 'Loan request not found'}), 404
        
        if loan_request['status'] != 'pending':
            return jsonify({'success': False, 'error': 'Loan request is no longer available'}), 400
        
        # Check lender's balance
        lender = User.query.get(lender_id)
        lender_portfolio = Portfolio.query.filter_by(user_id=lender_id).first()
        
        if not lender_portfolio or lender_portfolio.cash_balance < loan_request['amount']:
            return jsonify({'success': False, 'error': 'Insufficient balance'}), 400
        
        # Process the loan
        # Deduct from lender's balance
        lender_portfolio.cash_balance -= loan_request['amount']
        
        # Add to borrower's balance
        borrower_portfolio = Portfolio.query.filter_by(user_id=loan_request['borrower_id']).first()
        if borrower_portfolio:
            borrower_portfolio.cash_balance += loan_request['amount']
        
        # Update loan request status
        loan_request['status'] = 'funded'
        loan_request['lender_id'] = lender_id
        loan_request['funded_at'] = datetime.now().isoformat()
        
        # Create active loan
        active_loan = {
            'id': str(uuid.uuid4()),
            'loan_request_id': loan_request['id'],
            'lender_id': lender_id,
            'borrower_id': loan_request['borrower_id'],
            'principal_amount': loan_request['amount'],
            'interest_rate': loan_request['interest_rate'],
            'duration': loan_request['duration'],
            'monthly_payment': loan_request['monthly_payment'],
            'remaining_balance': loan_request['amount'],
            'payments_made': 0,
            'status': 'active',
            'start_date': datetime.now().isoformat(),
            'next_payment_date': (datetime.now() + timedelta(days=30)).isoformat()
        }
        
        ACTIVE_LOANS.append(active_loan)
        
        # Create transactions
        lender_transaction = Transaction(
            user_id=lender_id,
            type='p2p_lend',
            asset_type='p2p',
            asset_symbol=f'LOAN-{loan_request["id"][:8]}',
            quantity=1,
            price=loan_request['amount'],
            total_amount=loan_request['amount'],
            status='completed'
        )
        
        borrower_transaction = Transaction(
            user_id=loan_request['borrower_id'],
            type='p2p_borrow',
            asset_type='p2p',
            asset_symbol=f'LOAN-{loan_request["id"][:8]}',
            quantity=1,
            price=loan_request['amount'],
            total_amount=loan_request['amount'],
            status='completed'
        )
        
        db.session.add(lender_transaction)
        db.session.add(borrower_transaction)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Loan funded successfully',
            'active_loan': active_loan
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@p2p_bp.route('/my-loans', methods=['GET'])
@jwt_required()
def get_my_loans():
    """Get user's active loans (as lender or borrower)"""
    try:
        user_id = get_jwt_identity()
        
        # Get loans where user is lender
        loans_as_lender = [loan for loan in ACTIVE_LOANS 
                          if loan['lender_id'] == user_id]
        
        # Get loans where user is borrower
        loans_as_borrower = [loan for loan in ACTIVE_LOANS 
                            if loan['borrower_id'] == user_id]
        
        # Get pending loan requests
        pending_requests = [req for req in LOAN_REQUESTS 
                          if req['borrower_id'] == user_id and 
                          req['status'] == 'pending']
        
        return jsonify({
            'success': True,
            'loans_as_lender': loans_as_lender,
            'loans_as_borrower': loans_as_borrower,
            'pending_requests': pending_requests
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@p2p_bp.route('/repay', methods=['POST'])
@jwt_required()
def repay_loan():
    """Make a loan repayment"""
    try:
        data = request.get_json()
        user_id = get_jwt_identity()
        
        if 'loan_id' not in data:
            return jsonify({'success': False, 'error': 'Missing loan_id'}), 400
        
        # Find the active loan
        active_loan = None
        for loan in ACTIVE_LOANS:
            if loan['id'] == data['loan_id']:
                active_loan = loan
                break
        
        if not active_loan:
            return jsonify({'success': False, 'error': 'Loan not found'}), 404
        
        if active_loan['borrower_id'] != user_id:
            return jsonify({'success': False, 'error': 'Unauthorized'}), 403
        
        if active_loan['status'] != 'active':
            return jsonify({'success': False, 'error': 'Loan is not active'}), 400
        
        # Check borrower's balance
        borrower_portfolio = Portfolio.query.filter_by(user_id=user_id).first()
        payment_amount = active_loan['monthly_payment']
        
        if not borrower_portfolio or borrower_portfolio.cash_balance < payment_amount:
            return jsonify({'success': False, 'error': 'Insufficient balance for payment'}), 400
        
        # Process payment
        borrower_portfolio.cash_balance -= payment_amount
        
        # Add to lender's balance
        lender_portfolio = Portfolio.query.filter_by(user_id=active_loan['lender_id']).first()
        if lender_portfolio:
            lender_portfolio.cash_balance += payment_amount
        
        # Update loan details
        active_loan['payments_made'] += 1
        active_loan['remaining_balance'] -= (payment_amount - (active_loan['remaining_balance'] * active_loan['interest_rate'] / 12 / 100))
        active_loan['next_payment_date'] = (datetime.now() + timedelta(days=30)).isoformat()
        
        # Check if loan is fully paid
        if active_loan['payments_made'] >= active_loan['duration']:
            active_loan['status'] = 'completed'
            active_loan['completed_at'] = datetime.now().isoformat()
        
        # Create transaction
        repayment_transaction = Transaction(
            user_id=user_id,
            type='p2p_repayment',
            asset_type='p2p',
            asset_symbol=f'REPAY-{active_loan["id"][:8]}',
            quantity=1,
            price=payment_amount,
            total_amount=payment_amount,
            status='completed'
        )
        
        db.session.add(repayment_transaction)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Payment successful',
            'loan': active_loan
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@p2p_bp.route('/statistics', methods=['GET'])
@jwt_required()
def get_p2p_statistics():
    """Get P2P lending statistics for the user"""
    try:
        user_id = get_jwt_identity()
        
        # Calculate statistics
        total_lent = sum(loan['principal_amount'] for loan in ACTIVE_LOANS 
                        if loan['lender_id'] == user_id)
        total_borrowed = sum(loan['principal_amount'] for loan in ACTIVE_LOANS 
                           if loan['borrower_id'] == user_id)
        
        active_lendings = len([loan for loan in ACTIVE_LOANS 
                              if loan['lender_id'] == user_id and loan['status'] == 'active'])
        active_borrowings = len([loan for loan in ACTIVE_LOANS 
                               if loan['borrower_id'] == user_id and loan['status'] == 'active'])
        
        expected_returns = sum(loan['principal_amount'] * (1 + loan['interest_rate'] * loan['duration'] / 12 / 100) 
                              for loan in ACTIVE_LOANS 
                              if loan['lender_id'] == user_id and loan['status'] == 'active')
        
        return jsonify({
            'success': True,
            'statistics': {
                'total_lent': total_lent,
                'total_borrowed': total_borrowed,
                'active_lendings': active_lendings,
                'active_borrowings': active_borrowings,
                'expected_returns': expected_returns,
                'average_interest_earned': calculate_average_interest(user_id, 'lender'),
                'average_interest_paid': calculate_average_interest(user_id, 'borrower')
            }
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

def calculate_monthly_payment(principal, annual_rate, months):
    """Calculate monthly payment for a loan"""
    if annual_rate == 0:
        return principal / months
    
    monthly_rate = annual_rate / 12 / 100
    payment = principal * (monthly_rate * (1 + monthly_rate) ** months) / ((1 + monthly_rate) ** months - 1)
    return round(payment, 2)

def calculate_average_interest(user_id, role):
    """Calculate average interest rate for user's loans"""
    if role == 'lender':
        loans = [loan for loan in ACTIVE_LOANS if loan['lender_id'] == user_id]
    else:
        loans = [loan for loan in ACTIVE_LOANS if loan['borrower_id'] == user_id]
    
    if not loans:
        return 0
    
    return sum(loan['interest_rate'] for loan in loans) / len(loans)
