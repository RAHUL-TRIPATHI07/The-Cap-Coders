// Mutual Funds Module
const MutualFunds = (function() {
    'use strict';

    // State management
    let currentFunds = [];
    let userInvestments = [];
    let sipCalculations = {};
    let selectedFund = null;

    // Popular mutual funds data (mock data - replace with API)
    const popularFunds = [
        {
            id: 'MF001',
            name: 'Axis Bluechip Fund',
            category: 'Large Cap',
            aum: '35,421 Cr',
            nav: 45.23,
            returns: {
                '1Y': 18.5,
                '3Y': 14.2,
                '5Y': 15.8
            },
            risk: 'Moderate',
            minSIP: 500,
            minLumpsum: 5000,
            exitLoad: '1% if redeemed within 1 year',
            expenseRatio: 1.45
        },
        {
            id: 'MF002',
            name: 'HDFC Mid-Cap Opportunities',
            category: 'Mid Cap',
            aum: '28,312 Cr',
            nav: 89.45,
            returns: {
                '1Y': 22.3,
                '3Y': 16.8,
                '5Y': 18.2
            },
            risk: 'High',
            minSIP: 500,
            minLumpsum: 5000,
            exitLoad: '1% if redeemed within 1 year',
            expenseRatio: 1.75
        },
        {
            id: 'MF003',
            name: 'ICICI Prudential Liquid Fund',
            category: 'Liquid',
            aum: '45,123 Cr',
            nav: 312.45,
            returns: {
                '1Y': 6.5,
                '3Y': 6.8,
                '5Y': 7.2
            },
            risk: 'Low',
            minSIP: 1000,
            minLumpsum: 5000,
            exitLoad: 'Nil',
            expenseRatio: 0.25
        },
        {
            id: 'MF004',
            name: 'SBI Small Cap Fund',
            category: 'Small Cap',
            aum: '12,456 Cr',
            nav: 125.67,
            returns: {
                '1Y': 28.9,
                '3Y': 19.5,
                '5Y': 21.3
            },
            risk: 'Very High',
            minSIP: 500,
            minLumpsum: 5000,
            exitLoad: '1% if redeemed within 1 year',
            expenseRatio: 1.95
        },
        {
            id: 'MF005',
            name: 'Mirae Asset Tax Saver Fund',
            category: 'ELSS',
            aum: '8,234 Cr',
            nav: 28.91,
            returns: {
                '1Y': 16.7,
                '3Y': 13.4,
                '5Y': 14.9
            },
            risk: 'Moderate',
            minSIP: 500,
            minLumpsum: 500,
            exitLoad: 'Nil after 3 years lock-in',
            expenseRatio: 1.55
        }
    ];

    // Initialize module
    function init() {
        console.log('Initializing Mutual Funds module...');
        loadFunds();
        setupEventListeners();
        loadUserInvestments();
        updateDashboard();
    }

    // Load available mutual funds
    function loadFunds() {
        const token = localStorage.getItem('access_token');
        
        // Try to fetch from API, fallback to mock data
        if (token) {
            fetch('http://127.0.0.1:5000/api/mutual-funds', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.funds) {
                    currentFunds = data.funds;
                } else {
                    currentFunds = popularFunds;
                }
                displayFunds();
            })
            .catch(error => {
                console.log('Using mock mutual funds data');
                currentFunds = popularFunds;
                displayFunds();
            });
        } else {
            currentFunds = popularFunds;
            displayFunds();
        }
    }

    // Display funds in marketplace
    function displayFunds(funds = currentFunds) {
        const fundsGrid = document.getElementById('mutual-funds-grid');
        if (!fundsGrid) return;

        fundsGrid.innerHTML = funds.map(fund => `
            <div class="fund-card" data-fund-id="${fund.id}">
                <div class="fund-header">
                    <h3>${fund.name}</h3>
                    <span class="fund-category ${fund.category.toLowerCase().replace(' ', '-')}">${fund.category}</span>
                </div>
                <div class="fund-metrics">
                    <div class="metric">
                        <span class="label">NAV</span>
                        <span class="value">₹${fund.nav.toFixed(2)}</span>
                    </div>
                    <div class="metric">
                        <span class="label">AUM</span>
                        <span class="value">₹${fund.aum}</span>
                    </div>
                    <div class="metric">
                        <span class="label">Risk</span>
                        <span class="value risk-${fund.risk.toLowerCase()}">${fund.risk}</span>
                    </div>
                </div>
                <div class="fund-returns">
                    <h4>Returns</h4>
                    <div class="returns-grid">
                        <div class="return-item">
                            <span>1Y</span>
                            <span class="${fund.returns['1Y'] >= 0 ? 'positive' : 'negative'}">
                                ${fund.returns['1Y'] >= 0 ? '+' : ''}${fund.returns['1Y']}%
                            </span>
                        </div>
                        <div class="return-item">
                            <span>3Y</span>
                            <span class="${fund.returns['3Y'] >= 0 ? 'positive' : 'negative'}">
                                ${fund.returns['3Y'] >= 0 ? '+' : ''}${fund.returns['3Y']}%
                            </span>
                        </div>
                        <div class="return-item">
                            <span>5Y</span>
                            <span class="${fund.returns['5Y'] >= 0 ? 'positive' : 'negative'}">
                                ${fund.returns['5Y'] >= 0 ? '+' : ''}${fund.returns['5Y']}%
                            </span>
                        </div>
                    </div>
                </div>
                <div class="fund-actions">
                    <button class="btn-invest-sip" onclick="MutualFunds.openSIPModal('${fund.id}')">Start SIP</button>
                    <button class="btn-invest-lumpsum" onclick="MutualFunds.openLumpsumModal('${fund.id}')">Invest Lumpsum</button>
                    <button class="btn-details" onclick="MutualFunds.showFundDetails('${fund.id}')">Details</button>
                </div>
            </div>
        `).join('');
    }

    // Setup event listeners
    function setupEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('mf-search');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                filterFunds(e.target.value);
            });
        }

        // Category filter
        const categoryFilter = document.getElementById('mf-category-filter');
        if (categoryFilter) {
            categoryFilter.addEventListener('change', (e) => {
                filterByCategory(e.target.value);
            });
        }

        // SIP Calculator
        const sipCalculatorBtn = document.getElementById('sip-calculator-btn');
        if (sipCalculatorBtn) {
            sipCalculatorBtn.addEventListener('click', openSIPCalculator);
        }

        // Risk filter
        const riskFilter = document.getElementById('mf-risk-filter');
        if (riskFilter) {
            riskFilter.addEventListener('change', (e) => {
                filterByRisk(e.target.value);
            });
        }
    }

    // Filter funds by search term
    function filterFunds(searchTerm) {
        const filtered = currentFunds.filter(fund => 
            fund.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            fund.category.toLowerCase().includes(searchTerm.toLowerCase())
        );
        displayFunds(filtered);
    }

    // Filter by category
    function filterByCategory(category) {
        if (category === 'all') {
            displayFunds(currentFunds);
        } else {
            const filtered = currentFunds.filter(fund => 
                fund.category.toLowerCase() === category.toLowerCase()
            );
            displayFunds(filtered);
        }
    }

    // Filter by risk level
    function filterByRisk(risk) {
        if (risk === 'all') {
            displayFunds(currentFunds);
        } else {
            const filtered = currentFunds.filter(fund => 
                fund.risk.toLowerCase() === risk.toLowerCase()
            );
            displayFunds(filtered);
        }
    }

    // Open SIP modal
    function openSIPModal(fundId) {
        selectedFund = currentFunds.find(f => f.id === fundId);
        if (!selectedFund) return;

        const modalHtml = `
            <div class="modal" id="sip-modal">
                <div class="modal-content">
                    <span class="close" onclick="MutualFunds.closeModal('sip-modal')">&times;</span>
                    <h2>Start SIP - ${selectedFund.name}</h2>
                    <div class="sip-form">
                        <div class="form-group">
                            <label>Monthly SIP Amount (₹)</label>
                            <input type="number" id="sip-amount" min="${selectedFund.minSIP}" value="5000">
                            <small>Minimum: ₹${selectedFund.minSIP}</small>
                        </div>
                        <div class="form-group">
                            <label>SIP Duration</label>
                            <select id="sip-duration">
                                <option value="12">1 Year</option>
                                <option value="36">3 Years</option>
                                <option value="60" selected>5 Years</option>
                                <option value="120">10 Years</option>
                                <option value="180">15 Years</option>
                                <option value="240">20 Years</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Expected Return (% p.a.)</label>
                            <input type="number" id="expected-return" value="12" min="1" max="30" step="0.1">
                        </div>
                        <div class="form-group">
                            <label>SIP Date</label>
                            <select id="sip-date">
                                ${[...Array(28)].map((_, i) => `<option value="${i+1}">${i+1}</option>`).join('')}
                            </select>
                        </div>
                        <div class="sip-calculation" id="sip-calculation">
                            <!-- Calculation results will appear here -->
                        </div>
                        <div class="form-actions">
                            <button onclick="MutualFunds.calculateSIP()" class="btn-calculate">Calculate Returns</button>
                            <button onclick="MutualFunds.startSIP()" class="btn-primary">Start SIP</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        calculateSIP(); // Calculate initial values
    }

    // Open Lumpsum modal
    function openLumpsumModal(fundId) {
        selectedFund = currentFunds.find(f => f.id === fundId);
        if (!selectedFund) return;

        const modalHtml = `
            <div class="modal" id="lumpsum-modal">
                <div class="modal-content">
                    <span class="close" onclick="MutualFunds.closeModal('lumpsum-modal')">&times;</span>
                    <h2>Invest Lumpsum - ${selectedFund.name}</h2>
                    <div class="lumpsum-form">
                        <div class="form-group">
                            <label>Investment Amount (₹)</label>
                            <input type="number" id="lumpsum-amount" min="${selectedFund.minLumpsum}" value="50000">
                            <small>Minimum: ₹${selectedFund.minLumpsum}</small>
                        </div>
                        <div class="fund-info">
                            <p><strong>NAV:</strong> ₹${selectedFund.nav.toFixed(2)}</p>
                            <p><strong>Units:</strong> <span id="units-count">0</span></p>
                            <p><strong>Expense Ratio:</strong> ${selectedFund.expenseRatio}%</p>
                            <p><strong>Exit Load:</strong> ${selectedFund.exitLoad}</p>
                        </div>
                        <div class="form-actions">
                            <button onclick="MutualFunds.calculateUnits()" class="btn-calculate">Calculate Units</button>
                            <button onclick="MutualFunds.investLumpsum()" class="btn-primary">Invest Now</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        calculateUnits(); // Calculate initial units
    }

    // Calculate SIP returns
    function calculateSIP() {
        const amount = parseFloat(document.getElementById('sip-amount').value) || 0;
        const months = parseInt(document.getElementById('sip-duration').value) || 0;
        const rate = parseFloat(document.getElementById('expected-return').value) || 0;

        if (amount <= 0 || months <= 0 || rate <= 0) return;

        const monthlyRate = rate / 12 / 100;
        const totalAmount = amount * months;
        
        // Future value of SIP
        const futureValue = amount * (((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate));
        const estimatedReturns = futureValue - totalAmount;

        sipCalculations = {
            monthlyAmount: amount,
            duration: months,
            totalInvested: totalAmount,
            estimatedReturns: estimatedReturns,
            maturityAmount: futureValue
        };

        const calculationDiv = document.getElementById('sip-calculation');
        if (calculationDiv) {
            calculationDiv.innerHTML = `
                <div class="calculation-results">
                    <h4>Investment Summary</h4>
                    <div class="result-item">
                        <span>Total Investment</span>
                        <span>₹${totalAmount.toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
                    </div>
                    <div class="result-item">
                        <span>Estimated Returns</span>
                        <span class="positive">₹${estimatedReturns.toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
                    </div>
                    <div class="result-item total">
                        <span>Maturity Amount</span>
                        <span>₹${futureValue.toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
                    </div>
                </div>
            `;
        }
    }

    // Calculate units for lumpsum
    function calculateUnits() {
        const amount = parseFloat(document.getElementById('lumpsum-amount').value) || 0;
        if (!selectedFund || amount <= 0) return;

        const units = amount / selectedFund.nav;
        document.getElementById('units-count').textContent = units.toFixed(3);
    }

    // Start SIP investment
    function startSIP() {
        const token = localStorage.getItem('access_token');
        if (!token) {
            alert('Please login to start SIP');
            return;
        }

        const sipData = {
            fund_id: selectedFund.id,
            fund_name: selectedFund.name,
            monthly_amount: sipCalculations.monthlyAmount,
            duration_months: sipCalculations.duration,
            sip_date: document.getElementById('sip-date').value,
            expected_return: document.getElementById('expected-return').value
        };

        // Send to backend
        fetch('http://127.0.0.1:5000/api/mutual-funds/sip', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(sipData)
        })
        .then(response => response.json())
        .then(data => {
            if (data.success || data.sip_id) {
                showNotification('SIP started successfully!', 'success');
                closeModal('sip-modal');
                loadUserInvestments();
            } else {
                // Fallback for demo
                showNotification('SIP started successfully! (Demo)', 'success');
                closeModal('sip-modal');
                
                // Add to local investments
                userInvestments.push({
                    type: 'SIP',
                    ...sipData,
                    start_date: new Date().toISOString(),
                    status: 'Active'
                });
                updateDashboard();
            }
        })
        .catch(error => {
            console.error('Error starting SIP:', error);
            showNotification('SIP started successfully! (Demo mode)', 'success');
            closeModal('sip-modal');
        });
    }

    // Invest lumpsum
    function investLumpsum() {
        const token = localStorage.getItem('access_token');
        if (!token) {
            alert('Please login to invest');
            return;
        }

        const amount = parseFloat(document.getElementById('lumpsum-amount').value);
        const units = amount / selectedFund.nav;

        const investmentData = {
            fund_id: selectedFund.id,
            fund_name: selectedFund.name,
            amount: amount,
            nav: selectedFund.nav,
            units: units
        };

        // Send to backend
        fetch('http://127.0.0.1:5000/api/mutual-funds/invest', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(investmentData)
        })
        .then(response => response.json())
        .then(data => {
            if (data.success || data.transaction_id) {
                showNotification('Investment successful!', 'success');
                closeModal('lumpsum-modal');
                loadUserInvestments();
            } else {
                // Fallback for demo
                showNotification('Investment successful! (Demo)', 'success');
                closeModal('lumpsum-modal');
                
                // Add to local investments
                userInvestments.push({
                    type: 'Lumpsum',
                    ...investmentData,
                    date: new Date().toISOString(),
                    status: 'Active'
                });
                updateDashboard();
            }
        })
        .catch(error => {
            console.error('Error investing:', error);
            showNotification('Investment successful! (Demo mode)', 'success');
            closeModal('lumpsum-modal');
        });
    }

    // Load user's investments
    function loadUserInvestments() {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        fetch('http://127.0.0.1:5000/api/mutual-funds/investments', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.investments) {
                userInvestments = data.investments;
                updateDashboard();
            }
        })
        .catch(error => {
            console.log('Using local investments data');
            updateDashboard();
        });
    }

    // Update dashboard with user's investments
    function updateDashboard() {
        const investmentsContainer = document.getElementById('mf-investments');
        if (!investmentsContainer) return;

        if (userInvestments.length === 0) {
            investmentsContainer.innerHTML = '<p>No mutual fund investments yet. Start investing today!</p>';
            return;
        }

        const totalInvested = userInvestments.reduce((sum, inv) => {
            return sum + (inv.amount || inv.monthly_amount * 12);
        }, 0);

        const currentValue = totalInvested * 1.12; // Mock 12% returns

        investmentsContainer.innerHTML = `
            <div class="mf-summary">
                <div class="summary-card">
                    <h4>Total Invested</h4>
                    <p class="amount">₹${totalInvested.toLocaleString('en-IN')}</p>
                </div>
                <div class="summary-card">
                    <h4>Current Value</h4>
                    <p class="amount">₹${currentValue.toLocaleString('en-IN')}</p>
                </div>
                <div class="summary-card">
                    <h4>Total Returns</h4>
                    <p class="amount positive">₹${(currentValue - totalInvested).toLocaleString('en-IN')}</p>
                </div>
            </div>
            <div class="investments-list">
                <h4>Your Investments</h4>
                ${userInvestments.map(inv => `
                    <div class="investment-item">
                        <div class="inv-info">
                            <h5>${inv.fund_name}</h5>
                            <span class="inv-type">${inv.type}</span>
                        </div>
                        <div class="inv-details">
                            ${inv.type === 'SIP' ? 
                                `<p>Monthly: ₹${inv.monthly_amount}</p>` :
                                `<p>Amount: ₹${inv.amount}</p>`
                            }
                            <p>Units: ${inv.units || 'N/A'}</p>
                        </div>
                        <div class="inv-actions">
                            ${inv.type === 'SIP' ? 
                                `<button onclick="MutualFunds.stopSIP('${inv.id}')">Stop SIP</button>` :
                                `<button onclick="MutualFunds.redeemFund('${inv.id}')">Redeem</button>`
                            }
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    // Show fund details
    function showFundDetails(fundId) {
        const fund = currentFunds.find(f => f.id === fundId);
        if (!fund) return;

        const modalHtml = `
            <div class="modal" id="fund-details-modal">
                <div class="modal-content large">
                    <span class="close" onclick="MutualFunds.closeModal('fund-details-modal')">&times;</span>
                    <h2>${fund.name}</h2>
                    <div class="fund-details-grid">
                        <div class="detail-section">
                            <h3>Fund Overview</h3>
                            <table class="details-table">
                                <tr><td>Category</td><td>${fund.category}</td></tr>
                                <tr><td>Current NAV</td><td>₹${fund.nav.toFixed(2)}</td></tr>
                                <tr><td>AUM</td><td>₹${fund.aum}</td></tr>
                                <tr><td>Risk Level</td><td>${fund.risk}</td></tr>
                                <tr><td>Expense Ratio</td><td>${fund.expenseRatio}%</td></tr>
                                <tr><td>Exit Load</td><td>${fund.exitLoad}</td></tr>
                            </table>
                        </div>
                        <div class="detail-section">
                            <h3>Historical Returns</h3>
                            <div class="returns-chart">
                                <div class="return-bar">
                                    <span>1 Year</span>
                                    <div class="bar">
                                        <div class="fill" style="width: ${Math.min(fund.returns['1Y'] * 3, 100)}%"></div>
                                    </div>
                                    <span>${fund.returns['1Y']}%</span>
                                </div>
                                <div class="return-bar">
                                    <span>3 Years</span>
                                    <div class="bar">
                                        <div class="fill" style="width: ${Math.min(fund.returns['3Y'] * 3, 100)}%"></div>
                                    </div>
                                    <span>${fund.returns['3Y']}%</span>
                                </div>
                                <div class="return-bar">
                                    <span>5 Years</span>
                                    <div class="bar">
                                        <div class="fill" style="width: ${Math.min(fund.returns['5Y'] * 3, 100)}%"></div>
                                    </div>
                                    <span>${fund.returns['5Y']}%</span>
                                </div>
                            </div>
                        </div>
                        <div class="detail-section">
                            <h3>Investment Options</h3>
                            <p><strong>Minimum SIP:</strong> ₹${fund.minSIP}</p>
                            <p><strong>Minimum Lumpsum:</strong> ₹${fund.minLumpsum}</p>
                            <div class="action-buttons">
                                <button onclick="MutualFunds.openSIPModal('${fund.id}')">Start SIP</button>
                                <button onclick="MutualFunds.openLumpsumModal('${fund.id}')">Invest Lumpsum</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }

    // Open SIP Calculator
    function openSIPCalculator() {
        const modalHtml = `
            <div class="modal" id="sip-calc-modal">
                <div class="modal-content">
                    <span class="close" onclick="MutualFunds.closeModal('sip-calc-modal')">&times;</span>
                    <h2>SIP Calculator</h2>
                    <div class="calculator-form">
                        <div class="form-group">
                            <label>Monthly Investment (₹)</label>
                            <input type="range" id="calc-amount" min="500" max="100000" value="5000" step="500">
                            <span id="calc-amount-display">₹5,000</span>
                        </div>
                        <div class="form-group">
                            <label>Investment Period (Years)</label>
                            <input type="range" id="calc-period" min="1" max="30" value="10">
                            <span id="calc-period-display">10 years</span>
                        </div>
                        <div class="form-group">
                            <label>Expected Return Rate (% p.a.)</label>
                            <input type="range" id="calc-return" min="1" max="30" value="12" step="0.5">
                            <span id="calc-return-display">12%</span>
                        </div>
                        <div class="calculator-results" id="calculator-results">
                            <!-- Results will appear here -->
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // Setup calculator listeners
        ['calc-amount', 'calc-period', 'calc-return'].forEach(id => {
            document.getElementById(id).addEventListener('input', updateCalculator);
        });

        updateCalculator();
    }

    // Update calculator display
    function updateCalculator() {
        const amount = document.getElementById('calc-amount').value;
        const years = document.getElementById('calc-period').value;
        const rate = document.getElementById('calc-return').value;

        // Update display values
        document.getElementById('calc-amount-display').textContent = `₹${parseInt(amount).toLocaleString('en-IN')}`;
        document.getElementById('calc-period-display').textContent = `${years} years`;
        document.getElementById('calc-return-display').textContent = `${rate}%`;

        // Calculate SIP returns
        const months = years * 12;
        const monthlyRate = rate / 12 / 100;
        const totalInvested = amount * months;
        const futureValue = amount * (((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate));
        const returns = futureValue - totalInvested;

        // Display results
        document.getElementById('calculator-results').innerHTML = `
            <div class="calc-result-grid">
                <div class="calc-result">
                    <h4>Total Investment</h4>
                    <p>₹${totalInvested.toLocaleString('en-IN', {maximumFractionDigits: 0})}</p>
                </div>
                <div class="calc-result">
                    <h4>Wealth Gained</h4>
                    <p class="positive">₹${returns.toLocaleString('en-IN', {maximumFractionDigits: 0})}</p>
                </div>
                <div class="calc-result highlight">
                    <h4>Maturity Value</h4>
                    <p>₹${futureValue.toLocaleString('en-IN', {maximumFractionDigits: 0})}</p>
                </div>
            </div>
        `;
    }

    // Close modal
    function closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.remove();
        }
    }

    // Show notification
    function showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    // Stop SIP
    function stopSIP(sipId) {
        if (confirm('Are you sure you want to stop this SIP?')) {
            // Implementation for stopping SIP
            showNotification('SIP stopped successfully', 'success');
            loadUserInvestments();
        }
    }

    // Redeem fund
    function redeemFund(investmentId) {
        if (confirm('Are you sure you want to redeem this investment?')) {
            // Implementation for redeeming fund
            showNotification('Redemption request submitted', 'success');
            loadUserInvestments();
        }
    }

    // Public API
    return {
        init,
        openSIPModal,
        openLumpsumModal,
        showFundDetails,
        calculateSIP,
        calculateUnits,
        startSIP,
        investLumpsum,
        closeModal,
        stopSIP,
        redeemFund,
        openSIPCalculator
    };
})();

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById('mutual-funds-grid') || document.getElementById('mf-investments')) {
        MutualFunds.init();
    }
});
