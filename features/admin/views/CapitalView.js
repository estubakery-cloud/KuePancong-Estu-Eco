export class CapitalView {
    constructor() {
        this.capexTableBody = document.getElementById('capex-table-body');
        this.fixedTableBody = document.getElementById('fixed-table-body');
        this.ingTableBody = document.getElementById('ing-table-body');

        this.totalCapexEl = document.getElementById('cap-total-capex');
        this.totalFixedMonthlyEl = document.getElementById('cap-total-fixed-monthly');
        this.totalFixedWeeklyEl = document.getElementById('cap-total-fixed-weekly');

        this.addCapexBtn = document.getElementById('btn-add-capex');
        this.addFixedBtn = document.getElementById('btn-add-fixed');
        this.addIngBtn = document.getElementById('btn-add-ing');

        // Modals
        this.capexModal = document.getElementById('capex-modal');
        this.capexForm = document.getElementById('capex-form');
        this.capexClose = document.getElementById('btn-close-capex-modal');
        this.capexCancel = document.getElementById('btn-cancel-capex-modal');

        this.fixedModal = document.getElementById('fixed-modal');
        this.fixedForm = document.getElementById('fixed-form');
        this.fixedClose = document.getElementById('btn-close-fixed-modal');
        this.fixedCancel = document.getElementById('btn-cancel-fixed-modal');

        this.ingModal = document.getElementById('ing-modal');
        this.ingForm = document.getElementById('ing-form');
        this.ingClose = document.getElementById('btn-close-ing-modal');
        this.ingCancel = document.getElementById('btn-cancel-ing-modal');

        this.initModalControls();
    }

    initModalControls() {
        // Capex Modal
        if (this.addCapexBtn) {
            this.addCapexBtn.addEventListener('click', () => this.openCapexModal());
        }
        if (this.capexClose) {
            this.capexClose.addEventListener('click', () => this.closeCapexModal());
        }
        if (this.capexCancel) {
            this.capexCancel.addEventListener('click', () => this.closeCapexModal());
        }
        if (this.capexModal) {
            this.capexModal.addEventListener('click', (e) => {
                if (e.target === this.capexModal) this.closeCapexModal();
            });
        }

        // Fixed Modal
        if (this.addFixedBtn) {
            this.addFixedBtn.addEventListener('click', () => this.openFixedModal());
        }
        if (this.fixedClose) {
            this.fixedClose.addEventListener('click', () => this.closeFixedModal());
        }
        if (this.fixedCancel) {
            this.fixedCancel.addEventListener('click', () => this.closeFixedModal());
        }
        if (this.fixedModal) {
            this.fixedModal.addEventListener('click', (e) => {
                if (e.target === this.fixedModal) this.closeFixedModal();
            });
        }

        // Ingredient Modal
        if (this.addIngBtn) {
            this.addIngBtn.addEventListener('click', () => this.openIngModal());
        }
        if (this.ingClose) {
            this.ingClose.addEventListener('click', () => this.closeIngModal());
        }
        if (this.ingCancel) {
            this.ingCancel.addEventListener('click', () => this.closeIngModal());
        }
        if (this.ingModal) {
            this.ingModal.addEventListener('click', (e) => {
                if (e.target === this.ingModal) this.closeIngModal();
            });
        }
    }

    openCapexModal(item = null) {
        document.getElementById('capex-modal-title').textContent = item ? 'Edit Item Modal Peralatan' : 'Tambah Modal Peralatan';
        document.getElementById('capex-input-id').value = item ? item.id : '';
        document.getElementById('capex-input-name').value = item ? item.name : '';
        document.getElementById('capex-input-category').value = item ? (item.category || 'Peralatan Masak') : 'Peralatan Masak';
        document.getElementById('capex-input-qty').value = item ? (item.qty || 1) : 1;
        document.getElementById('capex-input-cost').value = item ? item.cost : '';
        this.capexModal.classList.add('active');
    }

    closeCapexModal() {
        this.capexModal.classList.remove('active');
        this.capexForm.reset();
    }

    openFixedModal(item = null) {
        document.getElementById('fixed-modal-title').textContent = item ? 'Edit Biaya Tetap' : 'Tambah Biaya Tetap';
        document.getElementById('fixed-input-id').value = item ? item.id : '';
        document.getElementById('fixed-input-name').value = item ? item.name : '';
        document.getElementById('fixed-input-monthly').value = item ? item.monthlyCost : '';
        document.getElementById('fixed-input-notes').value = item ? (item.notes || '') : '';
        this.fixedModal.classList.add('active');
    }

    closeFixedModal() {
        this.fixedModal.classList.remove('active');
        this.fixedForm.reset();
    }

    openIngModal(item = null) {
        document.getElementById('ing-modal-title').textContent = item ? 'Edit Acuan Bahan Baku' : 'Tambah Acuan Bahan Baku';
        document.getElementById('ing-input-id').value = item ? item.id : '';
        document.getElementById('ing-input-name').value = item ? item.name : '';
        document.getElementById('ing-input-packsize').value = item ? item.packSize : '1 kg';
        document.getElementById('ing-input-cost').value = item ? item.cost : '';
        document.getElementById('ing-input-yield').value = item ? item.portionsYield : 10;
        this.ingModal.classList.add('active');
    }

    closeIngModal() {
        this.ingModal.classList.remove('active');
        this.ingForm.reset();
    }

    bindCapexActions(onSave, onEdit, onDelete) {
        if (this.capexForm) {
            this.capexForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const item = {
                    id: document.getElementById('capex-input-id').value || null,
                    name: document.getElementById('capex-input-name').value.trim(),
                    category: document.getElementById('capex-input-category').value.trim(),
                    qty: parseInt(document.getElementById('capex-input-qty').value, 10) || 1,
                    cost: parseInt(document.getElementById('capex-input-cost').value, 10) || 0
                };
                onSave(item);
                this.closeCapexModal();
            });
        }

        if (this.capexTableBody) {
            this.capexTableBody.addEventListener('click', (e) => {
                const btn = e.target.closest('button');
                if (!btn) return;
                const action = btn.dataset.action;
                const id = btn.dataset.id;
                if (action === 'edit-capex') onEdit(id);
                if (action === 'delete-capex') onDelete(id);
            });
        }
    }

    bindFixedActions(onSave, onEdit, onDelete) {
        if (this.fixedForm) {
            this.fixedForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const item = {
                    id: document.getElementById('fixed-input-id').value || null,
                    name: document.getElementById('fixed-input-name').value.trim(),
                    monthlyCost: parseInt(document.getElementById('fixed-input-monthly').value, 10) || 0,
                    notes: document.getElementById('fixed-input-notes').value.trim()
                };
                onSave(item);
                this.closeFixedModal();
            });
        }

        if (this.fixedTableBody) {
            this.fixedTableBody.addEventListener('click', (e) => {
                const btn = e.target.closest('button');
                if (!btn) return;
                const action = btn.dataset.action;
                const id = btn.dataset.id;
                if (action === 'edit-fixed') onEdit(id);
                if (action === 'delete-fixed') onDelete(id);
            });
        }
    }

    bindIngActions(onSave, onEdit, onDelete) {
        if (this.ingForm) {
            this.ingForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const item = {
                    id: document.getElementById('ing-input-id').value || null,
                    name: document.getElementById('ing-input-name').value.trim(),
                    packSize: document.getElementById('ing-input-packsize').value.trim(),
                    cost: parseInt(document.getElementById('ing-input-cost').value, 10) || 0,
                    portionsYield: parseInt(document.getElementById('ing-input-yield').value, 10) || 1
                };
                onSave(item);
                this.closeIngModal();
            });
        }

        if (this.ingTableBody) {
            this.ingTableBody.addEventListener('click', (e) => {
                const btn = e.target.closest('button');
                if (!btn) return;
                const action = btn.dataset.action;
                const id = btn.dataset.id;
                if (action === 'edit-ing') onEdit(id);
                if (action === 'delete-ing') onDelete(id);
            });
        }
    }

    render(capexList, fixedCostsList, ingredientsList) {
        // Capex
        const totalCapex = capexList.reduce((sum, item) => sum + (item.cost * (item.qty || 1)), 0);
        if (this.totalCapexEl) this.totalCapexEl.textContent = `Rp ${totalCapex.toLocaleString('id-ID')}`;

        if (this.capexTableBody) {
            this.capexTableBody.innerHTML = '';
            capexList.forEach(item => {
                const subtotal = item.cost * (item.qty || 1);
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>${item.name}</strong></td>
                    <td><span class="badge badge-classic">${item.category || 'Umum'}</span></td>
                    <td>${item.qty || 1}</td>
                    <td><span class="currency">Rp ${(item.cost || 0).toLocaleString('id-ID')}</span></td>
                    <td><strong class="currency">Rp ${subtotal.toLocaleString('id-ID')}</strong></td>
                    <td>
                        <button class="btn btn-secondary btn-sm" data-action="edit-capex" data-id="${item.id}">✏️ Edit</button>
                        <button class="btn btn-secondary btn-sm" data-action="delete-capex" data-id="${item.id}" style="color:var(--danger)">🗑️</button>
                    </td>
                `;
                this.capexTableBody.appendChild(tr);
            });
        }

        // Fixed Costs
        const totalFixedMonthly = fixedCostsList.reduce((sum, item) => sum + (item.monthlyCost || 0), 0);
        const totalFixedWeekly = Math.round(totalFixedMonthly / 4);

        if (this.totalFixedMonthlyEl) this.totalFixedMonthlyEl.textContent = `Rp ${totalFixedMonthly.toLocaleString('id-ID')}`;
        if (this.totalFixedWeeklyEl) this.totalFixedWeeklyEl.textContent = `Rp ${totalFixedWeekly.toLocaleString('id-ID')} / mg`;

        if (this.fixedTableBody) {
            this.fixedTableBody.innerHTML = '';
            fixedCostsList.forEach(item => {
                const weekly = Math.round((item.monthlyCost || 0) / 4);
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>${item.name}</strong></td>
                    <td><strong class="currency">Rp ${(item.monthlyCost || 0).toLocaleString('id-ID')}</strong></td>
                    <td><span class="currency" style="color:var(--text-secondary)">Rp ${weekly.toLocaleString('id-ID')}</span></td>
                    <td><small style="color:var(--text-muted)">${item.notes || '-'}</small></td>
                    <td>
                        <button class="btn btn-secondary btn-sm" data-action="edit-fixed" data-id="${item.id}">✏️ Edit</button>
                        <button class="btn btn-secondary btn-sm" data-action="delete-fixed" data-id="${item.id}" style="color:var(--danger)">🗑️</button>
                    </td>
                `;
                this.fixedTableBody.appendChild(tr);
            });
        }

        // Raw Ingredients List
        if (this.ingTableBody) {
            this.ingTableBody.innerHTML = '';
            (ingredientsList || []).forEach(item => {
                const costPerPortion = Math.round((item.cost || 0) / (item.portionsYield || 1));
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>${item.name}</strong></td>
                    <td>${item.packSize}</td>
                    <td><span class="currency">Rp ${(item.cost || 0).toLocaleString('id-ID')}</span></td>
                    <td>${item.portionsYield} porsi</td>
                    <td><strong class="currency" style="color:var(--brand-primary)">± Rp ${costPerPortion.toLocaleString('id-ID')} / porsi</strong></td>
                    <td>
                        <button class="btn btn-secondary btn-sm" data-action="edit-ing" data-id="${item.id}">✏️ Edit</button>
                        <button class="btn btn-secondary btn-sm" data-action="delete-ing" data-id="${item.id}" style="color:var(--danger)">🗑️</button>
                    </td>
                `;
                this.ingTableBody.appendChild(tr);
            });
        }
    }
}
