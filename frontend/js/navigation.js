// Navigation and routing functionality
const NAV_BASE = window.location.origin;

// Navigation functions with proper routing
function navigateToTrading() {
    window.location.href = '/pages/trading.html';
}

function navigateToAnalysis() {
    window.location.href = '/pages/analysis.html';
}

function navigateToPortfolio() {
    window.location.href = '/pages/portfolio.html';
}

function navigateToTransactions() {
    window.location.href = '/pages/transactions.html';
}

function navigateToWatchlist() {
    window.location.href = '/pages/watchlist.html';
}

function navigateToP2P() {
    window.location.href = '/pages/p2p.html';
}

function navigateToSettings() {
    window.location.href = '/pages/settings.html';
}

function navigateToDashboard() {
    window.location.href = '/dashboard.html';
}

function navigateToHome() {
    window.location.href = '/index.html';
}

// Create navigation header for all pages
function createNavigationHeader() {
    const header = `
    <header class="main-header">
        <div class="header-container">
            <div class="logo" onclick="navigateToDashboard()">
                <i class="fas fa-chart-line"></i>
                <span>TradeMaster Pro</span>
            </div>
            <nav class="main-nav">
                <ul class="nav-list">
                    <li><a href="/dashboard.html" class="nav-link ${isCurrentPage('dashboard') ? 'active' : ''}">
                        <i class="fas fa-home"></i> Dashboard
                    </a></li>
                    <li><a href="/pages/trading.html" class="nav-link ${isCurrentPage('trading') ? 'active' : ''}">
                        <i class="fas fa-exchange-alt"></i> Trading
                    </a></li>
                    <li><a href="/pages/portfolio.html" class="nav-link ${isCurrentPage('portfolio') ? 'active' : ''}">
                        <i class="fas fa-briefcase"></i> Portfolio
                    </a></li>
                    <li><a href="/pages/analysis.html" class="nav-link ${isCurrentPage('analysis') ? 'active' : ''}">
                        <i class="fas fa-chart-bar"></i> Analysis
                    </a></li>
                    <li><a href="/pages/p2p.html" class="nav-link ${isCurrentPage('p2p') ? 'active' : ''}">
                        <i class="fas fa-handshake"></i> P2P Lending
                    </a></li>
                    <li><a href="/pages/transactions.html" class="nav-link ${isCurrentPage('transactions') ? 'active' : ''}">
                        <i class="fas fa-history"></i> Transactions
                    </a></li>
                    <li><a href="/pages/watchlist.html" class="nav-link ${isCurrentPage('watchlist') ? 'active' : ''}">
                        <i class="fas fa-eye"></i> Watchlist
                    </a></li>
                </ul>
            </nav>
            <div class="header-right">
                <div class="user-balance">
                    <i class="fas fa-wallet"></i>
                    <span id="headerBalance">₹0.00</span>
                </div>
                <div class="user-menu">
                    <div class="user-avatar" onclick="toggleUserDropdown()">
                        <img src="https://ui-avatars.com/api/?name=User&background=4CAF50&color=fff" alt="User">
                        <i class="fas fa-chevron-down"></i>
                    </div>
                    <div class="user-dropdown" id="userDropdown">
                        <div class="dropdown-header">
                            <span id="headerUserName">User</span>
                            <span id="headerUserEmail">user@example.com</span>
                        </div>
                        <div class="dropdown-divider"></div>
                        <a href="/pages/settings.html"><i class="fas fa-cog"></i> Settings</a>
                        <a href="#" onclick="viewProfile()"><i class="fas fa-user"></i> Profile</a>
                        <div class="dropdown-divider"></div>
                        <a href="#" onclick="logout()"><i class="fas fa-sign-out-alt"></i> Logout</a>
                    </div>
                </div>
            </div>
        </div>
    </header>
    <style>
        .main-header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 1rem 0;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            position: sticky;
            top: 0;
            z-index: 1000;
        }
        
        .header-container {
            max-width: 1400px;
            margin: 0 auto;
            padding: 0 20px;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }
        
        .logo {
            display: flex;
            align-items: center;
            color: white;
            font-size: 1.5rem;
            font-weight: bold;
            cursor: pointer;
        }
        
        .logo i {
            margin-right: 10px;
            font-size: 1.8rem;
        }
        
        .main-nav {
            flex: 1;
            margin: 0 2rem;
        }
        
        .nav-list {
            display: flex;
            list-style: none;
            margin: 0;
            padding: 0;
            gap: 1rem;
        }
        
        .nav-link {
            color: rgba(255,255,255,0.9);
            text-decoration: none;
            padding: 0.5rem 1rem;
            border-radius: 5px;
            transition: all 0.3s ease;
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }
        
        .nav-link:hover {
            background: rgba(255,255,255,0.1);
            color: white;
        }
        
        .nav-link.active {
            background: rgba(255,255,255,0.2);
            color: white;
        }
        
        .header-right {
            display: flex;
            align-items: center;
            gap: 1.5rem;
        }
        
        .user-balance {
            color: white;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }
        
        .user-menu {
            position: relative;
        }
        
        .user-avatar {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            cursor: pointer;
            color: white;
        }
        
        .user-avatar img {
            width: 35px;
            height: 35px;
            border-radius: 50%;
        }
        
        .user-dropdown {
            position: absolute;
            top: 100%;
            right: 0;
            margin-top: 10px;
            background: white;
            border-radius: 8px;
            box-shadow: 0 5px 20px rgba(0,0,0,0.2);
            min-width: 200px;
            display: none;
            z-index: 1001;
        }
        
        .user-dropdown.show {
            display: block;
        }
        
        .dropdown-header {
            padding: 15px;
            border-bottom: 1px solid #eee;
        }
        
        .dropdown-header span {
            display: block;
        }
        
        .dropdown-header span:first-child {
            font-weight: 600;
            color: #333;
        }
        
        .dropdown-header span:last-child {
            font-size: 0.85rem;
            color: #666;
            margin-top: 3px;
        }
        
        .dropdown-divider {
            height: 1px;
            background: #eee;
            margin: 5px 0;
        }
        
        .user-dropdown a {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 15px;
            color: #333;
            text-decoration: none;
            transition: background 0.3s ease;
        }
        
        .user-dropdown a:hover {
            background: #f5f5f5;
        }
        
        .user-dropdown a i {
            width: 20px;
            text-align: center;
            color: #667eea;
        }
    </style>
    `;
    
    return header;
}

// Check current page
function isCurrentPage(pageName) {
    const path = window.location.pathname;
    return path.includes(pageName);
}

// Toggle user dropdown
function toggleUserDropdown() {
    const dropdown = document.getElementById('userDropdown');
    if (dropdown) {
        dropdown.classList.toggle('show');
    }
}

// Close dropdown when clicking outside
document.addEventListener('click', function(event) {
    const dropdown = document.getElementById('userDropdown');
    const userMenu = document.querySelector('.user-menu');
    
    if (dropdown && userMenu && !userMenu.contains(event.target)) {
        dropdown.classList.remove('show');
    }
});

// Logout function
function logout() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_data');
    window.location.href = '/index.html';
}

// View profile
function viewProfile() {
    window.location.href = '/pages/settings.html';
}

// Update header with user data
function updateHeaderUserInfo() {
    const userData = JSON.parse(localStorage.getItem('user_data') || '{}');
    const balanceEl = document.getElementById('headerBalance');
    const userNameEl = document.getElementById('headerUserName');
    const userEmailEl = document.getElementById('headerUserEmail');
    
    if (balanceEl) {
        balanceEl.textContent = `₹${(userData.account_balance || 0).toLocaleString('en-IN')}`;
    }
    
    if (userNameEl) {
        userNameEl.textContent = userData.full_name || userData.username || 'User';
    }
    
    if (userEmailEl) {
        userEmailEl.textContent = userData.email || 'user@example.com';
    }
}

// Initialize navigation on page load
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is authenticated
    const token = localStorage.getItem('access_token');
    if (!token && !window.location.pathname.includes('index.html')) {
        window.location.href = '/index.html';
        return;
    }
    
    // Add navigation header to pages (except index.html)
    if (!window.location.pathname.includes('index.html')) {
        const existingHeader = document.querySelector('.main-header');
        if (!existingHeader) {
            document.body.insertAdjacentHTML('afterbegin', createNavigationHeader());
        }
        updateHeaderUserInfo();
    }
});

// Export functions for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        navigateToTrading,
        navigateToAnalysis,
        navigateToPortfolio,
        navigateToTransactions,
        navigateToWatchlist,
        navigateToP2P,
        navigateToSettings,
        navigateToDashboard,
        logout
    };
}
