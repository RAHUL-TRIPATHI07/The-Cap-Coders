// Default stocks data for display
const DEFAULT_STOCKS = [
    { symbol: 'RELIANCE', name: 'Reliance Industries Ltd', price: 2450.50, change: 2.3, volume: '12.5M', marketCap: '16.5T' },
    { symbol: 'TCS', name: 'Tata Consultancy Services', price: 3580.75, change: -1.2, volume: '8.3M', marketCap: '13.1T' },
    { symbol: 'HDFCBANK', name: 'HDFC Bank Limited', price: 1650.25, change: 0.8, volume: '15.2M', marketCap: '9.1T' },
    { symbol: 'INFY', name: 'Infosys Limited', price: 1420.60, change: 1.5, volume: '10.8M', marketCap: '5.9T' },
    { symbol: 'ICICIBANK', name: 'ICICI Bank Limited', price: 980.40, change: -0.5, volume: '20.1M', marketCap: '6.8T' },
    { symbol: 'WIPRO', name: 'Wipro Limited', price: 450.30, change: 3.2, volume: '7.5M', marketCap: '2.5T' },
    { symbol: 'ITC', name: 'ITC Limited', price: 445.60, change: 0.3, volume: '25.3M', marketCap: '5.5T' },
    { symbol: 'SBIN', name: 'State Bank of India', price: 620.15, change: 1.8, volume: '30.2M', marketCap: '5.5T' },
    { symbol: 'BHARTIARTL', name: 'Bharti Airtel Limited', price: 890.25, change: -2.1, volume: '12.7M', marketCap: '5.3T' },
    { symbol: 'KOTAKBANK', name: 'Kotak Mahindra Bank', price: 1790.80, change: 0.6, volume: '6.8M', marketCap: '3.5T' },
    { symbol: 'LT', name: 'Larsen & Toubro', price: 3250.45, change: 1.9, volume: '5.2M', marketCap: '4.6T' },
    { symbol: 'AXISBANK', name: 'Axis Bank Limited', price: 1120.30, change: -0.8, volume: '18.5M', marketCap: '3.4T' },
    { symbol: 'TATAMOTORS', name: 'Tata Motors Limited', price: 650.75, change: 4.2, volume: '22.8M', marketCap: '2.4T' },
    { symbol: 'SUNPHARMA', name: 'Sun Pharmaceutical', price: 1180.20, change: -1.5, volume: '8.9M', marketCap: '2.8T' },
    { symbol: 'MARUTI', name: 'Maruti Suzuki India', price: 10850.90, change: 2.7, volume: '3.2M', marketCap: '3.3T' }
];

// Initialize stock display
function initializeStockDisplay() {
    const stockList = document.getElementById('stockList');
    const searchResults = document.getElementById('searchResults');
    
    if (stockList) {
        displayStockList(DEFAULT_STOCKS);
    }
    
    // Setup search functionality
    const searchInput = document.getElementById('stockSearch');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            const query = e.target.value.toLowerCase();
            if (query.length > 0) {
                const filtered = DEFAULT_STOCKS.filter(stock => 
                    stock.symbol.toLowerCase().includes(query) || 
                    stock.name.toLowerCase().includes(query)
                );
                displaySearchResults(filtered);
            } else {
                if (searchResults) searchResults.innerHTML = '';
            }
        });
    }
}

function displayStockList(stocks) {
    const stockList = document.getElementById('stockList');
    if (!stockList) return;
    
    stockList.innerHTML = stocks.map(stock => `
        <div class="stock-item" onclick="selectStockForTrading('${stock.symbol}', '${stock.name}', ${stock.price})">
            <div class="stock-info">
                <div class="stock-symbol">${stock.symbol}</div>
                <div class="stock-name">${stock.name}</div>
            </div>
            <div class="stock-price-info">
                <div class="stock-price">₹${stock.price.toFixed(2)}</div>
                <div class="stock-change ${stock.change >= 0 ? 'positive' : 'negative'}">
                    ${stock.change >= 0 ? '+' : ''}${stock.change}%
                </div>
            </div>
            <div class="stock-meta">
                <span class="volume">Vol: ${stock.volume}</span>
                <span class="market-cap">MCap: ${stock.marketCap}</span>
            </div>
        </div>
    `).join('');
}

function displaySearchResults(stocks) {
    const searchResults = document.getElementById('searchResults');
    if (!searchResults) return;
    
    if (stocks.length === 0) {
        searchResults.innerHTML = '<div class="no-results">No stocks found</div>';
        return;
    }
    
    searchResults.innerHTML = stocks.map(stock => `
        <div class="search-result-item" onclick="selectStockForTrading('${stock.symbol}', '${stock.name}', ${stock.price})">
            <div class="stock-info">
                <span class="stock-symbol">${stock.symbol}</span>
                <span class="stock-name">${stock.name}</span>
            </div>
            <div class="stock-price">
                <span class="price">₹${stock.price.toFixed(2)}</span>
                <span class="change ${stock.change >= 0 ? 'positive' : 'negative'}">
                    ${stock.change >= 0 ? '+' : ''}${stock.change}%
                </span>
            </div>
        </div>
    `).join('');
}

function selectStockForTrading(symbol, name, price) {
    // Update selected stock display
    const selectedStockDiv = document.getElementById('selectedStock');
    if (selectedStockDiv) {
        selectedStockDiv.innerHTML = `
            <div class="selected-stock">
                <h2>${symbol}</h2>
                <p>${name}</p>
                <h3 class="price">₹${price.toFixed(2)}</h3>
            </div>
        `;
    }
    
    // Store selected stock data
    window.selectedStock = { symbol, name, price };
    
    // Clear search
    const searchInput = document.getElementById('stockSearch');
    if (searchInput) searchInput.value = '';
    
    const searchResults = document.getElementById('searchResults');
    if (searchResults) searchResults.innerHTML = '';
    
    // Update form fields if they exist
    updateTradingForms(symbol, price);
}

function updateTradingForms(symbol, price) {
    // Update buy form
    const buySymbol = document.getElementById('buySymbol');
    const buyPrice = document.getElementById('buyPrice');
    if (buySymbol) buySymbol.value = symbol;
    if (buyPrice) buyPrice.value = price.toFixed(2);
    
    // Update sell form
    const sellSymbol = document.getElementById('sellSymbol');
    const sellPrice = document.getElementById('sellPrice');
    if (sellSymbol) sellSymbol.value = symbol;
    if (sellPrice) sellPrice.value = price.toFixed(2);
    
    // Calculate totals
    calculateBuyTotal();
    calculateSellTotal();
}

function calculateBuyTotal() {
    const quantity = document.getElementById('buyQuantity')?.value || 0;
    const price = document.getElementById('buyPrice')?.value || 0;
    const total = quantity * price;
    
    const totalElement = document.getElementById('buyTotal');
    if (totalElement) {
        totalElement.textContent = `₹${total.toFixed(2)}`;
    }
}

function calculateSellTotal() {
    const quantity = document.getElementById('sellQuantity')?.value || 0;
    const price = document.getElementById('sellPrice')?.value || 0;
    const total = quantity * price;
    
    const totalElement = document.getElementById('sellTotal');
    if (totalElement) {
        totalElement.textContent = `₹${total.toFixed(2)}`;
    }
}

// Top gainers and losers
const TOP_GAINERS = [
    { symbol: 'TATAMOTORS', name: 'Tata Motors', price: 650.75, change: 4.2 },
    { symbol: 'WIPRO', name: 'Wipro', price: 450.30, change: 3.2 },
    { symbol: 'MARUTI', name: 'Maruti Suzuki', price: 10850.90, change: 2.7 },
    { symbol: 'RELIANCE', name: 'Reliance', price: 2450.50, change: 2.3 },
    { symbol: 'LT', name: 'L&T', price: 3250.45, change: 1.9 }
];

const TOP_LOSERS = [
    { symbol: 'BHARTIARTL', name: 'Bharti Airtel', price: 890.25, change: -2.1 },
    { symbol: 'SUNPHARMA', name: 'Sun Pharma', price: 1180.20, change: -1.5 },
    { symbol: 'TCS', name: 'TCS', price: 3580.75, change: -1.2 },
    { symbol: 'AXISBANK', name: 'Axis Bank', price: 1120.30, change: -0.8 },
    { symbol: 'ICICIBANK', name: 'ICICI Bank', price: 980.40, change: -0.5 }
];

function displayTopMovers() {
    const gainersDiv = document.getElementById('topGainers');
    if (gainersDiv) {
        gainersDiv.innerHTML = TOP_GAINERS.map(stock => `
            <div class="mover-item gainer" onclick="selectStockForTrading('${stock.symbol}', '${stock.name}', ${stock.price})">
                <div class="mover-symbol">${stock.symbol}</div>
                <div class="mover-price">₹${stock.price.toFixed(2)}</div>
                <div class="mover-change positive">+${stock.change}%</div>
            </div>
        `).join('');
    }
    
    const losersDiv = document.getElementById('topLosers');
    if (losersDiv) {
        losersDiv.innerHTML = TOP_LOSERS.map(stock => `
            <div class="mover-item loser" onclick="selectStockForTrading('${stock.symbol}', '${stock.name}', ${stock.price})">
                <div class="mover-symbol">${stock.symbol}</div>
                <div class="mover-price">₹${stock.price.toFixed(2)}</div>
                <div class="mover-change negative">${stock.change}%</div>
            </div>
        `).join('');
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeStockDisplay();
    displayTopMovers();
    
    // Add event listeners for quantity inputs
    const buyQuantity = document.getElementById('buyQuantity');
    if (buyQuantity) {
        buyQuantity.addEventListener('input', calculateBuyTotal);
    }
    
    const sellQuantity = document.getElementById('sellQuantity');
    if (sellQuantity) {
        sellQuantity.addEventListener('input', calculateSellTotal);
    }
});

// Export functions for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        DEFAULT_STOCKS,
        initializeStockDisplay,
        selectStockForTrading
    };
}
