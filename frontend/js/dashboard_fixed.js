// Dashboard functionality with fixed chart sizing
const API_BASE_URL = 'http://127.0.0.1:5000/api';

// Chart instances
let marketChart = null;
let portfolioChart = null;

// Initialize dashboard
async function initializeDashboard() {
    // Check authentication
    if (!checkAuth()) {
        window.location.href = '/index.html';
        return;
    }
    
    // Load user data
    await loadUserData();
    
    // Load dashboard data
    await loadDashboardData();
    
    // Initialize charts with proper sizing
    initializeCharts();
    
    // Load market data
    loadMarketData();
}

// Load user data
async function loadUserData() {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/profile`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            const userData = data.profile || data;
            
            // Update UI with user data
            document.getElementById('userName').textContent = userData.username || 'User';
            document.getElementById('userFullName').textContent = userData.full_name || 'Trader';
            document.getElementById('userBalance').textContent = `₹${(userData.account_balance || 0).toLocaleString('en-IN')}`;
            
            // Store user data
            localStorage.setItem('user_data', JSON.stringify(userData));
            
            // Update navigation header if it exists
            updateHeaderUserInfo();
        }
    } catch (error) {
        console.error('Error loading user data:', error);
    }
}

// Load dashboard data
async function loadDashboardData() {
    try {
        const [profileRes, summaryRes, holdingsRes] = await Promise.all([
            fetch(`${API_BASE_URL}/auth/profile`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` } }),
            fetch(`${API_BASE_URL}/portfolio/summary`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` } }),
            fetch(`${API_BASE_URL}/portfolio/holdings`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` } })
        ]);

        const profile = profileRes.ok ? (await profileRes.json()).profile || (await profileRes.json()) : {};
        const summary = summaryRes.ok ? (await summaryRes.json()).summary || {} : {};
        const holdings = holdingsRes.ok ? (await holdingsRes.json()).holdings || [] : [];

        updateDashboardCards(summary, profile);
        updateHoldingsTable(holdings);
        updateAllocationFromHoldings(holdings);
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        updateDashboardCards({}, {});
    }
}

// Update dashboard cards
function updateDashboardCards(summary, profile) {
    // Account Balance from profile if provided
    if (profile && typeof profile.account_balance !== 'undefined') {
        const balEl = document.getElementById('accountBalance');
        if (balEl) balEl.textContent = `₹${(profile.account_balance || 0).toLocaleString('en-IN')}`;
        const userNameEl = document.getElementById('userName');
        if (userNameEl) userNameEl.textContent = profile.full_name || profile.username || 'User';
        const userBalTop = document.getElementById('userBalance');
        if (userBalTop) userBalTop.textContent = `₹${(profile.account_balance || 0).toLocaleString('en-IN')}`;
    }

    const totalValue = summary.total_value || 0;
    const totalInvested = summary.total_invested || 0;
    const totalPnL = summary.total_pnl || (totalValue - totalInvested);
    const pnlPct = totalInvested > 0 ? (totalPnL / totalInvested) * 100 : 0;

    const totalInvestedEl = document.getElementById('totalInvested');
    if (totalInvestedEl) totalInvestedEl.textContent = `₹${totalInvested.toLocaleString('en-IN')}`;

    const currentValueEl = document.getElementById('currentValue');
    if (currentValueEl) currentValueEl.textContent = `₹${totalValue.toLocaleString('en-IN')}`;

    const totalPnLEl = document.getElementById('totalPnL');
    if (totalPnLEl) totalPnLEl.textContent = `₹${totalPnL.toLocaleString('en-IN')}`;

    const pnlChangeEl = document.getElementById('pnlChange');
    if (pnlChangeEl) pnlChangeEl.textContent = `${pnlPct >= 0 ? '+' : ''}${pnlPct.toFixed(2)}%`;
}

// Initialize charts with fixed sizing
function initializeCharts() {
    // Portfolio Performance (Line) on portfolioChart
    const perfCtx = document.getElementById('portfolioChart');
    if (perfCtx) {
        perfCtx.style.height = '300px';
        perfCtx.style.width = '100%';
        
        portfolioChart = new Chart(perfCtx, {
            type: 'line',
            data: {
                labels: generateTimeLabels(),
                datasets: [{
                    label: 'Portfolio Value',
                    data: generateRandomData(20, 950000, 1050000),
                    borderColor: 'rgb(102, 126, 234)',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    tension: 0.2,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { display: false },
                    title: { display: false }
                },
                scales: {
                    x: { grid: { display: false } },
                    y: { grid: { color: 'rgba(0,0,0,0.05)' } }
                }
            }
        });
    }
    
    // Asset Allocation (Doughnut) on allocationChart
    const allocCtx = document.getElementById('allocationChart');
    if (allocCtx) {
        allocCtx.style.height = '300px';
        allocCtx.style.width = '100%';
        
        allocationChart = new Chart(allocCtx, {
            type: 'doughnut',
            data: {
                labels: ['Stocks', 'Mutual Funds', 'Bonds', 'FD', 'Cash'],
                datasets: [{
                    data: [60, 20, 8, 7, 5],
                    backgroundColor: [
                        'rgb(102, 126, 234)',
                        'rgb(118, 75, 162)',
                        'rgb(16, 185, 129)',
                        'rgb(245, 158, 11)',
                        'rgb(107, 114, 128)'
                    ],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'right' },
                    title: { display: false }
                }
            }
        });
    }
}

// Generate time labels for chart
function generateTimeLabels() {
    const labels = [];
    const now = new Date();
    
    for (let i = 19; i >= 0; i--) {
        const time = new Date(now - i * 30 * 60000); // 30 minutes intervals
        labels.push(time.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: false 
        }));
    }
    
    return labels;
}

// Update holdings table with top holdings
function updateHoldingsTable(holdings) {
    const tbody = document.getElementById('holdingsTable');
    if (!tbody) return;
    if (!holdings || holdings.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center">No holdings yet. Start trading!</td></tr>';
        return;
    }
    const top = holdings.slice(0, 5);
    tbody.innerHTML = top.map(h => {
        const pnl = (h.current_value || 0) - (h.invested_amount || 0);
        const pnlPct = (h.invested_amount || 0) > 0 ? (pnl / h.invested_amount) * 100 : 0;
        return `
            <tr>
                <td>${h.symbol}</td>
                <td>${h.name || ''}</td>
                <td>${h.quantity || 0}</td>
                <td>₹${(h.avg_price || 0).toFixed(2)}</td>
                <td>₹${(h.current_price || 0).toFixed(2)}</td>
                <td class="${pnl >= 0 ? 'positive' : 'negative'}">₹${pnl.toFixed(2)}</td>
                <td class="${pnlPct >= 0 ? 'positive' : 'negative'}">${pnlPct >= 0 ? '+' : ''}${pnlPct.toFixed(2)}%</td>
                <td>
                    <button class="action-btn" onclick="window.location.href='trading.html'">Trade</button>
                </td>
            </tr>`;
    }).join('');
}

function updateAllocationFromHoldings(holdings) {
    try {
        const allocCtx = document.getElementById('allocationChart');
        if (!allocCtx || !holdings || holdings.length === 0 || typeof Chart === 'undefined') return;
        const allocation = {};
        holdings.forEach(h => {
            const key = h.asset_type || 'Stocks';
            allocation[key] = (allocation[key] || 0) + (h.current_value || 0);
        });
        const labels = Object.keys(allocation);
        const values = Object.values(allocation);
        if (window.allocationChart && values.length > 0) {
            window.allocationChart.data.labels = labels;
            window.allocationChart.data.datasets[0].data = values;
            window.allocationChart.update();
        }
    } catch (e) {
        console.warn('Allocation update skipped:', e);
    }
}

// Generate random data for demo
function generateRandomData(count, min, max) {
    const data = [];
    let lastValue = (min + max) / 2;
    
    for (let i = 0; i < count; i++) {
        const change = (Math.random() - 0.5) * (max - min) * 0.02;
        lastValue = Math.max(min, Math.min(max, lastValue + change));
        data.push(Math.round(lastValue * 100) / 100);
    }
    
    return data;
}

// Load market data
async function loadMarketData() {
    try {
        const response = await fetch(`${API_BASE_URL}/trading/market-data`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            updateMarketIndices(data.indices || {});
        }
    } catch (error) {
        console.error('Error loading market data:', error);
        // Show default values
        updateMarketIndices({
            nifty50: { value: 18250.32, change: 125.45, changePercent: 0.69 },
            sensex: { value: 61750.60, change: 380.21, changePercent: 0.62 }
        });
    }
}

// Update market indices
function updateMarketIndices(indices) {
    // NIFTY 50
    if (indices.nifty50) {
        document.getElementById('niftyValue').textContent = indices.nifty50.value?.toLocaleString('en-IN') || '18,250.32';
        const niftyChange = indices.nifty50.change || 125.45;
        const niftyChangePercent = indices.nifty50.changePercent || 0.69;
        const niftyChangeEl = document.querySelector('.market-index:first-child .index-change');
        if (niftyChangeEl) {
            niftyChangeEl.textContent = `${niftyChange >= 0 ? '+' : ''}${niftyChange.toFixed(2)} (${niftyChangePercent >= 0 ? '+' : ''}${niftyChangePercent.toFixed(2)}%)`;
            niftyChangeEl.className = `index-change ${niftyChange >= 0 ? 'positive' : 'negative'}`;
        }
    }
    
    // SENSEX
    if (indices.sensex) {
        document.getElementById('sensexValue').textContent = indices.sensex.value?.toLocaleString('en-IN') || '61,750.60';
        const sensexChange = indices.sensex.change || 380.21;
        const sensexChangePercent = indices.sensex.changePercent || 0.62;
        const sensexChangeEl = document.querySelector('.market-index:last-child .index-change');
        if (sensexChangeEl) {
            sensexChangeEl.textContent = `${sensexChange >= 0 ? '+' : ''}${sensexChange.toFixed(2)} (${sensexChangePercent >= 0 ? '+' : ''}${sensexChangePercent.toFixed(2)}%)`;
            sensexChangeEl.className = `index-change ${sensexChange >= 0 ? 'positive' : 'negative'}`;
        }
    }
}

// Quick action functions
function quickBuyStock() {
    window.location.href = '/pages/trading.html';
}

function quickSellStock() {
    window.location.href = '/pages/trading.html?action=sell';
}

function startSIP() {
    window.location.href = '/pages/trading.html?tab=mutual-funds';
}

function createFD() {
    window.location.href = '/pages/trading.html?tab=fixed-deposits';
}

function viewWatchlist() {
    window.location.href = '/pages/watchlist.html';
}

function viewReports() {
    window.location.href = '/pages/analysis.html';
}

function viewProfile() {
    window.location.href = '/pages/settings.html';
}

function showSettings() {
    window.location.href = '/pages/settings.html';
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user_data');
        window.location.href = '/index.html';
    }
}

// Update activity list
function updateActivityList() {
    const activities = [
        { type: 'buy', asset: 'RELIANCE', quantity: 10, price: 2450.50, time: '2 mins ago' },
        { type: 'sell', asset: 'TCS', quantity: 5, price: 3580.75, time: '15 mins ago' },
        { type: 'dividend', asset: 'HDFCBANK', amount: 150.00, time: '1 hour ago' },
        { type: 'sip', asset: 'Axis Bluechip Fund', amount: 5000, time: '2 hours ago' }
    ];
    
    const activityList = document.getElementById('activityList');
    if (activityList) {
        activityList.innerHTML = activities.map(activity => {
            let icon, text;
            
            switch (activity.type) {
                case 'buy':
                    icon = 'fa-shopping-cart';
                    text = `Bought ${activity.quantity} shares of ${activity.asset} at ₹${activity.price}`;
                    break;
                case 'sell':
                    icon = 'fa-hand-holding-usd';
                    text = `Sold ${activity.quantity} shares of ${activity.asset} at ₹${activity.price}`;
                    break;
                case 'dividend':
                    icon = 'fa-gift';
                    text = `Received dividend of ₹${activity.amount} from ${activity.asset}`;
                    break;
                case 'sip':
                    icon = 'fa-sync-alt';
                    text = `SIP investment of ₹${activity.amount} in ${activity.asset}`;
                    break;
            }
            
            return `
                <div class="activity-item">
                    <i class="fas ${icon}"></i>
                    <div class="activity-details">
                        <span>${text}</span>
                        <small>${activity.time}</small>
                    </div>
                </div>
            `;
        }).join('');
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    // Add container to limit chart size if not exists
    const chartContainers = document.querySelectorAll('.chart-container');
    chartContainers.forEach(container => {
        if (!container.querySelector('.chart-wrapper')) {
            const canvas = container.querySelector('canvas');
            if (canvas) {
                const wrapper = document.createElement('div');
                wrapper.className = 'chart-wrapper';
                wrapper.style.position = 'relative';
                wrapper.style.height = '300px';
                wrapper.style.width = '100%';
                canvas.parentNode.insertBefore(wrapper, canvas);
                wrapper.appendChild(canvas);
            }
        }
    });
    
    // Initialize dashboard
    initializeDashboard();
    
    // Update activity list
    updateActivityList();
    
    // Refresh data every 30 seconds
    setInterval(() => {
        loadMarketData();
        loadDashboardData();
    }, 30000);
});

// Export functions
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initializeDashboard,
        loadUserData,
        loadDashboardData,
        quickBuyStock,
        quickSellStock,
        logout
    };
}
