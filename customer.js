let customerId, accountId, accountData;

document.addEventListener('DOMContentLoaded', () => {
    // Check authentication
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    
    if (!token || role !== 'customer') {
        window.location.href = '/';
        return;
    }

    customerId = localStorage.getItem('userId');
    
    document.getElementById('customerName').textContent = localStorage.getItem('userName');

    // Load initial data
    loadAccountData();
    loadRecentTransactions();

    // Navigation
    setupNavigation();

    // Event listeners
    document.getElementById('transferForm').addEventListener('submit', handleTransfer);
    document.getElementById('requestCardBtn').addEventListener('click', () => openModal('cardRequestModal'));
    document.getElementById('cardRequestForm').addEventListener('submit', handleCardRequest);
    document.getElementById('cardType').addEventListener('change', handleCardTypeChange);
    
    // Logout
    document.querySelector('.logout-btn').addEventListener('click', logout);
});

function setupNavigation() {
    const navButtons = document.querySelectorAll('.nav-btn:not(.logout-btn)');
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const view = btn.dataset.view;
            
            // Update active nav
            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Update active view
            document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
            document.getElementById(`${view}View`).classList.add('active');
            
            // Load data for specific views
            if (view === 'transactions') {
                loadAllTransactions();
            } else if (view === 'cards') {
                loadCards();
            }
        });
    });
}

async function loadAccountData() {
    showLoader();
    try {
        accountData = await api.get(`/api/customer/${customerId}/account`);
        
        // Set account ID
        accountId = accountData.AccountID;
        localStorage.setItem('accountId', accountId);
        
        // Update UI
        document.getElementById('accountId').textContent = accountData.AccountID;
        document.getElementById('balance').textContent = formatCurrency(accountData.Balance);
        document.getElementById('accountType').textContent = accountData.AccountType;
        document.getElementById('accountStatus').textContent = accountData.Status;
        
        hideLoader();
    } catch (error) {
        hideLoader();
        showToast('Failed to load account data', 'error');
        console.error(error);
    }
}

async function loadRecentTransactions() {
    try {
        const transactions = await api.get(`/api/customer/${customerId}/transactions`);
        const recentTxns = transactions.slice(0, 5);
        
        const container = document.getElementById('recentTransactions');
        
        if (recentTxns.length === 0) {
            container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📭</div><p>No transactions yet</p></div>';
            return;
        }
        
        let html = '<table class="table"><thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Remarks</th></tr></thead><tbody>';
        
        recentTxns.forEach(txn => {
            const badge = getTransactionBadge(txn.Type);
            const sign = txn.Amount >= 0 ? '+' : '';
            html += `
                <tr>
                    <td>${formatDateTime(txn.TransactionDate)}</td>
                    <td><span class="badge ${badge}">${txn.Type}</span></td>
                    <td style="color: ${txn.Amount >= 0 ? 'var(--secondary-color)' : 'var(--danger-color)'}; font-weight: 600;">
                        ${sign}₹${formatCurrency(Math.abs(txn.Amount))}
                    </td>
                    <td>${txn.Remarks || '-'}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        container.innerHTML = html;
    } catch (error) {
        showToast('Failed to load transactions', 'error');
        console.error(error);
    }
}

async function loadAllTransactions() {
    showLoader();
    try {
        const transactions = await api.get(`/api/customer/${customerId}/transactions`);
        const container = document.getElementById('transactionsList');
        
        if (transactions.length === 0) {
            container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📭</div><p>No transactions yet</p></div>';
            hideLoader();
            return;
        }
        
        let html = '<table class="table"><thead><tr><th>Transaction ID</th><th>Date</th><th>Type</th><th>Amount</th><th>Remarks</th></tr></thead><tbody>';
        
        transactions.forEach(txn => {
            const badge = getTransactionBadge(txn.Type);
            const sign = txn.Amount >= 0 ? '+' : '';
            html += `
                <tr>
                    <td>#${txn.TransactionID}</td>
                    <td>${formatDateTime(txn.TransactionDate)}</td>
                    <td><span class="badge ${badge}">${txn.Type}</span></td>
                    <td style="color: ${txn.Amount >= 0 ? 'var(--secondary-color)' : 'var(--danger-color)'}; font-weight: 600;">
                        ${sign}₹${formatCurrency(Math.abs(txn.Amount))}
                    </td>
                    <td>${txn.Remarks || '-'}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        container.innerHTML = html;
        hideLoader();
    } catch (error) {
        hideLoader();
        showToast('Failed to load transactions', 'error');
        console.error(error);
    }
}

async function handleTransfer(e) {
    e.preventDefault();
    
    const toAccount = document.getElementById('toAccount').value;
    const amount = parseFloat(document.getElementById('amount').value);
    
    if (toAccount == accountId) {
        showToast('Cannot transfer to the same account', 'error');
        return;
    }
    
    if (amount > accountData.Balance) {
        showToast('Insufficient balance', 'error');
        return;
    }
    
    showLoader();
    try {
        await api.post('/api/customer/transfer', {
            from_account: accountId,
            to_account: parseInt(toAccount),
            amount: amount
        });
        
        hideLoader();
        showToast('Transfer successful!', 'success');
        
        // Reset form
        document.getElementById('transferForm').reset();
        
        // Reload data
        loadAccountData();
        loadRecentTransactions();
    } catch (error) {
        hideLoader();
        showToast(error.message || 'Transfer failed', 'error');
        console.error(error);
    }
}

async function loadCards() {
    showLoader();
    try {
        const cards = await api.get(`/api/customer/${customerId}/cards`);
        const container = document.getElementById('cardsList');
        
        if (cards.length === 0) {
            container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">💳</div><p>No cards available. Request a new card to get started.</p></div>';
            hideLoader();
            return;
        }
        
        let html = '';
        cards.forEach(card => {
            const statusBadge = getStatusBadge(card.Status);
            html += `
                <div class="card-item">
                    <div class="card-header">
                        <div class="card-type">${card.CardType} Card</div>
                        <div class="card-status ${statusBadge}">${card.Status}</div>
                    </div>
                    <div class="card-number">${card.CardNumber.replace(/(.{4})/g, '$1 ').trim()}</div>
                    <div class="card-details">
                        <div class="card-detail-item">
                            <p>Valid Thru</p>
                            <span>${formatDate(card.ExpiryDate)}</span>
                        </div>
                        <div class="card-detail-item">
                            <p>CVV</p>
                            <span>*</span>
                        </div>
                        ${card.CardType === 'Credit' ? `
                        <div class="card-detail-item">
                            <p>Limit</p>
                            <span>₹${formatCurrency(card.CardLimit)}</span>
                        </div>
                        ` : ''}
                    </div>
                    ${card.CardType === 'Credit' && card.Status === 'Active' ? `
                    <div class="card-actions">
                        <button class="btn btn-small btn-secondary" onclick="viewBill(${card.CardID})">View Bills</button>
                    </div>
                    ` : ''}
                </div>
            `;
        });
        
        container.innerHTML = html;
        hideLoader();
    } catch (error) {
        hideLoader();
        showToast('Failed to load cards', 'error');
        console.error(error);
    }
}

function handleCardTypeChange(e) {
    const cardType = e.target.value;
    if (cardType === 'Credit') {
        document.getElementById('cardLimitGroup').style.display = 'block';
        document.getElementById('dailyLimitGroup').style.display = 'none';
    } else {
        document.getElementById('cardLimitGroup').style.display = 'none';
        document.getElementById('dailyLimitGroup').style.display = 'block';
    }
}

async function handleCardRequest(e) {
    e.preventDefault();
    
    const cardType = document.getElementById('cardType').value;
    const cardLimit = document.getElementById('cardLimit').value;
    const dailyLimit = document.getElementById('dailyLimit').value;
    
    showLoader();
    try {
        await api.post('/api/customer/request_card', {
            account_id: accountId,
            card_type: cardType,
            card_limit: cardType === 'Credit' ? cardLimit : null,
            daily_limit: cardType === 'Debit' ? dailyLimit : null
        });
        
        hideLoader();
        closeModal('cardRequestModal');
        showToast('Card request submitted successfully!', 'success');
        
        // Reset form
        document.getElementById('cardRequestForm').reset();
        loadCards();
    } catch (error) {
        hideLoader();
        showToast(error.message || 'Failed to request card', 'error');
        console.error(error);
    }
}

async function viewBill(cardId) {
    showLoader();
    try {
        const bills = await api.get(`/api/card/${cardId}/bill`);
        const container = document.getElementById('billContent');
        
        if (bills.length === 0) {
            container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📄</div><p>No bills available</p></div>';
        } else {
            let html = '<table class="table"><thead><tr><th>Bill Period</th><th>Due Date</th><th>Total Amount</th><th>Min. Due</th><th>Status</th></tr></thead><tbody>';
            
            bills.forEach(bill => {
                const statusBadge = getStatusBadge(bill.PaymentStatus);
                html += `
                    <tr>
                        <td>${formatDate(bill.BillingStart)} - ${formatDate(bill.BillingEnd)}</td>
                        <td>${formatDate(bill.DueDate)}</td>
                        <td>₹${formatCurrency(bill.TotalAmount)}</td>
                        <td>₹${formatCurrency(bill.MinimumDue)}</td>
                        <td><span class="badge ${statusBadge}">${bill.PaymentStatus}</span></td>
                    </tr>
                `;
            });
            
            html += '</tbody></table>';
            container.innerHTML = html;
        }
        
        hideLoader();
        openModal('billModal');
    } catch (error) {
        hideLoader();
        showToast('Failed to load bills', 'error');
        console.error(error);
    }
}