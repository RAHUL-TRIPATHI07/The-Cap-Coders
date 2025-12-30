// Transactions functionality
const API_BASE_URL = 'http://127.0.0.1:5000/api';

// Sample transactions data
const sampleTransactions = [
    {
        id: 'TXN001',
        date: '2024-01-20 14:30:25',
        type: 'buy',
        symbol: 'RELIANCE',
        name: 'Reliance Industries',
        quantity: 10,
        price: 2420.50,
        amount: 24205.00,
        status: 'completed'
    },
    {
        id: 'TXN002',
        date: '2024-01-19 10:15:00',
        type: 'sell',
        symbol: 'TCS',
        name: 'Tata Consultancy Services',
        quantity: 5,
        price: 3550.00,
        amount: 17750.00,
        status: 'completed'
    },
    {
        id: 'TXN003',
        date: '2024-01-18 15:45:30',
        type: 'buy',
        symbol: 'HDFCBANK',
        name: 'HDFC Bank',
        quantity: 15,
        price: 1610.00,
        amount: 24150.00,
        status: 'completed'
    },
    {
        id: 'TXN004',
        date: '2024-01-17 09:30:00',
        type: 'dividend',
        symbol: 'INFY',
        name: 'Infosys',
        quantity: 0,
        price: 0,
        amount: 250.00,
        status: 'completed'
    },
    {
        id: 'TXN005',
        date: '2024-01-16 11:20:15',
        type: 'buy',
        symbol: 'WIPRO',
        name: 'Wipro',
        quantity: 20,
        price: 440.00,
        amount: 8800.00,
        status: 'completed'
    }
];

// Initialize transactions
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('transactions')) {
        initializeTransactions();
    }
});

async function initializeTransactions() {
    // Check authentication
    if (!checkAuth()) {
        window.location.href = '/index.html';
        return;
    }
    
    // Load user data
    await loadUserData();
    
    // Load transactions
    await loadTransactions();
    
    // Setup filters
    setupFilters();
    
    // Setup search
    setupSearch();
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

// Load transactions
async function loadTransactions() {
    try {
        const response = await fetch(`${API_BASE_URL}/portfolio/transactions`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            window._transactions = data.transactions || [];
            displayTransactions(window._transactions);
            updateSummary(window._transactions);
        } else {
            window._transactions = sampleTransactions;
            displayTransactions(window._transactions);
            updateSummary(window._transactions);
        }
    } catch (error) {
        console.error('Error loading transactions:', error);
        window._transactions = sampleTransactions;
        displayTransactions(window._transactions);
        updateSummary(window._transactions);
    }
}

// Display transactions
function displayTransactions(transactions) {
    const tableBody = document.getElementById('transactionsTableBody');
    if (!tableBody) return;
    
    if (!transactions || transactions.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="10" class="text-center">No transactions found</td></tr>';
        return;
    }
    
    tableBody.innerHTML = transactions.map(txn => {
        const dateRaw = txn.timestamp || txn.transaction_date || txn.date || new Date().toISOString();
        const date = new Date(dateRaw);
        const formattedDate = isNaN(date.getTime()) ? '-' : date.toLocaleDateString();
        const formattedTime = isNaN(date.getTime()) ? '' : date.toLocaleTimeString();
        
        const type = (txn.transaction_type || txn.type || '').toString();
        let typeIcon, typeClass;
        switch(type.toUpperCase()) {
            case 'BUY':
                typeIcon = 'fa-shopping-cart';
                typeClass = 'type-buy';
                break;
            case 'SELL':
                typeIcon = 'fa-hand-holding-usd';
                typeClass = 'type-sell';
                break;
            case 'DIVIDEND':
                typeIcon = 'fa-gift';
                typeClass = 'type-dividend';
                break;
            default:
                typeIcon = 'fa-exchange-alt';
                typeClass = 'type-other';
        }
        
        const symbol = txn.asset_symbol || txn.symbol || '';
        const name = txn.asset_name || txn.name || '';
        const qty = txn.quantity ?? '-';
        const price = txn.price ? Number(txn.price).toFixed(2) : '-';
        const amountVal = txn.total_amount ?? txn.amount ?? 0;
        const status = (txn.status || '').toString();
        
        return `
            <tr>
                <td>${txn.id ?? '-'}</td>
                <td>
                    <div>${formattedDate}</div>
                    <small class="text-muted">${formattedTime}</small>
                </td>
                <td>
                    <span class="transaction-type ${typeClass}">
                        <i class="fas ${typeIcon}"></i>
                        ${type.toUpperCase()}
                    </span>
                </td>
                <td>
                    <div class="stock-info">
                        <strong>${symbol}</strong>
                        <small>${name}</small>
                    </div>
                </td>
                <td>${qty}</td>
                <td>₹${price}</td>
                <td class="amount">₹${Number(amountVal).toLocaleString('en-IN', {maximumFractionDigits: 2})}</td>
                <td>
                    <span class="status status-${status.toLowerCase()}">
                        ${status ? status.charAt(0).toUpperCase() + status.slice(1) : '-'}
                    </span>
                </td>
            </tr>
        `;
    }).join('');
}

// Update summary
function updateSummary(transactions) {
const summary = {
        total: transactions.length,
        buys: transactions.filter(t => (t.transaction_type || t.type || '').toString().toUpperCase() === 'BUY').length,
        sells: transactions.filter(t => (t.transaction_type || t.type || '').toString().toUpperCase() === 'SELL').length,
        totalBuyAmount: transactions
            .filter(t => (t.transaction_type || t.type || '').toString().toUpperCase() === 'BUY')
            .reduce((sum, t) => sum + (t.total_amount ?? t.amount ?? 0), 0),
        totalSellAmount: transactions
            .filter(t => (t.transaction_type || t.type || '').toString().toUpperCase() === 'SELL')
            .reduce((sum, t) => sum + (t.total_amount ?? t.amount ?? 0), 0)
    };
    
    // Update summary cards
    if (document.getElementById('totalTransactions')) {
        document.getElementById('totalTransactions').textContent = summary.total;
    }
    if (document.getElementById('totalBuys')) {
        document.getElementById('totalBuys').textContent = summary.buys;
    }
    if (document.getElementById('totalSells')) {
        document.getElementById('totalSells').textContent = summary.sells;
    }
    if (document.getElementById('totalBuyAmount')) {
        document.getElementById('totalBuyAmount').textContent = `₹${summary.totalBuyAmount.toLocaleString('en-IN')}`;
    }
    if (document.getElementById('totalSellAmount')) {
        document.getElementById('totalSellAmount').textContent = `₹${summary.totalSellAmount.toLocaleString('en-IN')}`;
    }
}

// Setup filters
function setupFilters() {
    // Type filter
    const typeFilter = document.getElementById('typeFilter');
    if (typeFilter) {
        typeFilter.addEventListener('change', applyFilters);
    }
    
    // Date filter
    const dateFilter = document.getElementById('dateFilter');
    if (dateFilter) {
        dateFilter.addEventListener('change', applyFilters);
    }
    
    // Status filter
    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) {
        statusFilter.addEventListener('change', applyFilters);
    }
}

// Apply filters
function applyFilters() {
    const typeFilter = document.getElementById('typeFilter')?.value || 'all';
    const dateFilter = document.getElementById('dateFilter')?.value || 'all';
    const statusFilter = document.getElementById('statusFilter')?.value || 'all';
    
    let filtered = Array.isArray(window._transactions) ? [...window._transactions] : [...sampleTransactions];
    
    // Filter by type
    if (typeFilter !== 'all') {
        filtered = filtered.filter(t => t.type === typeFilter);
    }
    
    // Filter by date
    if (dateFilter !== 'all') {
        const now = new Date();
        const filterDate = new Date();
        
        switch(dateFilter) {
            case 'today':
                filterDate.setHours(0, 0, 0, 0);
                break;
            case 'week':
                filterDate.setDate(filterDate.getDate() - 7);
                break;
            case 'month':
                filterDate.setMonth(filterDate.getMonth() - 1);
                break;
            case 'year':
                filterDate.setFullYear(filterDate.getFullYear() - 1);
                break;
        }
        
        filtered = filtered.filter(t => new Date(t.date) >= filterDate);
    }
    
    // Filter by status
    if (statusFilter !== 'all') {
        filtered = filtered.filter(t => t.status === statusFilter);
    }
    
    displayTransactions(filtered);
}

// Setup search
function setupSearch() {
    const searchInput = document.getElementById('searchTransactions');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            const query = e.target.value.toLowerCase();
            searchTransactions(query);
        });
    }
}

// Search transactions
function searchTransactions(query) {
    const data = Array.isArray(window._transactions) ? window._transactions : sampleTransactions;
    if (!query) {
        displayTransactions(data);
        return;
    }
    const q = query.toLowerCase();
    const filtered = data.filter(txn => 
        (String(txn.id || '').toLowerCase().includes(q)) ||
        (String(txn.asset_symbol || txn.symbol || '').toLowerCase().includes(q)) ||
        (String(txn.asset_name || txn.name || '').toLowerCase().includes(q)) ||
        (String(txn.transaction_type || txn.type || '').toLowerCase().includes(q))
    );
    displayTransactions(filtered);
}

// Export transactions
function exportTransactions() {
    const format = prompt('Export format: CSV or PDF?', 'CSV').toUpperCase();
    
    if (format === 'CSV') {
        exportAsCSV();
    } else if (format === 'PDF') {
        alert('PDF export feature coming soon!');
    }
}

// Export as CSV
function exportAsCSV() {
    const csv = 'ID,Date,Type,Symbol,Name,Quantity,Price,Amount,Status\n' +
        sampleTransactions.map(txn => 
            `${txn.id},${txn.date},${txn.type},${txn.symbol},${txn.name},${txn.quantity},${txn.price},${txn.amount},${txn.status}`
        ).join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transactions.csv';
    a.click();
    window.URL.revokeObjectURL(url);
}

// View transaction details
function viewTransactionDetails(txnId) {
    const txn = sampleTransactions.find(t => t.id === txnId);
    if (txn) {
        alert(`Transaction Details:\n\nID: ${txn.id}\nDate: ${txn.date}\nType: ${txn.type}\nSymbol: ${txn.symbol}\nQuantity: ${txn.quantity}\nPrice: ₹${txn.price}\nAmount: ₹${txn.amount}\nStatus: ${txn.status}`);
    }
}

// Export functions
window.applyFilters = applyFilters;
window.exportTransactions = exportTransactions;
window.viewTransactionDetails = viewTransactionDetails;
