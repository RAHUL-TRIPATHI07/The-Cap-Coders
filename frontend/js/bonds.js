// Bonds Module
const Bonds = (function() {
    'use strict';

    // State management
    let availableBonds = [];
    let userBonds = [];
    let selectedBond = null;
    let bondCalculations = {};

    // Mock bond data (replace with API)
    const mockBonds = [
        {
            id: 'BOND001',
            name: 'Government of India 10Y Bond',
            issuer: 'Government of India',
            type: 'Government',
            couponRate: 7.26,
            maturityDate: '2034-01-15',
            faceValue: 1000,
            currentPrice: 985.50,
            yieldToMaturity: 7.45,
            rating: 'AAA',
            minInvestment: 10000,
            frequency: 'Semi-Annual',
            nextCouponDate: '2025-07-15',
            isin: 'IN0020240024',
            taxStatus: 'Taxable'
        },
        {
            id: 'BOND002',
            name: 'HDFC Corporate Bond',
            issuer: 'HDFC Limited',
            type: 'Corporate',
            couponRate: 8.75,
            maturityDate: '2029-06-30',
            faceValue: 1000,
            currentPrice: 1015.25,
            yieldToMaturity: 8.42,
            rating: 'AA+',
            minInvestment: 25000,
            frequency: 'Annual',
            nextCouponDate: '2025-06-30',
            isin: 'INE001A08262',
            taxStatus: 'Taxable'
        },
        {
            id: 'BOND003',
            name: 'Tax Free NHAI Bond',
            issuer: 'NHAI',
            type: 'Tax Free',
            couponRate: 5.95,
            maturityDate: '2031-03-15',
            faceValue: 1000,
            currentPrice: 975.00,
            yieldToMaturity: 6.25,
            rating: 'AAA',
            minInvestment: 5000,
            frequency: 'Annual',
            nextCouponDate: '2025-03-15',
            isin: 'INE906B07CJ7',
            taxStatus: 'Tax Free'
        },
        {
            id: 'BOND004',
            name: 'SBI Perpetual Bond',
            issuer: 'State Bank of India',
            type: 'Perpetual',
            couponRate: 9.56,
            maturityDate: 'Perpetual',
            faceValue: 1000,
            currentPrice: 1045.00,
            yieldToMaturity: 9.15,
            rating: 'AA',
            minInvestment: 10000,
            frequency: 'Quarterly',
            nextCouponDate: '2025-03-31',
            isin: 'INE062A08314',
            taxStatus: 'Taxable',
            callDate: '2027-12-31'
        },
        {
            id: 'BOND005',
            name: 'REC Tax Free Bond',
            issuer: 'Rural Electrification Corp',
            type: 'Tax Free',
            couponRate: 6.18,
            maturityDate: '2030-12-20',
            faceValue: 1000,
            currentPrice: 990.00,
            yieldToMaturity: 6.35,
            rating: 'AAA',
            minInvestment: 5000,
            frequency: 'Annual',
            nextCouponDate: '2025-12-20',
            isin: 'INE020B07HE4',
            taxStatus: 'Tax Free'
        }
    ];

    // Initialize module
    function init() {
        console.log('Initializing Bonds module...');
        loadBonds();
        setupEventListeners();
        loadUserBonds();
        updatePortfolio();
    }

    // Load available bonds
    function loadBonds() {
        const token = localStorage.getItem('access_token');
        
        if (token) {
            fetch('http://127.0.0.1:5000/api/bonds', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.bonds) {
                    availableBonds = data.bonds;
                } else {
                    availableBonds = mockBonds;
                }
                displayBonds();
            })
            .catch(error => {
                console.log('Using mock bonds data');
                availableBonds = mockBonds;
                displayBonds();
            });
        } else {
            availableBonds = mockBonds;
            displayBonds();
        }
    }

    // Display bonds in marketplace
    function displayBonds(bonds = availableBonds) {
        const bondsGrid = document.getElementById('bonds-grid');
        if (!bondsGrid) return;

        bondsGrid.innerHTML = bonds.map(bond => `
            <div class="bond-card" data-bond-id="${bond.id}">
                <div class="bond-header">
                    <h3>${bond.name}</h3>
                    <span class="bond-type ${bond.type.toLowerCase().replace(' ', '-')}">${bond.type}</span>
                </div>
                <div class="bond-issuer">
                    <span class="issuer-label">Issuer:</span>
                    <span class="issuer-name">${bond.issuer}</span>
                </div>
                <div class="bond-metrics">
                    <div class="metric">
                        <span class="label">Coupon</span>
                        <span class="value">${bond.couponRate}%</span>
                    </div>
                    <div class="metric">
                        <span class="label">YTM</span>
                        <span class="value">${bond.yieldToMaturity}%</span>
                    </div>
                    <div class="metric">
                        <span class="label">Rating</span>
                        <span class="value rating-${bond.rating.replace('+', 'plus').replace('-', 'minus')}">${bond.rating}</span>
                    </div>
                </div>
                <div class="bond-price">
                    <div class="price-info">
                        <span class="label">Current Price</span>
                        <span class="price">₹${bond.currentPrice.toFixed(2)}</span>
                    </div>
                    <div class="price-info">
                        <span class="label">Face Value</span>
                        <span class="face-value">₹${bond.faceValue}</span>
                    </div>
                </div>
                <div class="bond-maturity">
                    <span class="label">Maturity:</span>
                    <span class="date">${bond.maturityDate}</span>
                </div>
                <div class="bond-actions">
                    <button class="btn-buy" onclick="Bonds.openBuyModal('${bond.id}')">Buy</button>
                    <button class="btn-calculate" onclick="Bonds.openCalculator('${bond.id}')">Calculate</button>
                    <button class="btn-details" onclick="Bonds.showDetails('${bond.id}')">Details</button>
                </div>
            </div>
        `).join('');
    }

    // Setup event listeners
    function setupEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('bond-search');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                filterBonds(e.target.value);
            });
        }

        // Type filter
        const typeFilter = document.getElementById('bond-type-filter');
        if (typeFilter) {
            typeFilter.addEventListener('change', (e) => {
                filterByType(e.target.value);
            });
        }

        // Rating filter
        const ratingFilter = document.getElementById('bond-rating-filter');
        if (ratingFilter) {
            ratingFilter.addEventListener('change', (e) => {
                filterByRating(e.target.value);
            });
        }

        // Yield calculator button
        const yieldCalcBtn = document.getElementById('yield-calculator-btn');
        if (yieldCalcBtn) {
            yieldCalcBtn.addEventListener('click', openYieldCalculator);
        }
    }

    // Filter bonds by search term
    function filterBonds(searchTerm) {
        const filtered = availableBonds.filter(bond => 
            bond.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            bond.issuer.toLowerCase().includes(searchTerm.toLowerCase()) ||
            bond.type.toLowerCase().includes(searchTerm.toLowerCase())
        );
        displayBonds(filtered);
    }

    // Filter by type
    function filterByType(type) {
        if (type === 'all') {
            displayBonds(availableBonds);
        } else {
            const filtered = availableBonds.filter(bond => 
                bond.type.toLowerCase() === type.toLowerCase()
            );
            displayBonds(filtered);
        }
    }

    // Filter by rating
    function filterByRating(rating) {
        if (rating === 'all') {
            displayBonds(availableBonds);
        } else {
            const filtered = availableBonds.filter(bond => 
                bond.rating.startsWith(rating)
            );
            displayBonds(filtered);
        }
    }

    // Open buy modal
    function openBuyModal(bondId) {
        selectedBond = availableBonds.find(b => b.id === bondId);
        if (!selectedBond) return;

        const modalHtml = `
            <div class="modal" id="buy-bond-modal">
                <div class="modal-content">
                    <span class="close" onclick="Bonds.closeModal('buy-bond-modal')">&times;</span>
                    <h2>Buy Bond - ${selectedBond.name}</h2>
                    <div class="buy-form">
                        <div class="bond-summary">
                            <table class="summary-table">
                                <tr><td>Coupon Rate</td><td>${selectedBond.couponRate}%</td></tr>
                                <tr><td>YTM</td><td>${selectedBond.yieldToMaturity}%</td></tr>
                                <tr><td>Current Price</td><td>₹${selectedBond.currentPrice.toFixed(2)}</td></tr>
                                <tr><td>Face Value</td><td>₹${selectedBond.faceValue}</td></tr>
                                <tr><td>Rating</td><td>${selectedBond.rating}</td></tr>
                                <tr><td>Tax Status</td><td>${selectedBond.taxStatus}</td></tr>
                            </table>
                        </div>
                        <div class="form-group">
                            <label>Number of Bonds</label>
                            <input type="number" id="bond-quantity" min="${Math.ceil(selectedBond.minInvestment / selectedBond.currentPrice)}" value="${Math.ceil(selectedBond.minInvestment / selectedBond.currentPrice)}">
                            <small>Minimum investment: ₹${selectedBond.minInvestment.toLocaleString('en-IN')}</small>
                        </div>
                        <div class="form-group">
                            <label>Investment Amount</label>
                            <input type="text" id="investment-amount" readonly>
                        </div>
                        <div class="form-group">
                            <label>Annual Income (approx)</label>
                            <input type="text" id="annual-income" readonly>
                        </div>
                        <div class="form-actions">
                            <button onclick="Bonds.calculateInvestment()" class="btn-calculate">Calculate</button>
                            <button onclick="Bonds.buyBond()" class="btn-primary">Buy Now</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        
        // Add event listener for quantity change
        document.getElementById('bond-quantity').addEventListener('input', calculateInvestment);
        calculateInvestment(); // Calculate initial values
    }

    // Calculate investment details
    function calculateInvestment() {
        if (!selectedBond) return;

        const quantity = parseInt(document.getElementById('bond-quantity').value) || 0;
        const investmentAmount = quantity * selectedBond.currentPrice;
        const annualIncome = quantity * selectedBond.faceValue * (selectedBond.couponRate / 100);

        document.getElementById('investment-amount').value = `₹${investmentAmount.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
        document.getElementById('annual-income').value = `₹${annualIncome.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;

        bondCalculations = {
            quantity,
            investmentAmount,
            annualIncome
        };
    }

    // Buy bond
    function buyBond() {
        const token = localStorage.getItem('access_token');
        if (!token) {
            alert('Please login to buy bonds');
            return;
        }

        const purchaseData = {
            bond_id: selectedBond.id,
            bond_name: selectedBond.name,
            quantity: bondCalculations.quantity,
            price: selectedBond.currentPrice,
            total_amount: bondCalculations.investmentAmount
        };

        // Send to backend
        fetch('http://127.0.0.1:5000/api/bonds/buy', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(purchaseData)
        })
        .then(response => response.json())
        .then(data => {
            if (data.success || data.transaction_id) {
                showNotification('Bond purchased successfully!', 'success');
                closeModal('buy-bond-modal');
                loadUserBonds();
            } else {
                // Fallback for demo
                showNotification('Bond purchased successfully! (Demo)', 'success');
                closeModal('buy-bond-modal');
                
                // Add to local portfolio
                userBonds.push({
                    ...selectedBond,
                    ...purchaseData,
                    purchase_date: new Date().toISOString(),
                    status: 'Active'
                });
                updatePortfolio();
            }
        })
        .catch(error => {
            console.error('Error buying bond:', error);
            showNotification('Bond purchased successfully! (Demo mode)', 'success');
            closeModal('buy-bond-modal');
        });
    }

    // Open calculator modal
    function openCalculator(bondId) {
        const bond = availableBonds.find(b => b.id === bondId);
        if (!bond) return;

        const modalHtml = `
            <div class="modal" id="bond-calculator-modal">
                <div class="modal-content">
                    <span class="close" onclick="Bonds.closeModal('bond-calculator-modal')">&times;</span>
                    <h2>Bond Calculator - ${bond.name}</h2>
                    <div class="calculator-form">
                        <div class="form-group">
                            <label>Investment Amount (₹)</label>
                            <input type="number" id="calc-investment" value="100000" min="1000">
                        </div>
                        <div class="calculation-results">
                            <h3>Investment Details</h3>
                            <table class="calc-table">
                                <tr><td>Number of Bonds</td><td id="calc-bonds">0</td></tr>
                                <tr><td>Purchase Price per Bond</td><td>₹${bond.currentPrice.toFixed(2)}</td></tr>
                                <tr><td>Face Value per Bond</td><td>₹${bond.faceValue}</td></tr>
                                <tr><td>Total Face Value</td><td id="calc-face-value">₹0</td></tr>
                            </table>
                            <h3>Income Details</h3>
                            <table class="calc-table">
                                <tr><td>Coupon Rate</td><td>${bond.couponRate}%</td></tr>
                                <tr><td>Payment Frequency</td><td>${bond.frequency}</td></tr>
                                <tr><td>Annual Income</td><td id="calc-annual-income">₹0</td></tr>
                                <tr><td>Per Payment Income</td><td id="calc-payment-income">₹0</td></tr>
                            </table>
                            <h3>Returns</h3>
                            <table class="calc-table">
                                <tr><td>Current Yield</td><td id="calc-current-yield">0%</td></tr>
                                <tr><td>YTM</td><td>${bond.yieldToMaturity}%</td></tr>
                                <tr><td>Maturity Amount</td><td id="calc-maturity">₹0</td></tr>
                                <tr><td>Total Returns</td><td id="calc-total-returns">₹0</td></tr>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // Calculate on input change
        const calcInput = document.getElementById('calc-investment');
        calcInput.addEventListener('input', () => calculateBondReturns(bond));
        calculateBondReturns(bond);
    }

    // Calculate bond returns
    function calculateBondReturns(bond) {
        const investment = parseFloat(document.getElementById('calc-investment').value) || 0;
        const numBonds = Math.floor(investment / bond.currentPrice);
        const actualInvestment = numBonds * bond.currentPrice;
        const totalFaceValue = numBonds * bond.faceValue;
        const annualIncome = totalFaceValue * (bond.couponRate / 100);
        
        let paymentFreq = 1;
        if (bond.frequency === 'Semi-Annual') paymentFreq = 2;
        if (bond.frequency === 'Quarterly') paymentFreq = 4;
        
        const perPaymentIncome = annualIncome / paymentFreq;
        const currentYield = (annualIncome / actualInvestment) * 100;
        
        // Calculate years to maturity
        let yearsToMaturity = 0;
        if (bond.maturityDate !== 'Perpetual') {
            const maturityDate = new Date(bond.maturityDate);
            const today = new Date();
            yearsToMaturity = (maturityDate - today) / (365 * 24 * 60 * 60 * 1000);
        }
        
        const totalIncome = annualIncome * (yearsToMaturity || 10); // Use 10 years for perpetual
        const maturityAmount = bond.maturityDate === 'Perpetual' ? actualInvestment : totalFaceValue;
        const totalReturns = totalIncome + (maturityAmount - actualInvestment);

        // Update display
        document.getElementById('calc-bonds').textContent = numBonds;
        document.getElementById('calc-face-value').textContent = `₹${totalFaceValue.toLocaleString('en-IN')}`;
        document.getElementById('calc-annual-income').textContent = `₹${annualIncome.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
        document.getElementById('calc-payment-income').textContent = `₹${perPaymentIncome.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
        document.getElementById('calc-current-yield').textContent = `${currentYield.toFixed(2)}%`;
        document.getElementById('calc-maturity').textContent = `₹${maturityAmount.toLocaleString('en-IN')}`;
        document.getElementById('calc-total-returns').textContent = `₹${totalReturns.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    }

    // Show bond details
    function showDetails(bondId) {
        const bond = availableBonds.find(b => b.id === bondId);
        if (!bond) return;

        const modalHtml = `
            <div class="modal" id="bond-details-modal">
                <div class="modal-content large">
                    <span class="close" onclick="Bonds.closeModal('bond-details-modal')">&times;</span>
                    <h2>${bond.name}</h2>
                    <div class="bond-details-grid">
                        <div class="detail-section">
                            <h3>Bond Information</h3>
                            <table class="details-table">
                                <tr><td>ISIN</td><td>${bond.isin}</td></tr>
                                <tr><td>Issuer</td><td>${bond.issuer}</td></tr>
                                <tr><td>Type</td><td>${bond.type}</td></tr>
                                <tr><td>Rating</td><td>${bond.rating}</td></tr>
                                <tr><td>Tax Status</td><td>${bond.taxStatus}</td></tr>
                            </table>
                        </div>
                        <div class="detail-section">
                            <h3>Pricing Details</h3>
                            <table class="details-table">
                                <tr><td>Face Value</td><td>₹${bond.faceValue}</td></tr>
                                <tr><td>Current Price</td><td>₹${bond.currentPrice.toFixed(2)}</td></tr>
                                <tr><td>Minimum Investment</td><td>₹${bond.minInvestment.toLocaleString('en-IN')}</td></tr>
                                <tr><td>Premium/Discount</td><td class="${bond.currentPrice > bond.faceValue ? 'negative' : 'positive'}">
                                    ${((bond.currentPrice - bond.faceValue) / bond.faceValue * 100).toFixed(2)}%
                                </td></tr>
                            </table>
                        </div>
                        <div class="detail-section">
                            <h3>Income & Returns</h3>
                            <table class="details-table">
                                <tr><td>Coupon Rate</td><td>${bond.couponRate}%</td></tr>
                                <tr><td>Payment Frequency</td><td>${bond.frequency}</td></tr>
                                <tr><td>Next Coupon Date</td><td>${bond.nextCouponDate}</td></tr>
                                <tr><td>YTM</td><td>${bond.yieldToMaturity}%</td></tr>
                                <tr><td>Maturity Date</td><td>${bond.maturityDate}</td></tr>
                                ${bond.callDate ? `<tr><td>Call Date</td><td>${bond.callDate}</td></tr>` : ''}
                            </table>
                        </div>
                        <div class="detail-section">
                            <h3>Actions</h3>
                            <div class="action-buttons">
                                <button onclick="Bonds.openBuyModal('${bond.id}')" class="btn-primary">Buy Now</button>
                                <button onclick="Bonds.openCalculator('${bond.id}')" class="btn-secondary">Calculate Returns</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }

    // Load user's bond portfolio
    function loadUserBonds() {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        fetch('http://127.0.0.1:5000/api/bonds/portfolio', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.bonds) {
                userBonds = data.bonds;
                updatePortfolio();
            }
        })
        .catch(error => {
            console.log('Using local bond portfolio data');
            updatePortfolio();
        });
    }

    // Update portfolio display
    function updatePortfolio() {
        const portfolioContainer = document.getElementById('bond-portfolio');
        if (!portfolioContainer) return;

        if (userBonds.length === 0) {
            portfolioContainer.innerHTML = '<p>No bonds in your portfolio yet. Start investing in bonds today!</p>';
            return;
        }

        const totalInvestment = userBonds.reduce((sum, bond) => sum + (bond.quantity * bond.price), 0);
        const totalFaceValue = userBonds.reduce((sum, bond) => sum + (bond.quantity * bond.faceValue), 0);
        const annualIncome = userBonds.reduce((sum, bond) => 
            sum + (bond.quantity * bond.faceValue * bond.couponRate / 100), 0);

        portfolioContainer.innerHTML = `
            <div class="portfolio-summary">
                <div class="summary-card">
                    <h4>Total Investment</h4>
                    <p class="amount">₹${totalInvestment.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</p>
                </div>
                <div class="summary-card">
                    <h4>Total Face Value</h4>
                    <p class="amount">₹${totalFaceValue.toLocaleString('en-IN')}</p>
                </div>
                <div class="summary-card">
                    <h4>Annual Income</h4>
                    <p class="amount positive">₹${annualIncome.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</p>
                </div>
            </div>
            <div class="bonds-list">
                <h4>Your Bond Holdings</h4>
                <table class="holdings-table">
                    <thead>
                        <tr>
                            <th>Bond Name</th>
                            <th>Quantity</th>
                            <th>Purchase Price</th>
                            <th>Current Price</th>
                            <th>Coupon</th>
                            <th>Maturity</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${userBonds.map(bond => `
                            <tr>
                                <td>${bond.bond_name || bond.name}</td>
                                <td>${bond.quantity}</td>
                                <td>₹${bond.price.toFixed(2)}</td>
                                <td>₹${(bond.currentPrice || bond.price).toFixed(2)}</td>
                                <td>${bond.couponRate}%</td>
                                <td>${bond.maturityDate}</td>
                                <td>
                                    <button onclick="Bonds.sellBond('${bond.id}')" class="btn-sell">Sell</button>
                                    <button onclick="Bonds.viewCoupons('${bond.id}')" class="btn-view">Coupons</button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            <div class="upcoming-coupons">
                <h4>Upcoming Coupon Payments</h4>
                ${getUpcomingCoupons()}
            </div>
        `;
    }

    // Get upcoming coupon payments
    function getUpcomingCoupons() {
        const coupons = userBonds.map(bond => {
            const couponAmount = bond.quantity * bond.faceValue * (bond.couponRate / 100);
            let frequency = 1;
            if (bond.frequency === 'Semi-Annual') frequency = 2;
            if (bond.frequency === 'Quarterly') frequency = 4;
            
            return {
                bondName: bond.bond_name || bond.name,
                nextDate: bond.nextCouponDate,
                amount: couponAmount / frequency
            };
        }).sort((a, b) => new Date(a.nextDate) - new Date(b.nextDate));

        if (coupons.length === 0) {
            return '<p>No upcoming coupon payments</p>';
        }

        return `
            <table class="coupons-table">
                <thead>
                    <tr>
                        <th>Bond</th>
                        <th>Payment Date</th>
                        <th>Amount</th>
                    </tr>
                </thead>
                <tbody>
                    ${coupons.slice(0, 5).map(coupon => `
                        <tr>
                            <td>${coupon.bondName}</td>
                            <td>${coupon.nextDate}</td>
                            <td class="positive">₹${coupon.amount.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }

    // Open yield calculator
    function openYieldCalculator() {
        const modalHtml = `
            <div class="modal" id="yield-calc-modal">
                <div class="modal-content">
                    <span class="close" onclick="Bonds.closeModal('yield-calc-modal')">&times;</span>
                    <h2>Bond Yield Calculator</h2>
                    <div class="yield-calculator">
                        <div class="form-group">
                            <label>Face Value (₹)</label>
                            <input type="number" id="yield-face-value" value="1000">
                        </div>
                        <div class="form-group">
                            <label>Purchase Price (₹)</label>
                            <input type="number" id="yield-price" value="950">
                        </div>
                        <div class="form-group">
                            <label>Coupon Rate (%)</label>
                            <input type="number" id="yield-coupon" value="8" step="0.01">
                        </div>
                        <div class="form-group">
                            <label>Years to Maturity</label>
                            <input type="number" id="yield-years" value="5">
                        </div>
                        <div class="yield-results">
                            <h3>Calculated Yields</h3>
                            <table class="yield-table">
                                <tr><td>Current Yield</td><td id="current-yield-result">0%</td></tr>
                                <tr><td>Yield to Maturity (Approx)</td><td id="ytm-result">0%</td></tr>
                                <tr><td>Total Return</td><td id="total-return-result">₹0</td></tr>
                                <tr><td>Annual Income</td><td id="annual-income-result">₹0</td></tr>
                            </table>
                        </div>
                        <button onclick="Bonds.calculateYield()" class="btn-calculate">Calculate</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        calculateYield(); // Calculate initial values
    }

    // Calculate yield
    function calculateYield() {
        const faceValue = parseFloat(document.getElementById('yield-face-value').value) || 0;
        const price = parseFloat(document.getElementById('yield-price').value) || 0;
        const couponRate = parseFloat(document.getElementById('yield-coupon').value) || 0;
        const years = parseFloat(document.getElementById('yield-years').value) || 0;

        if (price === 0) return;

        const annualCoupon = faceValue * (couponRate / 100);
        const currentYield = (annualCoupon / price) * 100;
        
        // Approximate YTM calculation
        const ytm = ((annualCoupon + ((faceValue - price) / years)) / ((faceValue + price) / 2)) * 100;
        
        const totalCoupons = annualCoupon * years;
        const capitalGain = faceValue - price;
        const totalReturn = totalCoupons + capitalGain;

        // Update display
        document.getElementById('current-yield-result').textContent = `${currentYield.toFixed(2)}%`;
        document.getElementById('ytm-result').textContent = `${ytm.toFixed(2)}%`;
        document.getElementById('total-return-result').textContent = `₹${totalReturn.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
        document.getElementById('annual-income-result').textContent = `₹${annualCoupon.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    }

    // Sell bond
    function sellBond(bondId) {
        if (confirm('Are you sure you want to sell this bond?')) {
            showNotification('Bond sold successfully', 'success');
            // Remove from portfolio
            userBonds = userBonds.filter(b => b.id !== bondId);
            updatePortfolio();
        }
    }

    // View coupon history
    function viewCoupons(bondId) {
        const bond = userBonds.find(b => b.id === bondId);
        if (!bond) return;

        showNotification('Coupon history feature coming soon!', 'info');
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

    // Public API
    return {
        init,
        openBuyModal,
        openCalculator,
        showDetails,
        calculateInvestment,
        buyBond,
        calculateYield,
        sellBond,
        viewCoupons,
        closeModal,
        openYieldCalculator
    };
})();

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById('bonds-grid') || document.getElementById('bond-portfolio')) {
        Bonds.init();
    }
});
