export class MenuView {
    constructor() {
        this.tableBody = document.getElementById('menu-table-body');
        this.addBtn = document.getElementById('btn-add-menu');
        this.modal = document.getElementById('menu-modal');
        this.form = document.getElementById('menu-form');
        this.closeBtn = document.getElementById('btn-close-menu-modal');
        this.cancelBtn = document.getElementById('btn-cancel-menu-modal');

        this.avgPriceEl = document.getElementById('menu-avg-price');
        this.avgHppEl = document.getElementById('menu-avg-hpp');
        this.avgMarginEl = document.getElementById('menu-avg-margin');
        this.menuCountEl = document.getElementById('menu-total-count');

        this.initEvents();
    }

    initEvents() {
        if (this.addBtn) {
            this.addBtn.addEventListener('click', () => this.openModal());
        }
        if (this.closeBtn) {
            this.closeBtn.addEventListener('click', () => this.closeModal());
        }
        if (this.cancelBtn) {
            this.cancelBtn.addEventListener('click', () => this.closeModal());
        }
        if (this.modal) {
            this.modal.addEventListener('click', (e) => {
                if (e.target === this.modal) this.closeModal();
            });
        }
    }

    bindSaveMenu(handler) {
        if (this.form) {
            this.form.addEventListener('submit', (e) => {
                e.preventDefault();
                const item = {
                    id: document.getElementById('menu-input-id').value || null,
                    name: document.getElementById('menu-input-name').value.trim(),
                    category: document.getElementById('menu-input-category').value,
                    price: parseInt(document.getElementById('menu-input-price').value, 10) || 0,
                    hpp: parseInt(document.getElementById('menu-input-hpp').value, 10) || 0,
                    description: document.getElementById('menu-input-desc').value.trim()
                };
                handler(item);
                this.closeModal();
            });
        }
    }

    bindTableActions(onEdit, onDelete) {
        if (this.tableBody) {
            this.tableBody.addEventListener('click', (e) => {
                const target = e.target.closest('button');
                if (!target) return;
                const action = target.dataset.action;
                const id = target.dataset.id;
                if (action === 'edit') onEdit(id);
                if (action === 'delete') onDelete(id);
            });
        }
    }

    openModal(item = null) {
        document.getElementById('menu-modal-title').textContent = item ? 'Edit Menu Pancong' : 'Tambah Menu Baru';
        document.getElementById('menu-input-id').value = item ? item.id : '';
        document.getElementById('menu-input-name').value = item ? item.name : '';
        document.getElementById('menu-input-category').value = item ? item.category : 'Hero Modern';
        document.getElementById('menu-input-price').value = item ? item.price : 14000;
        document.getElementById('menu-input-hpp').value = item ? item.hpp : 6500;
        document.getElementById('menu-input-desc').value = item ? (item.description || '') : '';
        this.modal.classList.add('active');
    }

    closeModal() {
        this.modal.classList.remove('active');
        this.form.reset();
    }

    render(menuList, avgPrice, avgHpp) {
        if (this.menuCountEl) this.menuCountEl.textContent = `${menuList.length} Menu`;
        if (this.avgPriceEl) this.avgPriceEl.textContent = `Rp ${avgPrice.toLocaleString('id-ID')}`;
        if (this.avgHppEl) this.avgHppEl.textContent = `Rp ${avgHpp.toLocaleString('id-ID')}`;
        
        const avgMargin = avgPrice > 0 ? (((avgPrice - avgHpp) / avgPrice) * 100).toFixed(1) : 0;
        if (this.avgMarginEl) this.avgMarginEl.textContent = `${avgMargin}%`;

        this.tableBody.innerHTML = '';
        if (menuList.length === 0) {
            this.tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:2rem; color:var(--text-muted);">Belum ada daftar menu.</td></tr>`;
            return;
        }

        menuList.forEach(item => {
            const profit = (item.price || 0) - (item.hpp || 0);
            const marginPct = item.price > 0 ? Math.round((profit / item.price) * 100) : 0;

            let badgeClass = 'badge-hero';
            if (item.category.includes('Classic') || item.category.includes('Tradisional')) badgeClass = 'badge-classic';
            if (item.category.includes('Signature')) badgeClass = 'badge-signature';
            if (item.category.includes('Beverage') || item.category.includes('Minuman')) badgeClass = 'badge-drink';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>
                    <strong>${item.name}</strong>
                    ${item.description ? `<br><small style="color:var(--text-muted)">${item.description}</small>` : ''}
                </td>
                <td><span class="badge ${badgeClass}">${item.category}</span></td>
                <td><span class="currency">Rp ${(item.price || 0).toLocaleString('id-ID')}</span></td>
                <td><span class="currency" style="color:var(--text-secondary)">Rp ${(item.hpp || 0).toLocaleString('id-ID')}</span></td>
                <td><span class="currency" style="color:var(--success)">+Rp ${profit.toLocaleString('id-ID')}</span></td>
                <td><span class="badge badge-margin">${marginPct}%</span></td>
                <td>
                    <button class="btn btn-secondary btn-sm" data-action="edit" data-id="${item.id}">✏️ Edit</button>
                    <button class="btn btn-secondary btn-sm" data-action="delete" data-id="${item.id}" style="color:var(--danger)">🗑️</button>
                </td>
            `;
            this.tableBody.appendChild(tr);
        });
    }
}

