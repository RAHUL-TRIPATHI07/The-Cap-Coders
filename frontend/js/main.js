// API Base URL
const API_BASE_URL = 'http://127.0.0.1:5000/api';

// Utility Functions
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('show');
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('show');
    }
}

function showLoginModal() {
    showModal('loginModal');
}

function showSignupModal() {
    showModal('signupModal');
}

function switchToLogin() {
    closeModal('signupModal');
    showModal('loginModal');
}

function switchToSignup() {
    closeModal('loginModal');
    showModal('signupModal');
}

function togglePassword(fieldId) {
    const field = document.getElementById(fieldId);
    const icon = event.target.querySelector('i') || event.target;
    
    if (field.type === 'password') {
        field.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        field.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

function showLoading() {
    document.getElementById('loadingSpinner').classList.add('show');
}

function hideLoading() {
    document.getElementById('loadingSpinner').classList.remove('show');
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function showDemo() {
    showToast('Demo feature coming soon!', 'info');
}

// Store tokens in localStorage
function saveTokens(accessToken, refreshToken) {
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('refresh_token', refreshToken);
}

function getAccessToken() {
    return localStorage.getItem('access_token');
}

function clearTokens() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_data');
}

function saveUserData(userData) {
    localStorage.setItem('user_data', JSON.stringify(userData));
}

function getUserData() {
    const data = localStorage.getItem('user_data');
    return data ? JSON.parse(data) : null;
}

// Check if user is logged in
function checkAuth() {
    const token = getAccessToken();
    const userData = getUserData();
    
    if (token && userData) {
        // User is logged in, redirect to dashboard
        return true;
    }
    return false;
}

// API Request Helper
async function apiRequest(endpoint, method = 'GET', data = null, requiresAuth = false) {
    const headers = {
        'Content-Type': 'application/json'
    };
    
    if (requiresAuth) {
        const token = getAccessToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
    }
    
    const options = {
        method,
        headers
    };
    
    if (data && method !== 'GET') {
        options.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
        
        // Handle network errors
        if (!response) {
            throw new Error('Network error. Please check your connection.');
        }
        
        // Parse JSON response
        let result;
        try {
            result = await response.json();
        } catch (e) {
            // If response is not JSON, return text
            result = { message: await response.text() };
        }
        
        // Handle HTTP errors
        if (!response.ok) {
            // Handle specific error codes
            if (response.status === 401) {
                // Unauthorized - clear tokens and redirect to login
                clearTokens();
window.location.href = '/index.html';
                throw new Error('Session expired. Please login again.');
            } else if (response.status === 403) {
                throw new Error('Access denied. You don\'t have permission to perform this action.');
            } else if (response.status === 404) {
                throw new Error('Resource not found.');
            } else if (response.status === 500) {
                throw new Error('Server error. Please try again later.');
            }
            
            // Generic error with server message
            throw new Error(result.message || result.error || 'An error occurred');
        }
        
        return result;
    } catch (error) {
        console.error('API Request Error:', error);
        
        // Show user-friendly error message
        if (error.message.includes('Failed to fetch')) {
            showToast('Cannot connect to server. Please ensure the backend is running.', 'error');
        } else {
            showToast(error.message, 'error');
        }
        
        throw error;
    }
}

// Smooth scrolling for navigation links
document.addEventListener('DOMContentLoaded', function() {
    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
    
    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) {
            event.target.classList.remove('show');
        }
    });
    
    // Check if user is already logged in
    if (checkAuth()) {
        // Update navigation to show user menu
        const userData = getUserData();
        console.log('User is logged in:', userData);
        // You can update the navigation here to show user-specific options
    }
});

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(amount);
}

// Format percentage
function formatPercentage(value) {
    const formatted = parseFloat(value).toFixed(2);
    return value >= 0 ? `+${formatted}%` : `${formatted}%`;
}

// Validate form inputs
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validateAadhar(aadhar) {
    return /^\d{12}$/.test(aadhar);
}

function validatePAN(pan) {
    return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan.toUpperCase());
}

function validatePhone(phone) {
    return /^[6-9]\d{9}$/.test(phone);
}

// Export functions for use in other modules
window.appUtils = {
    showModal,
    closeModal,
    showLoading,
    hideLoading,
    showToast,
    apiRequest,
    saveTokens,
    getAccessToken,
    clearTokens,
    saveUserData,
    getUserData,
    checkAuth,
    formatCurrency,
    formatPercentage,
    validateEmail,
    validateAadhar,
    validatePAN,
    validatePhone
};
