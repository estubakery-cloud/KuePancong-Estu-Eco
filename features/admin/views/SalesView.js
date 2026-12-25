export class SalesView {
    constructor() {
        this.form = document.getElementById('daily-sales-form');
        this.tableBody = document.getElementById('sales-history-tbody');
        this.dateInput = document.getElementById('sale-input-date');
        this.daySelect = document.getElementById('sale-input-day');
        this.cashInput = document.getElementById('sale-input-cash');
        this.qrisInput = document.getElementById('sale-input-qris');
        this.portionsInput = document.getElementById('sale-input-portions');
        this.expenseInput = document.getElementById('sale-input-expense');
        this.notesInput = document.getElementById('sale-input-notes');
        this.totalCalcEl = document.getElementById('sale-calc-total');

        this.initAutoCalculations();
    }

    initAutoCalculations() {
        const updateCalc = () => {
            const cash = parseInt(this.cashInput.value, 10) || 0;
            const qris = parseInt(this.qrisInput.value, 10) || 0;
            const exp = parseInt(this.expenseInput.value, 10) || 0;
            const total = cash + qris;
            const net = total - exp;
            if (this.totalCalcEl) {
                this.totalCalcEl.textContent = `Total Omset: Rp ${total.toLocaleString('id-ID')} | Kas Bersih: Rp ${net.toLocaleString('id-ID')}`;
            }
        };

        if (this.cashInput) this.cashInput.addEventListener('input', updateCalc);
        if (this.qrisInput) this.qrisInput.addEventListener('input', updateCalc);
        if (this.expenseInput) this.expenseInput.addEventListener('input', updateCalc);

        // Pre-fill today's date
        if (this.dateInput && !this.dateInput.value) {
            const today = new Date().toISOString().split('T')[0];
            this.dateInput.value = today;
            const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
            const dayName = days[new Date().getDay()];
            if (this.daySelect) this.daySelect.value = dayName;
        }

        if (this.dateInput) {
            this.dateInput.addEventListener('change', () => {
                if (this.dateInput.value) {
                    const d = new Date(this.dateInput.value);
                    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
                    if (this.daySelect) this.daySelect.value = days[d.getDay()];
                }
            });
        }
    }

    bindSubmitLog(handler) {
        if (this.form) {
            this.form.addEventListener('submit', (e) => {
                e.preventDefault();
                const cash = parseInt(this.cashInput.value, 10) || 0;
                const qris = parseInt(this.qrisInput.value, 10) || 0;
                const log = {
                    date: this.dateInput.value,
                    dayName: this.daySelect.value,
                    totalPortions: parseInt(this.portionsInput.value, 10) || 0,
                    cashRevenue: cash,
                    qrisRevenue: qris,
                    totalRevenue: cash + qris,
                    dailyExpense: parseInt(this.expenseInput.value, 10) || 0,
                    notes: this.notesInput.value.trim()
                };
                handler(log);
                this.resetForm();
            });
        }
    }

    bindDeleteLog(handler) {
        if (this.tableBody) {
            this.tableBody.addEventListener('click', (e) => {
                const btn = e.target.closest('button[data-delete-id]');
                if (btn) {
                    const id = btn.dataset.deleteId;
                    if (confirm('Hapus log penjualan harian ini?')) {
                        handler(id);
                    }
                }
            });
        }
    }

    resetForm() {
        this.portionsInput.value = '';
        this.cashInput.value = '';
        this.qrisInput.value = '';
        this.expenseInput.value = '';
        this.notesInput.value = '';
        if (this.totalCalcEl) this.totalCalcEl.textContent = 'Total Omset: Rp 0 | Kas Bersih: Rp 0';
    }

    render(logs) {
        if (!this.tableBody) return;
        this.tableBody.innerHTML = '';
        if (!logs || logs.length === 0) {
            this.tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:2rem; color:var(--text-muted)">Belum ada log penjualan harian.</td></tr>`;
            return;
        }

        logs.slice().reverse().forEach(log => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${log.date}</strong><br><small style="color:var(--text-muted)">${log.dayName}</small></td>
                <td><span class="currency">${log.totalPortions}</span></td>
                <td><span class="currency">Rp ${(log.cashRevenue || 0).toLocaleString('id-ID')}</span></td>
                <td><span class="currency">Rp ${(log.qrisRevenue || 0).toLocaleString('id-ID')}</span></td>
                <td><strong class="currency" style="color:var(--brand-primary)">Rp ${(log.totalRevenue || 0).toLocaleString('id-ID')}</strong></td>
                <td><span class="currency" style="color:var(--danger)">Rp ${(log.dailyExpense || 0).toLocaleString('id-ID')}</span></td>
                <td>
                    <button class="btn btn-secondary btn-sm" data-delete-id="${log.id}" style="color:var(--danger)">🗑️ Hapus</button>
                </td>
            `;
            this.tableBody.appendChild(tr);
        });
    }
}

