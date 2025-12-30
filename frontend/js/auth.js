
// Authentication Functions
document.addEventListener('DOMContentLoaded', function() {
    // Login Form Handler
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Signup Form Handler
    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
        signupForm.addEventListener('submit', handleSignup);
        
        // Add real-time validation
        setupFormValidation();
    }
});

async function handleLogin(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const loginData = {
        username: formData.get('login_id'),  // Backend expects 'username'
        login_id: formData.get('login_id'),  // Also send as login_id for compatibility
        password: formData.get('password')
    };
    
    // Validate inputs
    if (!loginData.login_id || !loginData.password) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    showLoading();
    
    try {
        const response = await apiRequest('/auth/login', 'POST', loginData);
        
        if (response.success) {
            // Save tokens and user data
            saveTokens(response.access_token, response.refresh_token);
            saveUserData(response.user);
            
            showToast('Login successful! Redirecting...', 'success');
            
            // Redirect to dashboard after a short delay
            setTimeout(() => {
                window.location.href = 'pages/dashboard.html';
            }, 1500);
        } else {
            showToast(response.message || 'Login failed', 'error');
        }
    } catch (error) {
        showToast(error.message || 'Login failed. Please try again.', 'error');
    } finally {
        hideLoading();
    }
}

async function handleSignup(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const signupData = {
        full_name: formData.get('full_name'),
        username: formData.get('username'),
        email: formData.get('email'),
        phone_number: formData.get('phone_number'),
        aadhar_number: formData.get('aadhar_number'),
        pan_number: formData.get('pan_number').toUpperCase(),
        password: formData.get('password'),
        confirm_password: formData.get('confirm_password'),
        date_of_birth: formData.get('date_of_birth')
    };
    
    // Validate all fields
    const validationErrors = validateSignupForm(signupData);
    if (validationErrors.length > 0) {
        showToast(validationErrors[0], 'error');
        return;
    }
    
    // Check if terms are accepted
    const termsAccepted = document.getElementById('terms').checked;
    if (!termsAccepted) {
        showToast('Please accept the terms and conditions', 'error');
        return;
    }
    
    showLoading();
    
    try {
        const response = await apiRequest('/auth/register', 'POST', signupData);
        
        if (response.success) {
            // Save tokens and user data
            saveTokens(response.access_token, response.refresh_token);
            saveUserData(response.user);
            
            showToast('Registration successful! Welcome aboard!', 'success');
            
            // Redirect to dashboard after a short delay
            setTimeout(() => {
                window.location.href = 'pages/dashboard.html';
            }, 1500);
        } else {
            if (response.errors && Array.isArray(response.errors)) {
                showToast(response.errors[0], 'error');
            } else {
                showToast(response.message || 'Registration failed', 'error');
            }
        }
    } catch (error) {
        showToast(error.message || 'Registration failed. Please try again.', 'error');
    } finally {
        hideLoading();
    }
}

function validateSignupForm(data) {
    const errors = [];
    
    // Name validation
    if (!data.full_name || data.full_name.length < 3) {
        errors.push('Full name must be at least 3 characters long');
    }
    
    // Username validation
    if (!data.username || data.username.length < 3) {
        errors.push('Username must be at least 3 characters long');
    }
    
    // Email validation
    if (!validateEmail(data.email)) {
        errors.push('Please enter a valid email address');
    }
    
    // Phone validation (optional but if provided, must be valid)
    if (data.phone_number && !validatePhone(data.phone_number)) {
        errors.push('Please enter a valid 10-digit phone number');
    }
    
    // Aadhar validation (optional for now)
    if (data.aadhar_number && !validateAadhar(data.aadhar_number)) {
        errors.push('Please enter a valid 12-digit Aadhar number');
    }
    
    // PAN validation (optional for now)
    if (data.pan_number && !validatePAN(data.pan_number)) {
        errors.push('Please enter a valid PAN number (Format: AAAAA9999A)');
    }
    
    // Password validation
    if (!data.password || data.password.length < 8) {
        errors.push('Password must be at least 8 characters long');
    }
    
    // Password match validation
    if (data.password !== data.confirm_password) {
        errors.push('Passwords do not match');
    }
    
    return errors;
}

function setupFormValidation() {
    // Real-time Aadhar validation
    const aadharInput = document.getElementById('aadhar');
    if (aadharInput) {
        aadharInput.addEventListener('input', function(e) {
            // Allow only numbers
            e.target.value = e.target.value.replace(/[^0-9]/g, '');
            
            // Limit to 12 digits
            if (e.target.value.length > 12) {
                e.target.value = e.target.value.slice(0, 12);
            }
            
            // Visual feedback
            const formGroup = e.target.parentElement;
            if (e.target.value.length === 12) {
                formGroup.classList.remove('error');
                formGroup.classList.add('success');
            } else {
                formGroup.classList.remove('success');
            }
        });
    }
    
    // Real-time PAN validation
    const panInput = document.getElementById('pan');
    if (panInput) {
        panInput.addEventListener('input', function(e) {
            // Convert to uppercase
            e.target.value = e.target.value.toUpperCase();
            
            // Limit to 10 characters
            if (e.target.value.length > 10) {
                e.target.value = e.target.value.slice(0, 10);
            }
            
            // Visual feedback
            const formGroup = e.target.parentElement;
            if (validatePAN(e.target.value)) {
                formGroup.classList.remove('error');
                formGroup.classList.add('success');
            } else if (e.target.value.length === 10) {
                formGroup.classList.add('error');
                formGroup.classList.remove('success');
            }
        });
    }
    
    // Real-time email validation
    const emailInput = document.getElementById('email');
    if (emailInput) {
        emailInput.addEventListener('blur', function(e) {
            const formGroup = e.target.parentElement;
            if (validateEmail(e.target.value)) {
                formGroup.classList.remove('error');
                formGroup.classList.add('success');
            } else {
                formGroup.classList.add('error');
                formGroup.classList.remove('success');
            }
        });
    }
    
    // Real-time phone validation
    const phoneInput = document.getElementById('phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', function(e) {
            // Allow only numbers
            e.target.value = e.target.value.replace(/[^0-9]/g, '');
            
            // Limit to 10 digits
            if (e.target.value.length > 10) {
                e.target.value = e.target.value.slice(0, 10);
            }
            
            // Visual feedback
            const formGroup = e.target.parentElement;
            if (validatePhone(e.target.value)) {
                formGroup.classList.remove('error');
                formGroup.classList.add('success');
            } else if (e.target.value.length === 10) {
                formGroup.classList.add('error');
                formGroup.classList.remove('success');
            }
        });
    }
    
    // Password strength indicator
    const passwordInput = document.getElementById('password');
    if (passwordInput) {
        passwordInput.addEventListener('input', function(e) {
            const formGroup = e.target.parentElement;
            const password = e.target.value;
            
            if (password.length >= 8) {
                formGroup.classList.remove('error');
                formGroup.classList.add('success');
            } else {
                formGroup.classList.add('error');
                formGroup.classList.remove('success');
            }
        });
    }
    
    // Password match validation
    const confirmPasswordInput = document.getElementById('confirm-password');
    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('input', function(e) {
            const password = document.getElementById('password').value;
            const formGroup = e.target.parentElement;
            
            if (e.target.value === password && password.length >= 8) {
                formGroup.classList.remove('error');
                formGroup.classList.add('success');
            } else {
                formGroup.classList.add('error');
                formGroup.classList.remove('success');
            }
        });
    }
}

// Logout function
async function logout() {
    showLoading();
    
    try {
        const token = getAccessToken();
        if (token) {
            // Call logout API
            await apiRequest('/auth/logout', 'POST', null, true);
        }
    } catch (error) {
        console.error('Logout error:', error);
    } finally {
        // Clear local storage
        clearTokens();
        
        // Redirect to home page
        window.location.href = '/index.html';
        hideLoading();
    }
}
