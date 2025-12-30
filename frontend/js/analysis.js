// Analysis Module
let currentAssetData = null;
let priceChart = null;
let comparisonChart = null;
let sectorChart = null;
let technicalChart = null;
let revenueChart = null;
let quarterlyChart = null;
let currentTechnicalData = null;
let currentTimeframe = '1M';

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeAnalysis();
    bootstrapAnalysisPage();
});

function initializeAnalysis() {
    // Try to load user balance via API
    try {
        apiRequest('/auth/profile', 'GET', null, true).then(res => {
            if (res && res.success) {
                const bal = res.profile?.account_balance || 0;
                const el = document.getElementById('accountBalance');
                if (el) el.textContent = `₹${Number(bal).toLocaleString('en-IN')}`;
                const nameEl = document.getElementById('userName');
                if (nameEl) nameEl.textContent = res.profile?.full_name || res.profile?.username || 'User';
            }
        }).catch(()=>{});
    } catch {}
}

function bootstrapAnalysisPage() {
    // Determine which analysis layout is loaded
    const isPagesLayout = !!document.getElementById('technical-analysis');

    if (isPagesLayout) {
        // Wire tool tabs
        switchAnalysisTool('technical');
        // Initialize charts for this layout
        const techCtx = document.getElementById('technicalChart');
        if (techCtx) {
            technicalChart = new Chart(techCtx, {
                type: 'line',
                data: { labels: [], datasets: [] },
                options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: false } } }
            });
        }
        const revCtx = document.getElementById('revenueChart');
        if (revCtx) {
            revenueChart = new Chart(revCtx, {
                type: 'line',
                data: { labels: [], datasets: [] },
                options: { responsive: true, maintainAspectRatio: false }
            });
        }
        const qCtx = document.getElementById('quarterlyChart');
        if (qCtx) {
            quarterlyChart = new Chart(qCtx, {
                type: 'bar',
                data: { labels: [], datasets: [] },
                options: { responsive: true, maintainAspectRatio: false }
            });
        }
        // Load initial insights
        updateInsights();
        // Populate stock dropdowns based on search or defaults
        populateStockDropdowns();
    } else {
        // Fallback to legacy layout initialization
        setupCharts();
        loadMarketOverview();
        loadTopMovers();
    }
}

// Pages/analysis.html: tool switching
function switchAnalysisTool(tool) {
    const sections = {
        technical: 'technical-analysis',
        fundamental: 'fundamental-analysis',
        comparison: 'comparison-analysis',
        screener: 'screener-analysis'
    };
    // Toggle active tool buttons
    document.querySelectorAll('.analysis-tools .tool-btn').forEach(btn => btn.classList.remove('active'));
    const clicked = Array.from(document.querySelectorAll('.analysis-tools .tool-btn')).find(b => b.textContent.toLowerCase().includes(tool));
    if (clicked) clicked.classList.add('active');
    // Toggle sections
    document.querySelectorAll('.analysis-section').forEach(s => s.classList.remove('active'));
    const secId = sections[tool];
    const el = document.getElementById(secId);
    if (el) el.classList.add('active');
}

function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active class from all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(tabName).classList.add('active');
    
    // Add active class to clicked button
    event.target.closest('.tab-btn').classList.add('active');
}

// Technical Analysis flow for pages/analysis.html
async function loadStockAnalysis() {
    const select = document.getElementById('stockSelect');
    const symbol = select ? select.value.trim().toUpperCase() : '';
    if (!symbol) { showToast('Please select a stock', 'error'); return; }
    showLoading();
    try {
        const res = await apiRequest(`/analysis/asset/STOCK/${symbol}`, 'GET', null, true);
        if (res && res.success) {
            const data = res.analysis || {};
            currentTechnicalData = data;
            // Update chart using 1y data
            const hist = data.historical_1y || [];
            updateTechnicalChart(hist, currentTimeframe);
            // Indicators
            const metrics = data.metrics || {};
            const technical = data.technical_indicators || {};
            const indicators = technical.indicators || {};
            const rsi = Number(indicators.RSI || metrics.current_rsi || 50);
            const macd = Number(indicators.MACD || 0);
            setText('rsi', isFinite(rsi) ? rsi.toFixed(2) : '--');
            setText('rsi-signal', getRSISignal(rsi));
            setText('macd', isFinite(macd) ? macd.toFixed(2) : '--');
            setText('macd-signal', macd > 0 ? 'BULLISH' : 'BEARISH');
            setText('ma50', metrics.ma_50 != null ? `₹ ${formatNumber(metrics.ma_50)}` : '--');
            // Bollinger Bands and Support/Resistance (compute if missing)
            const bbFromApi = indicators.BOLLINGER_BANDS;
            const bbComputed = computeBollinger(hist);
            const bb = bbFromApi || bbComputed;
            if (bb) {
                const up = bb.upper || bb.upper_band || bb.upperBand;
                const mid = bb.middle || bb.middle_band || bb.middleBand;
                const low = bb.lower || bb.lower_band || bb.lowerBand;
                setText('bb', up && mid && low ? `Upper: ₹ ${formatNumber(up)} | Middle: ₹ ${formatNumber(mid)} | Lower: ₹ ${formatNumber(low)}` : '--');
                const lastClose = hist[hist.length-1]?.close;
                if (lastClose && up && low) {
                    const pos = (lastClose - low) / (up - low);
                    setText('bb-signal', pos > 0.8 ? 'Near Upper Band' : pos < 0.2 ? 'Near Lower Band' : 'Within Bands');
                } else setText('bb-signal', '-');
            } else {
                setText('bb', '--');
                setText('bb-signal', '-');
            }
            // Volume
            setText('volume', data.basic_info?.volume != null ? formatNumber(data.basic_info.volume) : '--');
            setText('volume-signal', '-');
            // Support/Resistance
            const sr = computeSupportResistance(hist);
            if (sr) {
                setText('sr', `Support: ₹ ${formatNumber(sr.support)} | Resistance: ₹ ${formatNumber(sr.resistance)}`);
                setText('sr-signal', sr.signal);
            } else {
                setText('sr', '--');
                setText('sr-signal', '-');
            }
            // Summary
            const summaryEl = document.getElementById('technicalSummary');
            if (summaryEl) {
                summaryEl.innerHTML = `<p>Volatility: ${metrics.volatility ?? '-'}% | 1Y Return: ${metrics.year_return ?? '-'}%</p>`;
            }
        } else {
            showToast(res?.message || 'Failed to load analysis', 'error');
        }
    } catch (e) {
        showToast('Error loading analysis', 'error');
    } finally { hideLoading(); }
}

function updateTechnicalChart(historical, timeframe) {
    if (!Array.isArray(historical) || historical.length === 0) {
        // Clear chart
        if (technicalChart) {
            technicalChart.data = { labels: [], datasets: [] };
            technicalChart.update();
        }
        return;
    }
    if (!technicalChart || !Array.isArray(historical)) return;
    const days = getDaysForTimeframe(timeframe);
    const series = days ? historical.slice(-days) : historical;
    const labels = series.map(d => new Date(d.date).toLocaleDateString());
    const prices = series.map(d => d.close);
    technicalChart.data = {
        labels,
        datasets: [{
            label: 'Close Price',
            data: prices,
            borderColor: 'rgb(54, 162, 235)',
            backgroundColor: 'rgba(54, 162, 235, 0.1)',
            tension: 0.15,
            fill: true
        }]
    };
    technicalChart.update();
}

function changeTimeFrame(tf) {
    currentTimeframe = tf;
    document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('active'));
    const btn = Array.from(document.querySelectorAll('.time-btn')).find(b => b.textContent === tf);
    if (btn) btn.classList.add('active');
    if (currentTechnicalData) updateTechnicalChart(currentTechnicalData.historical_1y || [], tf);
}

function getDaysForTimeframe(tf) {
    switch (tf) {
        case '1D': return 1;
        case '1W': return 5;
        case '1M': return 22;
        case '3M': return 66;
        case '6M': return 126;
        case '1Y': return 252;
        default: return null;
    }
}

async function analyzeAsset() {
    const assetType = document.getElementById('assetType').value;
    const assetSymbol = document.getElementById('assetSymbol').value.trim().toUpperCase();
    
    if (!assetSymbol) {
        showToast('Please enter an asset symbol', 'error');
        return;
    }
    
    showLoading();
    
    try {
        const response = await apiRequest(`/analysis/asset/${assetType}/${assetSymbol}`, 'GET');
        
        if (response.success) {
            currentAssetData = response.analysis;
            displayAssetAnalysis(currentAssetData);
            document.getElementById('assetDetails').style.display = 'block';
        } else {
            showToast(response.message || 'Failed to analyze asset', 'error');
        }
    } catch (error) {
        showToast('Error analyzing asset: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

// Fundamental Analysis for pages/analysis.html
async function loadFundamentalData() {
    // Fundamental Analysis for pages/analysis.html
    const select = document.getElementById('fundamentalStock');
    const symbol = select ? select.value.trim().toUpperCase() : '';
    if (!symbol) { showToast('Please select a stock', 'error'); return; }
    showLoading();
    try {
        const res = await apiRequest(`/analysis/asset/STOCK/${symbol}`, 'GET', null, true);
        if (res && res.success) {
            const data = res.analysis || {};
            const fundamentals = data.fundamentals || data.basic_info?.fundamentals || {};
            // Valuation + health
            setText('pe-ratio', safeValue(fundamentals.trailing_pe ?? data.basic_info?.pe_ratio));
            setText('pb-ratio', safeValue(fundamentals.price_to_book));
            setText('eps', safeValue(fundamentals.trailing_eps));
            setText('market-cap', data.basic_info?.market_cap != null ? `₹ ${formatNumber(data.basic_info.market_cap)}` : 'N/A');
            setText('roe', percentOrNA(fundamentals.return_on_equity));
            setText('roa', percentOrNA(fundamentals.return_on_assets));
            setText('debt-equity', safeValue(fundamentals.debt_to_equity));
            setText('current-ratio', safeValue(fundamentals.current_ratio));
            // Growth metrics
            const yearRet = data.metrics?.year_return;
            setText('revenue-growth', percentOrNA(fundamentals.revenue_growth ?? yearRet));
            setText('profit-growth', percentOrNA(fundamentals.profit_growth));
            setText('dividend-yield', percentOrNA(fundamentals.dividend_yield ?? data.basic_info?.dividend_yield));
            setText('payout-ratio', percentOrNA(fundamentals.payout_ratio));
            // Charts
            const hist = data.historical_1y || [];
            if (revenueChart) {
                const labels = hist.map(h => new Date(h.date).toLocaleDateString());
                const prices = hist.map(h => h.close);
                revenueChart.data = { labels, datasets: [{ label: 'Revenue proxy (price)', data: prices, borderColor: 'rgb(75, 192, 192)', backgroundColor: 'rgba(75,192,192,0.1)', fill: true }] };
                revenueChart.update();
            }
            if (quarterlyChart) {
                const quarters = ['Q1','Q2','Q3','Q4'];
                const vals = [25, 30, 28, 35];
                quarterlyChart.data = { labels: quarters, datasets: [{ label: 'Quarterly Performance (indexed)', data: vals, backgroundColor: 'rgba(153,102,255,0.6)', borderColor: 'rgb(153,102,255)' }] };
                quarterlyChart.update();
            }
        } else {
            showToast(res?.message || 'Failed to load fundamentals', 'error');
        }
    } catch (e) { showToast('Error loading fundamentals', 'error'); }
    finally { hideLoading(); }
}

function displayAssetAnalysis(data) {
    const basicInfo = data.basic_info || {};
    const metrics = data.metrics || {};
    const fundamentals = basicInfo.fundamentals || {};
    const technical = data.technical_indicators || {};
    
    // Basic Information
    document.getElementById('assetName').textContent = basicInfo.name || '-';
    document.getElementById('currentPrice').textContent = `₹ ${formatNumber(basicInfo.current_price)}`;
    document.getElementById('dayChange').textContent = `₹ ${formatNumber(basicInfo.change)}`;
    document.getElementById('percentChange').textContent = `${basicInfo.change_percent}%`;
    document.getElementById('volume').textContent = formatNumber(basicInfo.volume);
    document.getElementById('marketCap').textContent = `₹ ${formatMarketCap(basicInfo.market_cap)}`;
    
    // Apply color classes
    const changeElements = document.querySelectorAll('#dayChange, #percentChange');
    changeElements.forEach(el => {
        el.className = basicInfo.change >= 0 ? 'value positive' : 'value negative';
    });
    
    // Financial Metrics
    document.getElementById('peRatio').textContent = fundamentals.trailing_pe || basicInfo.pe_ratio || '-';
    document.getElementById('pbRatio').textContent = fundamentals.price_to_book || '-';
    document.getElementById('divYield').textContent = `${fundamentals.dividend_yield || 0}%`;
    document.getElementById('roe').textContent = `${fundamentals.return_on_equity || 0}%`;
    document.getElementById('debtEquity').textContent = fundamentals.debt_to_equity || '-';
    document.getElementById('eps').textContent = fundamentals.trailing_eps || '-';
    
    // Technical Indicators
    displayTechnicalIndicators(technical, metrics);
    
    // Update price chart
    if (data.historical_1y) {
        updatePriceChart(data.historical_1y);
    }
}

function displayTechnicalIndicators(technical, metrics) {
    const indicators = technical.indicators || {};
    const summary = technical.summary || {};
    
    // RSI
    const rsi = indicators.RSI || metrics.current_rsi || 50;
    document.getElementById('rsi').textContent = rsi.toFixed(2);
const rsiSignalEl = document.getElementById('rsi-signal') || document.getElementById('rsiSignal');
    if (rsiSignalEl) {
        rsiSignalEl.textContent = getRSISignal(rsi);
        rsiSignalEl.className = `indicator-signal ${getRSIClass(rsi)}`;
    }
    
    // MACD
    const macd = indicators.MACD || 0;
    document.getElementById('macd').textContent = macd.toFixed(2);
const macdSignalEl = document.getElementById('macd-signal') || document.getElementById('macdSignal');
    if (macdSignalEl) {
        macdSignalEl.textContent = macd > 0 ? 'BULLISH' : 'BEARISH';
        macdSignalEl.className = `indicator-signal ${macd > 0 ? 'bullish' : 'bearish'}`;
    }
    
    // Moving Averages
const ma20 = indicators.SMA_20 || metrics.ma_20 || 0;
    const ma50 = indicators.SMA_50 || metrics.ma_50 || 0;
    
    const ma20El = document.getElementById('ma20');
    const ma50El = document.getElementById('ma50');
    if (ma20El) ma20El.textContent = `₹ ${formatNumber(ma20)}`;
    if (ma50El) ma50El.textContent = `₹ ${formatNumber(ma50)}`;
    
    // Overall Recommendation
    const recommendation = summary.RECOMMENDATION || 'NEUTRAL';
    document.getElementById('overallRecommendation').textContent = recommendation;
    document.getElementById('overallRecommendation').className = `recommendation ${recommendation.toLowerCase()}`;
}

function getRSISignal(rsi) {
    if (rsi > 70) return 'OVERBOUGHT';
    if (rsi < 30) return 'OVERSOLD';
    return 'NEUTRAL';
}

function getRSIClass(rsi) {
    if (rsi > 70) return 'overbought';
    if (rsi < 30) return 'oversold';
    return 'neutral';
}

function updatePriceChart(historicalData) {
    if (!priceChart) return;
    
    const labels = historicalData.map(d => new Date(d.date).toLocaleDateString());
    const prices = historicalData.map(d => d.close);
    
    priceChart.data = {
        labels: labels,
        datasets: [{
            label: 'Price',
            data: prices,
            borderColor: 'rgb(75, 192, 192)',
            backgroundColor: 'rgba(75, 192, 192, 0.1)',
            tension: 0.1,
            fill: true
        }]
    };
    
    priceChart.update();
}

function changePeriod(period) {
    // Update active button
    document.querySelectorAll('.period-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Reload data for the selected period
    if (currentAssetData) {
        // In a real app, this would fetch new data
        showToast(`Loading ${period} data...`, 'info');
    }
}

// Comparison for pages/analysis.html
async function updateComparison() {
    // Comparison for pages/analysis.html
    const s1 = document.getElementById('compareStock1')?.value || '';
    const s2 = document.getElementById('compareStock2')?.value || '';
    if (!s1 || !s2) { return; }
    showLoading();
    try {
        const res = await apiRequest('/analysis/compare', 'POST', { asset1_type: 'STOCK', asset1_symbol: s1, asset2_type: 'STOCK', asset2_symbol: s2 }, true);
        if (res && res.success) {
            const cmp = res.comparison || {};
            // Attempt to augment with stock detail if missing current price
            await augmentComparisonIfNeeded(cmp, s1, s2);
            // Update labels
            const stock1NameEl = document.getElementById('stock1Name');
            const stock2NameEl = document.getElementById('stock2Name');
            if (stock1NameEl) stock1NameEl.textContent = cmp.asset1?.name || cmp.asset1?.symbol || s1;
            if (stock2NameEl) stock2NameEl.textContent = cmp.asset2?.name || cmp.asset2?.symbol || s2;
            // Chart
            if (comparisonChart) {
                const a1 = cmp.asset1 || {};
                const a2 = cmp.asset2 || {};
                updateComparisonChart(a1, a2);
            }
            // Table
            const tbody = document.getElementById('comparisonTableBody');
            if (tbody) {
                const rows = [
                    ['Price', aOrDash(cmp.asset1?.current_price ?? cmp.asset1?.nav), aOrDash(cmp.asset2?.current_price ?? cmp.asset2?.nav)],
                    ['Return (1y)', aOrDash(cmp.asset1?.change_percent ?? cmp.asset1?.returns_1y), aOrDash(cmp.asset2?.change_percent ?? cmp.asset2?.returns_1y)],
                    ['Risk', aOrDash(cmp.asset1?.risk ?? cmp.asset1?.risk_rating), aOrDash(cmp.asset2?.risk ?? cmp.asset2?.risk_rating)],
                    ['Liquidity', aOrDash(cmp.asset1?.liquidity), aOrDash(cmp.asset2?.liquidity)]
                ].map(([metric, v1, v2]) => `<tr><td>${metric}</td><td>${v1}</td><td>${v2}</td><td>${betterOf(v1,v2,metric)}</td></tr>`).join('');
                tbody.innerHTML = rows;
            }
        } else {
            showToast(res?.message || 'Failed to compare', 'error');
        }
    } catch (e) { showToast('Error comparing assets', 'error'); }
    finally { hideLoading(); }
}

async function compareAssets() {
    const asset1Type = document.getElementById('asset1Type').value;
    const asset1Symbol = document.getElementById('asset1Symbol').value.trim().toUpperCase();
    const asset2Type = document.getElementById('asset2Type').value;
    const asset2Symbol = document.getElementById('asset2Symbol').value.trim().toUpperCase();
    
    if (!asset1Symbol || !asset2Symbol) {
        showToast('Please enter both asset symbols', 'error');
        return;
    }
    
    showLoading();
    
    try {
        const response = await apiRequest('/analysis/compare', 'POST', {
            asset1_type: asset1Type,
            asset1_symbol: asset1Symbol,
            asset2_type: asset2Type,
            asset2_symbol: asset2Symbol
        });
        
        if (response.success) {
            displayComparison(response.comparison);
            document.getElementById('comparisonResults').style.display = 'block';
        } else {
            showToast(response.message || 'Failed to compare assets', 'error');
        }
    } catch (error) {
        showToast('Error comparing assets: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

function displayComparison(comparison) {
    const asset1 = comparison.asset1 || {};
    const asset2 = comparison.asset2 || {};
    const metrics = comparison.comparison_metrics || {};
    
    // Asset 1 Details
    document.getElementById('asset1Name').textContent = asset1.name || asset1.symbol;
    document.getElementById('asset1Price').textContent = `₹ ${formatNumber(asset1.current_price || asset1.price)}`;
    document.getElementById('asset1Return').textContent = asset1.expected_return || `${asset1.change_percent || 0}%`;
    document.getElementById('asset1Risk').textContent = asset1.risk || asset1.volatility || 'Moderate';
    document.getElementById('asset1Liquidity').textContent = asset1.liquidity || 'High';
    
    // Asset 2 Details
    document.getElementById('asset2Name').textContent = asset2.name || asset2.symbol;
    document.getElementById('asset2Price').textContent = `₹ ${formatNumber(asset2.current_price || asset2.price || asset2.nav)}`;
    document.getElementById('asset2Return').textContent = asset2.expected_return || asset2.returns_1y || `${asset2.change_percent || 0}%`;
    document.getElementById('asset2Risk').textContent = asset2.risk || asset2.risk_rating || 'Moderate';
    document.getElementById('asset2Liquidity').textContent = asset2.liquidity || 'Moderate';
    
    // Comparison Summary
    const summaryHtml = `
        <div class="summary-item">
            <strong>Risk vs Return:</strong> ${metrics.risk_return || metrics.risk || 'Both assets offer different risk-return profiles'}
        </div>
        <div class="summary-item">
            <strong>Liquidity:</strong> ${metrics.liquidity || 'Both assets have adequate liquidity'}
        </div>
        <div class="summary-item">
            <strong>Tax Efficiency:</strong> ${metrics.tax_efficiency || metrics.tax_treatment || 'Consider tax implications based on your bracket'}
        </div>
        <div class="summary-item">
            <strong>Recommendation:</strong> ${metrics.suitable_for || comparison.analysis?.recommendation || 'Choose based on your investment goals and risk tolerance'}
        </div>
    `;
    document.getElementById('comparisonSummary').innerHTML = summaryHtml;
    
    // Update comparison chart
    updateComparisonChart(asset1, asset2);
}

function aOrDash(v) { return v == null || v === '' ? '-' : v; }
function betterOf(v1, v2, metric) {
    // Simple heuristic
    if (metric.includes('Risk')) return v1 === 'Low' ? 'Asset 1' : v2 === 'Low' ? 'Asset 2' : '-';
    if (metric.includes('Return')) return parseFloat(v1) > parseFloat(v2) ? 'Asset 1' : 'Asset 2';
    if (metric.includes('Liquidity')) return v1 === 'High' ? 'Asset 1' : v2 === 'High' ? 'Asset 2' : '-';
    if (metric.includes('Price')) return parseFloat(v1) > parseFloat(v2) ? 'Asset 1' : 'Asset 2';
    return '-';
}

function updateComparisonChart(asset1, asset2) {
    if (!comparisonChart) return;
    
    const metrics = ['Returns', 'Risk', 'Liquidity', 'Tax Efficiency'];
    const asset1Data = [
        parseFloat(asset1.change_percent || 10),
        asset1.risk === 'High' ? 80 : 40,
        asset1.liquidity === 'High' ? 90 : 50,
        70
    ];
    const asset2Data = [
        parseFloat(asset2.returns_1y || asset2.change_percent || 8),
        asset2.risk_rating === 'High' ? 80 : asset2.risk === 'Very Low' ? 20 : 40,
        asset2.liquidity === 'High' ? 90 : 50,
        60
    ];
    
    comparisonChart.data = {
        labels: metrics,
        datasets: [
            {
                label: asset1.name || asset1.symbol,
                data: asset1Data,
                backgroundColor: 'rgba(54, 162, 235, 0.5)',
                borderColor: 'rgb(54, 162, 235)',
                borderWidth: 2
            },
            {
                label: asset2.name || asset2.symbol,
                data: asset2Data,
                backgroundColor: 'rgba(255, 99, 132, 0.5)',
                borderColor: 'rgb(255, 99, 132)',
                borderWidth: 2
            }
        ]
    };
    
    comparisonChart.update();
}

// Screener and Insights for pages/analysis.html
async function runScreener() {
    // Gather filters
    const cap = document.getElementById('marketCapFilter')?.value || 'all';
    const peMin = parseFloat(document.getElementById('peMin')?.value || '');
    const peMax = parseFloat(document.getElementById('peMax')?.value || '');
    const divMin = parseFloat(document.getElementById('divYieldMin')?.value || '');
    const roeMin = parseFloat(document.getElementById('roeMin')?.value || '');
    const sector = document.getElementById('sectorFilter')?.value || 'all';
    try {
        const res = await apiRequest('/trading/stocks', 'GET', null, true);
        if (res && res.success) {
            let stocks = res.stocks || [];
            // Apply filters
            stocks = stocks.filter(s => {
                // Market cap category
                let capOk = true;
                const mc = s.market_cap || 0;
                if (cap === 'large') capOk = mc >= 20000e7; // rough INR crore to unit mapping
                else if (cap === 'mid') capOk = mc >= 5000e7 && mc < 20000e7;
                else if (cap === 'small') capOk = mc < 5000e7;
                // P/E
                const pe = parseFloat(s.pe_ratio ?? Infinity);
                const peOk = (isNaN(peMin) || pe >= peMin) && (isNaN(peMax) || pe <= peMax);
                // Div
                const dy = parseFloat(s.dividend_yield ?? 0);
                const dyOk = isNaN(divMin) || dy >= divMin;
                // ROE
                const roe = parseFloat(s.fundamentals?.return_on_equity ?? 0);
                const roeOk = isNaN(roeMin) || roe >= roeMin;
                // Sector
                const secOk = sector === 'all' || (s.sector || '').toLowerCase().includes(sector);
                return capOk && peOk && dyOk && roeOk && secOk;
            });
            renderScreenerResults(stocks);
        }
    } catch (e) {
        showToast('Error running screener', 'error');
    }
}

function renderScreenerResults(stocks) {
    const tbody = document.getElementById('screenerResults');
    if (!tbody) return;
    if (!stocks || stocks.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="no-data">No results</td></tr>';
        return;
    }
    tbody.innerHTML = stocks.map(s => `
        <tr>
            <td>${s.symbol}</td>
            <td>${s.name || '-'}</td>
            <td>₹ ${formatNumber(s.current_price)}</td>
            <td>${s.market_cap ? '₹ ' + formatNumber(s.market_cap) : '-'}</td>
            <td>${s.pe_ratio ?? '-'}</td>
            <td>${s.fundamentals?.return_on_equity ?? '-'}</td>
            <td>${s.dividend_yield ?? '-'}</td>
            <td><button class="filter-btn" data-symbol="${s.symbol}">Watch</button></td>
        </tr>
    `).join('');
    // Attach handlers to avoid undefined global
    tbody.querySelectorAll('button.filter-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const symbol = btn.getAttribute('data-symbol');
            try {
                const resp = await apiRequest('/portfolio/watchlist', 'POST', { symbol }, true);
                if (resp && resp.success) {
                    showToast(`${symbol} added to watchlist`, 'success');
                } else {
                    // Fallback: navigate to watchlist if endpoint not available
                    showToast(resp?.message || 'Added to watchlist (local)', 'info');
                }
            } catch (e) {
                // Graceful fallback if endpoint not implemented
                showToast('Watchlist endpoint not available; opening Watchlist page', 'info');
                window.location.href = 'watchlist.html';
            }
        });
    });
}

async function updateInsights() {
    try {
        const res = await apiRequest('/trading/stocks', 'GET', null, true);
        if (res && res.success) {
            const stocks = res.stocks || [];
            const sorted = [...stocks].sort((a,b)=> (b.change_percent||0)-(a.change_percent||0));
            const gainers = sorted.slice(0,5);
            const losers = [...stocks].sort((a,b)=> (a.change_percent||0)-(b.change_percent||0)).slice(0,5);
            const mkItem = (s, pos)=> `<li>${pos? '+' : ''}${s.change_percent?.toFixed?.(2) ?? s.change_percent}% - ${s.symbol} (${s.name||''})</li>`;
            const gEl = document.getElementById('topGainers'); if (gEl) gEl.innerHTML = gainers.map(s=>mkItem(s,true)).join('');
            const lEl = document.getElementById('topLosers'); if (lEl) lEl.innerHTML = losers.map(s=>mkItem(s,false)).join('');
            const recEl = document.getElementById('recommendations'); if (recEl) recEl.innerHTML = stocks.slice(0,5).map(s=> `<li>Consider ${s.symbol} - PE ${s.pe_ratio ?? '-'}, ROE ${s.fundamentals?.return_on_equity ?? '-'}%</li>`).join('');
        }
    } catch {}
}

function loadMarketOverview() {
    // This would fetch real market data
    // For now, using mock data
    updateMarketIndices();
    loadSectorPerformance();
}

function updateMarketIndices() {
    // Mock data - would be fetched from API
    const indices = {
        nifty: { value: 18250.32 + (Math.random() - 0.5) * 200, change: (Math.random() - 0.5) * 2 },
        sensex: { value: 61750.60 + (Math.random() - 0.5) * 500, change: (Math.random() - 0.5) * 2 },
        bankNifty: { value: 43850.15 + (Math.random() - 0.5) * 300, change: (Math.random() - 0.5) * 2 }
    };
    
    // Update display
    document.getElementById('nifty50Value').textContent = formatNumber(indices.nifty.value);
    document.getElementById('sensexValue').textContent = formatNumber(indices.sensex.value);
    document.getElementById('bankNiftyValue').textContent = formatNumber(indices.bankNifty.value);
}

function loadTopMovers() {
    // Mock top gainers
    const gainers = [
        { symbol: 'ADANIENT', name: 'Adani Enterprises', change: 5.2 },
        { symbol: 'TATASTEEL', name: 'Tata Steel', change: 4.8 },
        { symbol: 'WIPRO', name: 'Wipro', change: 3.5 },
        { symbol: 'HDFCBANK', name: 'HDFC Bank', change: 2.9 },
        { symbol: 'RELIANCE', name: 'Reliance', change: 2.3 }
    ];
    
    const losers = [
        { symbol: 'BHARTIARTL', name: 'Bharti Airtel', change: -3.1 },
        { symbol: 'ITC', name: 'ITC', change: -2.8 },
        { symbol: 'SBIN', name: 'SBI', change: -2.2 },
        { symbol: 'INFY', name: 'Infosys', change: -1.9 },
        { symbol: 'TCS', name: 'TCS', change: -1.5 }
    ];
    
    // Display gainers
    const gainersHtml = gainers.map(stock => `
        <div class="mover-item">
            <div class="mover-info">
                <span class="mover-symbol">${stock.symbol}</span>
                <span class="mover-name">${stock.name}</span>
            </div>
            <span class="mover-change positive">+${stock.change}%</span>
        </div>
    `).join('');
    document.getElementById('topGainers').innerHTML = gainersHtml;
    
    // Display losers
    const losersHtml = losers.map(stock => `
        <div class="mover-item">
            <div class="mover-info">
                <span class="mover-symbol">${stock.symbol}</span>
                <span class="mover-name">${stock.name}</span>
            </div>
            <span class="mover-change negative">${stock.change}%</span>
        </div>
    `).join('');
    document.getElementById('topLosers').innerHTML = losersHtml;
}

function loadSectorPerformance() {
    if (!sectorChart) return;
    
    const sectors = ['IT', 'Banking', 'Auto', 'Pharma', 'FMCG', 'Energy', 'Metals', 'Realty'];
    const performance = sectors.map(() => (Math.random() - 0.5) * 10);
    
    sectorChart.data = {
        labels: sectors,
        datasets: [{
            label: 'Sector Performance (%)',
            data: performance,
            backgroundColor: performance.map(p => p >= 0 ? 'rgba(75, 192, 75, 0.6)' : 'rgba(255, 99, 132, 0.6)'),
            borderColor: performance.map(p => p >= 0 ? 'rgb(75, 192, 75)' : 'rgb(255, 99, 132)'),
            borderWidth: 1
        }]
    };
    
    sectorChart.update();
}

async function searchStocks() {
    const q = document.getElementById('stockSearch')?.value?.trim();
    if (q && q.length < 2) return;
    try {
        // Use symbols for lightweight loads
        const res = await apiRequest(`/trading/symbols${q ? `?search=${encodeURIComponent(q)}` : ''}`, 'GET', null, true);
        if (res && res.success) {
            const list = res.symbols || res.stocks || [];
            updateStockDropdown('stockSelect', list);
            updateStockDropdown('fundamentalStock', list);
            // Also populate comparison dropdowns if empty
            if (!document.getElementById('compareStock1')?.value) updateStockDropdown('compareStock1', list);
            if (!document.getElementById('compareStock2')?.value) updateStockDropdown('compareStock2', list);
        }
    } catch {}
}

function populateStockDropdowns() {
    // Load a broad symbol list (no search) first to populate
    (async ()=>{
      try { const res = await apiRequest('/trading/symbols?limit=200', 'GET', null, true);
        if (res && res.success) {
          const list = res.symbols || [];
          updateStockDropdown('stockSelect', list);
          updateStockDropdown('fundamentalStock', list);
          if (!document.getElementById('compareStock1')?.value) updateStockDropdown('compareStock1', list);
          if (!document.getElementById('compareStock2')?.value) updateStockDropdown('compareStock2', list);
        }
      } catch {}
    })();
    // Also wire live search
    searchStocks();
}

function updateStockDropdown(id, items) {
    const el = document.getElementById(id);
    if (!el) return;
    const current = el.value;
    el.innerHTML = `<option value="">Select a stock</option>` +
      items.map(s => `<option value="${(s.symbol || '').replace('.NS','')}">${s.name || s.symbol}</option>`).join('');
    if (current) el.value = current;
}

function setupCharts() {
    // Price Chart
    const priceCtx = document.getElementById('priceChart');
    if (priceCtx) {
        priceChart = new Chart(priceCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: []
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false
                    }
                }
            }
        });
    }
    
    // Comparison Chart
    const compCtx = document.getElementById('comparisonChart');
    if (compCtx) {
        comparisonChart = new Chart(compCtx, {
            type: 'radar',
            data: {
                labels: [],
                datasets: []
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        beginAtZero: true,
                        max: 100
                    }
                }
            }
        });
    }
    
    // Sector Chart
    const sectorCtx = document.getElementById('sectorChart');
    if (sectorCtx) {
        sectorChart = new Chart(sectorCtx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: []
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }
}

function formatNumber(num) {
    if (!num) return '0';
    return new Intl.NumberFormat('en-IN').format(num);
}

function formatMarketCap(num) {
    if (!num) return '0';
    if (num >= 1000000000000) return (num / 1000000000000).toFixed(2) + ' T';
    if (num >= 1000000000) return (num / 1000000000).toFixed(2) + ' B';
    if (num >= 1000000) return (num / 1000000).toFixed(2) + ' M';
    return formatNumber(num);
}

function computeBollinger(historical, period = 20) {
    if (!Array.isArray(historical) || historical.length < period) return null;
    const closes = historical.map(h => Number(h.close)).filter(n => isFinite(n));
    if (closes.length < period) return null;
    const recent = closes.slice(-period);
    const mean = recent.reduce((a,b)=>a+b,0) / period;
    const variance = recent.reduce((a,b)=> a + Math.pow(b - mean, 2), 0) / period;
    const std = Math.sqrt(variance);
    return { upper: mean + 2*std, middle: mean, lower: mean - 2*std };
}

function computeSupportResistance(historical, lookback = 30) {
    if (!Array.isArray(historical) || historical.length < 2) return null;
    const closes = historical.map(h => Number(h.close)).filter(isFinite);
    const slice = closes.slice(-lookback);
    if (slice.length === 0) return null;
    const support = Math.min(...slice);
    const resistance = Math.max(...slice);
    const last = closes[closes.length-1];
    const signal = last >= resistance ? 'Potential Breakout' : last <= support ? 'At Support' : 'Range Bound';
    return { support, resistance, signal };
}

function safeValue(v) {
    return v != null && v !== '' && !Number.isNaN(v) ? String(v) : 'N/A';
}
function percentOrNA(v) {
    if (v == null || v === '' || Number.isNaN(v)) return 'N/A';
    const n = Number(v);
    return isFinite(n) ? `${n}%` : String(v);
}

async function augmentComparisonIfNeeded(cmp, s1, s2) {
    try {
        const need1 = !cmp.asset1?.current_price || cmp.asset1?.current_price === '-' || cmp.asset1?.current_price === 0;
        const need2 = !cmp.asset2?.current_price || cmp.asset2?.current_price === '-' || cmp.asset2?.current_price === 0;
        const tasks = [];
        if (need1) tasks.push(apiRequest(`/trading/stocks/${encodeURIComponent(s1)}`, 'GET', null, true).then(r=>({ which: 'asset1', r }))); else tasks.push(Promise.resolve(null));
        if (need2) tasks.push(apiRequest(`/trading/stocks/${encodeURIComponent(s2)}`, 'GET', null, true).then(r=>({ which: 'asset2', r }))); else tasks.push(Promise.resolve(null));
        const results = await Promise.all(tasks);
        results.filter(Boolean).forEach(({ which, r }) => {
            if (r && r.success && r.stock) {
                const target = cmp[which] = cmp[which] || {};
                target.current_price = target.current_price ?? r.stock.current_price;
                target.change_percent = target.change_percent ?? r.stock.change_percent;
                target.liquidity = target.liquidity ?? 'High';
                target.risk = target.risk ?? 'Moderate';
            }
        });
    } catch (e) { /* ignore */ }
}

function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

function showLoading() {
    const ov = document.getElementById('loadingOverlay');
    if (ov) ov.style.display = 'flex';
}

function hideLoading() {
    const ov = document.getElementById('loadingOverlay');
    if (ov) ov.style.display = 'none';
}

// Export functions for browser/global usage
window.analyzeAsset = analyzeAsset;
window.compareAssets = compareAssets;
window.switchTab = switchTab;
window.changePeriod = changePeriod;
// Pages/analysis.html exports
window.switchAnalysisTool = switchAnalysisTool;
window.loadStockAnalysis = loadStockAnalysis;
window.changeTimeFrame = changeTimeFrame;
window.loadFundamentalData = loadFundamentalData;
window.updateComparison = updateComparison;
window.runScreener = runScreener;
window.searchStocks = searchStocks;
