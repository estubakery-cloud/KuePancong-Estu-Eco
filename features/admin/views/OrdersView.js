const rupiah = (num) => `Rp ${(Number(num) || 0).toLocaleString('id-ID')}`;

export class OrdersView {
    constructor() {
        this.dateInput = document.getElementById('orders-filter-date');
        this.refreshBtn = document.getElementById('btn-refresh-orders');
        this.syncBtn = document.getElementById('btn-sync-orders-daily');
        this.tbody = document.getElementById('admin-orders-tbody');

        this.countEl = document.getElementById('orders-sum-count');
        this.portionsEl = document.getElementById('orders-sum-portions');
        this.splitEl = document.getElementById('orders-sum-split');
        this.totalEl = document.getElementById('orders-sum-total');

        if (this.dateInput && !this.dateInput.value) {
            const now = new Date();
            const y = now.getFullYear();
            const m = String(now.getMonth() + 1).padStart(2, '0');
            const d = String(now.getDate()).padStart(2, '0');
            this.dateInput.value = `${y}-${m}-${d}`;
        }
    }

    getSelectedDate() {
        return this.dateInput ? this.dateInput.value : '';
    }

    bindDateChange(handler) {
        if (this.dateInput) this.dateInput.addEventListener('change', () => handler(this.getSelectedDate()));
        if (this.refreshBtn) this.refreshBtn.addEventListener('click', () => handler(this.getSelectedDate()));
    }

    bindSyncDaily(handler) {
        if (this.syncBtn) {
            this.syncBtn.addEventListener('click', () => handler(this.getSelectedDate()));
        }
    }

    bindDeleteOrder(handler) {
        if (this.tbody) {
            this.tbody.addEventListener('click', (e) => {
                const btn = e.target.closest('button[data-delete-order]');
                if (btn && confirm('Hapus orderan booth ini?')) {
                    handler(btn.dataset.deleteOrder);
                }
            });
        }
    }

    render(orders = []) {
        const count = orders.length;
        const portions = orders.reduce((s, o) => s + (o.totalQty || 0), 0);
        const cash = orders.filter(o => o.paymentMethod !== 'QRIS').reduce((s, o) => s + (o.totalAmount || 0), 0);
        const qris = orders.filter(o => o.paymentMethod === 'QRIS').reduce((s, o) => s + (o.totalAmount || 0), 0);

        if (this.countEl) this.countEl.textContent = `${count} transaksi`;
        if (this.portionsEl) this.portionsEl.textContent = `${portions} porsi`;
        if (this.splitEl) this.splitEl.textContent = `${rupiah(cash)} / ${rupiah(qris)}`;
        if (this.totalEl) this.totalEl.textContent = rupiah(cash + qris);

        if (!this.tbody) return;
        if (count === 0) {
            this.tbody.innerHTML = `
                <tr><td colspan="7" style="text-align:center; color:var(--text-muted); padding:2rem;">
                    Belum ada orderan booth pada tanggal ini.
                </td></tr>
            `;
            return;
        }

        this.tbody.innerHTML = orders.map(ord => {
            const timeStr = new Date(ord.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
            const itemsHtml = (ord.items || []).map(i => `${i.qty}x ${i.name}`).join('<br>');
            const infoText = [ord.customerName, ord.notes].filter(Boolean).join(' — ') || '-';
            return `
                <tr>
                    <td><strong>${ord.orderNumber}</strong><br><span style="font-size:0.76rem; color:var(--text-muted);">${timeStr}</span></td>
                    <td>${ord.cashierName || 'Penjaga Booth'}</td>
                    <td style="font-size:0.84rem;">${itemsHtml}</td>
                    <td style="font-size:0.82rem; color:var(--text-secondary);">${infoText}</td>
                    <td><span class="badge ${ord.paymentMethod === 'QRIS' ? 'badge-classic' : 'badge-margin'}">${ord.paymentMethod}</span></td>
                    <td class="currency" style="font-weight:700;">${rupiah(ord.totalAmount)}</td>
                    <td>
                        <button class="btn" data-delete-order="${ord.id}" style="padding:4px 8px; font-size:0.78rem; color:var(--danger); border:1px solid var(--danger);">Hapus</button>
                    </td>
                </tr>
            `;
        }).join('');
    }
}

