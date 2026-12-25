export class SimulationPresenter {
    constructor(model, view, mediator) {
        this.model = model;
        this.view = view;
        this.mediator = mediator;

        this.view.bindSliderChange((params) => {
            this.model.simulation.setParams(params);
            this.calculateAndRender();
        });
    }

    init() {
        const defaultPortions = this.model.config.settings.targetPortionsPerDay || 40;
        const defaultPrice = this.model.config.averagePrice;
        const defaultHpp = this.model.config.averageHpp;
        const defaultFixed = this.model.config.totalMonthlyFixedCosts;

        this.view.initValues(defaultPortions, defaultPrice, defaultHpp, defaultFixed);
        this.calculateAndRender();
    }

    calculateAndRender() {
        const defaultPrice = this.model.config.averagePrice;
        const defaultHpp = this.model.config.averageHpp;
        const defaultFixed = this.model.config.totalMonthlyFixedCosts;
        const totalCapex = this.model.config.totalCapex;

        const results = this.model.simulation.calculate(defaultPrice, defaultHpp, defaultFixed, totalCapex);
        this.view.renderResults(results);
    }

    render() {
        this.calculateAndRender();
    }
}

