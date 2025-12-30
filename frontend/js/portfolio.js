// Portfolio Management JavaScript
let portfolioData = {
    holdings: [],
    performance: {},
    watchlist: []
};

document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    if (!checkAuth()) {
        window.location.href = '../index.html';
        return;
    }
    
    // Load all portfolio data
    loadPortfolioData();
    
    // Set up event listeners
    setupEventListeners();
    
    // Start auto-refresh
    setInterval(loadPortfolioData, 30000); // Refresh every 30 seconds
});

async function loadPortfolioData() {
    try {
        // Load multiple data points in parallel
        const [userProfile, holdings, performance, transactions, watchlist] = await Promise.all([
            loadUserProfile(),
            loadHoldings(),
            loadPerformance(),
            loadTransactions(),
            loadWatchlist()
        ]);
        
        // Update UI with loaded data
        updatePortfolioSummary(userProfile, holdings, performance);
        updatePerformanceChart(performance);
        
    } catch (error) {
        console.error('Error loading portfolio data:', error);
        showToast('Failed to load portfolio data', 'error');
    }
}

async function loadUserProfile() {
    try {
        const response = await apiRequest('/auth/profile', 'GET', null, true);
        if (response.success) {
            return response.profile;
        }
    } catch (error) {
        console.error('Error loading user profile:', error);
    }
    return null;
}

async function loadHoldings() {
    try {
const response = await apiRequest('/portfolio/holdings', 'GET', null, true);
        if (response.success && response.holdings) {
            portfolioData.holdings = response.holdings;
            displayHoldings(response.holdings);
            return response.holdings;
        }
    } catch (error) {
        console.error('Error loading holdings:', error);
    }
    return [];
}

async function loadPerformance() {
    try {
const response = await apiRequest('/portfolio/summary', 'GET', null, true);
        if (response.success && response.performance) {
            portfolioData.performance = response.performance;
            return response.performance;
        }
    } catch (error) {
        console.error('Error loading performance:', error);
    }
    return {};
}

async function loadTransactions() {
    try {
const response = await apiRequest('/portfolio/transactions', 'GET', null, true);
        if (response.success && response.transactions) {
            displayTransactions(response.transactions);
            return response.transactions;
        }
    } catch (error) {
        console.error('Error loading transactions:', error);
    }
    return [];
}

async function loadWatchlist() {
    try {
        const response = await apiRequest('/portfolio/watchlist', 'GET', null, true);
        if (response.success && response.watchlist) {
            portfolioData.watchlist = response.watchlist;
            displayWatchlist(response.watchlist);
            return response.watchlist;
        }
    } catch (error) {
        console.error('Error loading watchlist:', error);
    }
    return [];
}

function updatePortfolioSummary(userProfile, holdings, performance) {
    if (userProfile) {
        document.getElementById('userName').textContent = userProfile.full_name || userProfile.username;
const balEl = document.getElementById('accountBalance');
        if (balEl) balEl.textContent = formatCurrency(userProfile.account_balance);
    }
    
    // Calculate portfolio value
    let totalValue = 0;
    let totalInvested = 0;
    let todayChange = 0;
    
    holdings.forEach(holding => {
        totalValue += holding.current_value;
        totalInvested += holding.invested_amount;
        todayChange += holding.day_change_amount;
    });
    
    const totalReturn = totalValue - totalInvested;
    const totalReturnPercent = totalInvested > 0 ? (totalReturn / totalInvested) * 100 : 0;
    
    // Update summary cards
    document.getElementById('totalValue').textContent = formatCurrency(totalValue);
    document.getElementById('totalInvested').textContent = formatCurrency(totalInvested);
    document.getElementById('totalReturns').textContent = formatCurrency(totalReturn);
document.getElementById('returnsPercent').textContent = `${totalReturnPercent >= 0 ? '+' : ''}${totalReturnPercent.toFixed(2)}%`;
    document.getElementById('returnsPercent').className = totalReturnPercent >= 0 ? 'positive' : 'negative';
    
document.getElementById('dayChange').textContent = formatCurrency(todayChange);
    document.getElementById('dayChangePercent').textContent = `${todayChange >= 0 ? '+' : ''}${((todayChange / (totalValue || 1)) * 100).toFixed(2)}%`;
    document.getElementById('dayChangePercent').className = todayChange >= 0 ? 'positive' : 'negative';
}

function displayHoldings(holdings) {
    const tbody = document.getElementById('holdingsTableBody');
    
    if (!holdings || holdings.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="text-center">No holdings in your portfolio</td></tr>';
        return;
    }
    
    tbody.innerHTML = holdings.map(holding => {
        const returns = holding.current_value - holding.invested_amount;
        const returnsPercent = (returns / holding.invested_amount) * 100;
        const returnsClass = returns >= 0 ? 'positive' : 'negative';
        const dayChangeClass = holding.day_change_percent >= 0 ? 'positive' : 'negative';
        
        return `
            <tr>
                <td><strong>${holding.symbol}</strong></td>
                <td>${holding.name}</td>
                <td>${holding.quantity}</td>
                <td>${formatCurrency(holding.avg_price)}</td>
                <td>${formatCurrency(holding.current_price)}</td>
                <td>${formatCurrency(holding.invested_amount)}</td>
                <td>${formatCurrency(holding.current_value)}</td>
                <td class="${returnsClass}">
                    ${formatCurrency(returns)}
                    <br>
                    <small>(${returnsPercent >= 0 ? '+' : ''}${returnsPercent.toFixed(2)}%)</small>
                </td>
                <td class="${dayChangeClass}">
                    ${holding.day_change_percent >= 0 ? '+' : ''}${holding.day_change_percent.toFixed(2)}%
                </td>
                <td>
                    <button class="btn-action buy" onclick="openTradeModal('${holding.symbol}', 'buy')">Add</button>
                    <button class="btn-action sell" onclick="openTradeModal('${holding.symbol}', 'sell')">Exit</button>
                </td>
            </tr>
        `;
    }).join('');
}

function displayTransactions(transactions) {
    const tbody = document.getElementById('transactionsTableBody');
    
    if (!transactions || transactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">No transactions yet</td></tr>';
        return;
    }
    
    tbody.innerHTML = transactions.slice(0, 10).map(transaction => {
        const typeClass = transaction.type === 'BUY' ? 'buy' : 'sell';
        const statusClass = transaction.status === 'COMPLETED' ? 'success' : 
                          transaction.status === 'PENDING' ? 'warning' : 'danger';
        
        return `
            <tr>
                <td>${new Date(transaction.date).toLocaleDateString()}</td>
                <td><span class="badge ${typeClass}">${transaction.type}</span></td>
                <td><strong>${transaction.symbol}</strong></td>
                <td>${transaction.quantity}</td>
                <td>${formatCurrency(transaction.price)}</td>
                <td>${formatCurrency(transaction.amount)}</td>
                <td><span class="badge ${statusClass}">${transaction.status}</span></td>
            </tr>
        `;
    }).join('');
}

function displayWatchlist(watchlist) {
    const container = document.getElementById('watchlistContainer');
    
    if (!watchlist || watchlist.length === 0) {
        container.innerHTML = `
            <div class="empty-watchlist">
                <p>Your watchlist is empty</p>
                <button class="btn btn-primary" onclick="window.location.href='trading.html'">
                    Add Stocks
                </button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = watchlist.map(stock => {
        const changeClass = stock.change_percent >= 0 ? 'positive' : 'negative';
        const changeSign = stock.change_percent >= 0 ? '+' : '';
        
        return `
            <div class="watchlist-item">
                <div class="watchlist-info">
                    <div class="watchlist-symbol">${stock.symbol}</div>
                    <div class="watchlist-name">${stock.name}</div>
                </div>
                <div class="watchlist-price">
                    <div class="current-price">${formatCurrency(stock.current_price)}</div>
                    <div class="price-change ${changeClass}">
                        ${changeSign}${stock.change_percent.toFixed(2)}%
                    </div>
                </div>
                <div class="watchlist-actions">
                    <button class="btn-icon" onclick="openTradeModal('${stock.symbol}', 'buy')" title="Buy">
                        <i class="fas fa-plus"></i>
                    </button>
                    <button class="btn-icon" onclick="removeFromWatchlist('${stock.symbol}')" title="Remove">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

async function addToWatchlist(symbol) {
    try {
        const response = await apiRequest('/portfolio/watchlist/add', 'POST', { symbol }, true);
        
        if (response.success) {
            showToast('Added to watchlist', 'success');
            loadWatchlist();
        } else {
            showToast(response.message || 'Failed to add to watchlist', 'error');
        }
    } catch (error) {
        showToast('Failed to add to watchlist', 'error');
    }
}

async function removeFromWatchlist(symbol) {
    try {
        const response = await apiRequest(`/portfolio/watchlist/remove/${symbol}`, 'DELETE', null, true);
        
        if (response.success) {
            showToast('Removed from watchlist', 'success');
            loadWatchlist();
        } else {
            showToast(response.message || 'Failed to remove from watchlist', 'error');
        }
    } catch (error) {
        showToast('Failed to remove from watchlist', 'error');
    }
}

function updatePerformanceChart(performance) {
    const ctx = document.getElementById('performanceChart').getContext('2d');
    
    // Sample data - in production, this would come from the backend
    const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    const data = performance.monthly_returns || [5, 8, -2, 12, 7, 15];
    
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Portfolio Returns (%)',
                data: data,
                backgroundColor: 'rgba(76, 175, 80, 0.1)',
                borderColor: 'rgba(76, 175, 80, 1)',
                borderWidth: 2,
                pointRadius: 4,
                pointBackgroundColor: '#fff',
                pointBorderColor: 'rgba(76, 175, 80, 1)',
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    padding: 12,
                    titleFont: {
                        size: 14
                    },
                    bodyFont: {
                        size: 13
                    },
                    callbacks: {
                        label: function(context) {
                            return 'Returns: ' + context.parsed.y + '%';
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        display: false
                    }
                },
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(0, 0, 0, 0.05)'
                    },
                    ticks: {
                        callback: function(value) {
                            return value + '%';
                        }
                    }
                }
            }
        }
    });
}

function showAssetAllocation() {
    const holdings = portfolioData.holdings;
    
    if (!holdings || holdings.length === 0) {
        showToast('No holdings to display', 'info');
        return;
    }
    
    // Calculate asset allocation
    const allocation = {};
    let totalValue = 0;
    
    holdings.forEach(holding => {
        const sector = holding.sector || 'Others';
        if (!allocation[sector]) {
            allocation[sector] = 0;
        }
        allocation[sector] += holding.current_value;
        totalValue += holding.current_value;
    });
    
    // Create pie chart
    const ctx = document.getElementById('allocationChart').getContext('2d');
    
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(allocation),
            datasets: [{
                data: Object.values(allocation),
                backgroundColor: [
                    '#FF6384',
                    '#36A2EB',
                    '#FFCE56',
                    '#4BC0C0',
                    '#9966FF',
                    '#FF9F40'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed;
                            const percentage = ((value / totalValue) * 100).toFixed(2);
                            return label + ': ' + formatCurrency(value) + ' (' + percentage + '%)';
                        }
                    }
                }
            }
        }
    });
    
    // Show modal
    document.getElementById('allocationModal').classList.add('show');
}

function closeAllocationModal() {
    document.getElementById('allocationModal').classList.remove('show');
}

function filterTransactions(type) {
    // Update filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Filter and reload transactions
    loadTransactions(type);
}

function exportPortfolio() {
    const holdings = portfolioData.holdings;
    
    if (!holdings || holdings.length === 0) {
        showToast('No data to export', 'info');
        return;
    }
    
    // Create CSV content
    let csvContent = 'Symbol,Name,Quantity,Avg Price,Current Price,Invested,Current Value,Returns,Returns %\n';
    
    holdings.forEach(holding => {
        const returns = holding.current_value - holding.invested_amount;
        const returnsPercent = (returns / holding.invested_amount) * 100;
        
        csvContent += `${holding.symbol},${holding.name},${holding.quantity},${holding.avg_price},${holding.current_price},${holding.invested_amount},${holding.current_value},${returns},${returnsPercent.toFixed(2)}\n`;
    });
    
    // Download CSV
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    
    showToast('Portfolio exported successfully', 'success');
}

function setupEventListeners() {
    // Search functionality
    const searchInput = document.getElementById('portfolioSearch');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase();
            filterHoldings(query);
        });
    }
    
    // Tab switching
    document.querySelectorAll('.portfolio-tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            switchPortfolioTab(e.target.dataset.tab);
        });
    });
}

function switchPortfolioTab(tab) {
    // Update tab buttons
    document.querySelectorAll('.portfolio-tab').forEach(t => {
        t.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    
    // Show/hide sections
    document.querySelectorAll('.portfolio-section').forEach(section => {
        section.style.display = 'none';
    });
    document.getElementById(`${tab}-section`).style.display = 'block';
}

function filterHoldings(query) {
    const holdings = portfolioData.holdings;
    
    if (!query) {
        displayHoldings(holdings);
        return;
    }
    
    const filtered = holdings.filter(holding => 
        holding.symbol.toLowerCase().includes(query) ||
        holding.name.toLowerCase().includes(query)
    );
    
    displayHoldings(filtered);
}

// Trade modal functions (similar to trading.js but integrated with portfolio)
async function openTradeModal(symbol, type) {
    // This would open a trade modal similar to the one in trading.js
    // For now, redirect to trading page with pre-selected stock
    window.location.href = `trading.html?symbol=${symbol}&action=${type}`;
}

// Initialize tooltips
function initTooltips() {
    const tooltips = document.querySelectorAll('[data-tooltip]');
    tooltips.forEach(element => {
        element.addEventListener('mouseenter', showTooltip);
        element.addEventListener('mouseleave', hideTooltip);
    });
}

function showTooltip(e) {
    const tooltip = document.createElement('div');
    tooltip.className = 'tooltip';
    tooltip.textContent = e.target.dataset.tooltip;
    document.body.appendChild(tooltip);
    
    const rect = e.target.getBoundingClientRect();
    tooltip.style.top = `${rect.top - tooltip.offsetHeight - 5}px`;
    tooltip.style.left = `${rect.left + (rect.width - tooltip.offsetWidth) / 2}px`;
}

function hideTooltip() {
    const tooltip = document.querySelector('.tooltip');
    if (tooltip) {
        tooltip.remove();
    }
}
