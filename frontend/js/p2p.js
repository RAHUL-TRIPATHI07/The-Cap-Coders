// P2P Lending JavaScript
let currentRole = null;
let lendingOffers = [];
let loanApplications = [];
let loanRequestsList = [];
let loanSearchQuery = '';

document.addEventListener('DOMContentLoaded', function() {
    initializeP2P();
    setupEventListeners();
    loadUserBalance();
    loadP2PStats();
    loadMarketplace();
    loadMyLoans();
});

function initializeP2P() {
    // Ensure tabs work
    switchP2PTab('marketplace');
    // Setup form listeners
    setupFormListeners();
}

function switchP2PTab(tab) {
  // Remove active from all tab buttons
  document.querySelectorAll('.p2p-tabs .tab-btn').forEach(btn => btn.classList.remove('active'));
  // Hide all sections
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  // Activate selected
  const btn = Array.from(document.querySelectorAll('.p2p-tabs .tab-btn')).find(b => b.textContent.toLowerCase().includes(tab.replace('-', ' ')));
  if (btn) btn.classList.add('active');
  const el = document.getElementById(`${tab}-tab`);
  if (el) el.classList.add('active');

  // Trigger data loads per tab
  if (tab === 'marketplace') {
    loadMarketplace();
  } else if (tab === 'my-loans' || tab === 'my-borrowings') {
    loadMyLoans();
  } else if (tab === 'history') {
    if (typeof loadHistory === 'function') loadHistory(); else console.warn('History loader not available');
  }
}

function selectRole(role) {
    currentRole = role;
    
    // Hide role selection
    document.querySelector('.user-type-selection').style.display = 'none';
    
    // Show appropriate section
    if (role === 'lender') {
        document.getElementById('lenderSection').style.display = 'block';
        document.getElementById('borrowerSection').style.display = 'none';
        setupLenderForm();
    } else {
        document.getElementById('borrowerSection').style.display = 'block';
        document.getElementById('lenderSection').style.display = 'none';
        setupBorrowerForm();
    }
}

function setupLenderForm() {
    const form = document.getElementById('lendingForm');
    
    // Add input listeners for real-time EMI calculation
    const principalInput = document.getElementById('principalAmount');
    const interestInput = document.getElementById('interestRate');
    const tenureSelect = document.getElementById('tenureMonths');
    
    [principalInput, interestInput, tenureSelect].forEach(input => {
        input.addEventListener('input', calculateLenderEMI);
        input.addEventListener('change', calculateLenderEMI);
    });
    
    // Form submission
    form.addEventListener('submit', handleLendingSubmit);
    
    // Load existing lending offers
    loadLendingOffers();
}

function setupBorrowerForm() {
    const form = document.getElementById('borrowingForm');
    
    // Add input listeners for eligibility calculation
    const loanAmountInput = document.getElementById('loanAmount');
    const tenureSelect = document.getElementById('loanTenure');
    const incomeInput = document.getElementById('monthlyIncome');
    
    [loanAmountInput, tenureSelect, incomeInput].forEach(input => {
        input.addEventListener('input', calculateEligibility);
        input.addEventListener('change', calculateEligibility);
    });
    
    // Form submission
    form.addEventListener('submit', handleBorrowingSubmit);
    
    // Load available lenders
    loadAvailableLenders();
}

function calculateLenderEMI() {
    const principal = parseFloat(document.getElementById('principalAmount').value) || 0;
    const annualRate = parseFloat(document.getElementById('interestRate').value) || 0;
    const tenure = parseInt(document.getElementById('tenureMonths').value) || 12;
    
    if (principal <= 0 || annualRate <= 0 || tenure <= 0) {
        updateEMIDisplay(0, 0, 0, 0);
        return;
    }
    
    // Calculate EMI using formula: EMI = P × r × (1 + r)^n / ((1 + r)^n - 1)
    const monthlyRate = annualRate / (12 * 100);
    const emi = principal * monthlyRate * Math.pow(1 + monthlyRate, tenure) / 
                (Math.pow(1 + monthlyRate, tenure) - 1);
    
    const totalAmount = emi * tenure;
    const totalInterest = totalAmount - principal;
    const effectiveReturn = (totalInterest / principal) * 100;
    
    updateEMIDisplay(emi, totalInterest, totalAmount, effectiveReturn);
}

function updateEMIDisplay(emi, interest, total, returnRate) {
    document.getElementById('monthlyEMI').textContent = `₹ ${formatNumber(emi)}`;
    document.getElementById('totalInterest').textContent = `₹ ${formatNumber(interest)}`;
    document.getElementById('totalAmount').textContent = `₹ ${formatNumber(total)}`;
    document.getElementById('effectiveReturn').textContent = `${returnRate.toFixed(2)}%`;
}

function calculateEligibility() {
    const loanAmount = parseFloat(document.getElementById('loanAmount').value) || 0;
    const tenure = parseInt(document.getElementById('loanTenure').value) || 12;
    const monthlyIncome = parseFloat(document.getElementById('monthlyIncome').value) || 0;
    
    // Calculate max eligible amount (typically 10-15x monthly income)
    const maxEligible = monthlyIncome * 10;
    
    // Estimate interest rate based on credit score and income
    const creditScore = parseInt(document.getElementById('creditScore').value) || 650;
    let interestRate = 18; // Base rate
    
    if (creditScore >= 750) {
        interestRate = 12;
    } else if (creditScore >= 700) {
        interestRate = 14;
    } else if (creditScore >= 650) {
        interestRate = 16;
    }
    
    // Calculate EMI
    const monthlyRate = interestRate / (12 * 100);
    const emi = loanAmount * monthlyRate * Math.pow(1 + monthlyRate, tenure) / 
                (Math.pow(1 + monthlyRate, tenure) - 1);
    
    const totalPayable = emi * tenure;
    
    // Update display
    document.getElementById('maxEligible').textContent = `₹ ${formatNumber(maxEligible)}`;
    document.getElementById('expectedRate').textContent = `${interestRate}%`;
    document.getElementById('borrowerEMI').textContent = `₹ ${formatNumber(emi)}`;
    document.getElementById('totalPayable').textContent = `₹ ${formatNumber(totalPayable)}`;
    
    // Check if EMI is affordable (should be < 50% of monthly income)
    if (emi > monthlyIncome * 0.5) {
        showToast('EMI exceeds 50% of monthly income. Consider a lower amount or longer tenure.', 'warning');
    }
}

// Borrow Modal
function showBorrowModal() {
  const modal = document.getElementById('borrowModal');
  if (modal) modal.style.display = 'block';
}
function closeBorrowModal() {
  const modal = document.getElementById('borrowModal');
  if (modal) modal.style.display = 'none';
}

// Lend Modal
let _selectedLoan = null;
function showLendModal(loan) {
  _selectedLoan = loan;
  const modal = document.getElementById('lendModal');
  const details = document.getElementById('loanDetails');
  if (details && loan) {
    details.innerHTML = `
      <div class="offer-details">
        <div class="detail-item"><span class="label">Borrower</span><span class="value">${loan.borrower_id?.slice ? loan.borrower_id.slice(0,8) : loan.borrower_id}</span></div>
        <div class="detail-item"><span class="label">Amount</span><span class="value">₹ ${formatNumber(loan.amount)}</span></div>
        <div class="detail-item"><span class="label">Interest</span><span class="value">${loan.interest_rate}%</span></div>
        <div class="detail-item"><span class="label">Duration</span><span class="value">${loan.duration} months</span></div>
        <div class="detail-item"><span class="label">Purpose</span><span class="value">${loan.purpose}</span></div>
      </div>`;
  }
  const rate = document.getElementById('confirmRate');
  if (rate && loan) rate.value = loan.interest_rate;
  if (modal) modal.style.display = 'block';
}
function closeLendModal() {
  const modal = document.getElementById('lendModal');
  if (modal) modal.style.display = 'none';
}

async function handleLendingSubmit(e) {
    e.preventDefault();
    
    const formData = {
        principal_amount: parseFloat(document.getElementById('principalAmount').value),
        interest_rate: parseFloat(document.getElementById('interestRate').value),
        tenure_months: parseInt(document.getElementById('tenureMonths').value),
        borrower_salary: parseFloat(document.getElementById('minSalary').value),
        loan_purpose: document.getElementById('loanPurpose').value
    };
    
    // Validate
    if (formData.principal_amount < 10000) {
        showToast('Minimum lending amount is ₹10,000', 'error');
        return;
    }
    
    if (formData.interest_rate < 8 || formData.interest_rate > 24) {
        showToast('Interest rate must be between 8% and 24%', 'error');
        return;
    }
    
    try {
        const payload = {
          amount: formData.principal_amount,
          interest_rate: formData.interest_rate,
          duration: formData.tenure_months,
          purpose: formData.loan_purpose,
          description: ''
        };
        const response = await apiRequest('/p2p/loan-requests/create', 'POST', payload, true);
        
        if (response.success) {
            showSuccessModal('Lending Offer Created', 
                `Your lending offer of ₹${formatNumber(formData.principal_amount)} at ${formData.interest_rate}% has been created successfully.`);
            
            // Reset form
            document.getElementById('lendingForm').reset();
            calculateLenderEMI();
            
            // Reload offers
            loadLendingOffers();
        } else {
            showToast(response.message || 'Failed to create lending offer', 'error');
        }
    } catch (error) {
        showToast('Error creating lending offer', 'error');
    }
}

async function handleBorrowingSubmit(e) {
  // This form is separate; if used, submit to create loan request too
    e.preventDefault();
    
    const formData = {
        loan_amount: parseFloat(document.getElementById('loanAmount').value),
        tenure_months: parseInt(document.getElementById('loanTenure').value),
        monthly_income: parseFloat(document.getElementById('monthlyIncome').value),
        employment_type: document.getElementById('employmentType').value,
        loan_purpose: document.getElementById('borrowPurpose').value,
        credit_score: parseInt(document.getElementById('creditScore').value) || null
    };
    
    // Validate
    if (formData.loan_amount < 10000 || formData.loan_amount > 500000) {
        showToast('Loan amount must be between ₹10,000 and ₹5,00,000', 'error');
        return;
    }
    
    if (formData.monthly_income < 15000) {
        showToast('Minimum monthly income required is ₹15,000', 'error');
        return;
    }
    
    // Calculate EMI to check affordability
    const interestRate = formData.credit_score >= 750 ? 12 : 
                        formData.credit_score >= 700 ? 14 : 
                        formData.credit_score >= 650 ? 16 : 18;
    
    const monthlyRate = interestRate / (12 * 100);
    const emi = formData.loan_amount * monthlyRate * 
                Math.pow(1 + monthlyRate, formData.tenure_months) / 
                (Math.pow(1 + monthlyRate, formData.tenure_months) - 1);
    
    if (emi > formData.monthly_income * 0.5) {
        showToast('EMI exceeds 50% of your monthly income. Please reduce loan amount.', 'error');
        return;
    }
    
    // For now, show success message (in production, this would create a loan request)
    showSuccessModal('Loan Application Submitted', 
        `Your loan application for ₹${formatNumber(formData.loan_amount)} has been submitted. We will match you with suitable lenders soon.`);
    
    // Reset form
    document.getElementById('borrowingForm').reset();
    calculateEligibility();
}

async function loadMarketplace() {
  try {
    const resp = await apiRequest('/p2p/loan-requests', 'GET', null, true);
    if (resp.success) {
      loanRequestsList = Array.isArray(resp.loan_requests) ? resp.loan_requests : [];
      applyFiltersAndRender();
    }
  } catch (e) {
    console.error('Error loading marketplace:', e);
  }
}

function applyFiltersAndRender() {
  const filtered = computeFilteredRequests();
  displayMarketplace(filtered);
}

function computeFilteredRequests() {
  let list = loanRequestsList.slice();

  // Text search by purpose/description/ids
  const q = (loanSearchQuery || '').trim().toLowerCase();
  if (q) {
    list = list.filter(r => (
      (r.purpose || '').toLowerCase().includes(q) ||
      (r.description || '').toLowerCase().includes(q) ||
      String(r.borrower_id || '').toLowerCase().includes(q)
    ));
  }

  // Filters
  const amountVal = document.getElementById('amountFilter')?.value || 'all';
  const interestVal = document.getElementById('interestFilter')?.value || 'all';
  const durationVal = document.getElementById('durationFilter')?.value || 'all';
  // riskFilter present in UI but not supported by backend; ignore for now

  if (amountVal !== 'all') {
    const [minA, maxA] = parseRange(amountVal);
    list = list.filter(r => r.amount >= minA && (maxA === null || r.amount <= maxA));
  }

  if (interestVal !== 'all') {
    const [minI, maxI] = parseRange(interestVal);
    list = list.filter(r => r.interest_rate >= minI && (maxI === null || r.interest_rate <= maxI));
  }

  if (durationVal !== 'all') {
    const [minD, maxD] = parseRange(durationVal);
    list = list.filter(r => r.duration >= minD && (maxD === null || r.duration <= maxD));
  }

  return list;
}

function filterLoans() {
  applyFiltersAndRender();
}

function searchLoans() {
  const input = document.querySelector('.top-bar input[type="text"]');
  loanSearchQuery = input ? input.value : '';
  applyFiltersAndRender();
}

function parseRange(val) {
  // formats: "0-10000", "100000+", "0-3", etc.
  if (val.endsWith('+')) {
    const n = parseFloat(val.replace('+',''));
    return [n, null];
  }
  const parts = val.split('-');
  if (parts.length === 2) {
    const a = parseFloat(parts[0]);
    const b = parseFloat(parts[1]);
    return [isNaN(a)?0:a, isNaN(b)?null:b];
  }
  return [0, null];
}

function calcMonthlyPayment(amount, annualRate, months) {
  const P = Number(amount)||0;
  const r = (Number(annualRate)||0) / 1200;
  const n = Number(months)||0;
  if (P<=0 || r<=0 || n<=0) return 0;
  const emi = P * r * Math.pow(1+r, n) / (Math.pow(1+r, n) - 1);
  return Math.round(emi);
}

async function loadLendingOffers() {
    try {
        // In production, this would fetch from API
        // For now, using mock data
        const mockOffers = [
            {
                id: 1,
                principal_amount: 50000,
                interest_rate: 12.5,
                tenure_months: 12,
                status: 'ACTIVE',
                borrower: 'John D.',
                monthly_emi: 4458,
                total_received: 13374,
                remaining: 40084
            },
            {
                id: 2,
                principal_amount: 100000,
                interest_rate: 14,
                tenure_months: 24,
                status: 'PENDING',
                borrower: null,
                monthly_emi: 4707,
                total_received: 0,
                remaining: 112968
            }
        ];
        
        displayLendingOffers(mockOffers);
    } catch (error) {
        console.error('Error loading lending offers:', error);
    }
}

function displayMarketplace(requests) {
  const grid = document.getElementById('loansGrid');
  if (!grid) return;
  if (!requests || requests.length === 0) {
    grid.innerHTML = '<p class="no-data">No loan requests available</p>';
    return;
  }
  grid.innerHTML = requests.map(req => {
    const monthly = req.monthly_payment || calcMonthlyPayment(req.amount, req.interest_rate, req.duration);
    return `
    <div class="loan-card">
      <div class="loan-header">
        <span class="loan-title">₹ ${formatNumber(req.amount)}</span>
        <span class="badge">${req.status || 'pending'}</span>
      </div>
      <div class="loan-meta">
        <div class="detail-item"><span class="label">Interest</span><span class="value">${req.interest_rate}%</span></div>
        <div class="detail-item"><span class="label">Duration</span><span class="value">${req.duration} mo</span></div>
        <div class="detail-item"><span class="label">Monthly</span><span class="value">₹ ${formatNumber(monthly)}</span></div>
        <div class="detail-item"><span class="label">Purpose</span><span class="value">${req.purpose || '-'}</span></div>
      </div>
      <button class="fund-btn" data-loan-id="${req.id}">Fund Loan</button>
    </div>`;
  }).join('');

  // attach click handlers after render
  grid.querySelectorAll('.fund-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-loan-id');
      const loan = (loanRequestsList || []).find(r => String(r.id) === String(id));
      if (loan) showLendModal(loan); else showToast('Unable to find selected loan.', 'error');
    });
  });
}

function displayLendingOffers(offers) {
    const container = document.getElementById('lendingOffers');
    
    if (!offers || offers.length === 0) {
        container.innerHTML = '<p>No active lending offers</p>';
        return;
    }
    
    container.innerHTML = offers.map(offer => {
        const statusClass = offer.status === 'ACTIVE' ? 'active' : 
                          offer.status === 'COMPLETED' ? 'completed' : 'pending';
        
        return `
            <div class="offer-card ${statusClass}">
                <div class="offer-header">
                    <span class="offer-amount">₹ ${formatNumber(offer.principal_amount)}</span>
                    <span class="offer-status ${statusClass}">${offer.status}</span>
                </div>
                <div class="offer-details">
                    <div class="detail-item">
                        <span class="label">Interest Rate</span>
                        <span class="value">${offer.interest_rate}% p.a.</span>
                    </div>
                    <div class="detail-item">
                        <span class="label">Tenure</span>
                        <span class="value">${offer.tenure_months} months</span>
                    </div>
                    <div class="detail-item">
                        <span class="label">Monthly EMI</span>
                        <span class="value">₹ ${formatNumber(offer.monthly_emi)}</span>
                    </div>
                    ${offer.borrower ? `
                    <div class="detail-item">
                        <span class="label">Borrower</span>
                        <span class="value">${offer.borrower}</span>
                    </div>
                    ` : ''}
                </div>
                ${offer.status === 'ACTIVE' ? `
                <div class="offer-progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${(offer.total_received / (offer.principal_amount + offer.principal_amount * offer.interest_rate / 100)) * 100}%"></div>
                    </div>
                    <div class="progress-text">
                        <span>Received: ₹ ${formatNumber(offer.total_received)}</span>
                        <span>Remaining: ₹ ${formatNumber(offer.remaining)}</span>
                    </div>
                </div>
                ` : ''}
            </div>
        `;
    }).join('');
}

async function loadAvailableLenders() {
  // Deprecated when using backend marketplace
}

function displayAvailableLenders(lenders) {
    const container = document.getElementById('availableLenders');
    
    if (!lenders || lenders.length === 0) {
        container.innerHTML = '<p>No lenders available at the moment</p>';
        return;
    }
    
    container.innerHTML = lenders.map(lender => `
        <div class="lender-card">
            <div class="lender-header">
                <h4>${lender.name}</h4>
                <div class="lender-rating">
                    ${generateStars(lender.rating)}
                    <span>${lender.rating}</span>
                </div>
            </div>
            <div class="lender-info">
                <div class="info-item">
                    <span class="label">Available</span>
                    <span class="value">₹ ${formatNumber(lender.available_amount)}</span>
                </div>
                <div class="info-item">
                    <span class="label">Interest</span>
                    <span class="value">${lender.interest_rate}</span>
                </div>
                <div class="info-item">
                    <span class="label">Tenure</span>
                    <span class="value">${lender.min_tenure}-${lender.max_tenure} mo</span>
                </div>
                <div class="info-item">
                    <span class="label">Loans Given</span>
                    <span class="value">${lender.loans_given}</span>
                </div>
            </div>
            <button class="apply-btn" onclick="applyToLender(${lender.id})">
                Apply Now
            </button>
        </div>
    `).join('');
}

function generateStars(rating) {
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 >= 0.5 ? 1 : 0;
    const emptyStars = 5 - fullStars - halfStar;
    
    return `
        ${'<i class="fas fa-star"></i>'.repeat(fullStars)}
        ${halfStar ? '<i class="fas fa-star-half-alt"></i>' : ''}
        ${'<i class="far fa-star"></i>'.repeat(emptyStars)}
    `;
}

async function applyToLender(lenderId) {
  showToast('Application sent to lender. You will be notified once approved.', 'success');
}

async function loadP2PStats() {
  try {
    const resp = await apiRequest('/p2p/statistics', 'GET', null, true);
    if (resp.success) {
      const s = resp.statistics || {};
      const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = typeof val === 'number' ? `₹ ${formatNumber(val)}` : String(val); };
      set('totalLent', s.total_lent || 0);
      const tb = document.getElementById('totalBorrowed'); if (tb) tb.textContent = `₹ ${formatNumber(s.total_borrowed || 0)}`;
      const ie = document.getElementById('interestEarned'); if (ie) ie.textContent = `₹ ${formatNumber(s.expected_returns || 0)}`;
      const al = document.getElementById('activeLoans'); if (al) al.textContent = String((s.active_lendings || 0) + (s.active_borrowings || 0));
    }
  } catch(e) { console.error('Error stats', e); }
}

async function loadUserBalance() {
  try {
    const response = await apiRequest('/auth/profile', 'GET', null, true);
    if (response.success) {
      const ub = document.getElementById('userBalance');
      if (ub) ub.textContent = `₹ ${formatNumber(response.profile.account_balance)}`;
    }
  } catch (error) {
    console.error('Error loading user balance:', error);
  }
}

function showSuccessModal(title, message) {
    document.getElementById('successTitle').textContent = title;
    document.getElementById('successMessage').textContent = message;
    document.getElementById('successModal').style.display = 'block';
}

function closeSuccessModal() {
    document.getElementById('successModal').style.display = 'none';
}

function setupEventListeners() {
  // Borrow form
  const borrowForm = document.getElementById('borrowForm');
  if (borrowForm) {
    borrowForm.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const payload = {
        amount: parseFloat(document.getElementById('loanAmount').value),
        interest_rate: parseFloat(document.getElementById('proposedRate').value),
        duration: parseInt(document.getElementById('loanDuration').value,10),
        purpose: document.getElementById('loanPurpose').value,
        description: document.getElementById('loanDescription').value || ''
      };
      try {
        const resp = await apiRequest('/p2p/loan-requests/create', 'POST', payload, true);
        if (resp.success) {
          showToast('Loan request created', 'success');
          closeBorrowModal();
          loadMarketplace();
        } else {
          showToast(resp.error || resp.message || 'Failed to create request', 'error');
        }
      } catch(err){ showToast('Error creating request', 'error'); }
    });
  }

  // Lend form
  const lendForm = document.getElementById('lendForm');
  if (lendForm) {
    lendForm.addEventListener('submit', async (e)=>{
      e.preventDefault();
      if (!_selectedLoan) { showToast('No loan selected', 'error'); return; }
      try {
        const resp = await apiRequest('/p2p/lend', 'POST', { loan_request_id: _selectedLoan.id }, true);
        if (resp.success) {
          showToast('Loan funded successfully', 'success');
          closeLendModal();
          loadMarketplace();
          loadP2PStats();
          loadMyLoans();
        } else {
          showToast(resp.error || resp.message || 'Failed to fund', 'error');
        }
      } catch(err){ showToast('Error funding loan', 'error'); }
    });
  }
}

function setupFormListeners() {
    // Prevent form submission on enter in input fields
    const inputs = document.querySelectorAll('input[type="number"]');
    inputs.forEach(input => {
        input.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
            }
        });
    });
}

async function loadMyLoans() {
  try {
    const resp = await apiRequest('/p2p/my-loans', 'GET', null, true);
    if (resp.success) {
      const lenderBody = document.getElementById('myLoansTableBody');
      const borrowerBody = document.getElementById('myBorrowingsTableBody');
      const loansLender = resp.loans_as_lender || [];
      const loansBorrower = resp.loans_as_borrower || [];
      if (lenderBody) lenderBody.innerHTML = loansLender.length ? loansLender.map(l => `
        <tr>
          <td>${(l.borrower_id || '').slice(0,8)}</td>
          <td>₹ ${formatNumber(l.principal_amount)}</td>
          <td>${l.interest_rate}%</td>
          <td>${l.duration} mo</td>
          <td>₹ ${formatNumber(l.monthly_payment)}</td>
          <td>${l.status}</td>
          <td>${new Date(l.next_payment_date).toLocaleDateString()}</td>
          <td></td>
        </tr>
      `).join('') : '<tr><td colspan="8" class="no-data">No active loans</td></tr>';
      if (borrowerBody) borrowerBody.innerHTML = loansBorrower.length ? loansBorrower.map(l => `
        <tr>
          <td>${(l.lender_id || '').slice(0,8)}</td>
          <td>₹ ${formatNumber(l.principal_amount)}</td>
          <td>${l.interest_rate}%</td>
          <td>${l.duration} mo</td>
          <td>₹ ${formatNumber(l.monthly_payment)}</td>
          <td>${l.status}</td>
          <td>${new Date(l.next_payment_date).toLocaleDateString()}</td>
          <td>${l.status==='active' ? `<button class="repay-btn" onclick="repayLoan('${l.id}')">Repay</button>` : ''}</td>
        </tr>
      `).join('') : '<tr><td colspan="8" class="no-data">No active borrowings</td></tr>';
    }
  } catch (e) {
    console.error('Error my loans:', e);
  }
}

async function repayLoan(loanId) {
  try {
    const resp = await apiRequest('/p2p/repay', 'POST', { loan_id: loanId }, true);
    if (resp.success) {
      showToast('Payment successful', 'success');
      loadMyLoans();
      loadP2PStats();
    } else {
      showToast(resp.error || resp.message || 'Payment failed', 'error');
    }
  } catch (e) { showToast('Payment error', 'error'); }
}

async function loadHistory() {
  try {
    const resp = await apiRequest('/p2p/history', 'GET', null, true);
    if (resp && resp.success) {
      const items = resp.history || resp.records || [];
      renderHistory(items);
    } else {
      // If no endpoint or empty, clear table
      renderHistory([]);
    }
  } catch (e) {
    console.error('Error loading history:', e);
    renderHistory([]);
  }
}

function renderHistory(items) {
  const tbody = document.getElementById('historyTableBody');
  if (!tbody) return;
  if (!Array.isArray(items) || items.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="no-data">No history available</td></tr>';
    return;
  }
  const rows = items.map(it => {
    const dateStr = formatDate(it.date || it.created_at || it.timestamp);
    const type = it.type || it.action || deriveHistoryType(it);
    const party = it.counterparty_name || it.counterparty || (it.borrower_id || it.lender_id || '-');
    const amount = it.amount != null ? it.amount : (it.principal_amount != null ? it.principal_amount : it.value);
    const interest = it.interest_rate != null ? `${it.interest_rate}%` : '-';
    const duration = (it.duration || it.tenure_months) ? `${it.duration || it.tenure_months} mo` : '-';
    const status = it.status || it.result || '-';
    return `
      <tr>
        <td>${dateStr}</td>
        <td>${escapeHtml(String(type))}</td>
        <td>${escapeHtml(String(party))}</td>
        <td>₹ ${formatNumber(amount)}</td>
        <td>${interest}</td>
        <td>${duration}</td>
        <td>${escapeHtml(String(status))}</td>
      </tr>
    `;
  }).join('');
  tbody.innerHTML = rows;
}

function deriveHistoryType(it) {
  // Attempt to infer: lend/repay/borrow/create-request
  if (it.event === 'lend' || it.lend_id || it.loan_id && it.direction === 'out') return 'Lend';
  if (it.event === 'borrow' || it.loan_request_id && it.direction === 'in') return 'Borrow';
  if (it.event === 'repay' || it.repayment_id) return 'Repayment';
  if (it.event === 'create_request') return 'Create Request';
  return 'Activity';
}

function escapeHtml(str) {
  return str.replace(/[&<>"]/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[s]));
}

function formatDate(d) {
  try {
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return '-';
    return dt.toLocaleDateString();
  } catch { return '-'; }
}

// Utility functions
function formatNumber(num) {
    if (!num) return '0';
    return new Intl.NumberFormat('en-IN').format(Math.round(num));
}

function showToast(message, type = 'info') {
    // Create toast element if it doesn't exist
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        toast.className = 'toast';
        document.body.appendChild(toast);
    }
    
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Export functions for global use
window.selectRole = selectRole;
window.applyToLender = applyToLender;
window.closeSuccessModal = closeSuccessModal;
window.switchP2PTab = switchP2PTab;
window.searchLoans = searchLoans;
window.filterLoans = filterLoans;
window.showBorrowModal = showBorrowModal;
window.closeBorrowModal = closeBorrowModal;
window.showLendModal = showLendModal;
window.closeLendModal = closeLendModal;
window.repayLoan = repayLoan;
