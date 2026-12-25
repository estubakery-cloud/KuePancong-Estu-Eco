export class SimulationView {
    constructor() {
        this.sliderPortions = document.getElementById('sim-slider-portions');
        this.valPortions = document.getElementById('sim-val-portions');

        this.sliderPrice = document.getElementById('sim-slider-price');
        this.valPrice = document.getElementById('sim-val-price');

        this.sliderHpp = document.getElementById('sim-slider-hpp');
        this.valHpp = document.getElementById('sim-val-hpp');

        this.sliderFixed = document.getElementById('sim-slider-fixed');
        this.valFixed = document.getElementById('sim-val-fixed');

        // Results
        this.resMargin = document.getElementById('sim-res-margin');
        this.resWeeklyRev = document.getElementById('sim-res-weekly-rev');
        this.resWeeklyProfit = document.getElementById('sim-res-weekly-profit');
        this.resMonthlyRev = document.getElementById('sim-res-monthly-rev');
        this.resMonthlyProfit = document.getElementById('sim-res-monthly-profit');
        this.resBepDaily = document.getElementById('sim-res-bep-daily');
        this.resBepMonthly = document.getElementById('sim-res-bep-monthly');
        this.resPayback = document.getElementById('sim-res-payback');

        // Step-by-Step Income Statement Breakdown Elements
        this.calcStepPortions = document.getElementById('calc-step-portions');
        this.calcStepRev = document.getElementById('calc-step-rev');
        this.calcStepHppFormula = document.getElementById('calc-step-hpp-formula');
        this.calcStepHpp = document.getElementById('calc-step-hpp');
        this.calcStepGross = document.getElementById('calc-step-gross');
        this.calcStepFixed = document.getElementById('calc-step-fixed');
        this.calcStepNet = document.getElementById('calc-step-net');
    }

    bindSliderChange(handler) {
        const triggers = [this.sliderPortions, this.sliderPrice, this.sliderHpp, this.sliderFixed];
        triggers.forEach(input => {
            if (input) {
                input.addEventListener('input', () => {
                    this.updateLabels();
                    handler({
                        targetDailyPortions: parseInt(this.sliderPortions.value, 10),
                        avgPrice: parseInt(this.sliderPrice.value, 10),
                        avgHpp: parseInt(this.sliderHpp.value, 10),
                        fixedCost: parseInt(this.sliderFixed.value, 10)
                    });
                });
            }
        });
    }

    initValues(defaultPortions, defaultPrice, defaultHpp, defaultFixed) {
        if (this.sliderPortions) this.sliderPortions.value = defaultPortions;
        if (this.sliderPrice) this.sliderPrice.value = defaultPrice;
        if (this.sliderHpp) this.sliderHpp.value = defaultHpp;
        if (this.sliderFixed) this.sliderFixed.value = defaultFixed;
        this.updateLabels();
    }

    updateLabels() {
        const portions = parseInt(this.sliderPortions.value, 10);
        const fixed = parseInt(this.sliderFixed.value, 10);

        if (this.valPortions && this.sliderPortions) {
            this.valPortions.textContent = portions === 0 ? '0 porsi / hari (Toko Tutup)' : `${portions} porsi / hari`;
        }
        if (this.valPrice && this.sliderPrice) {
            this.valPrice.textContent = `Rp ${parseInt(this.sliderPrice.value, 10).toLocaleString('id-ID')}`;
        }
        if (this.valHpp && this.sliderHpp) {
            this.valHpp.textContent = `Rp ${parseInt(this.sliderHpp.value, 10).toLocaleString('id-ID')}`;
        }
        if (this.valFixed && this.sliderFixed) {
            this.valFixed.textContent = fixed === 0 ? 'Rp 0 / bulan (Tanpa Beban Tetap)' : `Rp ${fixed.toLocaleString('id-ID')} / bulan`;
        }
    }

    renderResults(res) {
        if (this.resMargin) this.resMargin.textContent = `Rp ${res.marginPerPortion.toLocaleString('id-ID')} (${res.marginPct}%)`;
        if (this.resWeeklyRev) this.resWeeklyRev.textContent = `Rp ${res.weeklyRevenue.toLocaleString('id-ID')}`;
        if (this.resWeeklyProfit) {
            this.resWeeklyProfit.textContent = `Rp ${res.weeklyNet.toLocaleString('id-ID')}`;
            this.resWeeklyProfit.style.color = res.weeklyNet >= 0 ? 'var(--success)' : 'var(--danger)';
        }
        if (this.resMonthlyRev) this.resMonthlyRev.textContent = `Rp ${res.monthlyRevenue.toLocaleString('id-ID')}`;
        if (this.resMonthlyProfit) {
            this.resMonthlyProfit.textContent = `Rp ${res.monthlyNet.toLocaleString('id-ID')}`;
            this.resMonthlyProfit.style.color = res.monthlyNet >= 0 ? 'var(--success)' : 'var(--danger)';
        }

        // BEP Display handling 0 or negative
        if (this.resBepDaily) {
            if (res.bepDailyPortions === -1) {
                this.resBepDaily.textContent = 'Tidak Tercapai (HPP >= Harga)';
                this.resBepDaily.style.color = 'var(--danger)';
            } else if (res.bepDailyPortions === 0) {
                this.resBepDaily.textContent = '0 porsi / hari (Langsung Untung)';
                this.resBepDaily.style.color = 'var(--success)';
            } else {
                this.resBepDaily.textContent = `${res.bepDailyPortions} porsi / hari`;
                this.resBepDaily.style.color = 'var(--brand-primary)';
            }
        }

        if (this.resBepMonthly) {
            if (res.bepMonthlyPortions === -1) {
                this.resBepMonthly.textContent = 'Tidak Tercapai';
            } else if (res.bepMonthlyPortions === 0) {
                this.resBepMonthly.textContent = '0 porsi (Rp 0)';
            } else {
                this.resBepMonthly.textContent = `${res.bepMonthlyPortions} porsi (Rp ${res.bepMonthlyRevenue.toLocaleString('id-ID')})`;
            }
        }

        if (this.resPayback) {
            if (res.paybackMonths === '∞') {
                this.resPayback.textContent = 'Belum Untung';
            } else {
                this.resPayback.textContent = `${res.paybackMonths} Bulan`;
            }
        }

        // Populate Step-by-Step Breakdown Table
        const fixedVal = this.sliderFixed ? parseInt(this.sliderFixed.value, 10) : 0;
        if (this.calcStepPortions) {
            this.calcStepPortions.textContent = `${res.dailyPortions} porsi/hr × 30 hr (${res.monthlyPortions} porsi) × Rp ${res.price.toLocaleString('id-ID')}`;
        }
        if (this.calcStepRev) {
            this.calcStepRev.textContent = `Rp ${res.monthlyRevenue.toLocaleString('id-ID')}`;
        }
        if (this.calcStepHppFormula) {
            this.calcStepHppFormula.textContent = `${res.monthlyPortions} porsi × Rp ${res.hpp.toLocaleString('id-ID')}`;
        }
        if (this.calcStepHpp) {
            this.calcStepHpp.textContent = `- Rp ${res.monthlyHpp.toLocaleString('id-ID')}`;
        }
        if (this.calcStepGross) {
            this.calcStepGross.textContent = `= Rp ${res.monthlyGross.toLocaleString('id-ID')}`;
        }
        if (this.calcStepFixed) {
            this.calcStepFixed.textContent = `- Rp ${fixedVal.toLocaleString('id-ID')}`;
        }
        if (this.calcStepNet) {
            this.calcStepNet.textContent = `= Rp ${res.monthlyNet.toLocaleString('id-ID')}`;
            this.calcStepNet.style.color = res.monthlyNet >= 0 ? 'var(--success)' : 'var(--danger)';
        }
    }
}

