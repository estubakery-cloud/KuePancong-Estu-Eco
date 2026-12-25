import { apiClient } from '../../lib/api-client.js';

const rupiah = (num) => `Rp ${(Number(num) || 0).toLocaleString('id-ID')}`;

function getTodayStr() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

class BoothPOS {
    constructor() {
        this.menu = [];
        this.cart = {}; // { [menuId]: { menuId, name, price, qty } }
        this.activeCategory = 'Semua';
        this.paymentMethod = 'Tunai';
        this.todayOrders = [];

        this.cashierInput = document.getElementById('cashier-name-input');
        this.catPillsEl = document.getElementById('booth-category-pills');
        this.menuGridEl = document.getElementById('booth-menu-grid');
        this.cartListEl = document.getElementById('cart-items-list');
        this.cartCountEl = document.getElementById('cart-item-count');
        this.cartTotalEl = document.getElementById('cart-total-amount');
        this.customerInput = document.getElementById('order-customer-name');
        this.notesInput = document.getElementById('order-notes');
        this.cashBox = document.getElementById('cash-payment-box');
        this.cashPaidInput = document.getElementById('order-cash-paid');
        this.changeDisplay = document.getElementById('order-change-display');
        this.submitBtn = document.getElementById('btn-submit-order');
        this.clearBtn = document.getElementById('btn-clear-cart');
        this.orderBadgeEl = document.getElementById('today-order-badge');
        this.ordersTbody = document.getElementById('booth-orders-tbody');

        this.init();
    }

    async init() {
        this.cashierInput.value = localStorage.getItem('kp_cashier_name') || 'Adik (Booth)';
        this.cashierInput.addEventListener('input', () => {
            localStorage.setItem('kp_cashier_name', this.cashierInput.value);
        });

        this.initTabs();
        this.initPaymentControls();
        this.initHeartbeat();

        await this.loadMenu();
        await this.loadTodayOrders();
    }

    initTabs() {
        const btns = document.querySelectorAll('[data-booth-tab]');
        const panels = document.querySelectorAll('.booth-tab-panel');
        btns.forEach(btn => {
            btn.addEventListener('click', () => {
                btns.forEach(b => b.classList.remove('active'));
                panels.forEach(p => p.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById(btn.dataset.boothTab)?.classList.add('active');
                if (btn.dataset.boothTab === 'panel-riwayat') {
                    this.loadTodayOrders();
                }
            });
        });

        document.getElementById('btn-refresh-booth-orders')?.addEventListener('click', () => this.loadTodayOrders());
    }

    initPaymentControls() {
        document.querySelectorAll('.pay-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.pay-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.paymentMethod = btn.dataset.pay;
                this.cashBox.style.display = this.paymentMethod === 'Tunai' ? 'block' : 'none';
            });
        });

        document.querySelectorAll('[data-quick-cash]').forEach(btn => {
            btn.addEventListener('click', () => {
                const total = this.getCartTotal();
                const val = btn.dataset.quickCash === 'exact' ? total : parseInt(btn.dataset.quickCash, 10);
                this.cashPaidInput.value = val;
                this.updateChangeDisplay();
            });
        });

        this.cashPaidInput.addEventListener('input', () => this.updateChangeDisplay());
        this.clearBtn.addEventListener('click', () => this.clearCart());
        this.submitBtn.addEventListener('click', () => this.submitOrder());
    }

    async loadMenu() {
        try {
            const config = await apiClient.getConfig();
            if (config.brandName) {
                document.getElementById('booth-brand-name').textContent = `Kasir Booth — ${config.brandName}`;
            }
            this.menu = Array.isArray(config.menu) ? config.menu : [];
            this.renderCategories();
            this.renderMenu();
        } catch (e) {
            this.showToast('Gagal memuat daftar menu', 'danger');
        }
    }

    async loadTodayOrders() {
        const today = getTodayStr();
        const dateLabel = document.getElementById('booth-today-date-label');
        if (dateLabel) dateLabel.textContent = `Tanggal: ${today}`;

        try {
            const data = await apiClient.getOrders(today);
            this.todayOrders = data.orders || [];
            this.renderTodayOrders();
        } catch (e) {
            this.showToast('Gagal memuat riwayat orderan', 'danger');
        }
    }

    renderCategories() {
        const cats = ['Semua', ...new Set(this.menu.map(m => m.category).filter(Boolean))];
        this.catPillsEl.innerHTML = cats.map(c => `
            <button type="button" class="cat-pill ${c === this.activeCategory ? 'active' : ''}" data-cat="${c}">${c}</button>
        `).join('');

        this.catPillsEl.querySelectorAll('.cat-pill').forEach(pill => {
            pill.addEventListener('click', () => {
                this.activeCategory = pill.dataset.cat;
                this.renderCategories();
                this.renderMenu();
            });
        });
    }

    renderMenu() {
        const filtered = this.activeCategory === 'Semua'
            ? this.menu
            : this.menu.filter(m => m.category === this.activeCategory);

        this.menuGridEl.innerHTML = filtered.map(item => {
            const qty = this.cart[item.id]?.qty || 0;
            return `
                <div class="menu-pos-card ${qty > 0 ? 'has-qty' : ''}" data-menu-id="${item.id}">
                    <div>
                        <div class="menu-pos-name">${item.name}</div>
                        <div class="menu-pos-cat">${item.category || ''}</div>
                    </div>
                    <div class="menu-pos-footer">
                        <span class="menu-pos-price">${rupiah(item.price)}</span>
                        <div class="qty-control">
                            <button type="button" class="qty-btn" data-action="dec" data-id="${item.id}">-</button>
                            <span class="qty-val">${qty}</span>
                            <button type="button" class="qty-btn" data-action="inc" data-id="${item.id}">+</button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        this.menuGridEl.querySelectorAll('.menu-pos-card').forEach(card => {
            card.addEventListener('click', (e) => {
                const btn = e.target.closest('.qty-btn');
                const id = btn ? btn.dataset.id : card.dataset.menuId;
                const action = btn ? btn.dataset.action : 'inc';
                this.updateCartQty(id, action === 'dec' ? -1 : 1);
            });
        });
    }

    updateCartQty(menuId, delta) {
        const item = this.menu.find(m => m.id === menuId);
        if (!item) return;

        const current = this.cart[menuId]?.qty || 0;
        const next = Math.max(0, current + delta);
        if (next === 0) {
            delete this.cart[menuId];
        } else {
            this.cart[menuId] = { menuId: item.id, name: item.name, price: item.price, qty: next };
        }
        this.renderMenu();
        this.renderCart();
    }

    getCartTotal() {
        return Object.values(this.cart).reduce((sum, item) => sum + item.price * item.qty, 0);
    }

    renderCart() {
        const items = Object.values(this.cart);
        const totalQty = items.reduce((s, i) => s + i.qty, 0);
        const totalAmt = this.getCartTotal();

        this.cartCountEl.textContent = totalQty > 0 ? `${totalQty} item dipilih` : 'Belum ada menu dipilih';
        this.cartTotalEl.textContent = rupiah(totalAmt);

        if (items.length === 0) {
            this.cartListEl.innerHTML = `
                <div style="color:var(--text-muted); font-size:0.85rem; text-align:center; padding:1.5rem 0;">
                    Tap menu di sebelah kiri untuk menambahkan pesanan.
                </div>
            `;
        } else {
            this.cartListEl.innerHTML = items.map(i => `
                <div class="cart-item-row">
                    <div>
                        <div style="font-weight:600;">${i.name}</div>
                        <div style="font-size:0.76rem; color:var(--text-secondary);">${i.qty} x ${rupiah(i.price)}</div>
                    </div>
                    <div style="font-family:var(--font-mono); font-weight:700;">${rupiah(i.price * i.qty)}</div>
                </div>
            `).join('');
        }

        this.updateChangeDisplay();
    }

    updateChangeDisplay() {
        const total = this.getCartTotal();
        const paid = parseInt(this.cashPaidInput.value, 10) || 0;
        if (paid === 0) {
            this.changeDisplay.textContent = 'Kembalian: Rp 0';
            this.changeDisplay.style.color = 'var(--text-secondary)';
        } else if (paid < total) {
            this.changeDisplay.textContent = `Kurang: ${rupiah(total - paid)}`;
            this.changeDisplay.style.color = 'var(--danger)';
        } else {
            this.changeDisplay.textContent = `Kembalian: ${rupiah(paid - total)}`;
            this.changeDisplay.style.color = 'var(--success)';
        }
    }

    clearCart() {
        this.cart = {};
        this.customerInput.value = '';
        this.notesInput.value = '';
        this.cashPaidInput.value = '';
        this.renderMenu();
        this.renderCart();
    }

    async submitOrder() {
        const items = Object.values(this.cart);
        if (items.length === 0) {
            this.showToast('Pilih minimal 1 menu dulu ya!', 'warning');
            return;
        }

        const total = this.getCartTotal();
        const cashPaid = this.paymentMethod === 'Tunai'
            ? (parseInt(this.cashPaidInput.value, 10) || total)
            : total;

        if (this.paymentMethod === 'Tunai' && this.cashPaidInput.value && cashPaid < total) {
            this.showToast('Uang tunai yang diterima kurang dari total tagihan.', 'danger');
            return;
        }

        this.submitBtn.disabled = true;
        try {
            const data = await apiClient.createOrder({
                date: getTodayStr(),
                cashierName: this.cashierInput.value.trim() || 'Penjaga Booth',
                customerName: this.customerInput.value.trim(),
                notes: this.notesInput.value.trim(),
                paymentMethod: this.paymentMethod,
                cashPaid,
                items
            });
            if (data.success) {
                this.showToast(`Orderan ${data.order.orderNumber} (${rupiah(data.order.totalAmount)}) tersimpan!`, 'success');
                this.clearCart();
                await this.loadTodayOrders();
            } else {
                this.showToast(data.message || 'Gagal menyimpan orderan', 'danger');
            }
        } catch (e) {
            this.showToast('Gagal terhubung ke server', 'danger');
        } finally {
            this.submitBtn.disabled = false;
        }
    }

    renderTodayOrders() {
        const count = this.todayOrders.length;
        const totalQty = this.todayOrders.reduce((s, o) => s + (o.totalQty || 0), 0);
        const cash = this.todayOrders.filter(o => o.paymentMethod !== 'QRIS').reduce((s, o) => s + (o.totalAmount || 0), 0);
        const qris = this.todayOrders.filter(o => o.paymentMethod === 'QRIS').reduce((s, o) => s + (o.totalAmount || 0), 0);

        this.orderBadgeEl.textContent = count;
        document.getElementById('booth-sum-count').textContent = count;
        document.getElementById('booth-sum-qty').textContent = `${totalQty} porsi`;
        document.getElementById('booth-sum-split').textContent = `${rupiah(cash)} / ${rupiah(qris)}`;
        document.getElementById('booth-sum-total').textContent = rupiah(cash + qris);

        if (count === 0) {
            this.ordersTbody.innerHTML = `
                <tr><td colspan="6" style="text-align:center; color:var(--text-muted); padding:2rem;">Belum ada orderan masuk hari ini.</td></tr>
            `;
            return;
        }

        this.ordersTbody.innerHTML = this.todayOrders.map(ord => {
            const timeStr = new Date(ord.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
            const itemsText = (ord.items || []).map(i => `${i.qty}x ${i.name}`).join(', ');
            const buyerNote = [ord.customerName, ord.notes].filter(Boolean).join(' • ') || '-';
            return `
                <tr>
                    <td><strong>${ord.orderNumber}</strong><br><span style="font-size:0.76rem; color:var(--text-muted);">${timeStr}</span></td>
                    <td>${buyerNote}</td>
                    <td style="font-size:0.84rem;">${itemsText}</td>
                    <td><span class="badge ${ord.paymentMethod === 'QRIS' ? 'badge-classic' : 'badge-margin'}">${ord.paymentMethod}</span></td>
                    <td class="currency" style="font-weight:700;">${rupiah(ord.totalAmount)}</td>
                    <td><button class="btn" data-del-order="${ord.id}" style="padding:4px 8px; font-size:0.78rem; color:var(--danger); border:1px solid var(--danger);">Hapus</button></td>
                </tr>
            `;
        }).join('');

        this.ordersTbody.querySelectorAll('[data-del-order]').forEach(btn => {
            btn.addEventListener('click', async () => {
                if (!confirm('Hapus orderan ini?')) return;
                const data = await apiClient.deleteOrder(btn.dataset.delOrder);
                if (data.success) {
                    this.showToast('Orderan dihapus', 'warning');
                    this.loadTodayOrders();
                }
            });
        });
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = 'toast';
        if (type === 'success') toast.style.borderColor = 'var(--success)';
        if (type === 'warning') toast.style.borderColor = 'var(--warning)';
        if (type === 'danger') toast.style.borderColor = 'var(--danger)';
        toast.textContent = message;
        container.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 2800);
    }

    initHeartbeat() {
        setInterval(() => apiClient.sendHeartbeat(), 1500);
    }
}

new BoothPOS();

