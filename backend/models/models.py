from datetime import datetime
from flask_sqlalchemy import SQLAlchemy
from flask_login import UserMixin
from werkzeug.security import generate_password_hash, check_password_hash
import json

db = SQLAlchemy()

class User(UserMixin, db.Model):
    """User model for authentication and profile"""
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    
    # KYC Information
    aadhar_number = db.Column(db.String(12), unique=True, nullable=True)  # Made optional for testing
    pan_number = db.Column(db.String(10), unique=True, nullable=True)  # Made optional for testing
    full_name = db.Column(db.String(100), nullable=False)
    phone_number = db.Column(db.String(15))
    date_of_birth = db.Column(db.Date)
    
    # Account Information
    account_balance = db.Column(db.Float, default=1000000.0)  # 10 Lakhs paper money
    account_created = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime)
    is_active = db.Column(db.Boolean, default=True)
    is_verified = db.Column(db.Boolean, default=False)
    
    # Relationships
    portfolio = db.relationship('Portfolio', backref='user', lazy=True, cascade='all, delete-orphan')
    transactions = db.relationship('Transaction', backref='user', lazy=True, cascade='all, delete-orphan')
    watchlist = db.relationship('Watchlist', backref='user', lazy=True, cascade='all, delete-orphan')
    # Fixed P2P loans relationship with explicit foreign keys
    p2p_loans_as_lender = db.relationship('P2PLoan', foreign_keys='P2PLoan.lender_id', backref='lender', lazy=True)
    p2p_loans_as_borrower = db.relationship('P2PLoan', foreign_keys='P2PLoan.borrower_id', backref='borrower', lazy=True)
    
    def set_password(self, password):
        """Set password hash"""
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        """Check password against hash"""
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        """Convert user object to dictionary"""
        return {
            'id': self.id,
            'email': self.email,
            'username': self.username,
            'full_name': self.full_name,
            'account_balance': self.account_balance,
            'is_verified': self.is_verified
        }

class Portfolio(db.Model):
    """Portfolio model for tracking user holdings"""
    __tablename__ = 'portfolios'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    asset_type = db.Column(db.String(50), nullable=False)  # STOCK, MF, FD, BOND
    asset_symbol = db.Column(db.String(50), nullable=False)
    asset_name = db.Column(db.String(200))
    
    # Position Information
    quantity = db.Column(db.Float, default=0)
    average_price = db.Column(db.Float, default=0)
    current_price = db.Column(db.Float, default=0)
    invested_amount = db.Column(db.Float, default=0)
    current_value = db.Column(db.Float, default=0)
    
    # P&L Information
    unrealized_pnl = db.Column(db.Float, default=0)
    unrealized_pnl_percentage = db.Column(db.Float, default=0)
    realized_pnl = db.Column(db.Float, default=0)
    
    # Additional Information
    sector = db.Column(db.String(100))
    market_cap_category = db.Column(db.String(50))  # LARGE, MID, SMALL
    purchase_date = db.Column(db.DateTime, default=datetime.utcnow)
    last_updated = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # For Mutual Funds
    sip_amount = db.Column(db.Float)
    sip_date = db.Column(db.Integer)  # Day of month for SIP
    nav = db.Column(db.Float)
    
    # For FD/Bonds
    maturity_date = db.Column(db.DateTime)
    interest_rate = db.Column(db.Float)
    
    # Cash balance tracking
    cash_balance = db.Column(db.Float, default=0)
    
    def calculate_pnl(self):
        """Calculate profit and loss"""
        if self.quantity > 0:
            self.current_value = self.quantity * self.current_price
            self.unrealized_pnl = self.current_value - self.invested_amount
            self.unrealized_pnl_percentage = (self.unrealized_pnl / self.invested_amount) * 100 if self.invested_amount > 0 else 0
    
    def to_dict(self):
        """Convert portfolio object to dictionary"""
        return {
            'id': self.id,
            'asset_type': self.asset_type,
            'asset_symbol': self.asset_symbol,
            'asset_name': self.asset_name,
            'quantity': self.quantity,
            'average_price': self.average_price,
            'current_price': self.current_price,
            'invested_amount': self.invested_amount,
            'current_value': self.current_value,
            'unrealized_pnl': self.unrealized_pnl,
            'unrealized_pnl_percentage': self.unrealized_pnl_percentage,
            'sector': self.sector,
            'market_cap_category': self.market_cap_category
        }

class Transaction(db.Model):
    """Transaction model for tracking all trades"""
    __tablename__ = 'transactions'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    
    # Transaction Details
    transaction_type = db.Column(db.String(20), nullable=False)  # BUY, SELL
    asset_type = db.Column(db.String(50), nullable=False)  # STOCK, MF, FD, BOND
    asset_symbol = db.Column(db.String(50), nullable=False)
    asset_name = db.Column(db.String(200))
    
    # Trade Information
    quantity = db.Column(db.Float, nullable=False)
    price = db.Column(db.Float, nullable=False)
    amount = db.Column(db.Float, nullable=False)
    charges = db.Column(db.Float, default=0)
    net_amount = db.Column(db.Float, nullable=False)
    
    # Status and Timing
    status = db.Column(db.String(20), default='PENDING')  # PENDING, COMPLETED, FAILED, CANCELLED
    trade_type = db.Column(db.String(20), default='DELIVERY')  # INTRADAY, DELIVERY
    transaction_date = db.Column(db.DateTime, default=datetime.utcnow)
    settlement_date = db.Column(db.DateTime)
    
    # Additional Information
    notes = db.Column(db.Text)
    order_id = db.Column(db.String(100), unique=True)
    
    def to_dict(self):
        """Convert transaction object to dictionary"""
        return {
            'id': self.id,
            'transaction_type': self.transaction_type,
            'asset_type': self.asset_type,
            'asset_symbol': self.asset_symbol,
            'asset_name': self.asset_name,
            'quantity': self.quantity,
            'price': self.price,
            'amount': self.amount,
            'charges': self.charges,
            'net_amount': self.net_amount,
            'status': self.status,
            'trade_type': self.trade_type,
            'transaction_date': self.transaction_date.isoformat() if self.transaction_date else None
        }

class Watchlist(db.Model):
    """Watchlist model for tracking user's favorite assets"""
    __tablename__ = 'watchlist'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    asset_symbol = db.Column(db.String(50), nullable=False)
    asset_name = db.Column(db.String(200))
    asset_type = db.Column(db.String(50))
    added_date = db.Column(db.DateTime, default=datetime.utcnow)
    target_price = db.Column(db.Float)
    notes = db.Column(db.Text)
    
    __table_args__ = (db.UniqueConstraint('user_id', 'asset_symbol', name='_user_asset_uc'),)

class P2PLoan(db.Model):
    """P2P Lending model"""
    __tablename__ = 'p2p_loans'
    
    id = db.Column(db.Integer, primary_key=True)
    lender_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    borrower_id = db.Column(db.Integer, db.ForeignKey('users.id'))
    
    # Loan Details
    principal_amount = db.Column(db.Float, nullable=False)
    interest_rate = db.Column(db.Float, nullable=False)  # Annual percentage
    tenure_months = db.Column(db.Integer, nullable=False)
    monthly_emi = db.Column(db.Float)
    total_payable = db.Column(db.Float)
    
    # Borrower Information
    borrower_salary = db.Column(db.Float)
    loan_purpose = db.Column(db.String(200))
    
    # Status
    status = db.Column(db.String(20), default='PENDING')  # PENDING, ACTIVE, COMPLETED, DEFAULTED
    created_date = db.Column(db.DateTime, default=datetime.utcnow)
    disbursement_date = db.Column(db.DateTime)
    maturity_date = db.Column(db.DateTime)
    
    # Repayment Tracking
    amount_repaid = db.Column(db.Float, default=0)
    remaining_amount = db.Column(db.Float)
    next_emi_date = db.Column(db.DateTime)
    
    def calculate_emi(self):
        """Calculate EMI for the loan"""
        r = self.interest_rate / (12 * 100)  # Monthly interest rate
        n = self.tenure_months
        if r > 0:
            self.monthly_emi = self.principal_amount * r * ((1 + r) ** n) / (((1 + r) ** n) - 1)
        else:
            self.monthly_emi = self.principal_amount / n
        self.total_payable = self.monthly_emi * n
        self.remaining_amount = self.total_payable

class MarketData(db.Model):
    """Market data cache model"""
    __tablename__ = 'market_data'
    
    id = db.Column(db.Integer, primary_key=True)
    symbol = db.Column(db.String(50), nullable=False, index=True)
    asset_type = db.Column(db.String(50))
    
    # Price Information
    current_price = db.Column(db.Float)
    open_price = db.Column(db.Float)
    high_price = db.Column(db.Float)
    low_price = db.Column(db.Float)
    close_price = db.Column(db.Float)
    prev_close = db.Column(db.Float)
    
    # Volume and Change
    volume = db.Column(db.BigInteger)
    change = db.Column(db.Float)
    change_percent = db.Column(db.Float)
    
    # Additional Data (stored as JSON)
    additional_data = db.Column(db.Text)  # JSON string for flexibility
    
    # Timestamp
    last_updated = db.Column(db.DateTime, default=datetime.utcnow)
    
    __table_args__ = (db.UniqueConstraint('symbol', 'asset_type', name='_symbol_type_uc'),)
    
    def to_dict(self):
        """Convert market data to dictionary"""
        return {
            'symbol': self.symbol,
            'current_price': self.current_price,
            'open_price': self.open_price,
            'high_price': self.high_price,
            'low_price': self.low_price,
            'close_price': self.close_price,
            'volume': self.volume,
            'change': self.change,
            'change_percent': self.change_percent,
            'last_updated': self.last_updated.isoformat() if self.last_updated else None
        }
