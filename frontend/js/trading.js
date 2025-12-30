// Trading Page JavaScript with Real-time Updates
let currentAsset = null;
let currentTradeType = 'buy';
let stocksData = [];
let updateInterval = null;

document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    if (!checkAuth()) {
        window.location.href = '../index.html';
        return;
    }
    
    // Load user data
    loadUserData();
    
    // Load initial stocks data
    loadStocksData();
    
    // Set up trade form handler
    document.getElementById('tradeForm').addEventListener('submit', handleTrade);
    
    // Start real-time updates
    startRealTimeUpdates();
});

async function loadUserData() {
    try {
        const response = await apiRequest('/auth/profile', 'GET', null, true);
        if (response.success) {
            document.getElementById('userName').textContent = response.profile.full_name || response.profile.username;
            document.getElementById('accountBalance').textContent = formatCurrency(response.profile.account_balance);
        }
    } catch (error) {
        console.error('Error loading user data:', error);
    }
}

async function loadStocksData() {
    showLoading();
    try {
        const response = await apiRequest('/trading/stocks', 'GET', null, true);
        
        if (response.success && response.stocks) {
            stocksData = response.stocks;
            displayRecommendedStocks(response.stocks.slice(0, 5));
            displayStocksTable(response.stocks);
        }
    } catch (error) {
        console.error('Error loading stocks:', error);
        showToast('Failed to load stocks data', 'error');
    } finally {
        hideLoading();
    }
}

function displayRecommendedStocks(stocks) {
    const container = document.getElementById('recommendedStocks');
    
    if (!stocks || stocks.length === 0) {
        container.innerHTML = '<p>No stocks available</p>';
        return;
    }
    
    container.innerHTML = stocks.map(stock => {
        const changeClass = stock.change_percent >= 0 ? 'positive' : 'negative';
        const changeSign = stock.change_percent >= 0 ? '+' : '';
        
        return `
            <div class="stock-card" onclick="viewStockDetails('${stock.symbol}')">
                <div class="stock-card-header">
                    <span class="stock-symbol">${stock.symbol.replace('.NS', '')}</span>
                </div>
                <div class="stock-name">${stock.name || stock.symbol}</div>
                <div class="stock-price">${formatCurrency(stock.current_price)}</div>
                <div class="stock-change ${changeClass}">
                    ${changeSign}${stock.change.toFixed(2)} (${changeSign}${stock.change_percent.toFixed(2)}%)
                </div>
                <div class="stock-actions">
                    <button class="btn-buy" onclick="event.stopPropagation(); openTradeModal('${stock.symbol}', 'buy')">Buy</button>
                    <button class="btn-sell" onclick="event.stopPropagation(); openTradeModal('${stock.symbol}', 'sell')">Sell</button>
                </div>
            </div>
        `;
    }).join('');
}

function displayStocksTable(stocks) {
    const tableBody = document.getElementById('stocksTableBody');
    
    if (!stocks || stocks.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="8" class="text-center">No stocks available</td></tr>';
        return;
    }
    
    tableBody.innerHTML = stocks.map(stock => {
        const changeClass = stock.change_percent >= 0 ? 'positive' : 'negative';
        const changeSign = stock.change_percent >= 0 ? '+' : '';
        
        return `
            <tr>
                <td><strong>${stock.symbol.replace('.NS', '')}</strong></td>
                <td>${stock.name || stock.symbol}</td>
                <td>${formatCurrency(stock.current_price)}</td>
                <td class="${changeClass}">${changeSign}${stock.change.toFixed(2)}</td>
                <td class="${changeClass}">${changeSign}${stock.change_percent.toFixed(2)}%</td>
                <td>${formatVolume(stock.volume)}</td>
                <td>${formatMarketCap(stock.market_cap)}</td>
                <td>
                    <button class="btn-action buy" onclick="openTradeModal('${stock.symbol}', 'buy')">Buy</button>
                    <button class="btn-action sell" onclick="openTradeModal('${stock.symbol}', 'sell')">Sell</button>
                </td>
            </tr>
        `;
    }).join('');
}

async function openTradeModal(symbol, type) {
    currentTradeType = type;
    
    // Get latest stock data
    showLoading();
    try {
        const response = await apiRequest(`/trading/stocks/${symbol}`, 'GET', null, true);
        
        if (response.success && response.stock) {
            currentAsset = response.stock;
            
            // Update modal content
            document.getElementById('tradeModalTitle').textContent = type === 'buy' ? 'Buy Stock' : 'Sell Stock';
            document.getElementById('assetName').textContent = currentAsset.name || symbol;
            document.getElementById('assetSymbol').textContent = symbol.replace('.NS', '');
            document.getElementById('currentPrice').textContent = formatCurrency(currentAsset.current_price);
            
            const changeClass = currentAsset.change_percent >= 0 ? 'positive' : 'negative';
            const changeSign = currentAsset.change_percent >= 0 ? '+' : '';
            document.getElementById('priceChange').textContent = `${changeSign}${currentAsset.change_percent.toFixed(2)}%`;
            document.getElementById('priceChange').className = `change ${changeClass}`;
            
            // Set trade type
            switchTradeType(type);
            
            // Reset form
            document.getElementById('quantity').value = 1;
            calculateTotal();
            
            // Show modal
            document.getElementById('tradeModal').classList.add('show');
        }
    } catch (error) {
        console.error('Error loading stock details:', error);
        showToast('Failed to load stock details', 'error');
    } finally {
        hideLoading();
    }
}

function closeTradingModal() {
    document.getElementById('tradeModal').classList.remove('show');
    currentAsset = null;
}

function switchTradeType(type) {
    currentTradeType = type;
    
    // Update tabs
    document.querySelectorAll('.trade-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    event.target?.classList.add('active');
    
    // Update button text
    const tradeButton = document.getElementById('tradeButton');
    if (type === 'buy') {
        tradeButton.textContent = 'Place Buy Order';
        tradeButton.style.background = 'var(--gradient-success)';
    } else {
        tradeButton.textContent = 'Place Sell Order';
        tradeButton.style.background = 'var(--gradient-danger)';
    }
}

function updateOrderType() {
    const orderType = document.getElementById('orderType').value;
    const limitPriceGroup = document.getElementById('limitPriceGroup');
    
    if (orderType === 'limit') {
        limitPriceGroup.style.display = 'block';
        document.getElementById('limitPrice').value = currentAsset ? currentAsset.current_price : 0;
    } else {
        limitPriceGroup.style.display = 'none';
    }
    
    calculateTotal();
}

function calculateTotal() {
    if (!currentAsset) return;
    
    const quantity = parseInt(document.getElementById('quantity').value) || 0;
    const orderType = document.getElementById('orderType').value;
    
    let price = currentAsset.current_price;
    if (orderType === 'limit') {
        price = parseFloat(document.getElementById('limitPrice').value) || currentAsset.current_price;
    }
    
    const amount = price * quantity;
    const brokerage = amount * 0.0005; // 0.05% brokerage
    const netAmount = currentTradeType === 'buy' ? amount + brokerage : amount - brokerage;
    
    document.getElementById('totalAmount').textContent = formatCurrency(amount);
    document.getElementById('brokerage').textContent = formatCurrency(brokerage);
    document.getElementById('netAmount').textContent = formatCurrency(netAmount);
}

async function handleTrade(e) {
    e.preventDefault();
    
    if (!currentAsset) {
        showToast('Please select a stock first', 'error');
        return;
    }
    
    const quantity = parseInt(document.getElementById('quantity').value);
    const productType = document.getElementById('productType').value;
    
    if (quantity <= 0) {
        showToast('Please enter a valid quantity', 'error');
        return;
    }
    
    const tradeData = {
        symbol: currentAsset.symbol,
        quantity: quantity,
        trade_type: productType === 'intraday' ? 'INTRADAY' : 'DELIVERY'
    };
    
    showLoading();
    
    try {
        const endpoint = currentTradeType === 'buy' ? '/trading/buy' : '/trading/sell';
        const response = await apiRequest(endpoint, 'POST', tradeData, true);
        
        if (response.success) {
            showToast(response.message, 'success');
            closeTradingModal();
            
            // Update balance display
            document.getElementById('accountBalance').textContent = formatCurrency(response.new_balance);
            
            // Reload stocks data
            loadStocksData();
        } else {
            showToast(response.message || 'Trade failed', 'error');
        }
    } catch (error) {
        showToast(error.message || 'Trade failed', 'error');
    } finally {
        hideLoading();
    }
}

function switchAssetType(type) {
    // Hide all sections
    document.querySelectorAll('.asset-section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Show selected section
    document.getElementById(`${type}-section`).classList.add('active');
    
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Load data for selected asset type
    switch(type) {
        case 'stocks':
            loadStocksData();
            break;
        case 'mutual-funds':
            loadMutualFunds();
            break;
        case 'fd':
            loadFDRates();
            break;
        case 'bonds':
            loadBonds();
            break;
    }
}

async function loadMutualFunds() {
    try {
        const response = await apiRequest('/trading/mutual-funds/list', 'GET', null, true);
        
        if (response.success && response.mutual_funds) {
            displayMutualFunds(response.mutual_funds);
        }
    } catch (error) {
        console.error('Error loading mutual funds:', error);
    }
}

function displayMutualFunds(funds) {
    const container = document.getElementById('mutualFundsList');
    
    container.innerHTML = funds.map(fund => {
        const changeClass = fund.change_percent >= 0 ? 'positive' : 'negative';
        const changeSign = fund.change_percent >= 0 ? '+' : '';
        
        return `
            <div class="mf-card">
                <div class="mf-header">
                    <div class="mf-name">${fund.scheme_name}</div>
                    <div class="mf-category">${fund.category} - ${fund.sub_category}</div>
                </div>
                
                <div class="mf-nav">
                    <div>
                        <div class="nav-label">NAV</div>
                        <div class="nav-value">${formatCurrency(fund.nav)}</div>
                    </div>
                    <div class="nav-change ${changeClass}">
                        ${changeSign}${fund.change_percent.toFixed(2)}%
                    </div>
                </div>
                
                <div class="mf-returns">
                    <div class="return-item">
                        <div class="return-period">1Y</div>
                        <div class="return-value ${fund.returns['1y'] >= 0 ? 'positive' : 'negative'}">
                            ${fund.returns['1y']}%
                        </div>
                    </div>
                    <div class="return-item">
                        <div class="return-period">3Y</div>
                        <div class="return-value ${fund.returns['3y'] >= 0 ? 'positive' : 'negative'}">
                            ${fund.returns['3y']}%
                        </div>
                    </div>
                    <div class="return-item">
                        <div class="return-period">5Y</div>
                        <div class="return-value ${fund.returns['5y'] >= 0 ? 'positive' : 'negative'}">
                            ${fund.returns['5y']}%
                        </div>
                    </div>
                </div>
                
                <div class="mf-details">
                    <div class="detail-item">
                        <div class="detail-label">Min Investment</div>
                        <div class="detail-value">${formatCurrency(fund.min_investment)}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Expense Ratio</div>
                        <div class="detail-value">${fund.expense_ratio}%</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Risk</div>
                        <div class="detail-value">${fund.risk_rating}</div>
                    </div>
                </div>
                
                <div class="stock-actions">
                    <button class="btn-buy" onclick="openMFModal('${fund.scheme_code}', 'LUMPSUM')">Lumpsum</button>
                    <button class="btn-buy" onclick="openMFModal('${fund.scheme_code}', 'SIP')">Start SIP</button>
                </div>
            </div>
        `;
    }).join('');
}

async function loadFDRates() {
    try {
        const response = await apiRequest('/trading/fd/rates', 'GET', null, true);
        
        if (response.success && response.fd_rates) {
            displayFDRates(response.fd_rates);
        }
    } catch (error) {
        console.error('Error loading FD rates:', error);
    }
}

function displayFDRates(fdRates) {
    const container = document.getElementById('fdRatesList');
    
    // Group rates by bank
    const ratesByBank = {};
    fdRates.forEach(rate => {
        if (!ratesByBank[rate.bank]) {
            ratesByBank[rate.bank] = [];
        }
        ratesByBank[rate.bank].push(rate);
    });
    
    container.innerHTML = Object.entries(ratesByBank).map(([bank, rates]) => {
        return `
            <div class="fd-card">
                <div class="fd-bank">${bank}</div>
                <div class="fd-rates-table">
                    ${rates.map(rate => `
                        <div class="fd-rate-row">
                            <span class="fd-tenure">${rate.tenure}</span>
                            <span class="fd-rate">${rate.rate_general}% p.a.</span>
                        </div>
                    `).join('')}
                </div>
                <button class="fd-create-btn" onclick="openFDModal('${bank}')">
                    Create FD with ${bank}
                </button>
            </div>
        `;
    }).join('');
}

async function loadBonds() {
    try {
        const response = await apiRequest('/trading/bonds/list', 'GET', null, true);
        
        if (response.success && response.bonds) {
            displayBonds(response.bonds);
        }
    } catch (error) {
        console.error('Error loading bonds:', error);
    }
}

function displayBonds(bonds) {
    const container = document.getElementById('bondsList');
    
    container.innerHTML = bonds.map(bond => {
        return `
            <div class="bond-card">
                <div class="bond-name">${bond.name}</div>
                <div class="bond-type">${bond.type}</div>
                
                <div class="bond-details">
                    <div class="bond-detail">
                        <div class="bond-label">Coupon Rate</div>
                        <div class="bond-value">${bond.coupon_rate}%</div>
                    </div>
                    <div class="bond-detail">
                        <div class="bond-label">YTM</div>
                        <div class="bond-value">${bond.ytm}%</div>
                    </div>
                    <div class="bond-detail">
                        <div class="bond-label">Rating</div>
                        <div class="bond-value">${bond.rating}</div>
                    </div>
                    <div class="bond-detail">
                        <div class="bond-label">Maturity</div>
                        <div class="bond-value">${bond.maturity_date}</div>
                    </div>
                </div>
                
                <div class="bond-detail">
                    <div class="bond-label">Current Price</div>
                    <div class="bond-value">${formatCurrency(bond.current_price)}</div>
                </div>
                
                <button class="fd-create-btn" onclick="openBondModal('${bond.isin}')">
                    Invest in Bond
                </button>
            </div>
        `;
    }).join('');
}

function searchAssets(query) {
    if (!query) {
        displayStocksTable(stocksData);
        return;
    }
    
    const filtered = stocksData.filter(stock => 
        stock.symbol.toLowerCase().includes(query.toLowerCase()) ||
        (stock.name && stock.name.toLowerCase().includes(query.toLowerCase()))
    );
    
    displayStocksTable(filtered);
}

function filterStocks(filter) {
    // Update filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    let filtered = stocksData;
    
    switch(filter) {
        case 'nifty50':
            // Filter for Nifty 50 stocks (simplified)
            filtered = stocksData.filter(stock => 
                ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ITC', 'SBIN'].some(s => 
                    stock.symbol.includes(s)
                )
            );
            break;
        case 'tech':
            filtered = stocksData.filter(stock => 
                stock.sector && stock.sector.toLowerCase().includes('technology')
            );
            break;
        case 'banking':
            filtered = stocksData.filter(stock => 
                stock.sector && (stock.sector.toLowerCase().includes('bank') || 
                                stock.sector.toLowerCase().includes('financial'))
            );
            break;
    }
    
    displayStocksTable(filtered);
}

// Real-time updates
function startRealTimeUpdates() {
    // Update stock prices every 5 seconds
    updateInterval = setInterval(() => {
        updateStockPrices();
    }, 5000);
}

async function updateStockPrices() {
    // Simulate real-time price updates
    // In production, this would fetch real data from the backend
    
    stocksData = stocksData.map(stock => {
        // Add some random fluctuation to simulate price movement
        const changePercent = (Math.random() - 0.5) * 0.5; // -0.25% to +0.25%
        const priceChange = stock.current_price * (changePercent / 100);
        
        stock.current_price += priceChange;
        stock.change += priceChange;
        stock.change_percent += changePercent;
        
        return stock;
    });
    
    // Update display without full reload
    const currentSection = document.querySelector('.asset-section.active');
    if (currentSection && currentSection.id === 'stocks-section') {
        displayRecommendedStocks(stocksData.slice(0, 5));
        displayStocksTable(stocksData);
    }
}

// Utility functions
function formatVolume(volume) {
    if (volume >= 10000000) {
        return (volume / 10000000).toFixed(2) + ' Cr';
    } else if (volume >= 100000) {
        return (volume / 100000).toFixed(2) + ' L';
    } else if (volume >= 1000) {
        return (volume / 1000).toFixed(2) + ' K';
    }
    return volume.toString();
}

function formatMarketCap(marketCap) {
    if (marketCap >= 100000000000) {
        return '₹' + (marketCap / 100000000000).toFixed(2) + ' L Cr';
    } else if (marketCap >= 10000000) {
        return '₹' + (marketCap / 10000000).toFixed(2) + ' Cr';
    } else if (marketCap >= 100000) {
        return '₹' + (marketCap / 100000).toFixed(2) + ' L';
    }
    return formatCurrency(marketCap);
}

function viewStockDetails(symbol) {
    // Navigate to analysis page with the stock symbol
    window.location.href = `analysis.html?symbol=${symbol}`;
}

// Clean up on page unload
window.addEventListener('beforeunload', () => {
    if (updateInterval) {
        clearInterval(updateInterval);
    }
});
