// Trading functionality with proper API integration
const API_BASE_URL = 'http://127.0.0.1:5000/api';

// Global variables
let currentStockData = null;
let selectedOrderType = 'market';
let selectedAssetType = 'stock';

// Initialize trading page
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    if (!localStorage.getItem('access_token')) {
        window.location.href = '/index.html';
        return;
    }
    
    initializeTradingPage();
    loadMarketData();
    setupEventListeners();
});

function initializeTradingPage() {
    // Set up asset type tabs
    const assetTabs = document.querySelectorAll('.asset-tab');
    assetTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            assetTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            selectedAssetType = tab.dataset.asset;
            loadAssetData(selectedAssetType);
        });
    });
    
    // Update user balance
    updateUserBalance();
}

function setupEventListeners() {
    // Search functionality
    const searchInput = document.getElementById('stockSearch');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(searchStocks, 500));
    }
    
    // Order type selection
    const orderTypeButtons = document.querySelectorAll('.order-type-btn');
    orderTypeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            orderTypeButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            selectedOrderType = btn.dataset.type;
            updateOrderForm(selectedOrderType);
        });
    });
    
    // Buy/Sell forms
    const buyForm = document.getElementById('buyForm');
    if (buyForm) {
        buyForm.addEventListener('submit', handleBuyOrder);
    }
    
    const sellForm = document.getElementById('sellForm');
    if (sellForm) {
        sellForm.addEventListener('submit', handleSellOrder);
    }
    
    // Quantity input
    const quantityInputs = document.querySelectorAll('.quantity-input');
    quantityInputs.forEach(input => {
        input.addEventListener('input', calculateOrderTotal);
    });
}

async function updateUserBalance() {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/profile`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            const userData = data.profile || data;
            
            // Update balance display
            const balanceElements = document.querySelectorAll('.user-balance');
            balanceElements.forEach(el => {
                el.textContent = `₹${(userData.account_balance || 0).toLocaleString('en-IN')}`;
            });
            
            // Store user data
            localStorage.setItem('user_data', JSON.stringify(userData));
        }
    } catch (error) {
        console.error('Error fetching user balance:', error);
    }
}

async function searchStocks(event) {
    const query = event.target.value.trim();
    
    if (query.length < 2) {
        document.getElementById('searchResults').innerHTML = '';
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/trading/search?q=${encodeURIComponent(query)}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            displaySearchResults(data.results || []);
        }
    } catch (error) {
        console.error('Error searching stocks:', error);
        showNotification('Failed to search stocks', 'error');
    }
}

function displaySearchResults(results) {
    const resultsContainer = document.getElementById('searchResults');
    
    if (results.length === 0) {
        resultsContainer.innerHTML = '<div class="no-results">No stocks found</div>';
        return;
    }
    
    resultsContainer.innerHTML = results.map(stock => `
        <div class="search-result-item" onclick="selectStock('${stock.symbol}', '${stock.name}', ${stock.current_price})">
            <div class="stock-info">
                <span class="stock-symbol">${stock.symbol}</span>
                <span class="stock-name">${stock.name}</span>
            </div>
            <div class="stock-price">
                <span class="price">₹${stock.current_price.toFixed(2)}</span>
                <span class="change ${stock.change >= 0 ? 'positive' : 'negative'}">
                    ${stock.change >= 0 ? '+' : ''}${stock.change.toFixed(2)}%
                </span>
            </div>
        </div>
    `).join('');
}

function selectStock(symbol, name, price) {
    currentStockData = { symbol, name, price };
    
    // Update selected stock display
    document.getElementById('selectedStock').innerHTML = `
        <div class="selected-stock-info">
            <h3>${symbol}</h3>
            <p>${name}</p>
            <div class="stock-price-display">
                <span class="current-price">₹${price.toFixed(2)}</span>
            </div>
        </div>
    `;
    
    // Update form fields
    document.querySelectorAll('.stock-symbol-input').forEach(input => {
        input.value = symbol;
    });
    
    document.querySelectorAll('.stock-price-input').forEach(input => {
        input.value = price.toFixed(2);
    });
    
    // Clear search
    document.getElementById('stockSearch').value = '';
    document.getElementById('searchResults').innerHTML = '';
    
    // Show trading forms
    document.getElementById('tradingForms').style.display = 'block';
    
    // Calculate totals
    calculateOrderTotal();
}

function calculateOrderTotal() {
    const buyQuantity = document.getElementById('buyQuantity')?.value || 0;
    const sellQuantity = document.getElementById('sellQuantity')?.value || 0;
    
    if (currentStockData) {
        const buyTotal = buyQuantity * currentStockData.price;
        const sellTotal = sellQuantity * currentStockData.price;
        
        document.getElementById('buyTotal').textContent = `₹${buyTotal.toFixed(2)}`;
        document.getElementById('sellTotal').textContent = `₹${sellTotal.toFixed(2)}`;
        
        // Check if user has sufficient balance
        const userData = JSON.parse(localStorage.getItem('user_data') || '{}');
        const balance = userData.account_balance || 0;
        
        if (buyTotal > balance) {
            document.getElementById('buyError').textContent = 'Insufficient balance';
            document.getElementById('buyButton').disabled = true;
        } else {
            document.getElementById('buyError').textContent = '';
            document.getElementById('buyButton').disabled = false;
        }
    }
}

async function handleBuyOrder(event) {
    event.preventDefault();
    
    if (!currentStockData) {
        showNotification('Please select a stock first', 'error');
        return;
    }
    
    const quantity = parseInt(document.getElementById('buyQuantity').value);
    
    if (quantity <= 0) {
        showNotification('Please enter a valid quantity', 'error');
        return;
    }
    
    const orderData = {
        symbol: currentStockData.symbol,
        quantity: quantity,
        order_type: selectedOrderType,
        price: selectedOrderType === 'limit' ? parseFloat(document.getElementById('buyLimitPrice')?.value) : null
    };
    
    try {
        showLoading();
        
        const response = await fetch(`${API_BASE_URL}/trading/buy`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            },
            body: JSON.stringify(orderData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showNotification(`Successfully bought ${quantity} shares of ${currentStockData.symbol}`, 'success');
            
            // Reset form
            document.getElementById('buyForm').reset();
            
            // Update balance
            updateUserBalance();
            
            // Update positions
            loadUserPositions();
            
            // Show order details
            showOrderConfirmation(result.order);
        } else {
            showNotification(result.error || 'Failed to place buy order', 'error');
        }
    } catch (error) {
        console.error('Error placing buy order:', error);
        showNotification('Failed to place buy order. Please try again.', 'error');
    } finally {
        hideLoading();
    }
}

async function handleSellOrder(event) {
    event.preventDefault();
    
    if (!currentStockData) {
        showNotification('Please select a stock first', 'error');
        return;
    }
    
    const quantity = parseInt(document.getElementById('sellQuantity').value);
    
    if (quantity <= 0) {
        showNotification('Please enter a valid quantity', 'error');
        return;
    }
    
    const orderData = {
        symbol: currentStockData.symbol,
        quantity: quantity,
        order_type: selectedOrderType,
        price: selectedOrderType === 'limit' ? parseFloat(document.getElementById('sellLimitPrice')?.value) : null
    };
    
    try {
        showLoading();
        
        const response = await fetch(`${API_BASE_URL}/trading/sell`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            },
            body: JSON.stringify(orderData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showNotification(`Successfully sold ${quantity} shares of ${currentStockData.symbol}`, 'success');
            
            // Reset form
            document.getElementById('sellForm').reset();
            
            // Update balance
            updateUserBalance();
            
            // Update positions
            loadUserPositions();
            
            // Show order details
            showOrderConfirmation(result.order);
        } else {
            showNotification(result.error || 'Failed to place sell order', 'error');
        }
    } catch (error) {
        console.error('Error placing sell order:', error);
        showNotification('Failed to place sell order. Please try again.', 'error');
    } finally {
        hideLoading();
    }
}

async function loadUserPositions() {
    try {
        const response = await fetch(`${API_BASE_URL}/portfolio/holdings`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            displayUserPositions(data.holdings || []);
        }
    } catch (error) {
        console.error('Error loading positions:', error);
    }
}

function displayUserPositions(positions) {
    const container = document.getElementById('userPositions');
    if (!container) return;
    
    if (positions.length === 0) {
        container.innerHTML = '<div class="no-positions">No positions yet</div>';
        return;
    }
    
    container.innerHTML = `
        <table class="positions-table">
            <thead>
                <tr>
                    <th>Symbol</th>
                    <th>Quantity</th>
                    <th>Avg. Price</th>
                    <th>Current Price</th>
                    <th>P&L</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${positions.map(position => `
                    <tr>
                        <td>${position.asset_symbol}</td>
                        <td>${position.quantity}</td>
                        <td>₹${position.average_price.toFixed(2)}</td>
                        <td>₹${position.current_price.toFixed(2)}</td>
                        <td class="${position.unrealized_pnl >= 0 ? 'positive' : 'negative'}">
                            ₹${Math.abs(position.unrealized_pnl).toFixed(2)}
                            (${position.unrealized_pnl_percentage.toFixed(2)}%)
                        </td>
                        <td>
                            <button class="btn-sm btn-sell" onclick="quickSell('${position.asset_symbol}', ${position.quantity})">
                                Sell
                            </button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

async function loadMarketData() {
    try {
        const response = await fetch(`${API_BASE_URL}/trading/market-data`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            displayMarketData(data);
        }
    } catch (error) {
        console.error('Error loading market data:', error);
    }
}

function displayMarketData(data) {
    // Update market indices
    if (data.indices) {
        document.getElementById('niftyValue').textContent = data.indices.nifty50 || '0';
        document.getElementById('sensexValue').textContent = data.indices.sensex || '0';
    }
    
    // Display top gainers
    if (data.top_gainers && data.top_gainers.length > 0) {
        const gainersContainer = document.getElementById('topGainers');
        if (gainersContainer) {
            gainersContainer.innerHTML = data.top_gainers.map(stock => `
                <div class="stock-card gainer" onclick="selectStock('${stock.symbol}', '${stock.name}', ${stock.price})">
                    <div class="stock-symbol">${stock.symbol}</div>
                    <div class="stock-price">₹${stock.price.toFixed(2)}</div>
                    <div class="stock-change positive">+${stock.change.toFixed(2)}%</div>
                </div>
            `).join('');
        }
    }
    
    // Display top losers
    if (data.top_losers && data.top_losers.length > 0) {
        const losersContainer = document.getElementById('topLosers');
        if (losersContainer) {
            losersContainer.innerHTML = data.top_losers.map(stock => `
                <div class="stock-card loser" onclick="selectStock('${stock.symbol}', '${stock.name}', ${stock.price})">
                    <div class="stock-symbol">${stock.symbol}</div>
                    <div class="stock-price">₹${stock.price.toFixed(2)}</div>
                    <div class="stock-change negative">${stock.change.toFixed(2)}%</div>
                </div>
            `).join('');
        }
    }
}

function showOrderConfirmation(order) {
    const modal = document.createElement('div');
    modal.className = 'order-confirmation-modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>Order Confirmation</h2>
            <div class="order-details">
                <p><strong>Order ID:</strong> ${order.order_id}</p>
                <p><strong>Symbol:</strong> ${order.symbol}</p>
                <p><strong>Type:</strong> ${order.transaction_type}</p>
                <p><strong>Quantity:</strong> ${order.quantity}</p>
                <p><strong>Price:</strong> ₹${order.price.toFixed(2)}</p>
                <p><strong>Total:</strong> ₹${order.total_amount.toFixed(2)}</p>
                <p><strong>Status:</strong> <span class="status-${order.status.toLowerCase()}">${order.status}</span></p>
            </div>
            <button onclick="closeOrderConfirmation()">Close</button>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function closeOrderConfirmation() {
    const modal = document.querySelector('.order-confirmation-modal');
    if (modal) {
        modal.remove();
    }
}

function quickSell(symbol, maxQuantity) {
    selectStock(symbol, '', 0); // We'll fetch the current price
    document.getElementById('sellQuantity').value = maxQuantity;
    document.getElementById('sellQuantity').max = maxQuantity;
    
    // Switch to sell tab
    document.querySelector('[data-tab="sell"]').click();
}

function updateOrderForm(orderType) {
    const limitPriceInputs = document.querySelectorAll('.limit-price-input');
    
    if (orderType === 'limit') {
        limitPriceInputs.forEach(input => {
            input.style.display = 'block';
            input.required = true;
        });
    } else {
        limitPriceInputs.forEach(input => {
            input.style.display = 'none';
            input.required = false;
        });
    }
}

// Utility functions
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

function showLoading() {
    const loader = document.getElementById('loadingOverlay');
    if (loader) {
        loader.style.display = 'flex';
    }
}

function hideLoading() {
    const loader = document.getElementById('loadingOverlay');
    if (loader) {
        loader.style.display = 'none';
    }
}

// Export functions for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        searchStocks,
        handleBuyOrder,
        handleSellOrder,
        loadUserPositions,
        loadMarketData
    };
}
