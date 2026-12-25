# 🥞 Kue Pancong Estu Eco Admin

> Sistem Administrasi Manajemen Modal Bergulir Mingguan, Pencatatan Penjualan Harian, dan Simulator Bisnis Fleksibel untuk Usaha Kue Pancong (Kekinian & Tradisional).

A dedicated local developer and operational tool designed for food & beverage business bootstrapping. Powered by a lightweight Node.js Express backend and a zero-bundler vanilla JavaScript client using native ES6 Modules (MVP architecture).

---

## 📁 Project Folder Structure

```
KuePancong/
├── server.js                      # Express.js backend with dynamic port & heartbeat shutdown
├── cli.js                         # Thin CLI entry point shell runner (executable shebang)
├── index.html                     # Client Web-GUI interface entry point
├── favicon.ico                    # Windows native 128x128 ICO asset for app mode taskbar
├── favicon.png                    # High-res PNG app icon (128x128)
├── manifest.json                  # Web App manifest for standalone display mode
├── package.json                   # NPM package definition & bin configuration
├── css/
│   └── main.css                   # Dark theme design system (Outfit & JetBrains Mono)
├── data/
│   ├── config.json                # Menu items, CAPEX items, fixed costs & raw ingredients
│   └── sales.json                 # Active weekly logs & archived history
├── lib/
│   ├── core-logic.js              # Calculation engine (margins, BEP, weekly 3-pocket roll)
│   └── cli/                       # CLI supporting modules
│       ├── colors.js              # ANSI terminal styling
│       ├── scanner.js             # Project data scanner & integrity checker
│       └── runner.js              # CLI subcommand driver
└── features/
    └── admin/                     # Domain-driven admin feature
        ├── AdminModel.js          # Central composite model
        ├── AdminPresenter.js      # Central mediator coordinator & heartbeat
        ├── models/                # Sub-models separating data states
        │   ├── ConfigModel.js
        │   ├── SalesModel.js
        │   └── SimulationModel.js
        ├── views/                 # Sub-views representing the DOM
        │   ├── DashboardView.js
        │   ├── MenuView.js
        │   ├── SalesView.js
        │   ├── CapitalView.js
        │   └── SimulationView.js
        └── presenters/            # Sub-presenters managing events & logic
            ├── DashboardPresenter.js
            ├── MenuPresenter.js
            ├── SalesPresenter.js
            ├── CapitalPresenter.js
            └── SimulationPresenter.js
```

---

## ✨ Key Features

- **🔄 Weekly Rolling Working Capital Engine**: Automates the 3-pocket cash distribution (50% Re-investment for Next Week's Ingredients, 10% Fixed Cost Reserve, 40% Net Profit Distribution) preventing capital stagnation.
- **🥞 Fully Adjustable Menu & Cost Engineering**: Add, edit, or remove menu variants on the fly. Real-time gross margin and profit per portion recalculations based on local market pricing.
- **📝 Fast Daily Sales Logger**: Record daily portion sales, split payment tracking (Cash vs QRIS/Transfer), and operational expense logs.
- **💰 Complete Capital Breakdown (CAPEX & OPEX)**: Manage equipment lists, monthly recurring expenses, and raw ingredients cost yields.
- **🎛️ Real-Time Business Simulator & Dynamic BEP Calculator**: Interactive sliders to model daily volume (15–150 portions), selling price, COGS (HPP), and monthly fixed overhead with real-time Break-Even Point (BEP) and Payback Period outputs.
- **🔌 Dynamic Port Allocation & Heartbeat Auto-Shutdown**: Automatically handles occupied ports (`EADDRINUSE`) and shuts down the background Node.js server when the browser window is closed.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: v18.0.0 or higher (Tested on v22.19.0)
- **NPM**: v9.0.0 or higher
- **Operating System**: Windows 10/11, macOS, or Linux
- **Web Browser**: Google Chrome or Microsoft Edge (recommended for native `--app` window mode)

---

### Installation & Setup Options

#### Option A: Global Installation (Recommended)

Install the package globally directly from the Git repository:

```bash
npm install -g github:estueco/kue-pancong-admin
```

> [!IMPORTANT]
> **Private Repository Access**:
> If this repository is **private**, collaborators must ensure the following before installing:
> 1. **Accept the Invitation**: Accept the collaborator invitation at `https://github.com/estueco/kue-pancong-admin/invitations`.
> 2. **Set up SSH Keys**: Ensure SSH keys are configured locally and added to the GitHub account (see [GitHub SSH Setup Guide](https://docs.github.com/en/authentication/connecting-to-github-with-ssh)).
> 
> *Alternative (HTTPS with Token)*: If SSH is not configured, collaborators can install using a GitHub Personal Access Token (PAT):
> ```bash
> npm install -g git+https://<YOUR_GITHUB_TOKEN>@github.com/estueco/kue-pancong-admin.git
> ```

After global installation, launch the tool from any terminal directory:

```bash
pancong-admin start
```

To remove or uninstall the global package:

```bash
npm uninstall -g kue-pancong-estu-eco-admin
```

---

#### Option B: Local Clone & Link (For Development)

For local development and testing:

```bash
# 1. Clone the repository
git clone https://github.com/estueco/kue-pancong-admin.git
cd kue-pancong-admin

# 2. Install dependencies
npm install

# 3. Create global symlink for development
npm link

# 4. Start the application
npm start
```

To remove the symbolic link after development:

```bash
npm unlink -g kue-pancong-estu-eco-admin
```

---

## 💻 Terminal Interface Guide (CLI Mode)

The application provides a standalone terminal CLI for quick inspections and headless automation:

```bash
node cli.js [command] [options]
```

### Supported Commands & Flags

| Command / Option | Flag | Description |
| :--- | :--- | :--- |
| `start` | `--port <num>` | Launches the Express server and opens the browser in App Mode (default: 9351). |
| `report` | — | Prints a formatted weekly sales, cash, and 3-pocket capital allocation report. |
| `status` | — | Inspects data file integrity (`config.json`, `sales.json`) and reports GUI server online state. |
| `stop` | `--port <num>` | Gracefully terminates any background GUI server running on the target port. |

### CLI Examples

```bash
# View active weekly rolling financial report
node cli.js report

# Check data integrity & server status
node cli.js status

# Start on custom port
node cli.js start --port 9400

# Stop GUI server on custom port
node cli.js stop --port 9400
```

---

## 🌐 Web Interface Guide (Interactive GUI Mode)

Launch the interface by running `npm start` or `node cli.js start`. The tool will automatically open in a dedicated Chrome/Edge App Mode window.

### Panel Navigation & Layout

1. **📊 Modal & Dashboard (Tab 1)**:
   - **Weekly 3-Pocket Distribution Card**: Displays the current week's calculated breakdown:
     - *Pos 1: Modal Belanja Minggu Depan (50%)*: Revolving stock capital for the following week.
     - *Pos 2: Tabungan Sewa & Gas Bulanan (10%)*: Retained monthly overhead sinking fund.
     - *Pos 3: Laba Bersih Siap Tarik (40%)*: Owner's net disposable income.
   - **Button `🔄 Tutup Buku Mingguan & Putar Modal Baru`**: Archives the active week, saves historic KPI metrics, and automatically rolls the capital balance into a new week.
   - **Daily Sales Breakdown Table**: Lists daily volumes, cash vs QRIS revenue, and daily notes.

2. **📝 Input Penjualan (Tab 2)**:
   - **Form Fields**: Date picker, Day dropdown, portions sold counter, Cash intake, QRIS intake, ad-hoc expense field, and operational notes.
   - **Live Calculator**: Computes Total Omset and Kas Bersih on the fly as values are typed.
   - **Table Log**: Real-time log list with one-click delete actions.

3. **🥞 Menu & Harga (Tab 3)**:
   - **Metric Cards**: Total variants count, average retail price, average HPP, and average gross margin %.
   - **Action `➕ Tambah Menu Baru`**: Opens an interactive modal dialog to register new variants.
   - **Action `✏️ Edit` / `🗑️ Delete`**: Adjust retail prices or ingredient costs as market research progresses.

4. **💰 Rincian Modal & Biaya (Tab 4)**:
   - **CAPEX Table**: List of booth equipment, stoves, cast-aluminum molds, cooler box, and initial packaging items.
   - **Fixed Cost Table**: Monthly rent, gas LPG 3kg, utilities, and crew wages with automatic weekly cost allocation.
   - **Raw Ingredients Matrix**: Yield table per standard purchase pack (tepung, telur, santan, glaze) translating bulk purchases into unit costs.

5. **🎛️ Simulator & BEP (Tab 5)**:
   - **Dynamic Sliders**: Target daily portions (15–150), Average selling price (Rp 9.000–25.000), Average HPP (Rp 3.500–12.000), Monthly fixed overhead (Rp 1.000.000–8.000.000).
   - **Real-Time Calculation Output**: Weekly & monthly projected turnover, net profit, daily & monthly Break-Even Point (BEP), and estimated Payback Period in months.

---

## ⚙️ How It Works

### Weekly Rolling Working Capital Framework
Rather than locking up a full month's inventory budget upfront (Rp 10–14M), the system executes a lean 7-day revolving cycle:
$$\text{Net Weekly Cash} = \text{Total Weekly Revenue} - \text{Daily Minor Expenses}$$
$$\text{Next Week's Stock Budget} = \text{Net Weekly Cash} \times 50\%$$
$$\text{Fixed Overhead Reserve} = \text{Net Weekly Cash} \times 10\%$$
$$\text{Net Profit Distribution} = \text{Net Weekly Cash} \times 40\%$$

### Unit Economics & Break-Even Formula
$$\text{Contribution Margin per Portion} = \text{Average Price} - \text{Average COGS (HPP)}$$
$$\text{BEP Monthly (Portions)} = \left\lceil \frac{\text{Monthly Fixed Costs}}{\text{Contribution Margin per Portion}} \right\rceil$$
$$\text{BEP Daily (Portions)} = \left\lceil \frac{\text{BEP Monthly}}{30} \right\rceil$$

---

## 📝 Syntax & Formatting Guide

When editing `data/config.json` manually or submitting via the API, adhere to standard JSON typing:

```json
{
  "id": "menu-sample",
  "name": "Pancong Lumer Choco Crunchy",
  "category": "Hero Modern",
  "price": 14000,
  "hpp": 6800,
  "description": "Pancong lumer topping cokelat renyah"
}
```

- **Price & HPP**: Numeric integers (in Indonesian Rupiah), no currency symbols or commas.
- **Category values**: `"Hero Modern"`, `"Heritage Classic"`, `"Signature Supreme"`, or `"Beverage & Add-on"`.

---

## 🛡️ License

This project is licensed under the ISC License. Created for Kue Pancong Estu Eco.
