import re
from email_validator import validate_email as email_validate, EmailNotValidError

def validate_email(email):
    """Validate email address"""
    # Simplified email validation for testing
    if not email:
        return False
    
    # Basic email pattern check
    email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    
    if re.match(email_pattern, email):
        return True
    
    # Fallback to email_validator for production
    try:
        validation = email_validate(email)
        return True
    except:
        return False

def validate_aadhar(aadhar):
    """Validate Aadhar number (12 digits)"""
    # Remove spaces and check if it's 12 digits
    aadhar_clean = str(aadhar).replace(' ', '').replace('-', '')
    
    if not aadhar_clean.isdigit():
        return False
    
    if len(aadhar_clean) != 12:
        return False
    
    # Basic Verhoeff algorithm check could be added here
    return True

def validate_pan(pan):
    """Validate PAN card number"""
    # PAN format: AAAAA9999A
    # First 5 characters are letters
    # Next 4 are numbers
    # Last character is a letter
    
    pan_pattern = r'^[A-Z]{5}[0-9]{4}[A-Z]{1}$'
    
    if not pan:
        return False
    
    pan_upper = str(pan).upper().strip()
    
    if re.match(pan_pattern, pan_upper):
        return True
    
    return False

# In backend/utils/validators.py

def validate_phone(phone):
    """Validate Indian phone number"""
    phone_clean = str(phone).replace(' ', '').replace('-', '')
    
    # Correctly remove the country code only from the beginning
    if phone_clean.startswith('+91'):
        phone_clean = phone_clean[3:]
    elif phone_clean.startswith('91'):
        phone_clean = phone_clean[2:]
    
    # Check if it starts with valid Indian mobile prefixes and is 10 digits
    if len(phone_clean) == 10 and phone_clean.isdigit():
        first_digit = int(phone_clean[0])
        if first_digit >= 6 and first_digit <= 9:
            return True
    
    return False

def validate_amount(amount, min_amount=0, max_amount=None):
    """Validate transaction amount"""
    try:
        amount_float = float(amount)
        
        if amount_float <= min_amount:
            return False
        
        if max_amount and amount_float > max_amount:
            return False
        
        return True
    except:
        return False

def validate_password_strength(password):
    """Check password strength"""
    errors = []
    
    if len(password) < 8:
        errors.append("Password must be at least 8 characters long")
    
    if not re.search(r'[A-Z]', password):
        errors.append("Password must contain at least one uppercase letter")
    
    if not re.search(r'[a-z]', password):
        errors.append("Password must contain at least one lowercase letter")
    
    if not re.search(r'[0-9]', password):
        errors.append("Password must contain at least one number")
    
    if not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
        errors.append("Password must contain at least one special character")
    
    return len(errors) == 0, errors

def validate_stock_symbol(symbol):
    """Validate stock symbol format"""
    # Basic validation for Indian stock symbols
    # Format: SYMBOL or SYMBOL.NS or SYMBOL.BO
    
    pattern = r'^[A-Z0-9]+(\.(NS|BO|BSE|NSE))?$'
    
    if not symbol:
        return False
    
    symbol_upper = str(symbol).upper().strip()
    
    if re.match(pattern, symbol_upper):
        return True
    
    return False

def sanitize_input(input_string):
    """Sanitize user input to prevent XSS and SQL injection"""
    if not input_string:
        return ""
    
    # Remove HTML tags
    clean_string = re.sub(r'<[^>]*>', '', str(input_string))
    
    # Remove SQL keywords (basic protection)
    sql_keywords = ['DROP', 'DELETE', 'INSERT', 'UPDATE', 'SELECT', 'CREATE', 'ALTER', 'EXEC', 'EXECUTE']
    for keyword in sql_keywords:
        pattern = re.compile(re.escape(keyword), re.IGNORECASE)
        clean_string = pattern.sub('', clean_string)
    
    # Remove special characters that might be problematic
    clean_string = re.sub(r'[<>\"\'%;()&+]', '', clean_string)
    
    return clean_string.strip()

def validate_date_format(date_string, format='%Y-%m-%d'):
    """Validate date format"""
    from datetime import datetime
    
    try:
        datetime.strptime(date_string, format)
        return True
    except:
        return False

def validate_trading_hours():
    """Check if current time is within trading hours"""
    from datetime import datetime, time
    import pytz
    
    # Indian timezone
    ist = pytz.timezone('Asia/Kolkata')
    current_time = datetime.now(ist).time()
    
    # NSE trading hours: 9:15 AM to 3:30 PM
    market_open = time(9, 15)
    market_close = time(15, 30)
    
    # Check if it's a weekday
    current_day = datetime.now(ist).weekday()
    
    # 0-4 are Monday to Friday
    if current_day >= 5:
        return False, "Market is closed on weekends"
    
    if current_time < market_open:
        return False, "Market has not opened yet"
    
    if current_time > market_close:
        return False, "Market has closed for the day"
    
    return True, "Market is open"

def validate_bank_account(account_number):
    """Validate bank account number"""
    # Basic validation - checking if it's numeric and within reasonable length
    if not account_number:
        return False
    
    account_clean = str(account_number).replace(' ', '').replace('-', '')
    
    if not account_clean.isdigit():
        return False
    
    # Indian bank account numbers are typically 9-18 digits
    if len(account_clean) < 9 or len(account_clean) > 18:
        return False
    
    return True

def validate_ifsc_code(ifsc):
    """Validate IFSC code"""
    # IFSC format: First 4 characters are bank code (letters)
    # 5th character is 0
    # Last 6 characters are branch code (alphanumeric)
    
    ifsc_pattern = r'^[A-Z]{4}0[A-Z0-9]{6}$'
    
    if not ifsc:
        return False
    
    ifsc_upper = str(ifsc).upper().strip()
    
    if re.match(ifsc_pattern, ifsc_upper):
        return True
    
    return False
