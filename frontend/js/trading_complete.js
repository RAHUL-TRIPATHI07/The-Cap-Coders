// Complete Trading functionality with stock display
const API_BASE_URL = 'http://127.0.0.1:5000/api';

// Sample stocks data for display
const sampleStocks = [
    { symbol: 'RELIANCE', name: 'Reliance Industries', price: 2456.50, change: 23.45, changePercent: 0.96, volume: '2.3M', marketCap: '16.5T', sector: 'energy' },
    { symbol: 'TCS', name: 'Tata Consultancy Services', price: 3580.75, change: -15.20, changePercent: -0.42, volume: '1.8M', marketCap: '13.2T', sector: 'tech' },
    { symbol: 'HDFCBANK', name: 'HDFC Bank', price: 1625.30, change: 12.10, changePercent: 0.75, volume: '3.5M', marketCap: '9.8T', sector: 'banking' },
    { symbol: 'INFY', name: 'Infosys', price: 1482.90, change: 28.30, changePercent: 1.94, volume: '4.2M', marketCap: '6.1T', sector: 'tech' },
    { symbol: 'ICICIBANK', name: 'ICICI Bank', price: 985.45, change: -8.75, changePercent: -0.88, volume: '5.1M', marketCap: '6.9T', sector: 'banking' },
    { symbol: 'BHARTIARTL', name: 'Bharti Airtel', price: 892.60, change: 18.90, changePercent: 2.16, volume: '2.8M', marketCap: '5.3T', sector: 'telecom' },
    { symbol: 'ITC', name: 'ITC Limited', price: 445.20, change: 3.45, changePercent: 0.78, volume: '8.9M', marketCap: '5.5T', sector: 'fmcg' },
    { symbol: 'KOTAKBANK', name: 'Kotak Mahindra Bank', price: 1785.90, change: -22.35, changePercent: -1.24, volume: '1.2M', marketCap: '3.5T', sector: 'banking' },
    { symbol: 'LT', name: 'Larsen & Toubro', price: 3215.75, change: 45.80, changePercent: 1.44, volume: '1.5M', marketCap: '4.5T', sector: 'infrastructure' },
    { symbol: 'WIPRO', name: 'Wipro', price: 445.30, change: 6.20, changePercent: 1.41, volume: '3.2M', marketCap: '2.4T', sector: 'tech' },
    { symbol: 'AXISBANK', name: 'Axis Bank', price: 1125.50, change: 14.75, changePercent: 1.33, volume: '4.1M', marketCap: '3.5T', sector: 'banking' },
    { symbol: 'MARUTI', name: 'Maruti Suzuki', price: 10850.40, change: -125.60, changePercent: -1.14, volume: '0.8M', marketCap: '3.3T', sector: 'auto' },
    { symbol: 'TATAMOTORS', name: 'Tata Motors', price: 645.80, change: 12.40, changePercent: 1.96, volume: '6.7M', marketCap: '2.4T', sector: 'auto' },
    { symbol: 'SUNPHARMA', name: 'Sun Pharmaceutical', price: 1165.25, change: -18.90, changePercent: -1.60, volume: '2.1M', marketCap: '2.8T', sector: 'pharma' },
    { symbol: 'DRREDDY', name: 'Dr. Reddy\'s Labs', price: 5420.60, change: 68.40, changePercent: 1.28, volume: '0.5M', marketCap: '0.9T', sector: 'pharma' }
];

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    initializeTradingPage();
    // Initial load
    loadStocksData(true);
    // Add load more button placeholder render in case table exists before data
    renderLoadMore();
});

function initializeTradingPage() {
    // Load user data
    loadUserData();
    
    // Load stocks data
    loadStocksData();
    
    // Load recommended stocks
    loadRecommendedStocks();
    
    // Initialize other asset types
    loadMutualFunds();
    loadFixedDeposits();
    loadBonds();
}

// Load user data
async function loadUserData() {
    try {
        const token = localStorage.getItem('access_token');
        if (!token) {
            window.location.href = '/index.html';
            return;
        }
        
        const response = await fetch(`${API_BASE_URL}/auth/profile`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            const userData = data.profile || data;
            
            document.getElementById('userName').textContent = userData.username || 'User';
            document.getElementById('accountBalance').textContent = `₹${(userData.account_balance || 0).toLocaleString('en-IN')}`;
            
            localStorage.setItem('user_data', JSON.stringify(userData));
        }
    } catch (error) {
        console.error('Error loading user data:', error);
        // Use default values
        document.getElementById('userName').textContent = 'Demo User';
        document.getElementById('accountBalance').textContent = '₹10,00,000';
    }
}

// Load stocks data (paginated)
let stocksPage = 1;
let stocksHasMore = true;
async function loadStocksData(reset=false) {
    try {
        if (reset) { stocksPage = 1; stocksHasMore = true; }
        const resp = await fetch(`${API_BASE_URL}/trading/stocks/all?page=${stocksPage}&per_page=50`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` }
        });
        if (resp.ok) {
            const data = await resp.json();
            const list = data.stocks || [];
            if (stocksPage === 1) displayStocks(list); else appendStocks(list);
            stocksHasMore = stocksPage < (data.pages || 1);
            stocksPage++;
            renderLoadMore();
        } else {
            displayStocks(sampleStocks);
        }
    } catch (e) {
        console.error('Error loading stocks:', e);
        displayStocks(sampleStocks);
    }
}

function renderLoadMore() {
    const container = document.getElementById('stocksTableBody');
    if (!container) return;
    const rowId = 'load-more-row';
    const old = document.getElementById(rowId);
    if (old) old.remove();
    if (stocksHasMore) {
        const tr = document.createElement('tr');
        tr.id = rowId;
        tr.innerHTML = `<td colspan="8" style="text-align:center;"><button class="btn-primary" id="loadMoreBtn">Load more</button></td>`;
        container.appendChild(tr);
        document.getElementById('loadMoreBtn').onclick = ()=> loadStocksData(false);
    }
}

function appendStocks(stocks) {
    const tableBody = document.getElementById('stocksTableBody');
    if (!tableBody) return;
    tableBody.insertAdjacentHTML('beforeend', stocks.map(rowForStock).join(''));
}

// Display stocks in table
function displayStocks(stocks) {
    const tableBody = document.getElementById('stocksTableBody');
    
    if (!tableBody) return;
    if (!stocks || stocks.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="8" class="text-center">No stocks available</td></tr>';
        return;
    }

    tableBody.innerHTML = stocks.map(rowForStock).join('');
}

function rowForStock(stock) {
    const price = (stock.current_price ?? stock.price ?? 0);
    const change = (stock.change ?? 0);
    const changePct = (stock.change_percent ?? stock.changePercent ?? 0);
    const volume = stock.volume ?? '-';
    const mcap = stock.market_cap ?? stock.marketCap ?? '-';
    const name = stock.name ?? stock.asset_name ?? stock.symbol;
    return `
    <tr>
        <td class="stock-symbol">${stock.symbol}</td>
        <td class="stock-name">${name}</td>
        <td class="stock-price">₹${Number(price).toFixed(2)}</td>
        <td class="stock-change ${change >= 0 ? 'positive' : 'negative'}">
            ${change >= 0 ? '+' : ''}${Number(change).toFixed(2)}
        </td>
        <td class="stock-change-percent ${changePct >= 0 ? 'positive' : 'negative'}">
            ${changePct >= 0 ? '+' : ''}${Number(changePct).toFixed(2)}%
        </td>
        <td>${typeof volume === 'number' ? volume.toLocaleString('en-IN') : volume}</td>
        <td>${typeof mcap === 'number' ? '₹' + mcap.toLocaleString('en-IN') : mcap}</td>
        <td class="stock-actions">
            <button class="btn-buy" onclick="openTradeModal('${stock.symbol}', '${name}', ${price}, 'buy')">Buy</button>
            <button class="btn-sell" onclick="openTradeModal('${stock.symbol}', '${name}', ${price}, 'sell')">Sell</button>
            <button class="btn-watch" onclick="addToWatchlist('${stock.symbol}')">
                <i class="fas fa-star"></i>
            </button>
        </td>
    </tr>`;
}

// Load recommended stocks
function loadRecommendedStocks() {
    const recommendedStocks = sampleStocks.slice(0, 4);
    const container = document.getElementById('recommendedStocks');
    
    container.innerHTML = recommendedStocks.map(stock => `
        <div class="stock-card">
            <div class="stock-card-header">
                <h4>${stock.symbol}</h4>
                <span class="badge ${stock.changePercent >= 0 ? 'badge-success' : 'badge-danger'}">
                    ${stock.changePercent >= 0 ? '+' : ''}${stock.changePercent.toFixed(2)}%
                </span>
            </div>
            <div class="stock-card-body">
                <p class="stock-card-name">${stock.name}</p>
                <p class="stock-card-price">₹${stock.price.toFixed(2)}</p>
                <div class="stock-card-change ${stock.change >= 0 ? 'positive' : 'negative'}">
                    ${stock.change >= 0 ? '▲' : '▼'} ${Math.abs(stock.change).toFixed(2)}
                </div>
            </div>
            <div class="stock-card-footer">
                <button class="btn-sm btn-buy" onclick="openTradeModal('${stock.symbol}', '${stock.name}', ${stock.price}, 'buy')">Buy</button>
                <button class="btn-sm btn-sell" onclick="openTradeModal('${stock.symbol}', '${stock.name}', ${stock.price}, 'sell')">Sell</button>
            </div>
        </div>
    `).join('');
}

// Load mutual funds
function loadMutualFunds() {
    const mutualFunds = [
        { name: 'Axis Bluechip Fund', nav: 45.82, returns1y: 18.5, rating: 5, minInvest: 500 },
        { name: 'SBI Small Cap Fund', nav: 125.34, returns1y: 42.3, rating: 4, minInvest: 500 },
        { name: 'HDFC Balanced Advantage', nav: 285.67, returns1y: 15.8, rating: 5, minInvest: 100 },
        { name: 'ICICI Prudential Equity', nav: 589.23, returns1y: 22.4, rating: 4, minInvest: 1000 }
    ];
    
    const container = document.getElementById('mutualFundsList');
    if (container) {
        container.innerHTML = mutualFunds.map(fund => `
            <div class="mf-card">
                <h4>${fund.name}</h4>
                <div class="mf-details">
                    <div class="mf-stat">
                        <span>NAV</span>
                        <strong>₹${fund.nav}</strong>
                    </div>
                    <div class="mf-stat">
                        <span>1Y Returns</span>
                        <strong class="positive">+${fund.returns1y}%</strong>
                    </div>
                    <div class="mf-stat">
                        <span>Rating</span>
                        <strong>${'★'.repeat(fund.rating)}</strong>
                    </div>
                </div>
                <button class="btn-primary" onclick="startSIP('${fund.name}')">Start SIP</button>
            </div>
        `).join('');
    }
}

// Load fixed deposits
function loadFixedDeposits() {
    const fdRates = [
        { bank: 'SBI', tenure: '1 Year', rate: 6.8, minAmount: 1000 },
        { bank: 'HDFC Bank', tenure: '2 Years', rate: 7.0, minAmount: 5000 },
        { bank: 'ICICI Bank', tenure: '3 Years', rate: 7.1, minAmount: 10000 },
        { bank: 'Axis Bank', tenure: '5 Years', rate: 7.25, minAmount: 5000 }
    ];
    
    const container = document.getElementById('fdRatesList');
    if (container) {
        container.innerHTML = fdRates.map(fd => `
            <div class="fd-card">
                <h4>${fd.bank}</h4>
                <div class="fd-details">
                    <p>Tenure: ${fd.tenure}</p>
                    <p class="fd-rate">${fd.rate}% p.a.</p>
                    <p>Min: ₹${fd.minAmount.toLocaleString()}</p>
                </div>
                <button class="btn-primary" onclick="createFD('${fd.bank}', ${fd.rate})">Create FD</button>
            </div>
        `).join('');
    }
}

// Load bonds
function loadBonds() {
    const bonds = [
        { name: 'GOI Bond 2025', coupon: 6.5, maturity: '2025', rating: 'AAA', price: 1020 },
        { name: 'REC Bond 2028', coupon: 7.8, maturity: '2028', rating: 'AA+', price: 980 },
        { name: 'NHAI Bond 2030', coupon: 8.2, maturity: '2030', rating: 'AAA', price: 1050 },
        { name: 'PFC Bond 2027', coupon: 7.5, maturity: '2027', rating: 'AA+', price: 995 }
    ];
    
    const container = document.getElementById('bondsList');
    if (container) {
        container.innerHTML = bonds.map(bond => `
            <div class="bond-card">
                <h4>${bond.name}</h4>
                <div class="bond-details">
                    <p>Coupon: ${bond.coupon}%</p>
                    <p>Maturity: ${bond.maturity}</p>
                    <p>Rating: ${bond.rating}</p>
                    <p class="bond-price">₹${bond.price}</p>
                </div>
                <button class="btn-primary" onclick="buyBond('${bond.name}', ${bond.price})">Buy</button>
            </div>
        `).join('');
    }
}

// Switch asset type
function switchAssetType(type) {
    // Hide all sections
    document.querySelectorAll('.asset-section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Remove active from all tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected section
    document.getElementById(`${type}-section`).classList.add('active');
    
    // Add active to clicked tab
    event.target.classList.add('active');
}

// Filter stocks
function filterStocks(category) {
    // Remove active from all filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Add active to clicked button
    event.target.classList.add('active');
    
    let filteredStocks = sampleStocks;
    
    if (category === 'tech') {
        filteredStocks = sampleStocks.filter(s => s.sector === 'tech');
    } else if (category === 'banking') {
        filteredStocks = sampleStocks.filter(s => s.sector === 'banking');
    } else if (category === 'nifty50') {
        filteredStocks = sampleStocks.slice(0, 10);
    }
    
    displayStocks(filteredStocks);
}

// Search assets
function searchAssets(query) {
    if (!query) {
        displayStocks(sampleStocks);
        return;
    }
    
    const filtered = sampleStocks.filter(stock => 
        stock.symbol.toLowerCase().includes(query.toLowerCase()) ||
        stock.name.toLowerCase().includes(query.toLowerCase())
    );
    
    displayStocks(filtered);
}

// Open trade modal
function openTradeModal(symbol, name, price, action) {
    const modal = document.getElementById('tradeModal');
    if (modal) {
        // Set modal content
        document.getElementById('tradeSymbol').textContent = symbol;
        document.getElementById('tradeName').textContent = name;
        document.getElementById('tradePrice').textContent = `₹${price.toFixed(2)}`;
        document.getElementById('tradeAction').textContent = action.toUpperCase();
        document.getElementById('tradeActionBtn').textContent = action.toUpperCase();
        document.getElementById('tradeActionBtn').className = action === 'buy' ? 'btn-buy' : 'btn-sell';
        
        // Store trade details
        modal.dataset.symbol = symbol;
        modal.dataset.action = action;
        modal.dataset.price = price;
        
        // Show modal
        modal.style.display = 'block';
    }
}

// Close trade modal
function closeTradeModal() {
    const modal = document.getElementById('tradeModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// Execute trade
async function executeTrade() {
    const modal = document.getElementById('tradeModal');
    const quantity = document.getElementById('tradeQuantity').value;
    const orderType = document.getElementById('orderType').value;
    
    if (!quantity || quantity <= 0) {
        alert('Please enter a valid quantity');
        return;
    }
    
    const action = modal.dataset.action;
    const endpoint = action === 'sell' ? '/trading/sell' : '/trading/buy';
    const payload = {
        symbol: (modal.dataset.symbol || '').toUpperCase(),
        quantity: parseInt(quantity, 10)
    };
    if (action !== 'sell') {
        payload.trade_type = orderType && orderType.toLowerCase() === 'intraday' ? 'INTRADAY' : 'DELIVERY';
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            },
            body: JSON.stringify(payload)
        });
        
        const resJson = await response.json().catch(() => ({}));
        if (response.ok && resJson.success) {
            alert(resJson.message || 'Order placed successfully!');
            closeTradeModal();
            loadUserData(); // Refresh balance
        } else {
            alert(`Failed to place order: ${resJson.message || response.statusText}`);
        }
    } catch (error) {
        console.error('Error executing trade:', error);
        alert('Failed to place order. Please try again.');
    }
}

// Add to watchlist
async function addToWatchlist(symbol) {
    try {
        const response = await fetch(`${API_BASE_URL}/portfolio/watchlist/add`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            },
            body: JSON.stringify({ symbol })
        });
        const res = await response.json().catch(() => ({}));
        if (response.ok && res.success) {
            alert(`${symbol} added to watchlist!`);
        } else {
            alert(res.message || 'Failed to add to watchlist');
        }
    } catch (error) {
        console.error('Error adding to watchlist:', error);
    }
}

// Logout function
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user_data');
        window.location.href = '/index.html';
    }
}

// Export functions for global access
window.switchAssetType = switchAssetType;
window.filterStocks = filterStocks;
window.searchAssets = searchAssets;
window.openTradeModal = openTradeModal;
window.closeTradeModal = closeTradeModal;
window.executeTrade = executeTrade;
window.addToWatchlist = addToWatchlist;
window.logout = logout;
window.startSIP = function(fundName) {
    alert(`Starting SIP for ${fundName}`);
};
window.createFD = function(bank, rate) {
    alert(`Creating FD with ${bank} at ${rate}% interest`);
};
window.buyBond = function(name, price) {
    alert(`Buying ${name} at ₹${price}`);
};
