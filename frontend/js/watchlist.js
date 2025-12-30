// Watchlist functionality
const API_BASE_URL = 'http://127.0.0.1:5000/api';

// Sample watchlist data
const sampleWatchlist = [
    { symbol: 'WIPRO', name: 'Wipro Limited', price: 445.30, change: 6.20, changePercent: 1.41, addedDate: '2024-01-15' },
    { symbol: 'TATAMOTORS', name: 'Tata Motors', price: 645.80, change: 12.40, changePercent: 1.96, addedDate: '2024-01-14' },
    { symbol: 'SUNPHARMA', name: 'Sun Pharmaceutical', price: 1165.25, change: -18.90, changePercent: -1.60, addedDate: '2024-01-13' },
    { symbol: 'DRREDDY', name: 'Dr. Reddy\'s Labs', price: 5420.60, change: 68.40, changePercent: 1.28, addedDate: '2024-01-12' },
    { symbol: 'BAJFINANCE', name: 'Bajaj Finance', price: 7250.40, change: -45.20, changePercent: -0.62, addedDate: '2024-01-11' }
];

// Initialize watchlist
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('watchlist')) {
        initializeWatchlist();
    }
});

async function initializeWatchlist() {
    // Check authentication
    if (!checkAuth()) {
        window.location.href = '/index.html';
        return;
    }
    
    // Load user data
    await loadUserData();
    
    // Load watchlist
    await loadWatchlist();
    
    // Setup search
    setupSearch();
    
    // Auto-refresh prices
    setInterval(refreshPrices, 30000); // Refresh every 30 seconds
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
            
            if (document.getElementById('userName')) {
                document.getElementById('userName').textContent = userData.username || 'User';
            }
            if (document.getElementById('accountBalance')) {
                document.getElementById('accountBalance').textContent = `₹${(userData.account_balance || 0).toLocaleString('en-IN')}`;
            }
        }
    } catch (error) {
        console.error('Error loading user data:', error);
    }
}

// Load watchlist
async function loadWatchlist() {
    try {
        const response = await fetch(`${API_BASE_URL}/portfolio/watchlist`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            // Build index map for deletion by symbol
            window._watchIndex = {};
            (data.watchlist || []).forEach(item => { window._watchIndex[item.symbol] = item.id; });
            displayWatchlist(data.watchlist || []);
        } else {
            displayWatchlist(sampleWatchlist);
        }
    } catch (error) {
        console.error('Error loading watchlist:', error);
        displayWatchlist(sampleWatchlist);
    }
}

// Display watchlist
function displayWatchlist(items) {
    const container = document.getElementById('watchlistContainer');
    if (!container) return;
    
    if (!items || items.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-star" style="font-size: 48px; color: #ccc; margin-bottom: 20px;"></i>
                <h3>Your watchlist is empty</h3>
                <p>Add stocks to your watchlist to track them</p>
                <button class="btn-primary" onclick="window.location.href='/pages/trading.html'">Browse Stocks</button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = `
        <div class="watchlist-grid">
            ${items.map(item => {
                const name = item.name || item.asset_name || item.symbol;
                const price = item.current_price ?? item.price ?? 0;
                const change = item.change ?? 0;
                const changePct = item.change_percent ?? item.changePercent ?? 0;
                const added = item.added_date || item.addedDate;
                return `
                <div class="watchlist-card">
                    <div class="watchlist-header">
                        <div>
                            <h3>${item.symbol}</h3>
                            <p class="stock-name">${name}</p>
                        </div>
                        <button class="btn-remove" onclick="removeFromWatchlist('${item.symbol}')" title="Remove from watchlist">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div class="watchlist-body">
                        <div class="price-info">
                            <span class="current-price">₹${Number(price).toFixed(2)}</span>
                            <span class="price-change ${change >= 0 ? 'positive' : 'negative'}">
                                ${change >= 0 ? '▲' : '▼'} ${Math.abs(Number(change)).toFixed(2)} (${changePct >= 0 ? '+' : ''}${Number(changePct).toFixed(2)}%)
                            </span>
                        </div>
                        <div class="watchlist-actions">
                            <button class="btn-buy" onclick="buyStock('${item.symbol}', '${name}', ${price})">Buy</button>
                            <button class="btn-chart" onclick="viewChart('${item.symbol}')" title="View Chart">
                                <i class="fas fa-chart-line"></i>
                            </button>
                            <button class="btn-alert" onclick="setAlert('${item.symbol}')" title="Set Alert">
                                <i class="fas fa-bell"></i>
                            </button>
                        </div>
                    </div>
                    <div class="watchlist-footer">
                        <small>Added: ${added ? new Date(added).toLocaleDateString() : '-'}</small>
                    </div>
                </div>`;
            }).join('')}
        </div>
    `;
}

// Remove from watchlist
async function removeFromWatchlist(symbol) {
    if (!confirm(`Remove ${symbol} from watchlist?`)) return;
    try {
        const id = (window._watchIndex && window._watchIndex[symbol]) ? window._watchIndex[symbol] : null;
        if (!id) {
            showToast('Could not find watchlist item ID', 'error');
            return;
        }
        const response = await fetch(`${API_BASE_URL}/portfolio/watchlist/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            }
        });
        if (response.ok) {
            showToast(`${symbol} removed from watchlist`, 'success');
            loadWatchlist();
        } else {
            const err = await response.json().catch(()=>({}));
            showToast(err.message || 'Failed to remove from watchlist', 'error');
        }
    } catch (error) {
        console.error('Error removing from watchlist:', error);
        showToast('Failed to remove from watchlist', 'error');
    }
}

// Buy stock
function buyStock(symbol, name, price) {
    // Store in session storage for trading page
    sessionStorage.setItem('tradingAction', JSON.stringify({
        action: 'buy',
        symbol,
        name,
        price
    }));
    
    window.location.href = '/pages/trading.html';
}

// View chart
function viewChart(symbol) {
    // In a real app, this would open a detailed chart view
    alert(`Opening chart for ${symbol}`);
}

// Set price alert
function setAlert(symbol) {
    const targetPrice = prompt(`Set alert price for ${symbol}:`);
    if (targetPrice && !isNaN(targetPrice)) {
        // Save alert
        showToast(`Alert set for ${symbol} at ₹${targetPrice}`, 'success');
    }
}

// Setup search
function setupSearch() {
    const searchInput = document.getElementById('searchWatchlist');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            const query = e.target.value.toLowerCase();
            filterWatchlist(query);
        });
    }
}

// Filter watchlist
function filterWatchlist(query) {
    const cards = document.querySelectorAll('.watchlist-card');
    cards.forEach(card => {
        const symbol = card.querySelector('h3').textContent.toLowerCase();
        const name = card.querySelector('.stock-name').textContent.toLowerCase();
        
        if (symbol.includes(query) || name.includes(query)) {
            card.style.display = '';
        } else {
            card.style.display = 'none';
        }
    });
}

// Refresh prices
async function refreshPrices() {
    // In a real app, this would fetch updated prices
    console.log('Refreshing prices...');
    
    // Simulate price updates
    const cards = document.querySelectorAll('.watchlist-card');
    cards.forEach(card => {
        const priceElement = card.querySelector('.current-price');
        const changeElement = card.querySelector('.price-change');
        
        // Simulate small price changes
        const currentPrice = parseFloat(priceElement.textContent.replace('₹', ''));
        const change = (Math.random() - 0.5) * 10;
        const newPrice = currentPrice + change;
        const changePercent = (change / currentPrice) * 100;
        
        priceElement.textContent = `₹${newPrice.toFixed(2)}`;
        changeElement.textContent = `${change >= 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(2)} (${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(2)}%)`;
        changeElement.className = `price-change ${change >= 0 ? 'positive' : 'negative'}`;
    });
}

// Export watchlist
function exportWatchlist() {
    const csv = 'Symbol,Name,Price,Change,Change %,Added Date\n' +
        sampleWatchlist.map(item => 
            `${item.symbol},${item.name},${item.price},${item.change},${item.changePercent},${item.addedDate}`
        ).join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'watchlist.csv';
    a.click();
    window.URL.revokeObjectURL(url);
}

// Export functions
window.removeFromWatchlist = removeFromWatchlist;
window.buyStock = buyStock;
window.viewChart = viewChart;
window.setAlert = setAlert;
window.exportWatchlist = exportWatchlist;
