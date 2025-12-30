// Fixed Deposits Module
const FixedDeposits = (function() {
    'use strict';

    // State management
    let availableFDs = [];
    let userFDs = [];
    let selectedFD = null;
    let fdCalculations = {};

    // Mock FD data (replace with API)
    const mockFDs = [
        {
            id: 'FD001',
            bankName: 'State Bank of India',
            bankLogo: '🏦',
            type: 'Regular FD',
            minAmount: 1000,
            maxAmount: 10000000,
            tenures: [
                { months: 1, rate: 3.00 },
                { months: 3, rate: 4.40 },
                { months: 6, rate: 5.40 },
                { months: 9, rate: 5.75 },
                { months: 12, rate: 6.10 },
                { months: 18, rate: 6.25 },
                { months: 24, rate: 6.30 },
                { months: 36, rate: 6.25 },
                { months: 60, rate: 6.20 }
            ],
            seniorCitizenBonus: 0.50,
            compoundingFrequency: 'Quarterly',
            prematureWithdrawalPenalty: 1.00,
            autoRenewalAvailable: true,
            loanAgainstFD: 90, // percentage
            rating: 'AAA'
        },
        {
            id: 'FD002',
            bankName: 'HDFC Bank',
            bankLogo: '🏦',
            type: 'Regular FD',
            minAmount: 5000,
            maxAmount: 10000000,
            tenures: [
                { months: 1, rate: 3.50 },
                { months: 3, rate: 4.90 },
                { months: 6, rate: 5.90 },
                { months: 9, rate: 6.25 },
                { months: 12, rate: 6.60 },
                { months: 18, rate: 6.75 },
                { months: 24, rate: 6.80 },
                { months: 36, rate: 6.75 },
                { months: 60, rate: 6.70 }
            ],
            seniorCitizenBonus: 0.50,
            compoundingFrequency: 'Quarterly',
            prematureWithdrawalPenalty: 1.00,
            autoRenewalAvailable: true,
            loanAgainstFD: 90,
            rating: 'AAA'
        },
        {
            id: 'FD003',
            bankName: 'ICICI Bank',
            bankLogo: '🏦',
            type: 'Tax Saver FD',
            minAmount: 10000,
            maxAmount: 1500000,
            tenures: [
                { months: 60, rate: 6.90, lockIn: true }
            ],
            seniorCitizenBonus: 0.50,
            compoundingFrequency: 'Quarterly',
            prematureWithdrawalPenalty: 0, // Not allowed
            autoRenewalAvailable: false,
            loanAgainstFD: 0, // Not allowed
            rating: 'AAA',
            taxBenefit: '80C'
        },
        {
            id: 'FD004',
            bankName: 'Axis Bank',
            bankLogo: '🏦',
            type: 'Regular FD',
            minAmount: 5000,
            maxAmount: 10000000,
            tenures: [
                { months: 1, rate: 3.50 },
                { months: 3, rate: 5.00 },
                { months: 6, rate: 6.00 },
                { months: 9, rate: 6.40 },
                { months: 12, rate: 6.70 },
                { months: 18, rate: 6.85 },
                { months: 24, rate: 6.90 },
                { months: 36, rate: 6.85 },
                { months: 60, rate: 6.80 }
            ],
            seniorCitizenBonus: 0.50,
            compoundingFrequency: 'Quarterly',
            prematureWithdrawalPenalty: 1.00,
            autoRenewalAvailable: true,
            loanAgainstFD: 85,
            rating: 'AA+'
        },
        {
            id: 'FD005',
            bankName: 'Kotak Mahindra Bank',
            bankLogo: '🏦',
            type: 'Regular FD',
            minAmount: 5000,
            maxAmount: 10000000,
            tenures: [
                { months: 1, rate: 3.50 },
                { months: 3, rate: 4.50 },
                { months: 6, rate: 5.50 },
                { months: 9, rate: 6.00 },
                { months: 12, rate: 6.40 },
                { months: 18, rate: 6.50 },
                { months: 24, rate: 6.60 },
                { months: 36, rate: 6.55 },
                { months: 60, rate: 6.50 }
            ],
            seniorCitizenBonus: 0.50,
            compoundingFrequency: 'Quarterly',
            prematureWithdrawalPenalty: 0.50,
            autoRenewalAvailable: true,
            loanAgainstFD: 85,
            rating: 'AA+'
        }
    ];

    // Initialize module
    function init() {
        console.log('Initializing Fixed Deposits module...');
        loadFDs();
        setupEventListeners();
        loadUserFDs();
        updateDashboard();
    }

    // Load available FDs
    function loadFDs() {
        const token = localStorage.getItem('access_token');
        
        if (token) {
            fetch('http://127.0.0.1:5000/api/fixed-deposits', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.fds) {
                    availableFDs = data.fds;
                } else {
                    availableFDs = mockFDs;
                }
                displayFDs();
            })
            .catch(error => {
                console.log('Using mock FD data');
                availableFDs = mockFDs;
                displayFDs();
            });
        } else {
            availableFDs = mockFDs;
            displayFDs();
        }
    }

    // Display FDs
    function displayFDs(fds = availableFDs) {
        const fdsGrid = document.getElementById('fd-grid');
        if (!fdsGrid) return;

        fdsGrid.innerHTML = fds.map(fd => {
            const maxRate = Math.max(...fd.tenures.map(t => t.rate));
            
            return `
                <div class="fd-card" data-fd-id="${fd.id}">
                    <div class="fd-header">
                        <div class="bank-info">
                            <span class="bank-logo">${fd.bankLogo}</span>
                            <h3>${fd.bankName}</h3>
                        </div>
                        <span class="fd-type ${fd.type.toLowerCase().replace(' ', '-')}">${fd.type}</span>
                    </div>
                    <div class="fd-rates">
                        <div class="rate-display">
                            <span class="rate-label">Interest Rate</span>
                            <span class="rate-value">Up to ${maxRate}%</span>
                        </div>
                        <div class="rating">
                            <span class="rating-label">Rating:</span>
                            <span class="rating-value">${fd.rating}</span>
                        </div>
                    </div>
                    <div class="fd-features">
                        <div class="feature">
                            <span class="feature-label">Min Amount:</span>
                            <span class="feature-value">₹${fd.minAmount.toLocaleString('en-IN')}</span>
                        </div>
                        <div class="feature">
                            <span class="feature-label">Senior Citizen:</span>
                            <span class="feature-value">+${fd.seniorCitizenBonus}%</span>
                        </div>
                        <div class="feature">
                            <span class="feature-label">Compounding:</span>
                            <span class="feature-value">${fd.compoundingFrequency}</span>
                        </div>
                    </div>
                    <div class="fd-tenures">
                        <span class="tenure-label">Available Tenures:</span>
                        <div class="tenure-chips">
                            ${fd.tenures.slice(0, 3).map(t => `
                                <span class="tenure-chip">${formatTenure(t.months)} @ ${t.rate}%</span>
                            `).join('')}
                            ${fd.tenures.length > 3 ? `<span class="tenure-more">+${fd.tenures.length - 3} more</span>` : ''}
                        </div>
                    </div>
                    <div class="fd-actions">
                        <button class="btn-open-fd" onclick="FixedDeposits.openFDModal('${fd.id}')">Open FD</button>
                        <button class="btn-calculate" onclick="FixedDeposits.openCalculator('${fd.id}')">Calculate</button>
                        <button class="btn-compare" onclick="FixedDeposits.addToCompare('${fd.id}')">Compare</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Format tenure display
    function formatTenure(months) {
        if (months < 12) return `${months}M`;
        const years = Math.floor(months / 12);
        const remainingMonths = months % 12;
        if (remainingMonths === 0) return `${years}Y`;
        return `${years}Y ${remainingMonths}M`;
    }

    // Setup event listeners
    function setupEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('fd-search');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                filterFDs(e.target.value);
            });
        }

        // Type filter
        const typeFilter = document.getElementById('fd-type-filter');
        if (typeFilter) {
            typeFilter.addEventListener('change', (e) => {
                filterByType(e.target.value);
            });
        }

        // FD Calculator button
        const fdCalcBtn = document.getElementById('fd-calculator-btn');
        if (fdCalcBtn) {
            fdCalcBtn.addEventListener('click', openGeneralCalculator);
        }

        // Compare FDs button
        const compareBtn = document.getElementById('compare-fds-btn');
        if (compareBtn) {
            compareBtn.addEventListener('click', showComparison);
        }
    }

    // Filter FDs
    function filterFDs(searchTerm) {
        const filtered = availableFDs.filter(fd => 
            fd.bankName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            fd.type.toLowerCase().includes(searchTerm.toLowerCase())
        );
        displayFDs(filtered);
    }

    // Filter by type
    function filterByType(type) {
        if (type === 'all') {
            displayFDs(availableFDs);
        } else {
            const filtered = availableFDs.filter(fd => 
                fd.type.toLowerCase() === type.toLowerCase()
            );
            displayFDs(filtered);
        }
    }

    // Open FD modal
    function openFDModal(fdId) {
        selectedFD = availableFDs.find(fd => fd.id === fdId);
        if (!selectedFD) return;

        const modalHtml = `
            <div class="modal" id="open-fd-modal">
                <div class="modal-content">
                    <span class="close" onclick="FixedDeposits.closeModal('open-fd-modal')">&times;</span>
                    <h2>Open Fixed Deposit - ${selectedFD.bankName}</h2>
                    <div class="fd-form">
                        <div class="form-group">
                            <label>Deposit Amount (₹)</label>
                            <input type="number" id="fd-amount" min="${selectedFD.minAmount}" max="${selectedFD.maxAmount}" value="100000">
                            <small>Min: ₹${selectedFD.minAmount.toLocaleString('en-IN')} | Max: ₹${selectedFD.maxAmount.toLocaleString('en-IN')}</small>
                        </div>
                        <div class="form-group">
                            <label>Tenure</label>
                            <select id="fd-tenure">
                                ${selectedFD.tenures.map(t => `
                                    <option value="${t.months}" data-rate="${t.rate}">
                                        ${formatTenure(t.months)} - ${t.rate}% p.a.
                                    </option>
                                `).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Customer Type</label>
                            <select id="customer-type">
                                <option value="regular">Regular</option>
                                <option value="senior">Senior Citizen (+${selectedFD.seniorCitizenBonus}%)</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Interest Payout</label>
                            <select id="interest-payout">
                                <option value="maturity">On Maturity</option>
                                <option value="monthly">Monthly</option>
                                <option value="quarterly">Quarterly</option>
                                <option value="yearly">Yearly</option>
                            </select>
                        </div>
                        ${selectedFD.autoRenewalAvailable ? `
                            <div class="form-group">
                                <label>
                                    <input type="checkbox" id="auto-renewal"> Enable Auto-Renewal
                                </label>
                            </div>
                        ` : ''}
                        <div class="fd-calculation" id="fd-calculation">
                            <!-- Calculation results will appear here -->
                        </div>
                        <div class="form-actions">
                            <button onclick="FixedDeposits.calculateFD()" class="btn-calculate">Calculate Returns</button>
                            <button onclick="FixedDeposits.openFD()" class="btn-primary">Open FD</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        
        // Add event listeners
        document.getElementById('fd-amount').addEventListener('input', calculateFD);
        document.getElementById('fd-tenure').addEventListener('change', calculateFD);
        document.getElementById('customer-type').addEventListener('change', calculateFD);
        document.getElementById('interest-payout').addEventListener('change', calculateFD);
        
        calculateFD(); // Calculate initial values
    }

    // Calculate FD returns
    function calculateFD() {
        if (!selectedFD) return;

        const amount = parseFloat(document.getElementById('fd-amount').value) || 0;
        const tenureSelect = document.getElementById('fd-tenure');
        const tenureMonths = parseInt(tenureSelect.value);
        const baseRate = parseFloat(tenureSelect.options[tenureSelect.selectedIndex].dataset.rate);
        const customerType = document.getElementById('customer-type').value;
        const interestPayout = document.getElementById('interest-payout').value;

        let rate = baseRate;
        if (customerType === 'senior') {
            rate += selectedFD.seniorCitizenBonus;
        }

        // Calculate based on compounding frequency
        let compoundingFreq = 4; // Quarterly by default
        if (selectedFD.compoundingFrequency === 'Monthly') compoundingFreq = 12;
        if (selectedFD.compoundingFrequency === 'Half-Yearly') compoundingFreq = 2;
        if (selectedFD.compoundingFrequency === 'Yearly') compoundingFreq = 1;

        const years = tenureMonths / 12;
        let maturityAmount, totalInterest;

        if (interestPayout === 'maturity') {
            // Compound interest
            maturityAmount = amount * Math.pow((1 + (rate / 100) / compoundingFreq), compoundingFreq * years);
            totalInterest = maturityAmount - amount;
        } else {
            // Simple interest for regular payouts
            totalInterest = amount * (rate / 100) * years;
            maturityAmount = amount; // Principal returned at maturity
            
            let payoutFreq = 1;
            if (interestPayout === 'monthly') payoutFreq = 12;
            if (interestPayout === 'quarterly') payoutFreq = 4;
            
            const periodicPayout = totalInterest / (years * payoutFreq);
            
            fdCalculations.periodicPayout = periodicPayout;
            fdCalculations.payoutFrequency = interestPayout;
        }

        fdCalculations = {
            ...fdCalculations,
            principal: amount,
            tenure: tenureMonths,
            rate: rate,
            maturityAmount: maturityAmount,
            totalInterest: totalInterest,
            customerType: customerType
        };

        const calculationDiv = document.getElementById('fd-calculation');
        if (calculationDiv) {
            calculationDiv.innerHTML = `
                <div class="calculation-results">
                    <h4>FD Summary</h4>
                    <table class="calc-table">
                        <tr><td>Principal Amount</td><td>₹${amount.toLocaleString('en-IN')}</td></tr>
                        <tr><td>Interest Rate</td><td>${rate.toFixed(2)}% p.a.</td></tr>
                        <tr><td>Tenure</td><td>${formatTenure(tenureMonths)}</td></tr>
                        <tr><td>Total Interest</td><td class="positive">₹${totalInterest.toLocaleString('en-IN', {maximumFractionDigits: 0})}</td></tr>
                        ${interestPayout !== 'maturity' ? `
                            <tr><td>${interestPayout} Payout</td><td>₹${fdCalculations.periodicPayout.toLocaleString('en-IN', {maximumFractionDigits: 0})}</td></tr>
                        ` : ''}
                        <tr class="total"><td>Maturity Amount</td><td>₹${maturityAmount.toLocaleString('en-IN', {maximumFractionDigits: 0})}</td></tr>
                    </table>
                </div>
            `;
        }
    }

    // Open FD
    function openFD() {
        const token = localStorage.getItem('access_token');
        if (!token) {
            alert('Please login to open Fixed Deposit');
            return;
        }

        const autoRenewal = document.getElementById('auto-renewal');
        const fdData = {
            bank_id: selectedFD.id,
            bank_name: selectedFD.bankName,
            amount: fdCalculations.principal,
            tenure_months: fdCalculations.tenure,
            interest_rate: fdCalculations.rate,
            maturity_amount: fdCalculations.maturityAmount,
            interest_payout: document.getElementById('interest-payout').value,
            customer_type: fdCalculations.customerType,
            auto_renewal: autoRenewal ? autoRenewal.checked : false
        };

        // Send to backend
        fetch('http://127.0.0.1:5000/api/fixed-deposits/open', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(fdData)
        })
        .then(response => response.json())
        .then(data => {
            if (data.success || data.fd_id) {
                showNotification('Fixed Deposit opened successfully!', 'success');
                closeModal('open-fd-modal');
                loadUserFDs();
            } else {
                // Fallback for demo
                showNotification('Fixed Deposit opened successfully! (Demo)', 'success');
                closeModal('open-fd-modal');
                
                // Add to local FDs
                userFDs.push({
                    ...fdData,
                    id: `FD${Date.now()}`,
                    start_date: new Date().toISOString(),
                    maturity_date: new Date(Date.now() + fdData.tenure_months * 30 * 24 * 60 * 60 * 1000).toISOString(),
                    status: 'Active'
                });
                updateDashboard();
            }
        })
        .catch(error => {
            console.error('Error opening FD:', error);
            showNotification('Fixed Deposit opened successfully! (Demo mode)', 'success');
            closeModal('open-fd-modal');
        });
    }

    // Open calculator for specific FD
    function openCalculator(fdId) {
        const fd = availableFDs.find(f => f.id === fdId);
        if (!fd) return;

        const modalHtml = `
            <div class="modal" id="fd-calc-modal">
                <div class="modal-content">
                    <span class="close" onclick="FixedDeposits.closeModal('fd-calc-modal')">&times;</span>
                    <h2>FD Calculator - ${fd.bankName}</h2>
                    <div class="calculator-form">
                        <div class="form-group">
                            <label>Deposit Amount (₹)</label>
                            <input type="number" id="calc-amount" value="100000" min="1000">
                        </div>
                        <div class="form-group">
                            <label>Tenure</label>
                            <select id="calc-tenure">
                                ${fd.tenures.map(t => `
                                    <option value="${t.months}" data-rate="${t.rate}">
                                        ${formatTenure(t.months)} - ${t.rate}% p.a.
                                    </option>
                                `).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label>
                                <input type="checkbox" id="calc-senior"> Senior Citizen (+${fd.seniorCitizenBonus}%)
                            </label>
                        </div>
                        <div class="calculation-results" id="specific-calc-results">
                            <!-- Results will appear here -->
                        </div>
                        <button onclick="FixedDeposits.calculateSpecificFD('${fd.id}')" class="btn-calculate">Calculate</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        calculateSpecificFD(fd.id);
    }

    // Calculate specific FD
    function calculateSpecificFD(fdId) {
        const fd = availableFDs.find(f => f.id === fdId);
        if (!fd) return;

        const amount = parseFloat(document.getElementById('calc-amount').value) || 0;
        const tenureSelect = document.getElementById('calc-tenure');
        const tenureMonths = parseInt(tenureSelect.value);
        const baseRate = parseFloat(tenureSelect.options[tenureSelect.selectedIndex].dataset.rate);
        const isSenior = document.getElementById('calc-senior').checked;

        let rate = baseRate;
        if (isSenior) {
            rate += fd.seniorCitizenBonus;
        }

        // Calculate compound interest
        let compoundingFreq = 4; // Quarterly by default
        if (fd.compoundingFrequency === 'Monthly') compoundingFreq = 12;
        if (fd.compoundingFrequency === 'Half-Yearly') compoundingFreq = 2;
        if (fd.compoundingFrequency === 'Yearly') compoundingFreq = 1;

        const years = tenureMonths / 12;
        const maturityAmount = amount * Math.pow((1 + (rate / 100) / compoundingFreq), compoundingFreq * years);
        const totalInterest = maturityAmount - amount;
        const effectiveYield = ((maturityAmount / amount - 1) / years) * 100;

        const resultsDiv = document.getElementById('specific-calc-results');
        if (resultsDiv) {
            resultsDiv.innerHTML = `
                <h3>Returns Calculation</h3>
                <table class="calc-table">
                    <tr><td>Principal</td><td>₹${amount.toLocaleString('en-IN')}</td></tr>
                    <tr><td>Interest Rate</td><td>${rate.toFixed(2)}% p.a.</td></tr>
                    <tr><td>Tenure</td><td>${formatTenure(tenureMonths)}</td></tr>
                    <tr><td>Total Interest</td><td class="positive">₹${totalInterest.toLocaleString('en-IN', {maximumFractionDigits: 0})}</td></tr>
                    <tr><td>Maturity Amount</td><td class="highlight">₹${maturityAmount.toLocaleString('en-IN', {maximumFractionDigits: 0})}</td></tr>
                    <tr><td>Effective Yield</td><td>${effectiveYield.toFixed(2)}% p.a.</td></tr>
                </table>
                ${fd.prematureWithdrawalPenalty > 0 ? `
                    <p class="note">Note: Premature withdrawal penalty of ${fd.prematureWithdrawalPenalty}% applicable</p>
                ` : ''}
                ${fd.loanAgainstFD > 0 ? `
                    <p class="note">Loan available up to ${fd.loanAgainstFD}% of FD value</p>
                ` : ''}
            `;
        }
    }

    // Open general FD calculator
    function openGeneralCalculator() {
        const modalHtml = `
            <div class="modal" id="general-calc-modal">
                <div class="modal-content">
                    <span class="close" onclick="FixedDeposits.closeModal('general-calc-modal')">&times;</span>
                    <h2>Fixed Deposit Calculator</h2>
                    <div class="calculator-form">
                        <div class="form-group">
                            <label>Principal Amount (₹)</label>
                            <input type="range" id="gen-amount" min="10000" max="1000000" value="100000" step="10000">
                            <span id="gen-amount-display">₹1,00,000</span>
                        </div>
                        <div class="form-group">
                            <label>Interest Rate (% p.a.)</label>
                            <input type="range" id="gen-rate" min="3" max="10" value="6.5" step="0.1">
                            <span id="gen-rate-display">6.5%</span>
                        </div>
                        <div class="form-group">
                            <label>Tenure (Years)</label>
                            <input type="range" id="gen-tenure" min="1" max="10" value="3" step="0.5">
                            <span id="gen-tenure-display">3 years</span>
                        </div>
                        <div class="form-group">
                            <label>Compounding Frequency</label>
                            <select id="gen-compounding">
                                <option value="1">Yearly</option>
                                <option value="2">Half-Yearly</option>
                                <option value="4" selected>Quarterly</option>
                                <option value="12">Monthly</option>
                            </select>
                        </div>
                        <div class="general-calc-results" id="general-calc-results">
                            <!-- Results will appear here -->
                        </div>
                        <div class="comparison-section">
                            <h4>Compare with Inflation</h4>
                            <div class="form-group">
                                <label>Expected Inflation Rate (%)</label>
                                <input type="number" id="inflation-rate" value="5" min="0" max="15" step="0.1">
                            </div>
                            <div id="inflation-comparison">
                                <!-- Inflation comparison will appear here -->
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // Setup event listeners
        ['gen-amount', 'gen-rate', 'gen-tenure', 'gen-compounding', 'inflation-rate'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener(element.type === 'range' ? 'input' : 'change', calculateGeneralFD);
            }
        });

        calculateGeneralFD();
    }

    // Calculate general FD
    function calculateGeneralFD() {
        const amount = parseFloat(document.getElementById('gen-amount').value);
        const rate = parseFloat(document.getElementById('gen-rate').value);
        const years = parseFloat(document.getElementById('gen-tenure').value);
        const compoundingFreq = parseInt(document.getElementById('gen-compounding').value);
        const inflationRate = parseFloat(document.getElementById('inflation-rate').value) || 0;

        // Update display values
        document.getElementById('gen-amount-display').textContent = `₹${amount.toLocaleString('en-IN')}`;
        document.getElementById('gen-rate-display').textContent = `${rate}%`;
        document.getElementById('gen-tenure-display').textContent = `${years} year${years !== 1 ? 's' : ''}`;

        // Calculate maturity amount
        const maturityAmount = amount * Math.pow((1 + (rate / 100) / compoundingFreq), compoundingFreq * years);
        const totalInterest = maturityAmount - amount;
        const effectiveRate = (Math.pow(maturityAmount / amount, 1 / years) - 1) * 100;

        // Calculate real returns after inflation
        const realRate = ((1 + rate / 100) / (1 + inflationRate / 100) - 1) * 100;
        const inflationAdjustedValue = amount * Math.pow(1 + inflationRate / 100, years);
        const realValue = maturityAmount / Math.pow(1 + inflationRate / 100, years);

        // Update results
        document.getElementById('general-calc-results').innerHTML = `
            <h3>FD Returns</h3>
            <div class="results-grid">
                <div class="result-card">
                    <span class="label">Principal</span>
                    <span class="value">₹${amount.toLocaleString('en-IN')}</span>
                </div>
                <div class="result-card">
                    <span class="label">Total Interest</span>
                    <span class="value positive">₹${totalInterest.toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
                </div>
                <div class="result-card highlight">
                    <span class="label">Maturity Amount</span>
                    <span class="value">₹${maturityAmount.toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
                </div>
                <div class="result-card">
                    <span class="label">Effective Annual Rate</span>
                    <span class="value">${effectiveRate.toFixed(2)}%</span>
                </div>
            </div>
        `;

        // Update inflation comparison
        document.getElementById('inflation-comparison').innerHTML = `
            <div class="inflation-results">
                <div class="inflation-card">
                    <span class="label">Real Rate of Return</span>
                    <span class="value ${realRate >= 0 ? 'positive' : 'negative'}">${realRate.toFixed(2)}%</span>
                </div>
                <div class="inflation-card">
                    <span class="label">Inflation Adjusted Value</span>
                    <span class="value">₹${realValue.toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
                </div>
                <div class="inflation-card">
                    <span class="label">Purchasing Power ${realRate >= 0 ? 'Gain' : 'Loss'}</span>
                    <span class="value ${realRate >= 0 ? 'positive' : 'negative'}">
                        ₹${Math.abs(realValue - amount).toLocaleString('en-IN', {maximumFractionDigits: 0})}
                    </span>
                </div>
            </div>
        `;
    }

    // Add to comparison
    let comparisonList = [];
    function addToCompare(fdId) {
        const fd = availableFDs.find(f => f.id === fdId);
        if (!fd) return;

        if (comparisonList.find(f => f.id === fdId)) {
            showNotification('Already added to comparison', 'info');
            return;
        }

        if (comparisonList.length >= 3) {
            showNotification('Maximum 3 FDs can be compared', 'warning');
            return;
        }

        comparisonList.push(fd);
        showNotification(`${fd.bankName} added to comparison`, 'success');
        
        if (comparisonList.length >= 2) {
            showComparison();
        }
    }

    // Show comparison
    function showComparison() {
        if (comparisonList.length < 2) {
            showNotification('Select at least 2 FDs to compare', 'info');
            return;
        }

        const modalHtml = `
            <div class="modal" id="comparison-modal">
                <div class="modal-content large">
                    <span class="close" onclick="FixedDeposits.closeModal('comparison-modal')">&times;</span>
                    <h2>FD Comparison</h2>
                    <div class="comparison-container">
                        <div class="comparison-input">
                            <label>Compare for Amount (₹):</label>
                            <input type="number" id="compare-amount" value="100000" min="1000">
                            <label>Tenure:</label>
                            <select id="compare-tenure">
                                <option value="12">1 Year</option>
                                <option value="24">2 Years</option>
                                <option value="36">3 Years</option>
                                <option value="60">5 Years</option>
                            </select>
                            <button onclick="FixedDeposits.updateComparison()" class="btn-update">Update</button>
                        </div>
                        <div class="comparison-table" id="comparison-table">
                            <!-- Comparison table will appear here -->
                        </div>
                        <button onclick="FixedDeposits.clearComparison()" class="btn-clear">Clear Comparison</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        updateComparison();
    }

    // Update comparison
    function updateComparison() {
        const amount = parseFloat(document.getElementById('compare-amount').value) || 100000;
        const tenure = parseInt(document.getElementById('compare-tenure').value) || 12;

        const comparisonData = comparisonList.map(fd => {
            const tenureData = fd.tenures.find(t => t.months === tenure) || 
                             fd.tenures[fd.tenures.length - 1]; // Use longest if not available
            
            const rate = tenureData.rate;
            const years = tenureData.months / 12;
            
            let compoundingFreq = 4;
            if (fd.compoundingFrequency === 'Monthly') compoundingFreq = 12;
            if (fd.compoundingFrequency === 'Half-Yearly') compoundingFreq = 2;
            if (fd.compoundingFrequency === 'Yearly') compoundingFreq = 1;
            
            const maturityAmount = amount * Math.pow((1 + (rate / 100) / compoundingFreq), compoundingFreq * years);
            const interest = maturityAmount - amount;
            
            return {
                bank: fd.bankName,
                rate: rate,
                seniorRate: rate + fd.seniorCitizenBonus,
                maturityAmount: maturityAmount,
                interest: interest,
                penalty: fd.prematureWithdrawalPenalty,
                loanFacility: fd.loanAgainstFD,
                rating: fd.rating
            };
        });

        const tableDiv = document.getElementById('comparison-table');
        tableDiv.innerHTML = `
            <table class="comparison-results">
                <thead>
                    <tr>
                        <th>Bank</th>
                        <th>Interest Rate</th>
                        <th>Senior Citizen Rate</th>
                        <th>Maturity Amount</th>
                        <th>Total Interest</th>
                        <th>Penalty</th>
                        <th>Loan Facility</th>
                        <th>Rating</th>
                    </tr>
                </thead>
                <tbody>
                    ${comparisonData.map(data => `
                        <tr>
                            <td>${data.bank}</td>
                            <td>${data.rate}%</td>
                            <td>${data.seniorRate}%</td>
                            <td>₹${data.maturityAmount.toLocaleString('en-IN', {maximumFractionDigits: 0})}</td>
                            <td class="positive">₹${data.interest.toLocaleString('en-IN', {maximumFractionDigits: 0})}</td>
                            <td>${data.penalty}%</td>
                            <td>${data.loanFacility}%</td>
                            <td>${data.rating}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }

    // Clear comparison
    function clearComparison() {
        comparisonList = [];
        closeModal('comparison-modal');
        showNotification('Comparison cleared', 'info');
    }

    // Load user FDs
    function loadUserFDs() {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        fetch('http://127.0.0.1:5000/api/fixed-deposits/portfolio', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.fds) {
                userFDs = data.fds;
                updateDashboard();
            }
        })
        .catch(error => {
            console.log('Using local FD portfolio data');
            updateDashboard();
        });
    }

    // Update dashboard
    function updateDashboard() {
        const portfolioContainer = document.getElementById('fd-portfolio');
        if (!portfolioContainer) return;

        if (userFDs.length === 0) {
            portfolioContainer.innerHTML = '<p>No Fixed Deposits yet. Start investing in FDs today!</p>';
            return;
        }

        const totalInvestment = userFDs.reduce((sum, fd) => sum + fd.amount, 0);
        const totalMaturityValue = userFDs.reduce((sum, fd) => sum + (fd.maturity_amount || fd.amount * 1.06), 0);
        const totalInterest = totalMaturityValue - totalInvestment;

        // Group FDs by maturity
        const upcomingMaturities = userFDs
            .filter(fd => fd.status === 'Active')
            .sort((a, b) => new Date(a.maturity_date) - new Date(b.maturity_date))
            .slice(0, 5);

        portfolioContainer.innerHTML = `
            <div class="portfolio-summary">
                <div class="summary-card">
                    <h4>Total Investment</h4>
                    <p class="amount">₹${totalInvestment.toLocaleString('en-IN')}</p>
                </div>
                <div class="summary-card">
                    <h4>Maturity Value</h4>
                    <p class="amount">₹${totalMaturityValue.toLocaleString('en-IN', {maximumFractionDigits: 0})}</p>
                </div>
                <div class="summary-card">
                    <h4>Total Interest</h4>
                    <p class="amount positive">₹${totalInterest.toLocaleString('en-IN', {maximumFractionDigits: 0})}</p>
                </div>
            </div>
            <div class="fd-list">
                <h4>Your Fixed Deposits</h4>
                <table class="fd-table">
                    <thead>
                        <tr>
                            <th>Bank</th>
                            <th>Amount</th>
                            <th>Rate</th>
                            <th>Tenure</th>
                            <th>Maturity Date</th>
                            <th>Maturity Amount</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${userFDs.map(fd => `
                            <tr>
                                <td>${fd.bank_name}</td>
                                <td>₹${fd.amount.toLocaleString('en-IN')}</td>
                                <td>${fd.interest_rate}%</td>
                                <td>${formatTenure(fd.tenure_months)}</td>
                                <td>${new Date(fd.maturity_date).toLocaleDateString('en-IN')}</td>
                                <td>₹${(fd.maturity_amount || fd.amount * 1.06).toLocaleString('en-IN', {maximumFractionDigits: 0})}</td>
                                <td><span class="status ${fd.status.toLowerCase()}">${fd.status}</span></td>
                                <td>
                                    ${fd.status === 'Active' ? `
                                        <button onclick="FixedDeposits.viewDetails('${fd.id}')" class="btn-view">View</button>
                                        ${fd.auto_renewal ? 
                                            `<button onclick="FixedDeposits.cancelAutoRenewal('${fd.id}')" class="btn-cancel">Cancel Auto</button>` :
                                            `<button onclick="FixedDeposits.enableAutoRenewal('${fd.id}')" class="btn-renew">Auto Renew</button>`
                                        }
                                    ` : ''}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            <div class="maturity-schedule">
                <h4>Upcoming Maturities</h4>
                ${upcomingMaturities.length > 0 ? `
                    <div class="maturity-list">
                        ${upcomingMaturities.map(fd => `
                            <div class="maturity-item">
                                <div class="maturity-info">
                                    <span class="bank">${fd.bank_name}</span>
                                    <span class="date">${new Date(fd.maturity_date).toLocaleDateString('en-IN')}</span>
                                </div>
                                <div class="maturity-amount">
                                    <span class="label">Maturity Amount:</span>
                                    <span class="value">₹${(fd.maturity_amount || fd.amount * 1.06).toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                ` : '<p>No upcoming maturities</p>'}
            </div>
        `;
    }

    // View FD details
    function viewDetails(fdId) {
        const fd = userFDs.find(f => f.id === fdId);
        if (!fd) return;

        showNotification('FD details feature coming soon!', 'info');
    }

    // Enable auto renewal
    function enableAutoRenewal(fdId) {
        const fd = userFDs.find(f => f.id === fdId);
        if (fd) {
            fd.auto_renewal = true;
            showNotification('Auto-renewal enabled', 'success');
            updateDashboard();
        }
    }

    // Cancel auto renewal
    function cancelAutoRenewal(fdId) {
        const fd = userFDs.find(f => f.id === fdId);
        if (fd) {
            fd.auto_renewal = false;
            showNotification('Auto-renewal cancelled', 'success');
            updateDashboard();
        }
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
        openFDModal,
        openCalculator,
        calculateFD,
        calculateSpecificFD,
        openFD,
        addToCompare,
        showComparison,
        updateComparison,
        clearComparison,
        viewDetails,
        enableAutoRenewal,
        cancelAutoRenewal,
        closeModal,
        openGeneralCalculator
    };
})();

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById('fd-grid') || document.getElementById('fd-portfolio')) {
        FixedDeposits.init();
    }
});
