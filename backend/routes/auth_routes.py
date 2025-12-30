from flask import Blueprint, request, jsonify, session
from flask_jwt_extended import create_access_token, create_refresh_token, jwt_required, get_jwt_identity
from litellm import email
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta
import re
from models.models import db, User, Portfolio
from utils.validators import validate_email, validate_aadhar, validate_pan, validate_phone

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

# In backend/routes/auth_routes.py, replace the whole function with this:

@auth_bp.route('/register', methods=['POST'])
def register():
    """Register a new user"""
    try:
        data = request.get_json()

        # --- START: Corrected Data Extraction ---
        email = data.get('email', '').lower().strip()
        username = data.get('username', '').strip()
        password = data.get('password', '')
        # This is the corrected, direct way to get the confirmation password
        confirm_password = data.get('confirm_password', '')
        full_name = data.get('full_name', '').strip()

        # This is the robust way to handle optional fields
        aadhar_data = data.get('aadhar_number')
        aadhar_number = str(aadhar_data).replace(' ', '') if aadhar_data else None

        pan_data = data.get('pan_number')
        pan_number = str(pan_data).upper().strip() if pan_data else None

        phone_data = data.get('phone_number')
        phone_number = str(phone_data).strip() if phone_data else None

        date_of_birth = data.get('date_of_birth')
        # --- END: Corrected Data Extraction ---

        # Validation
        errors = []

        if not email or not validate_email(email):
            errors.append('Invalid email address')
        if not username or len(username) < 3:
            errors.append('Username must be at least 3 characters long')
        if not password or len(password) < 8:
            errors.append('Password must be at least 8 characters long')
        if password != confirm_password:
            errors.append('Passwords do not match') # This check will now work correctly
        if not full_name or len(full_name) < 3:
            errors.append('Full name is required')

        # Optional field validation (only runs if data is provided)
        if aadhar_number and not validate_aadhar(aadhar_number):
            errors.append('Invalid Aadhar number (must be 12 digits)')
        if pan_number and not validate_pan(pan_number):
            errors.append('Invalid PAN number')
        if phone_number and not validate_phone(phone_number):
            errors.append('Invalid phone number')

        if errors:
            return jsonify({'success': False, 'errors': errors}), 400

        # Check for existing user (no changes here)
        if User.query.filter_by(email=email).first():
            return jsonify({'success': False, 'message': 'Email already registered'}), 400
        if User.query.filter_by(username=username).first():
            return jsonify({'success': False, 'message': 'Username already taken'}), 400
        if aadhar_number and User.query.filter_by(aadhar_number=aadhar_number).first():
            return jsonify({'success': False, 'message': 'Aadhar number already registered'}), 400
        if pan_number and User.query.filter_by(pan_number=pan_number).first():
            return jsonify({'success': False, 'message': 'PAN number already registered'}), 400

        # Create new user (no changes here)
        new_user = User(
            email=email,
            username=username,
            full_name=full_name,
            aadhar_number=aadhar_number,
            pan_number=pan_number,
            phone_number=phone_number,
            account_balance=1000000.0
        )
        new_user.set_password(password)

        if date_of_birth:
            try:
                new_user.date_of_birth = datetime.strptime(date_of_birth, '%Y-%m-%d').date()
            except ValueError:
                pass

        db.session.add(new_user)
        db.session.flush()  # Flush to get the user ID
        
        # Create initial portfolio with cash balance
        initial_portfolio = Portfolio(
            user_id=new_user.id,
            asset_type='CASH',
            asset_symbol='INR',
            asset_name='Indian Rupee',
            quantity=1,
            average_price=1000000.0,
            current_price=1000000.0,
            invested_amount=0,
            current_value=1000000.0,
            cash_balance=1000000.0  # Add cash balance to portfolio
        )
        db.session.add(initial_portfolio)
        db.session.commit()

        # Create tokens and send success response (no changes here)
        access_token = create_access_token(identity=str(new_user.id))
        refresh_token = create_refresh_token(identity=str(new_user.id))

        return jsonify({
            'success': True,
            'message': 'Registration successful',
            'user': new_user.to_dict(),
            'access_token': access_token,
            'refresh_token': refresh_token
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500500

@auth_bp.route('/login', methods=['POST'])
def login():
    """Login user"""
    try:
        data = request.get_json()
        
        # Get login credentials - support both field names
        login_id = data.get('username', data.get('login_id', '')).strip()  # Can be email or username
        password = data.get('password', '')
        
        if not login_id or not password:
            return jsonify({'success': False, 'message': 'Username and password are required'}), 400
        
        # Find user by email or username
        user = User.query.filter(
            (User.email == login_id.lower()) | (User.username == login_id)
        ).first()
        
        if not user or not user.check_password(password):
            return jsonify({'success': False, 'message': 'Invalid credentials'}), 401
        
        # Check if user is active
        if not user.is_active:
            return jsonify({'success': False, 'message': 'Account is deactivated'}), 401
        
        # Update last login
        user.last_login = datetime.utcnow()
        db.session.commit()
        
        # Create access token (identity must be string)
        access_token = create_access_token(identity=str(user.id))
        refresh_token = create_refresh_token(identity=str(user.id))
        
        return jsonify({
            'success': True,
            'message': 'Login successful',
            'user': user.to_dict(),
            'access_token': access_token,
            'refresh_token': refresh_token
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/logout', methods=['POST'])
@jwt_required()
def logout():
    """Logout user"""
    try:
        # In a production app, you might want to blacklist the token here
        return jsonify({'success': True, 'message': 'Logged out successfully'}), 200
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    """Refresh access token"""
    try:
        current_user_id = get_jwt_identity()  # Already a string
        new_access_token = create_access_token(identity=current_user_id)
        
        return jsonify({
            'success': True,
            'access_token': new_access_token
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    """Get user profile"""
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        profile = {
            'id': user.id,
            'email': user.email,
            'username': user.username,
            'full_name': user.full_name,
            'phone_number': user.phone_number,
            'account_balance': user.account_balance,
            'is_verified': user.is_verified,
            'account_created': user.account_created.isoformat() if user.account_created else None,
            'last_login': user.last_login.isoformat() if user.last_login else None
        }
        
        return jsonify({'success': True, 'profile': profile}), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/update-profile', methods=['PUT'])
@jwt_required()
def update_profile():
    """Update user profile"""
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        data = request.get_json()
        
        # Update allowed fields
        if 'full_name' in data:
            user.full_name = data['full_name'].strip()
        
        if 'phone_number' in data:
            phone = data['phone_number'].strip()
            if phone and not validate_phone(phone):
                return jsonify({'success': False, 'message': 'Invalid phone number'}), 400
            user.phone_number = phone
        
        if 'date_of_birth' in data:
            try:
                user.date_of_birth = datetime.strptime(data['date_of_birth'], '%Y-%m-%d').date()
            except:
                return jsonify({'success': False, 'message': 'Invalid date format'}), 400
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Profile updated successfully',
            'user': user.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/change-password', methods=['POST'])
@jwt_required()
def change_password():
    """Change user password"""
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        data = request.get_json()
        
        old_password = data.get('old_password', '')
        new_password = data.get('new_password', '')
        confirm_password = data.get('confirm_password', '')
        
        # Validate old password
        if not user.check_password(old_password):
            return jsonify({'success': False, 'message': 'Current password is incorrect'}), 400
        
        # Validate new password
        if len(new_password) < 8:
            return jsonify({'success': False, 'message': 'New password must be at least 8 characters long'}), 400
        
        if new_password != confirm_password:
            return jsonify({'success': False, 'message': 'New passwords do not match'}), 400
        
        # Update password
        user.set_password(new_password)
        db.session.commit()
        
        return jsonify({'success': True, 'message': 'Password changed successfully'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/verify-session', methods=['GET'])
@jwt_required()
def verify_session():
    """Verify if current session is valid"""
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user or not user.is_active:
            return jsonify({'success': False, 'valid': False}), 401
        
        return jsonify({
            'success': True,
            'valid': True,
            'user': user.to_dict()
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500
