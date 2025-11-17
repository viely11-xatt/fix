// Global state
let editingId = null; 
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let budgets = JSON.parse(localStorage.getItem('budgets')) || {}; // BARU: Simpan anggaran

// Fungsi Helper
const formatCurrency = (amount, includeSymbol = true) => {
    const options = { style: 'decimal' };
    if (includeSymbol) {
        options.style = 'currency';
        options.currency = 'IDR';
    }
    return Math.abs(amount).toLocaleString('id-ID', options);
}

// Fungsi Penyimpanan
function saveTransactions() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

function saveBudgets() { // BARU
    localStorage.setItem('budgets', JSON.stringify(budgets));
}

// Fungsi Budgeting (BARU)
function setBudget() {
    const category = document.getElementById('budgetCategoryInput').value;
    const amount = parseFloat(document.getElementById('budgetAmountInput').value);

    if (!category || isNaN(amount) || amount < 0) {
        alert('Mohon pilih kategori dan masukkan jumlah anggaran yang valid (>= 0).');
        return;
    }

    budgets[category] = amount;
    saveBudgets();
    generateCategoryReport(); // Perbarui laporan
    alert(`Anggaran ${category} berhasil diset ke Rp ${formatCurrency(amount, false)}.`);

    // Reset form
    document.getElementById('budgetCategoryInput').value = '';
    document.getElementById('budgetAmountInput').value = '';
}


// Fungsi Edit/Cancel
function cancelEdit() {
    editingId = null;
    document.getElementById('descInput').value = '';
    document.getElementById('amountInput').value = '';
    document.getElementById('categoryInput').value = '';
    document.getElementById('dateInput').valueAsDate = new Date();

    const addButton = document.querySelector('.form-section button');
    addButton.textContent = 'Tambahkan';
    addButton.classList.remove('editing');

    const cancelButton = document.getElementById('cancelEditButton');
    if (cancelButton) {
        cancelButton.remove();
    }
}

function editTransaction(id) {
    const transaction = transactions.find(t => t.id === id);
    if (!transaction) return;

    document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });

    editingId = id;
    document.getElementById('dateInput').value = transaction.date;
    document.getElementById('descInput').value = transaction.description;
    document.getElementById('amountInput').value = Math.abs(transaction.amount); 
    document.getElementById('typeInput').value = transaction.type;
    document.getElementById('categoryInput').value = transaction.category || '';

    const addButton = document.querySelector('.form-section button');
    addButton.textContent = 'Simpan Perubahan';
    addButton.classList.add('editing'); 

    let cancelButton = document.getElementById('cancelEditButton');
    if (!cancelButton) {
        cancelButton = document.createElement('button');
        cancelButton.id = 'cancelEditButton';
        cancelButton.textContent = 'Batal Edit';
        cancelButton.onclick = cancelEdit;
        document.querySelector('.form-section').appendChild(cancelButton);
    }
}


// Fungsi Tambah/Simpan Transaksi
function addTransaction() {
    const date = document.getElementById('dateInput').value;
    const desc = document.getElementById('descInput').value.trim();
    const amountInput = document.getElementById('amountInput');
    let amount = parseFloat(amountInput.value);
    const type = document.getElementById('typeInput').value;
    const category = document.getElementById('categoryInput').value || 'Tanpa Kategori';

    // Reset styles validasi (tetap sama)
    amountInput.style.border = '1px solid #ccc';
    document.getElementById('descInput').style.border = '1px solid #ccc';
    document.getElementById('dateInput').style.border = '1px solid #ccc';

    let isValid = true;
    if (!desc && category === 'Tanpa Kategori') {
        alert('Mohon isi Deskripsi atau pilih Kategori.');
        document.getElementById('descInput').style.border = '2px solid red';
        isValid = false;
    }
    if (isNaN(amount) || amount <= 0) {
        alert('Jumlah harus berupa angka positif.');
        amountInput.style.border = '2px solid red';
        isValid = false;
    }
    if (!date) {
        alert('Tanggal tidak boleh kosong.');
        document.getElementById('dateInput').style.border = '2px solid red';
        isValid = false;
    }
    if (!isValid) return; 

    // Perhitungan
    if (type === 'expense') {
        amount = -Math.abs(amount);
    } else {
        amount = Math.abs(amount);
    }

    const transactionData = { date, description: desc, amount, type, category };

    if (editingId) {
        transactions = transactions.map(t => 
            t.id === editingId ? { ...t, ...transactionData } : t
        );
        alert('Transaksi berhasil diperbarui!');
        cancelEdit(); 
    } else {
        const newTransaction = { id: new Date().getTime(), ...transactionData };
        transactions.push(newTransaction);
        alert('Transaksi berhasil ditambahkan!');
    }

    saveTransactions();
    filterTransactions(); 
    updateBalance();
    generateCategoryReport();
}

// Fungsi Hapus (tetap sama)
function deleteTransaction(id) {
    if (!confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) return;
    
    transactions = transactions.filter(t => t.id !== id);
    saveTransactions();
    filterTransactions(); 
    updateBalance();
    generateCategoryReport(); 
    if (editingId === id) {
        cancelEdit(); 
    }
}

// Fungsi Chart (tetap sama)
function drawChart(income, expense) {
    const canvas = document.getElementById('financeChart');
    if (!canvas) return; 
    const ctx = canvas.getContext('2d');
    // ... (Logika drawing Chart tetap sama) ...
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const chartData = [
        { label: "Pemasukan", value: income, color: "#4caf50" },
        { label: "Pengeluaran", value: Math.abs(expense), color: "#e91e63" }
    ];
    
    const maxVal = Math.max(income, Math.abs(expense)) || 1; 
    const chartHeight = canvas.height - 30;
    const barWidth = 100;
    const spacing = (canvas.width - (chartData.length * barWidth)) / (chartData.length + 1);
    
    let x = spacing;

    chartData.forEach(item => {
        const barHeight = (item.value / maxVal) * chartHeight;
        const y = chartHeight - barHeight;

        ctx.fillStyle = item.color;
        ctx.fillRect(x, y, barWidth, barHeight);

        ctx.fillStyle = "#333";
        ctx.font = "12px sans-serif";
        ctx.textAlign = "center";
        const formattedValue = formatCurrency(item.value, false);
        ctx.fillText(formattedValue, x + barWidth / 2, y - 5);

        ctx.fillText(item.label, x + barWidth / 2, chartHeight + 15);
        
        x += barWidth + spacing;
    });

    ctx.strokeStyle = "#aaa";
    ctx.beginPath();
    ctx.moveTo(0, chartHeight);
    ctx.lineTo(canvas.width, chartHeight);
    ctx.stroke();
}

// Fungsi Update Balance (tetap sama)
function updateBalance() {
    const now = new Date();
    const currentMonthYear = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;
    const monthlyTransactions = transactions.filter(t => t.date.startsWith(currentMonthYear));

    const totalIncome = transactions.filter(t => t.amount > 0).reduce((sum, transaction) => sum + transaction.amount, 0);
    const totalExpense = transactions.filter(t => t.amount < 0).reduce((sum, transaction) => sum + transaction.amount, 0); 
    const totalBalance = totalIncome + totalExpense;

    const chartIncome = monthlyTransactions.filter(t => t.amount > 0).reduce((sum, transaction) => sum + transaction.amount, 0);
    const chartExpense = monthlyTransactions.filter(t => t.amount < 0).reduce((sum, transaction) => sum + transaction.amount, 0);
    
    const balanceEl = document.getElementById('currentBalance');
    balanceEl.textContent = formatCurrency(totalBalance);
    
    if (totalBalance < 0) {
        balanceEl.classList.add('negative');
    } else {
        balanceEl.classList.remove('negative');
        balanceEl.style.color = '#2e7d32'; 
    }

    document.getElementById('incomeTotal').textContent = formatCurrency(totalIncome);
    document.getElementById('expenseTotal').textContent = formatCurrency(totalExpense);
    
    drawChart(chartIncome, chartExpense);
}

// Fungsi Update Daily Summary (tetap sama)
function updateDailySummary(listToRender) {
    const filterDate = document.getElementById('filterDateInput').value;
    const dailySummaryEl = document.getElementById('dailySummaryContainer');

    if (!filterDate) {
        dailySummaryEl.style.display = 'none';
        return;
    }
    dailySummaryEl.style.display = 'block';

    const dailyIncome = listToRender.filter(t => t.amount > 0).reduce((sum, transaction) => sum + transaction.amount, 0);
    const dailyExpense = listToRender.filter(t => t.amount < 0).reduce((sum, transaction) => sum + transaction.amount, 0);
    const dailyBalance = dailyIncome + dailyExpense;
    
    document.getElementById('dailyDate').textContent = `Ringkasan untuk Tanggal: ${filterDate}`;
    document.getElementById('dailyIncomeTotal').textContent = formatCurrency(dailyIncome);
    document.getElementById('dailyExpenseTotal').textContent = formatCurrency(dailyExpense);
    
    const dailyBalanceEl = document.getElementById('dailyBalanceTotal');
    dailyBalanceEl.textContent = formatCurrency(dailyBalance);
    dailyBalanceEl.style.color = dailyBalance >= 0 ? '#1e88e5' : '#d32f2f';
}

// Fungsi Filter & Pencarian (MODIFIKASI: Tambah Search)
function filterTransactions() {
    const filterDate = document.getElementById('filterDateInput').value;
    const filterType = document.getElementById('filterTypeInput').value; 
    const searchTerm = document.getElementById('searchInput').value.toLowerCase(); // BARU

    let filteredList = transactions;

    if (filterDate) {
        filteredList = filteredList.filter(t => t.date === filterDate);
    }
    
    if (filterType !== 'all') {
        filteredList = filteredList.filter(t => t.type === filterType);
    }
    
    // Logika Pencarian Cepat
    if (searchTerm) {
        filteredList = filteredList.filter(t => 
            (t.description && t.description.toLowerCase().includes(searchTerm)) || 
            (t.category && t.category.toLowerCase().includes(searchTerm))
        );
    }
    
    renderTransactions(filteredList);
    updateDailySummary(filteredList); 
}

// Fungsi Render Transaksi (tetap sama)
function renderTransactions(listToRender = transactions) { 
    const list = document.getElementById('transactionList');
    list.innerHTML = ''; 

    const sortedTransactions = [...listToRender].sort((a, b) => new Date(b.date) - new Date(a.date));

    if (sortedTransactions.length === 0) {
        list.innerHTML = `<li style="text-align: center; border: none; font-style: italic; color: #666;">
            Tidak ada transaksi yang cocok dengan filter.
        </li>`;
        return;
    }

    sortedTransactions.forEach(transaction => {
        const listItem = document.createElement('li');
        
        const sign = transaction.amount >= 0 ? '+' : '-';
        const typeClass = transaction.amount >= 0 ? 'income-item' : 'expense-item';
        const formattedAmount = Math.abs(transaction.amount).toLocaleString('id-ID');
        const category = transaction.category || 'N/A';
        
        listItem.classList.add(typeClass);
        listItem.innerHTML = `
            <div>
                <strong>${transaction.description || 'Detail Transaksi'}</strong> 
                <span class="category-tag">[${category}]</span><br>
                <small>${transaction.date}</small>
            </div>
            <div class="actions">
                <span>${sign} Rp ${formattedAmount}</span>
                <button onclick="editTransaction(${transaction.id})" class="edit-btn">✎</button>
                <button onclick="deleteTransaction(${transaction.id})">x</button>
            </div>
        `;
        
        list.appendChild(listItem);
    });
}

// Fungsi Laporan Kategori (MODIFIKASI: Tambah Budgeting)
function generateCategoryReport() {
    const now = new Date();
    const currentMonthYear = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;

    const monthlyExpenses = transactions.filter(t => 
        t.amount < 0 && t.date.startsWith(currentMonthYear)
    );

    const categoryTotals = monthlyExpenses.reduce((acc, t) => {
        const category = t.category || 'Tanpa Kategori';
        const amount = Math.abs(t.amount); 
        acc[category] = (acc[category] || 0) + amount;
        return acc;
    }, {});
    
    const list = document.getElementById('categoryReportList');
    list.innerHTML = '';
    
    const sortedCategories = Object.entries(categoryTotals).sort(([, a], [, b]) => b - a);
    const totalExpensesMonth = monthlyExpenses.reduce((sum, t) => sum + Math.abs(t.amount), 0);

    if (sortedCategories.length === 0) {
        list.innerHTML = `<li style="text-align: center; border: none; font-style: italic;">Belum ada pengeluaran bulan ini.</li>`;
        return;
    }

    sortedCategories.forEach(([category, total]) => {
        const percentageTotal = totalExpensesMonth > 0 ? ((total / totalExpensesMonth) * 100).toFixed(1) : 0;
        
        // Logika Budgeting
        const budgetAmount = budgets[category] || 0; // Ambil anggaran
        const isOverBudget = budgetAmount > 0 && total > budgetAmount;
        const progressValue = budgetAmount > 0 ? (total / budgetAmount) * 100 : 0;
        const progressWidth = Math.min(progressValue, 100); // Batasi width di 100% secara visual
        
        const listItem = document.createElement('li');
        listItem.innerHTML = `
            <span>${category}</span>
            <div class="report-bar-area">
                <small style="text-align: right; color: ${isOverBudget ? '#a52a2a' : '#555'};">
                    ${isOverBudget ? 'OVER BUDGET' : ''} | Anggaran: ${formatCurrency(budgetAmount, true)}
                </small>
                <div class="progress-bar-container">
                    <div class="progress-bar ${isOverBudget ? 'over-budget' : ''}" style="width: ${progressWidth}%;"></div>
                </div>
            </div>
            <span>Rp ${formatCurrency(total)}</span>
        `;
        list.appendChild(listItem);
    });
}


// Fungsi Ekspor CSV (MODIFIKASI: Tambah Kategori Budget)
function exportToCSV() {
    if (transactions.length === 0) {
        alert('Tidak ada data transaksi untuk diekspor.');
        return;
    }

    const headers = ["Tanggal", "Kategori", "Deskripsi", "Tipe", "Jumlah (IDR)"];
    
    const rows = transactions.map(t => {
        const amount = Math.abs(t.amount);
        const typeText = t.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
        const categorySafe = (t.category || 'Tanpa Kategori').replace(/"/g, '""'); 
        const descriptionSafe = (t.description || '').replace(/"/g, '""'); 
        
        return [
            `"${t.date}"`, 
            `"${categorySafe}"`, 
            `"${descriptionSafe}"`, 
            `"${typeText}"`, 
            amount
        ].join(",");
    });

    const csvContent = [
        headers.join(","),
        ...rows
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    
    const today = new Date().toISOString().slice(0, 10);
    link.setAttribute("download", `laporan_keuangan_${today}.csv`);
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    alert('Data berhasil diekspor ke CSV!');
}


// Inisialisasi tampilan saat aplikasi dimuat
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('dateInput').valueAsDate = new Date();
    
    document.getElementById('filterDateInput').addEventListener('change', filterTransactions);
    document.getElementById('filterTypeInput').addEventListener('change', filterTransactions);
    document.getElementById('searchInput').addEventListener('input', filterTransactions); // BARU: Event listener untuk Search

    document.getElementById('clearFilterButton').addEventListener('click', () => {
        document.getElementById('filterDateInput').value = ''; 
        document.getElementById('filterTypeInput').value = 'all';
        document.getElementById('searchInput').value = ''; // BARU: Reset Search
        filterTransactions(); 
    });

    filterTransactions(); 
    updateBalance(); 
    generateCategoryReport(); 
});