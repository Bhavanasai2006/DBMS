
// let employeeId, branchId;

// document.addEventListener('DOMContentLoaded', () => {
//     const token = localStorage.getItem('token');
//     const role = localStorage.getItem('role');

//     if (!token || role !== 'employee') {
//         window.location.href = '/';
//         return;
//     }

//     employeeId = localStorage.getItem('userId');
//     branchId = localStorage.getItem('branchId');

//     document.getElementById('employeeName').textContent = localStorage.getItem('userName');
//     document.getElementById('employeeRole').textContent = localStorage.getItem('empRole');

//     loadEmployeeProfile();
//     loadReports();
//     setupNavigation();

//     document.getElementById('searchBtn').addEventListener('click', searchCustomer);
//     document.getElementById('searchInput').addEventListener('keypress', (e) => {
//         if (e.key === 'Enter') searchCustomer();
//     });

//     document.getElementById('createAccountForm').addEventListener('submit', handleCreateAccount);
//     document.getElementById('transactionForm').addEventListener('submit', handleTransaction);

//     document.querySelector('.logout-btn').addEventListener('click', logout);
// });

// function setupNavigation() {
//     const navButtons = document.querySelectorAll('.nav-btn:not(.logout-btn)');
//     navButtons.forEach(btn => {
//         btn.addEventListener('click', () => {
//             const view = btn.dataset.view;

//             navButtons.forEach(b => b.classList.remove('active'));
//             btn.classList.add('active');

//             document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
//             document.getElementById(`${view}View`).classList.add('active');

//             if (view === 'cards') loadPendingCards();
//             else if (view === 'reports') loadReports();
//         });
//     });
// }

// async function loadEmployeeProfile() {
//     try {
//         const profile = await api.get(`/api/employee/${employeeId}/profile`);
//         // Backend returns BranchName, not Branch_Name
//         document.getElementById('branchName').textContent = profile.BranchName || 'N/A';
//     } catch (error) {
//         showToast('Failed to load profile', 'error');
//         console.error(error);
//     }
// }

// async function loadReports() {
//     showLoader();
//     try {
//         const reports = await api.get('/api/employee/reports');
//         document.getElementById('totalAccounts').textContent = reports.total_accounts || 0;
//         document.getElementById('totalTransactions').textContent = reports.total_transactions || 0;

//         const summaryContainer = document.getElementById('branchSummary');
//         if (reports.branch_summary && reports.branch_summary.length > 0) {
//             let html = `<table class="table">
//                 <thead>
//                     <tr>
//                         <th>Branch Name</th>
//                         <th>Accounts</th>
//                         <th>Total Balance</th>
//                     </tr>
//                 </thead><tbody>`;

//             reports.branch_summary.forEach(branch => {
//                 html += `
//                     <tr>
//                         <td>${branch.BranchName || 'N/A'}</td>
//                         <td>${branch.account_count || 0}</td>
//                         <td>₹${formatCurrency(branch.total_balance || 0)}</td>
//                     </tr>`;
//             });

//             html += '</tbody></table>';
//             summaryContainer.innerHTML = html;
//         } else {
//             summaryContainer.innerHTML = '<div class="empty-state"><p>No data available</p></div>';
//         }
//         hideLoader();
//     } catch (error) {
//         hideLoader();
//         showToast('Failed to load reports', 'error');
//         console.error(error);
//     }
// }

// async function searchCustomer() {
//     const searchTerm = document.getElementById('searchInput').value.trim();

//     if (!searchTerm) {
//         showToast('Please enter a search term', 'error');
//         return;
//     }

//     showLoader();
//     try {
//         const customers = await api.get(`/api/employee/search_customer?term=${encodeURIComponent(searchTerm)}`);
//         const container = document.getElementById('searchResults');

//         if (customers.length === 0) {
//             container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🔍</div><p>No customers found</p></div>';
//             hideLoader();
//             return;
//         }

//         let html = '';
//         customers.forEach(customer => {
//             html += `
//                 <div class="customer-item">
//                     <div class="customer-info">
//                         <div class="info-item">
//                             <span class="info-label">Customer ID</span>
//                             <span class="info-value">${customer.CustomerID || 'N/A'}</span>
//                         </div>
//                         <div class="info-item">
//                             <span class="info-label">Name</span>
//                             <span class="info-value">${customer.Name || 'N/A'}</span>
//                         </div>
//                         <div class="info-item">
//                             <span class="info-label">Account ID</span>
//                             <span class="info-value">${customer.AccountID || 'N/A'}</span>
//                         </div>
//                         <div class="info-item">
//                             <span class="info-label">Email</span>
//                             <span class="info-value">${customer.Email || 'N/A'}</span>
//                         </div>
//                         <div class="info-item">
//                             <span class="info-label">Phone</span>
//                             <span class="info-value">${customer.PhoneNumber || 'N/A'}</span>
//                         </div>
//                         <div class="info-item">
//                             <span class="info-label">Account Type</span>
//                             <span class="info-value">${customer.AccountType || 'N/A'}</span>
//                         </div>
//                         <div class="info-item">
//                             <span class="info-label">Balance</span>
//                             <span class="info-value">₹${formatCurrency(customer.Balance || 0)}</span>
//                         </div>
//                         <div class="info-item">
//                             <span class="info-label">Address</span>
//                             <span class="info-value">${customer.Address || 'N/A'}</span>
//                         </div>
//                         <div class="info-item">
//                             <span class="info-label">Date of Birth</span>
//                             <span class="info-value">${customer.DOB ? formatDate(customer.DOB) : 'N/A'}</span>
//                         </div>
//                     </div>
//                 </div>`;
//         });

//         container.innerHTML = html;
//         hideLoader();
//     } catch (error) {
//         hideLoader();
//         showToast('Search failed', 'error');
//         console.error(error);
//     }
// }

// async function handleCreateAccount(e) {
//     e.preventDefault();

//     const formData = {
//         name: document.getElementById('custName').value,
//         email: document.getElementById('custEmail').value,
//         phone_number: document.getElementById('custPhone').value,
//         address: document.getElementById('custAddress').value,
//         dob: document.getElementById('custDOB').value,
//         username: document.getElementById('custUsername').value,
//         password: document.getElementById('custPassword').value,
//         account_type: document.getElementById('accType').value,
//         initial_balance: parseFloat(document.getElementById('initialBalance').value),
//         branch_id: branchId,
//         aadhar_number: '000000000000' // Default value since field is not in form
//     };

//     showLoader();
//     try {
//         const response = await api.post('/api/employee/create_account', formData);
//         hideLoader();
//         showToast(`Account created successfully! Account ID: ${response.account_id}`, 'success');
//         document.getElementById('createAccountForm').reset();
//     } catch (error) {
//         hideLoader();
//         showToast(error.message || 'Failed to create account', 'error');
//         console.error(error);
//     }
// }

// async function handleTransaction(e) {
//     e.preventDefault();

//     const accountId = document.getElementById('txnAccountId').value;
//     const type = document.getElementById('txnType').value;
//     const amount = parseFloat(document.getElementById('txnAmount').value);
//     const description = document.getElementById('txnDescription').value;

//     showLoader();
//     try {
//         await api.post('/api/employee/transaction', {
//             account_id: accountId,
//             type: type,
//             amount: amount,
//             description: description
//         });

//         hideLoader();
//         showToast('Transaction processed successfully!', 'success');
//         document.getElementById('transactionForm').reset();
//     } catch (error) {
//         hideLoader();
//         showToast(error.message || 'Transaction failed', 'error');
//         console.error(error);
//     }
// }

// async function loadPendingCards() {
//     showLoader();
//     try {
//         const cards = await api.get('/api/employee/cards');
//         const container = document.getElementById('pendingCardsList');

//         if (cards.length === 0) {
//             container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">💳</div><p>No pending card requests</p></div>';
//             hideLoader();
//             return;
//         }

//         let html = `<table class="table">
//             <thead>
//                 <tr>
//                     <th>Card ID</th>
//                     <th>Customer</th>
//                     <th>Account ID</th>
//                     <th>Card Type</th>
//                     <th>Request Date</th>
//                     <th>Actions</th>
//                 </tr>
//             </thead><tbody>`;

//         cards.forEach(card => {
//             html += `
//                 <tr>
//                     <td>${card.CardID || 'N/A'}</td>
//                     <td>${card.Customer_Name || 'N/A'}</td>
//                     <td>${card.AccountID || 'N/A'}</td>
//                     <td>${card.CardType || 'N/A'}</td>
//                     <td>${card.IssueDate ? formatDate(card.IssueDate) : 'N/A'}</td>
//                     <td>
//                         <button class="btn btn-small btn-secondary" onclick="approveCard(${card.CardID})">Approve</button>
//                         <button class="btn btn-small btn-danger" onclick="blockCard(${card.CardID}, 'Blocked')">Reject</button>
//                     </td>
//                 </tr>`;
//         });

//         html += '</tbody></table>';
//         container.innerHTML = html;
//         hideLoader();
//     } catch (error) {
//         hideLoader();
//         showToast('Failed to load card requests', 'error');
//         console.error(error);
//     }
// }

// async function approveCard(cardId) {
//     showLoader();
//     try {
//         await api.put(`/api/employee/cards/${cardId}/approve`);
//         hideLoader();
//         showToast('Card approved successfully!', 'success');
//         loadPendingCards();
//     } catch (error) {
//         hideLoader();
//         showToast('Failed to approve card', 'error');
//         console.error(error);
//     }
// }

// async function blockCard(cardId, status) {
//     showLoader();
//     try {
//         await api.put(`/api/employee/cards/${cardId}/block`, { status });
//         hideLoader();
//         showToast(`Card ${status.toLowerCase()} successfully!`, 'success');
//         loadPendingCards();
//     } catch (error) {
//         hideLoader();
//         showToast('Failed to update card status', 'error');
//         console.error(error);
//     }
// }

// // Utility functions
// function logout() {
//     localStorage.clear();
//     window.location.href = '/';
// }

// function showLoader() { 
//     document.getElementById('loader').classList.add('active'); 
// }

// function hideLoader() { 
//     document.getElementById('loader').classList.remove('active'); 
// }

// function showToast(msg, type) {
//     const toast = document.getElementById('toast');
//     toast.textContent = msg;
//     toast.className = `toast ${type}`;
//     toast.classList.add('show');
//     setTimeout(() => toast.classList.remove('show'), 3000);
// }

// function formatCurrency(value) {
//     return parseFloat(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// }

// function formatDate(dateStr) {
//     if (!dateStr) return 'N/A';
//     try {
//         return new Date(dateStr).toLocaleDateString('en-IN', {
//             year: 'numeric',
//             month: 'short',
//             day: 'numeric'
//         });
//     } catch (error) {
//         return 'Invalid Date';
//     }
// }

let employeeId, branchId;

document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');

    if (!token || role !== 'employee') {
        window.location.href = '/';
        return;
    }

    employeeId = localStorage.getItem('userId');
    branchId = localStorage.getItem('branchId');

    document.getElementById('employeeName').textContent = localStorage.getItem('userName');
    document.getElementById('employeeRole').textContent = localStorage.getItem('empRole');

    loadEmployeeProfile();
    loadBranchStats();
    setupNavigation();

    document.getElementById('searchBtn').addEventListener('click', searchCustomer);
    document.getElementById('searchInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchCustomer();
    });

    document.getElementById('createAccountForm').addEventListener('submit', handleCreateAccount);
    document.getElementById('transactionForm').addEventListener('submit', handleTransaction);

    document.querySelector('.logout-btn').addEventListener('click', logout);
});

function setupNavigation() {
    const navButtons = document.querySelectorAll('.nav-btn:not(.logout-btn)');
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const view = btn.dataset.view;

            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
            document.getElementById(`${view}View`).classList.add('active');

            if (view === 'cards') loadPendingCards();
            else if (view === 'reports') loadBranchReports();
        });
    });
}

async function loadEmployeeProfile() {
    try {
        const profile = await api.get(`/api/employee/${employeeId}/profile`);
        document.getElementById('branchName').textContent = profile.BranchName || 'N/A';
    } catch (error) {
        showToast('Failed to load profile', 'error');
        console.error(error);
    }
}

// Load branch-specific stats for dashboard
async function loadBranchStats() {
    showLoader();
    try {
        const stats = await api.get(`/api/employee/branch/${branchId}/stats`);
        document.getElementById('totalAccounts').textContent = stats.total_accounts || 0;
        document.getElementById('totalTransactions').textContent = stats.total_transactions || 0;
        hideLoader();
    } catch (error) {
        hideLoader();
        showToast('Failed to load branch statistics', 'error');
        console.error(error);
    }
}

// Load branch-specific reports
async function loadBranchReports() {
    showLoader();
    try {
        const reports = await api.get(`/api/employee/branch/${branchId}/reports`);
        const summaryContainer = document.getElementById('branchSummary');
        
        if (reports && reports.accounts && reports.accounts.length > 0) {
            let html = `
                <div class="branch-report-header">
                    <h4>${reports.branch_name}</h4>
                    <div class="report-summary">
                        <div class="summary-item">
                            <span class="summary-label">Total Accounts:</span>
                            <span class="summary-value">${reports.total_accounts}</span>
                        </div>
                        <div class="summary-item">
                            <span class="summary-label">Total Balance:</span>
                            <span class="summary-value">₹${formatCurrency(reports.total_balance)}</span>
                        </div>
                        <div class="summary-item">
                            <span class="summary-label">Total Transactions:</span>
                            <span class="summary-value">${reports.total_transactions}</span>
                        </div>
                    </div>
                </div>
                <table class="table">
                    <thead>
                        <tr>
                            <th>Account ID</th>
                            <th>Customer Name</th>
                            <th>Account Type</th>
                            <th>Balance</th>
                            <th>Status</th>
                            <th>Created Date</th>
                        </tr>
                    </thead>
                    <tbody>`;

            reports.accounts.forEach(account => {
                html += `
                    <tr>
                        <td>#${account.AccountID}</td>
                        <td>${account.CustomerName}</td>
                        <td>${account.AccountType}</td>
                        <td>₹${formatCurrency(account.Balance)}</td>
                        <td><span class="badge ${account.Status === 'Active' ? 'badge-success' : 'badge-danger'}">${account.Status}</span></td>
                        <td>${formatDate(account.DateCreated)}</td>
                    </tr>`;
            });

            html += '</tbody></table>';
            summaryContainer.innerHTML = html;
        } else {
            summaryContainer.innerHTML = '<div class="empty-state"><p>No accounts found for this branch</p></div>';
        }
        hideLoader();
    } catch (error) {
        hideLoader();
        showToast('Failed to load branch reports', 'error');
        console.error(error);
    }
}

async function searchCustomer() {
    const searchTerm = document.getElementById('searchInput').value.trim();

    if (!searchTerm) {
        showToast('Please enter a search term', 'error');
        return;
    }

    showLoader();
    try {
        const customers = await api.get(`/api/employee/search_customer?term=${encodeURIComponent(searchTerm)}`);
        const container = document.getElementById('searchResults');

        if (customers.length === 0) {
            container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🔍</div><p>No customers found</p></div>';
            hideLoader();
            return;
        }

        let html = '';
        customers.forEach(customer => {
            html += `
                <div class="customer-item">
                    <div class="customer-info">
                        <div class="info-item">
                            <span class="info-label">Customer ID</span>
                            <span class="info-value">${customer.CustomerID || 'N/A'}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Name</span>
                            <span class="info-value">${customer.Name || 'N/A'}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Account ID</span>
                            <span class="info-value">${customer.AccountID || 'N/A'}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Email</span>
                            <span class="info-value">${customer.Email || 'N/A'}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Phone</span>
                            <span class="info-value">${customer.PhoneNumber || 'N/A'}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Account Type</span>
                            <span class="info-value">${customer.AccountType || 'N/A'}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Balance</span>
                            <span class="info-value">₹${formatCurrency(customer.Balance || 0)}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Address</span>
                            <span class="info-value">${customer.Address || 'N/A'}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Date of Birth</span>
                            <span class="info-value">${customer.DOB ? formatDate(customer.DOB) : 'N/A'}</span>
                        </div>
                    </div>
                </div>`;
        });

        container.innerHTML = html;
        hideLoader();
    } catch (error) {
        hideLoader();
        showToast('Search failed', 'error');
        console.error(error);
    }
}

async function handleCreateAccount(e) {
    e.preventDefault();

    const formData = {
        name: document.getElementById('custName').value,
        email: document.getElementById('custEmail').value,
        phone_number: document.getElementById('custPhone').value,
        address: document.getElementById('custAddress').value,
        dob: document.getElementById('custDOB').value,
        username: document.getElementById('custUsername').value,
        password: document.getElementById('custPassword').value,
        account_type: document.getElementById('accType').value,
        initial_balance: parseFloat(document.getElementById('initialBalance').value),
        branch_id: branchId,
        aadhar_number: '000000000000'
    };

    showLoader();
    try {
        const response = await api.post('/api/employee/create_account', formData);
        hideLoader();
        showToast(`Account created successfully! Account ID: ${response.account_id}`, 'success');
        document.getElementById('createAccountForm').reset();
        // Refresh stats
        loadBranchStats();
    } catch (error) {
        hideLoader();
        showToast(error.message || 'Failed to create account', 'error');
        console.error(error);
    }
}

async function handleTransaction(e) {
    e.preventDefault();

    const accountId = document.getElementById('txnAccountId').value;
    const type = document.getElementById('txnType').value;
    const amount = parseFloat(document.getElementById('txnAmount').value);
    const description = document.getElementById('txnDescription').value;

    showLoader();
    try {
        await api.post('/api/employee/transaction', {
            account_id: accountId,
            type: type,
            amount: amount,
            description: description
        });

        hideLoader();
        showToast('Transaction processed successfully!', 'success');
        document.getElementById('transactionForm').reset();
        // Refresh stats
        loadBranchStats();
    } catch (error) {
        hideLoader();
        showToast(error.message || 'Transaction failed', 'error');
        console.error(error);
    }
}

async function loadPendingCards() {
    showLoader();
    try {
        const cards = await api.get('/api/employee/cards');
        const container = document.getElementById('pendingCardsList');

        if (cards.length === 0) {
            container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">💳</div><p>No pending card requests</p></div>';
            hideLoader();
            return;
        }

        let html = `<table class="table">
            <thead>
                <tr>
                    <th>Card ID</th>
                    <th>Customer</th>
                    <th>Account ID</th>
                    <th>Card Type</th>
                    <th>Request Date</th>
                    <th>Actions</th>
                </tr>
            </thead><tbody>`;

        cards.forEach(card => {
            html += `
                <tr>
                    <td>${card.CardID || 'N/A'}</td>
                    <td>${card.Customer_Name || 'N/A'}</td>
                    <td>${card.AccountID || 'N/A'}</td>
                    <td>${card.CardType || 'N/A'}</td>
                    <td>${card.IssueDate ? formatDate(card.IssueDate) : 'N/A'}</td>
                    <td>
                        <button class="btn btn-small btn-secondary" onclick="approveCard(${card.CardID})">Approve</button>
                        <button class="btn btn-small btn-danger" onclick="blockCard(${card.CardID}, 'Blocked')">Reject</button>
                    </td>
                </tr>`;
        });

        html += '</tbody></table>';
        container.innerHTML = html;
        hideLoader();
    } catch (error) {
        hideLoader();
        showToast('Failed to load card requests', 'error');
        console.error(error);
    }
}

async function approveCard(cardId) {
    showLoader();
    try {
        await api.put(`/api/employee/cards/${cardId}/approve`);
        hideLoader();
        showToast('Card approved successfully!', 'success');
        loadPendingCards();
    } catch (error) {
        hideLoader();
        showToast('Failed to approve card', 'error');
        console.error(error);
    }
}

async function blockCard(cardId, status) {
    showLoader();
    try {
        await api.put(`/api/employee/cards/${cardId}/block`, { status });
        hideLoader();
        showToast(`Card ${status.toLowerCase()} successfully!`, 'success');
        loadPendingCards();
    } catch (error) {
        hideLoader();
        showToast('Failed to update card status', 'error');
        console.error(error);
    }
}

// Utility functions
function logout() {
    localStorage.clear();
    window.location.href = '/';
}

function showLoader() { 
    document.getElementById('loader').classList.add('active'); 
}

function hideLoader() { 
    document.getElementById('loader').classList.remove('active'); 
}

function showToast(msg, type) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.className = `toast ${type}`;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function formatCurrency(value) {
    return parseFloat(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    try {
        return new Date(dateStr).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    } catch (error) {
        return 'Invalid Date';
    }
}