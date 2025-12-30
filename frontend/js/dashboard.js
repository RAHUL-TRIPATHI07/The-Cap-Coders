// Dashboard JavaScript - Full Backend Integration
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    if (!checkAuth()) {
        window.location.href = '../index.html';
        return;
    }
    
    // Load all dashboard data
    loadDashboardData();
    
    // Initialize charts
    initializeCharts();
    
    // Set up real-time updates
    startRealTimeUpdates();
});

async function loadDashboardData() {
    // Load user data
    await loadUserData();
    
    // Load portfolio summary
    await loadPortfolioSummary();
    
    // Load market overview
    await loadMarketOverview();
    
    // Load recent transactions
    await loadRecentTransactions();
}

async function loadUserData() {
    const userData = getUserData();
    if (userData) {
        document.getElementById('userName').textContent = userData.full_name || userData.username;
        document.getElementById('userBalance').textContent = formatCurrency(userData.account_balance || 1000000);
        document.getElementById('accountBalance').textContent = formatCurrency(userData.account_balance || 1000000);
    }
    
    // Fetch updated user profile
    try {
        const response = await apiRequest('/auth/profile', 'GET', null, true);
        if (response.success) {
            saveUserData(response.profile);
            document.getElementById('userName').textContent = response.profile.full_name || response.profile.username;
            document.getElementById('userBalance').textContent = formatCurrency(response.profile.account_balance);
            document.getElementById('accountBalance').textContent = formatCurrency(response.profile.account_balance);
        }
    } catch (error) {
        console.error('Error loading user data:', error);
    }
}

async function loadPortfolioSummary() {
    try {
        const response = await apiRequest('/analysis/portfolio/summary', 'GET', null, true);
        
        if (response.success && response.portfolio) {
            const portfolio = response.portfolio;
            
            // Update stats cards
            document.getElementById('totalInvested').textContent = formatCurrency(portfolio.total_invested);
            document.getElementById('currentValue').textContent = formatCurrency(portfolio.current_value);
            document.getElementById('totalPnL').textContent = formatCurrency(portfolio.total_pnl);
            
            // Update percentage changes
            const investedChange = document.getElementById('investedChange');
            const valueChange = document.getElementById('valueChange');
            const pnlChange = document.getElementById('pnlChange');
            
            if (portfolio.total_pnl_percentage >= 0) {
                pnlChange.textContent = `+${portfolio.total_pnl_percentage.toFixed(2)}%`;
                pnlChange.classList.add('positive');
                pnlChange.classList.remove('negative');
            } else {
                pnlChange.textContent = `${portfolio.total_pnl_percentage.toFixed(2)}%`;
                pnlChange.classList.add('negative');
                pnlChange.classList.remove('positive');
            }
            
            // Load holdings table
            loadHoldingsTable(portfolio.holdings);
            
            // Update charts with portfolio data
            updatePortfolioChart(portfolio);
        }
    } catch (error) {
        console.error('Error loading portfolio summary:', error);
    }
}

function loadHoldingsTable(holdings) {
    const tableBody = document.getElementById('holdingsTable');
    
    if (!holdings || holdings.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="8" class="text-center">No holdings yet. Start trading!</td></tr>';
        return;
    }
    
    // Show top 5 holdings
    const topHoldings = holdings.slice(0, 5);
    
    tableBody.innerHTML = topHoldings.map(holding => {
        const pnlClass = holding.unrealized_pnl >= 0 ? 'positive' : 'negative';
        const pnlSign = holding.unrealized_pnl >= 0 ? '+' : '';
        
        return `
            <tr>
                <td><strong>${holding.asset_symbol}</strong></td>
                <td>${holding.asset_name || holding.asset_symbol}</td>
                <td>${holding.quantity.toFixed(2)}</td>
                <td>${formatCurrency(holding.average_price)}</td>
                <td>${formatCurrency(holding.current_price)}</td>
                <td class="${pnlClass}">${pnlSign}${formatCurrency(holding.unrealized_pnl)}</td>
                <td class="${pnlClass}">${pnlSign}${holding.unrealized_pnl_percentage.toFixed(2)}%</td>
                <td>
                    <button class="btn-sm btn-primary" onclick="viewAsset('${holding.asset_symbol}')">View</button>
                </td>
            </tr>
        `;
    }).join('');
}

function initializeCharts() {
    // Portfolio Performance Chart
    const portfolioCtx = document.getElementById('portfolioChart').getContext('2d');
    window.portfolioChart = new Chart(portfolioCtx, {
        type: 'line',
        data: {
            labels: generateDateLabels(30),
            datasets: [{
                label: 'Portfolio Value',
                data: generateSampleData(30, 1000000, 1050000),
                borderColor: '#4CAF50',
                backgroundColor: 'rgba(76, 175, 80, 0.1)',
                borderWidth: 2,
                tension: 0.4,
                fill: true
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
                    callbacks: {
                        label: function(context) {
                            return 'Value: ' + formatCurrency(context.raw);
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    },
                    ticks: {
                        color: '#b0b0b0'
                    }
                },
                y: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    },
                    ticks: {
                        color: '#b0b0b0',
                        callback: function(value) {
                            return formatCurrency(value);
                        }
                    }
                }
            }
        }
    });
    
    // Asset Allocation Chart
    const allocationCtx = document.getElementById('allocationChart').getContext('2d');
    window.allocationChart = new Chart(allocationCtx, {
        type: 'doughnut',
        data: {
            labels: ['Stocks', 'Mutual Funds', 'FD', 'Bonds', 'Cash'],
            datasets: [{
                data: [0, 0, 0, 0, 100],
                backgroundColor: [
                    '#4CAF50',
                    '#2196F3',
                    '#ff9800',
                    '#9c27b0',
                    '#607d8b'
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#b0b0b0',
                        padding: 15
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.label + ': ' + context.parsed + '%';
                        }
                    }
                }
            }
        }
    });
}

async function updatePortfolioChart(portfolio) {
    // Update allocation chart based on actual portfolio data
    if (window.allocationChart && portfolio.holdings && portfolio.holdings.length > 0) {
        const allocation = calculateAssetAllocation(portfolio.holdings);
        
        window.allocationChart.data.labels = Object.keys(allocation);
        window.allocationChart.data.datasets[0].data = Object.values(allocation);
        window.allocationChart.update();
    }
}

function calculateAssetAllocation(holdings) {
    const allocation = {};
    let totalValue = 0;
    
    // Calculate total value and group by asset type
    holdings.forEach(holding => {
        const value = holding.current_value || 0;
        totalValue += value;
        
        if (!allocation[holding.asset_type]) {
            allocation[holding.asset_type] = 0;
        }
        allocation[holding.asset_type] += value;
    });
    
    // Convert to percentages
    const percentages = {};
    Object.keys(allocation).forEach(type => {
        percentages[type] = ((allocation[type] / totalValue) * 100).toFixed(2);
    });
    
    return percentages;
}

async function loadRecentTransactions() {
    try {
        const response = await apiRequest('/portfolio/transactions?limit=5', 'GET', null, true);
        
        if (response.success && response.transactions) {
            displayRecentTransactions(response.transactions);
        }
    } catch (error) {
        console.error('Error loading recent transactions:', error);
    }
}

function displayRecentTransactions(transactions) {
    const container = document.getElementById('recentTransactions');
    if (!container) return;
    
    if (!transactions || transactions.length === 0) {
        container.innerHTML = '<p class="text-center">No recent transactions</p>';
        return;
    }
    
    container.innerHTML = transactions.map(txn => {
        const typeClass = txn.transaction_type === 'BUY' ? 'buy' : 'sell';
        return `
            <div class="transaction-item">
                <span class="transaction-type ${typeClass}">${txn.transaction_type}</span>
                <span class="transaction-symbol">${txn.asset_symbol}</span>
                <span class="transaction-qty">${txn.quantity} @ ${formatCurrency(txn.price)}</span>
                <span class="transaction-amount">${formatCurrency(txn.net_amount)}</span>
            </div>
        `;
    }).join('');
}

function startRealTimeUpdates() {
    // Update market data every 10 seconds
    setInterval(loadMarketOverview, 10000);
    
    // Update portfolio every 30 seconds
    setInterval(loadPortfolioSummary, 30000);
}

async function loadMarketOverview() {
    // This would fetch real market data
    // For now, using static data with random changes
    const marketData = [
        { name: 'NIFTY 50', value: 19783.40, change: 147.20, changePercent: 0.75 },
        { name: 'SENSEX', value: 66988.44, change: 495.19, changePercent: 0.74 },
        { name: 'BANK NIFTY', value: 44532.00, change: -123.45, changePercent: -0.28 },
        { name: 'NIFTY IT', value: 31234.50, change: 234.50, changePercent: 0.76 }
    ];
    
    // Add some randomness to simulate live data
    marketData.forEach(index => {
        const randomChange = (Math.random() - 0.5) * 100;
        index.change += randomChange;
        index.changePercent = (index.change / index.value) * 100;
    });
    
    // Update market cards
    const marketCards = document.querySelectorAll('.market-card');
    marketCards.forEach((card, index) => {
        if (marketData[index]) {
            const data = marketData[index];
            const valueEl = card.querySelector('.market-value');
            const changeEl = card.querySelector('.market-change');
            
            if (valueEl) {
                valueEl.textContent = (data.value + data.change).toFixed(2);
            }
            
            if (changeEl) {
                const sign = data.change >= 0 ? '+' : '';
                changeEl.textContent = `${sign}${data.change.toFixed(2)} (${sign}${data.changePercent.toFixed(2)}%)`;
                changeEl.className = `market-change ${data.change >= 0 ? 'positive' : 'negative'}`;
            }
        }
    });
}

function generateDateLabels(days) {
    const labels = [];
    const today = new Date();
    
    for (let i = days - 1; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        labels.push(date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }));
    }
    
    return labels;
}

function generateSampleData(points, min, max) {
    const data = [];
    let current = min;
    
    for (let i = 0; i < points; i++) {
        current += (Math.random() - 0.4) * ((max - min) / points);
        current = Math.max(min * 0.9, Math.min(max * 1.1, current));
        data.push(current);
    }
    
    return data;
}

function viewAsset(symbol) {
    // Navigate to analysis page with the asset symbol
    window.location.href = `analysis.html?symbol=${symbol}`;
}

// Auto-refresh portfolio data every 30 seconds
setInterval(() => {
    loadPortfolioSummary();
    loadMarketOverview();
}, 30000);
