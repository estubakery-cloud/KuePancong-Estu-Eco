export class DashboardView {
    constructor() {
        this.container = document.getElementById('view-dashboard');
        this.closeWeekBtn = document.getElementById('btn-close-week');
    }

    bindCloseWeek(handler) {
        if (this.closeWeekBtn) {
            this.closeWeekBtn.addEventListener('click', () => {
                if (confirm('Apakah Anda yakin ingin menutup buku mingguan ini dan memutar alokasi modal ke minggu baru?')) {
                    handler();
                }
            });
        }
    }

    render(data) {
        const { currentWeek, weeklyStats, rollingAllocation, historyWeeks, targetPerDay } = data;

        // KPI elements
        document.getElementById('dash-week-title').textContent = `Minggu Aktif #${currentWeek.weekNumber || 1}`;
        document.getElementById('dash-week-period').textContent = `${currentWeek.startDate || 'TBA'} s/d ${currentWeek.endDate || 'TBA'}`;

        document.getElementById('dash-total-revenue').textContent = `Rp ${(weeklyStats.totalRevenue || 0).toLocaleString('id-ID')}`;
        document.getElementById('dash-portions-sold').textContent = `${weeklyStats.totalPortions || 0} porsi`;
        document.getElementById('dash-net-cash').textContent = `Rp ${(weeklyStats.netCash || 0).toLocaleString('id-ID')}`;
        document.getElementById('dash-daily-expenses').textContent = `Rp ${(weeklyStats.totalExpenses || 0).toLocaleString('id-ID')}`;

        // Cash breakdown
        document.getElementById('dash-cash-rev').textContent = `Rp ${(weeklyStats.cashRevenue || 0).toLocaleString('id-ID')}`;
        document.getElementById('dash-qris-rev').textContent = `Rp ${(weeklyStats.qrisRevenue || 0).toLocaleString('id-ID')}`;

        // 3 Pockets
        document.getElementById('pocket-roll-amt').textContent = `Rp ${rollingAllocation.rolledCapital.toLocaleString('id-ID')}`;
        document.getElementById('pocket-fixed-amt').textContent = `Rp ${rollingAllocation.fixedCostSaved.toLocaleString('id-ID')}`;
        document.getElementById('pocket-profit-amt').textContent = `Rp ${rollingAllocation.netProfit.toLocaleString('id-ID')}`;

        // Daily Logs Table
        const tbody = document.getElementById('dash-daily-table-body');
        tbody.innerHTML = '';

        const logs = currentWeek.dailyLogs || [];
        if (logs.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">Belum ada catatan penjualan harian di minggu ini. Klik tab "Input Penjualan" untuk mulai mencatat.</td></tr>`;
        } else {
            logs.forEach(log => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>${log.dayName || '-'}</strong><br><small style="color:var(--text-muted)">${log.date || ''}</small></td>
                    <td><span class="currency">${log.totalPortions || 0}</span> porsi</td>
                    <td><span class="currency">Rp ${(log.cashRevenue || 0).toLocaleString('id-ID')}</span></td>
                    <td><span class="currency">Rp ${(log.qrisRevenue || 0).toLocaleString('id-ID')}</span></td>
                    <td><strong class="currency" style="color:var(--brand-primary)">Rp ${(log.totalRevenue || 0).toLocaleString('id-ID')}</strong></td>
                    <td style="color:var(--text-muted); font-size:0.8rem;">${log.notes || '-'}</td>
                `;
                tbody.appendChild(tr);
            });
        }

        // History Weeks Table
        const historyTbody = document.getElementById('dash-history-table-body');
        if (historyTbody) {
            historyTbody.innerHTML = '';
            if (!historyWeeks || historyWeeks.length === 0) {
                historyTbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 1.5rem;">Belum ada arsip penutupan mingguan.</td></tr>`;
            } else {
                historyWeeks.forEach(hw => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td><strong>Minggu #${hw.weekNumber}</strong><br><small style="color:var(--text-muted)">${hw.startDate} s/d ${hw.endDate}</small></td>
                        <td><span class="currency">${hw.totalPortions} porsi</span></td>
                        <td><span class="currency" style="color:var(--success)">Rp ${(hw.totalRevenue || 0).toLocaleString('id-ID')}</span></td>
                        <td><span class="currency" style="color:var(--brand-primary)">Rp ${(hw.rolledCapitalToNextWeek || 0).toLocaleString('id-ID')}</span></td>
                        <td><span class="currency" style="color:var(--info)">Rp ${(hw.fixedCostSaved || 0).toLocaleString('id-ID')}</span></td>
                        <td><strong class="currency" style="color:#c084fc">Rp ${(hw.netProfitDistributed || 0).toLocaleString('id-ID')}</strong></td>
                    `;
                    historyTbody.appendChild(tr);
                });
            }
        }
    }
}

