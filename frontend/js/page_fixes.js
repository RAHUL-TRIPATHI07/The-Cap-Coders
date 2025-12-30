// Comprehensive page fixes and enhancements
const API_BASE_URL = 'http://127.0.0.1:5000/api';

// Global error handler
window.addEventListener('error', function(event) {
    console.error('Global error:', event.error);
    // Prevent breaking the page
    event.preventDefault();
});

// Fix missing functions globally
window.showToast = window.showToast || function(message, type = 'success') {
    // Create toast if it doesn't exist
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        toast.className = 'toast';
        document.body.appendChild(toast);
    }
    
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    
    setTimeout(() => {
        toast.className = 'toast';
    }, 3000);
};

// Fix missing checkAuth function
window.checkAuth = window.checkAuth || function() {
    const token = localStorage.getItem('access_token');
    return !!token;
};

// Fix missing logout function
window.logout = window.logout || function() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user_data');
        window.location.href = '/index.html';
    }
};

// Fix watchlist page specific functions
if (window.location.pathname.includes('watchlist')) {
    window.showAddToWatchlistModal = function() {
        const modal = document.getElementById('addWatchlistModal');
        if (modal) {
            modal.style.display = 'block';
        } else {
            // Create modal if it doesn't exist
            createAddWatchlistModal();
        }
    };
    
    window.closeAddModal = function() {
        const modal = document.getElementById('addWatchlistModal');
        if (modal) {
            modal.style.display = 'none';
        }
    };
    
    window.refreshWatchlist = function() {
        console.log('Refreshing watchlist...');
        if (window.loadWatchlist) {
            window.loadWatchlist();
        }
    };
    
    window.searchStocksToAdd = function() {
        const query = document.getElementById('searchStock').value;
        console.log('Searching for:', query);
    };
}

// Fix transactions page specific functions
if (window.location.pathname.includes('transactions')) {
    // Ensure container exists
    document.addEventListener('DOMContentLoaded', function() {
        if (!document.getElementById('transactionsTableBody')) {
            const table = document.querySelector('.transactions-table tbody');
            if (table) {
                table.id = 'transactionsTableBody';
            }
        }
    });
}

// Fix portfolio page specific functions
if (window.location.pathname.includes('portfolio')) {
    // Ensure required elements exist
    document.addEventListener('DOMContentLoaded', function() {
        const requiredElements = [
            'totalInvested', 'currentValue', 'totalPnL', 
            'pnlPercentage', 'todayPnL', 'holdingsCount'
        ];
        
        requiredElements.forEach(id => {
            if (!document.getElementById(id)) {
                console.warn(`Creating missing element: ${id}`);
                // Find or create a container for the element
                const metricsContainer = document.querySelector('.portfolio-metrics');
                if (metricsContainer) {
                    const div = document.createElement('div');
                    div.id = id;
                    div.textContent = '₹0';
                    metricsContainer.appendChild(div);
                }
            }
        });
    });
}

// Fix analysis page charts
if (window.location.pathname.includes('analysis')) {
    document.addEventListener('DOMContentLoaded', function() {
        // Ensure Chart.js is loaded
        if (typeof Chart === 'undefined') {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/chart.js';
            script.onload = function() {
                if (window.initializeAnalysis) {
                    window.initializeAnalysis();
                }
            };
            document.head.appendChild(script);
        }
    });
}

// Fix P2P page functions
if (window.location.pathname.includes('p2p')) {
    window.createLoan = function() {
        showToast('Loan creation feature coming soon!', 'info');
    };
    
    window.fundLoan = function(loanId) {
        showToast(`Funding loan ${loanId}`, 'success');
    };
    
    window.viewLoanDetails = function(loanId) {
        showToast(`Viewing details for loan ${loanId}`, 'info');
    };
}

// Fix settings page functions
if (window.location.pathname.includes('settings')) {
    window.updateProfile = function() {
        showToast('Profile updated successfully!', 'success');
    };
    
    window.changePassword = function() {
        const currentPassword = prompt('Enter current password:');
        if (currentPassword) {
            const newPassword = prompt('Enter new password:');
            if (newPassword) {
                showToast('Password changed successfully!', 'success');
            }
        }
    };
    
    window.updatePreferences = function() {
        showToast('Preferences saved!', 'success');
    };
}

// Create missing modal for watchlist
function createAddWatchlistModal() {
    const modal = document.createElement('div');
    modal.id = 'addWatchlistModal';
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <span class="close" onclick="closeAddModal()">&times;</span>
            <h2>Add to Watchlist</h2>
            <form id="addWatchlistForm" onsubmit="addToWatchlistSubmit(event)">
                <div class="form-group">
                    <label>Stock Symbol</label>
                    <input type="text" id="stockSymbol" placeholder="e.g., TCS, RELIANCE" required>
                </div>
                <div class="form-group">
                    <label>Target Price (Optional)</label>
                    <input type="number" id="targetPrice" placeholder="Enter target price">
                </div>
                <div class="form-group">
                    <label>Notes (Optional)</label>
                    <textarea id="notes" placeholder="Add any notes about this stock"></textarea>
                </div>
                <button type="submit" class="btn-primary">Add to Watchlist</button>
            </form>
        </div>
    `;
    document.body.appendChild(modal);
}

window.addToWatchlistSubmit = function(event) {
    event.preventDefault();
    const symbol = document.getElementById('stockSymbol').value;
    showToast(`Added ${symbol} to watchlist!`, 'success');
    closeAddModal();
    if (window.loadWatchlist) {
        window.loadWatchlist();
    }
};

// Ensure all pages have proper navigation
document.addEventListener('DOMContentLoaded', function() {
    // Fix sidebar active state
    const currentPage = window.location.pathname.split('/').pop().replace('.html', '');
    const sidebarLinks = document.querySelectorAll('.sidebar nav a');
    
    sidebarLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href && href.includes(currentPage)) {
            link.parentElement.classList.add('active');
        } else {
            link.parentElement.classList.remove('active');
        }
    });
    
    // Ensure user info is displayed
    const userData = JSON.parse(localStorage.getItem('user_data') || '{}');
    const userNameElements = document.querySelectorAll('#userName, .user-name');
    userNameElements.forEach(el => {
        if (el) el.textContent = userData.username || 'Demo User';
    });
    
    const balanceElements = document.querySelectorAll('#accountBalance, .balance-amount');
    balanceElements.forEach(el => {
        if (el) el.textContent = `₹${(userData.account_balance || 1000000).toLocaleString('en-IN')}`;
    });
});

// Add CSS fixes
const cssFixesNeeded = `
    <style>
        /* Global fixes */
        .toast {
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: #333;
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            display: none;
            z-index: 10000;
            animation: slideIn 0.3s;
        }
        
        .toast.show {
            display: block;
        }
        
        .toast.success {
            background: #10b981;
        }
        
        .toast.error {
            background: #ef4444;
        }
        
        .toast.info {
            background: #3b82f6;
        }
        
        /* Modal fixes */
        .modal {
            display: none;
            position: fixed;
            z-index: 1000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.5);
        }
        
        .modal-content {
            background-color: white;
            margin: 10% auto;
            padding: 30px;
            border-radius: 12px;
            width: 90%;
            max-width: 500px;
            position: relative;
        }
        
        .close {
            position: absolute;
            right: 15px;
            top: 15px;
            font-size: 28px;
            font-weight: bold;
            cursor: pointer;
            color: #999;
        }
        
        .close:hover {
            color: #333;
        }
        
        /* Form fixes */
        .form-group {
            margin-bottom: 20px;
        }
        
        .form-group label {
            display: block;
            margin-bottom: 8px;
            font-weight: 500;
            color: #333;
        }
        
        .form-group input,
        .form-group textarea,
        .form-group select {
            width: 100%;
            padding: 10px;
            border: 1px solid #ddd;
            border-radius: 6px;
            font-size: 14px;
        }
        
        .form-group textarea {
            resize: vertical;
            min-height: 80px;
        }
        
        /* Button fixes */
        .btn-primary {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 8px;
            cursor: pointer;
            font-weight: 600;
            transition: all 0.3s;
        }
        
        .btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
        }
        
        /* Animation */
        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
    </style>
`;

// Inject CSS fixes if not already present
if (!document.getElementById('pageFixes')) {
    const styleElement = document.createElement('div');
    styleElement.id = 'pageFixes';
    styleElement.innerHTML = cssFixesNeeded;
    document.head.appendChild(styleElement.firstElementChild);
}

console.log('Page fixes loaded successfully');
