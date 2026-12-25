const express = require('express');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, exec } = require('child_process');
const { calculateSimulation, calculateWeeklyRolling, calculateCapexTotal, calculateFixedCostsTotal } = require('./lib/core-logic');

const app = express();
const DEFAULT_PORT = 9351;
let browserProcess = null;

app.use(express.json());
app.use(express.static(__dirname));

const CONFIG_PATH = path.join(__dirname, 'data', 'config.json');
const SALES_PATH = path.join(__dirname, 'data', 'sales.json');
const ORDERS_PATH = path.join(__dirname, 'data', 'orders.json');

function getLocalDateString(dateObj = new Date()) {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getLocalIpAddress() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

function readJsonSafe(filePath, defaultData = {}) {
    try {
        if (!fs.existsSync(filePath)) {
            fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2), 'utf8');
            return defaultData;
        }
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (e) {
        console.error(`Error reading ${filePath}:`, e);
        return defaultData;
    }
}

function writeJsonSafe(filePath, data) {
    try {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
        return true;
    } catch (e) {
        console.error(`Error writing ${filePath}:`, e);
        return false;
    }
}

// ----------------- REST APIs ----------------- //

// Get Config
app.get('/api/config', (req, res) => {
    const config = readJsonSafe(CONFIG_PATH, {});
    res.json(config);
});

// Update Config
app.post('/api/config', (req, res) => {
    const newConfig = req.body;
    if (writeJsonSafe(CONFIG_PATH, newConfig)) {
        res.json({ success: true, message: 'Konfigurasi berhasil disimpan' });
    } else {
        res.status(500).json({ success: false, message: 'Gagal menyimpan konfigurasi' });
    }
});

// Get Sales Data
app.get('/api/sales', (req, res) => {
    const sales = readJsonSafe(SALES_PATH, {});
    res.json(sales);
});

// Add / Update Daily Log
app.post('/api/sales/daily', (req, res) => {
    const sales = readJsonSafe(SALES_PATH, { currentWeek: { dailyLogs: [] } });
    const logData = req.body;

    if (!sales.currentWeek) {
        sales.currentWeek = { weekNumber: 1, dailyLogs: [] };
    }
    if (!sales.currentWeek.dailyLogs) {
        sales.currentWeek.dailyLogs = [];
    }

    const existingIndex = sales.currentWeek.dailyLogs.findIndex(l => l.id === logData.id || l.date === logData.date);
    if (existingIndex !== -1) {
        sales.currentWeek.dailyLogs[existingIndex] = { ...sales.currentWeek.dailyLogs[existingIndex], ...logData };
    } else {
        logData.id = logData.id || `log-${Date.now()}`;
        sales.currentWeek.dailyLogs.push(logData);
    }

    if (writeJsonSafe(SALES_PATH, sales)) {
        res.json({ success: true, log: logData });
    } else {
        res.status(500).json({ success: false, message: 'Gagal menyimpan log penjualan' });
    }
});

// Delete Daily Log
app.delete('/api/sales/daily/:id', (req, res) => {
    const sales = readJsonSafe(SALES_PATH, { currentWeek: { dailyLogs: [] } });
    const logId = req.params.id;

    if (sales.currentWeek && sales.currentWeek.dailyLogs) {
        sales.currentWeek.dailyLogs = sales.currentWeek.dailyLogs.filter(l => l.id !== logId);
        writeJsonSafe(SALES_PATH, sales);
        res.json({ success: true });
    } else {
        res.status(404).json({ success: false, message: 'Log tidak ditemukan' });
    }
});

// Close Week & Roll Capital to Next Week
app.post('/api/sales/close-week', (req, res) => {
    const sales = readJsonSafe(SALES_PATH, {});
    const config = readJsonSafe(CONFIG_PATH, {});

    if (!sales.currentWeek) {
        return res.status(400).json({ success: false, message: 'Tidak ada minggu berjalan' });
    }

    const current = sales.currentWeek;
    const weeklySummary = calculateWeeklyRolling(current, config);

    // Archive current week
    if (!sales.historyWeeks) sales.historyWeeks = [];
    sales.historyWeeks.unshift({
        weekNumber: current.weekNumber || 1,
        startDate: current.startDate || '',
        endDate: current.endDate || '',
        totalPortions: weeklySummary.totalPortions,
        totalRevenue: weeklySummary.totalRevenue,
        totalExpenses: weeklySummary.totalExpenses,
        rolledCapitalToNextWeek: weeklySummary.allocations.rolledCapital,
        fixedCostSaved: weeklySummary.allocations.fixedCostSaved,
        netProfitDistributed: weeklySummary.allocations.netProfitDistributed,
        closedAt: new Date().toISOString()
    });

    // Start New Week
    const nextWeekNumber = (current.weekNumber || 1) + 1;
    const today = new Date();
    const nextWeekStartDate = today.toISOString().split('T')[0];
    const nextWeekEnd = new Date(today);
    nextWeekEnd.setDate(nextWeekEnd.getDate() + 6);
    const nextWeekEndDate = nextWeekEnd.toISOString().split('T')[0];

    sales.currentWeek = {
        weekNumber: nextWeekNumber,
        startDate: nextWeekStartDate,
        endDate: nextWeekEndDate,
        initialWorkingCapital: weeklySummary.allocations.rolledCapital || 1500000,
        status: 'active',
        dailyLogs: []
    };

    if (writeJsonSafe(SALES_PATH, sales)) {
        res.json({
            success: true,
            message: `Minggu #${current.weekNumber} ditutup! Modal Rp ${weeklySummary.allocations.rolledCapital.toLocaleString('id-ID')} diputar ke Minggu #${nextWeekNumber}.`,
            currentWeek: sales.currentWeek,
            archived: sales.historyWeeks[0]
        });
    } else {
        res.status(500).json({ success: false, message: 'Gagal menutup buku mingguan' });
    }
});

// Summary & Aggregates API
app.get('/api/summary', (req, res) => {
    const config = readJsonSafe(CONFIG_PATH, {});
    const sales = readJsonSafe(SALES_PATH, {});
    const currentWeek = sales.currentWeek || { dailyLogs: [] };

    const weeklyRolling = calculateWeeklyRolling(currentWeek, config);
    const capexTotal = calculateCapexTotal(config.capex || []);
    const fixedCosts = calculateFixedCostsTotal(config.fixedCosts || []);

    const avgPrice = config.menu && config.menu.length > 0
        ? Math.round(config.menu.reduce((a, m) => a + m.price, 0) / config.menu.length)
        : 14000;
    const avgHpp = config.menu && config.menu.length > 0
        ? Math.round(config.menu.reduce((a, m) => a + m.hpp, 0) / config.menu.length)
        : 6500;

    const targetPerDay = (config.settings && config.settings.targetPortionsPerDay) || 40;
    const simulation = calculateSimulation({
        targetPerDay,
        avgPrice,
        avgHpp,
        fixedCostMonthly: fixedCosts.monthlyTotal
    });

    res.json({
        brandName: config.brandName || 'Kue Pancong Estu Eco',
        currentWeekNumber: currentWeek.weekNumber || 1,
        weeklyRolling,
        capexTotal,
        fixedCosts,
        averages: { avgPrice, avgHpp },
        simulation,
        menuCount: (config.menu || []).length
    });
});

// ----------------- Booth Orders APIs ----------------- //

// Get Booth Orders (optionally filtered by ?date=YYYY-MM-DD)
app.get('/api/orders', (req, res) => {
    const data = readJsonSafe(ORDERS_PATH, { orders: [] });
    let orders = Array.isArray(data.orders) ? data.orders : [];
    if (req.query.date) {
        orders = orders.filter(o => o.date === req.query.date);
    }
    // Newest first
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ orders });
});

// Create New Booth Order
app.post('/api/orders', (req, res) => {
    const { items, paymentMethod, cashPaid, customerName, cashierName, notes, date } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ success: false, message: 'Pilih minimal 1 menu pesanan' });
    }

    const orderDate = date || getLocalDateString();
    const data = readJsonSafe(ORDERS_PATH, { orders: [] });
    if (!Array.isArray(data.orders)) data.orders = [];

    const todayOrders = data.orders.filter(o => o.date === orderDate);
    const nextSeq = todayOrders.length + 1;
    const orderNumber = `#${String(nextSeq).padStart(3, '0')}`;

    const normalizedItems = items
        .map(item => {
            const qty = parseInt(item.qty, 10) || 0;
            const price = parseInt(item.price, 10) || 0;
            return {
                menuId: item.menuId || '',
                name: item.name || 'Menu',
                price,
                qty,
                subtotal: price * qty
            };
        })
        .filter(item => item.qty > 0);

    if (normalizedItems.length === 0) {
        return res.status(400).json({ success: false, message: 'Jumlah pesanan harus lebih dari 0' });
    }

    const totalQty = normalizedItems.reduce((sum, i) => sum + i.qty, 0);
    const totalAmount = normalizedItems.reduce((sum, i) => sum + i.subtotal, 0);
    const method = paymentMethod === 'QRIS' ? 'QRIS' : 'Tunai';
    const paid = method === 'Tunai' ? (parseInt(cashPaid, 10) || totalAmount) : totalAmount;
    const change = method === 'Tunai' ? Math.max(0, paid - totalAmount) : 0;

    const newOrder = {
        id: `ord-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        orderNumber,
        date: orderDate,
        createdAt: new Date().toISOString(),
        cashierName: (cashierName || 'Penjaga Booth').trim(),
        customerName: (customerName || '').trim(),
        items: normalizedItems,
        totalQty,
        totalAmount,
        paymentMethod: method,
        cashPaid: paid,
        change,
        notes: (notes || '').trim()
    };

    data.orders.push(newOrder);
    if (writeJsonSafe(ORDERS_PATH, data)) {
        res.json({ success: true, order: newOrder });
    } else {
        res.status(500).json({ success: false, message: 'Gagal menyimpan orderan' });
    }
});

// Delete Booth Order
app.delete('/api/orders/:id', (req, res) => {
    const data = readJsonSafe(ORDERS_PATH, { orders: [] });
    const orderId = req.params.id;
    const beforeCount = (data.orders || []).length;
    data.orders = (data.orders || []).filter(o => o.id !== orderId);

    if (data.orders.length === beforeCount) {
        return res.status(404).json({ success: false, message: 'Orderan tidak ditemukan' });
    }

    if (writeJsonSafe(ORDERS_PATH, data)) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false, message: 'Gagal menghapus orderan' });
    }
});

// Sync Daily Booth Orders into Sales Daily Log
app.post('/api/orders/sync-daily', (req, res) => {
    const targetDate = (req.body && req.body.date) || getLocalDateString();
    const ordersData = readJsonSafe(ORDERS_PATH, { orders: [] });
    const dayOrders = (ordersData.orders || []).filter(o => o.date === targetDate);

    if (dayOrders.length === 0) {
        return res.status(400).json({ success: false, message: `Belum ada orderan booth pada tanggal ${targetDate}` });
    }

    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const parsedDate = new Date(`${targetDate}T12:00:00`);
    const dayName = days[parsedDate.getDay()] || 'Hari';

    let cashRevenue = 0;
    let qrisRevenue = 0;
    let totalPortions = 0;
    const itemMap = {};

    dayOrders.forEach(ord => {
        totalPortions += ord.totalQty || 0;
        if (ord.paymentMethod === 'QRIS') {
            qrisRevenue += ord.totalAmount || 0;
        } else {
            cashRevenue += ord.totalAmount || 0;
        }
        (ord.items || []).forEach(it => {
            const key = it.menuId || it.name;
            if (!itemMap[key]) {
                itemMap[key] = { menuId: it.menuId, name: it.name, qty: 0, price: it.price };
            }
            itemMap[key].qty += it.qty || 0;
        });
    });

    const sales = readJsonSafe(SALES_PATH, { currentWeek: { weekNumber: 1, dailyLogs: [] } });
    if (!sales.currentWeek) sales.currentWeek = { weekNumber: 1, dailyLogs: [] };
    if (!Array.isArray(sales.currentWeek.dailyLogs)) sales.currentWeek.dailyLogs = [];

    const existingIdx = sales.currentWeek.dailyLogs.findIndex(l => l.date === targetDate);
    const existingLog = existingIdx !== -1 ? sales.currentWeek.dailyLogs[existingIdx] : {};

    const syncedLog = {
        ...existingLog,
        id: existingLog.id || `log-${Date.now()}`,
        date: targetDate,
        dayName,
        totalPortions,
        cashRevenue,
        qrisRevenue,
        totalRevenue: cashRevenue + qrisRevenue,
        dailyExpense: existingLog.dailyExpense || 0,
        notes: existingLog.notes || `Rekap otomatis ${dayOrders.length} orderan booth`,
        itemsSold: Object.values(itemMap)
    };

    if (existingIdx !== -1) {
        sales.currentWeek.dailyLogs[existingIdx] = syncedLog;
    } else {
        sales.currentWeek.dailyLogs.push(syncedLog);
    }

    if (writeJsonSafe(SALES_PATH, sales)) {
        res.json({ success: true, log: syncedLog, orderCount: dayOrders.length });
    } else {
        res.status(500).json({ success: false, message: 'Gagal menyinkronkan ke log penjualan' });
    }
});

// ----------------- Heartbeat & Auto-Shutdown ----------------- //

let lastHeartbeat = Date.now();
let clientConnected = false;

app.post('/api/heartbeat', (req, res) => {
    lastHeartbeat = Date.now();
    clientConnected = true;
    res.json({ success: true, timestamp: lastHeartbeat });
});

app.post('/api/shutdown', (req, res) => {
    console.log("🛑 Permintaan shutdown diterima. Menghentikan server...");

    if (browserProcess && browserProcess.pid) {
        exec(`taskkill /pid ${browserProcess.pid} /t /f`, (err) => {
            if (err) {
                try { browserProcess.kill(); } catch (e) { }
            }
        });
    }

    res.json({ success: true });
    setTimeout(() => {
        process.exit(0);
    }, 200);
});

function startHeartbeatMonitor() {
    const GRACE_PERIOD = 90000; // 90 detik waktu tunggu pembukaan pertama browser
    const TIMEOUT = 25000;      // 25 detik jika koneksi klien terputus (aman dari throttling background tab)
    const startTime = Date.now();

    setInterval(() => {
        const now = Date.now();
        if (clientConnected) {
            if (now - lastHeartbeat > TIMEOUT) {
                console.log("🛑 Browser GUI ditutup (heartbeat terputus). Server dimatikan secara otomatis.");
                process.exit(0);
            }
        } else {
            if (now - startTime > GRACE_PERIOD) {
                console.log("🛑 Tidak ada klien GUI yang terhubung dalam grace period. Server dimatikan.");
                process.exit(0);
            }
        }
    }, 1500);
}

// ----------------- Browser Launcher ----------------- //

function openInAppMode(port) {
    const url = `http://localhost:${port}`;
    const candidatePaths = [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
    ];

    let launched = false;
    for (const exePath of candidatePaths) {
        if (fs.existsSync(exePath)) {
            const tempProfile = path.join(__dirname, 'data', 'temp-browser-profile');
            try {
                browserProcess = spawn(exePath, [`--app=${url}`, `--user-data-dir=${tempProfile}`], {
                    detached: true,
                    stdio: 'ignore'
                });
                browserProcess.unref();
                launched = true;
                break;
            } catch (e) {
                // fallback
            }
        }
    }

    if (!launched) {
        console.log(`Membuka browser bawaan sistem di ${url}...`);
        browserProcess = exec(`start ${url}`);
    }
}

// ----------------- Dynamic Port Allocation ----------------- //

function checkAndKillOldInstance(port, onKilled, onOtherApp) {
    const req = http.request({
        hostname: '127.0.0.1',
        port: port,
        path: '/api/shutdown',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        timeout: 1000
    }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
            try {
                const parsed = JSON.parse(data);
                if (parsed.success) {
                    setTimeout(onKilled, 1000);
                } else {
                    onOtherApp();
                }
            } catch (e) {
                onOtherApp();
            }
        });
    });

    req.on('error', () => onOtherApp());
    req.on('timeout', () => {
        req.destroy();
        onOtherApp();
    });

    req.write(JSON.stringify({}));
    req.end();
}

function startServer(port) {
    const server = app.listen(port, '0.0.0.0');

    server.on('listening', () => {
        const lanIp = getLocalIpAddress();
        console.log(`\n🥞 ========================================================`);
        console.log(`🚀 Kue Pancong Estu Eco Admin Server aktif!`);
        console.log(`🌐 Admin (Laptop): http://localhost:${port}`);
        console.log(`📱 Kasir Booth (HP/Wi-Fi sama): http://${lanIp}:${port}/booth.html`);
        console.log(`🥞 ========================================================\n`);
        openInAppMode(port);
        startHeartbeatMonitor();
    });

    server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.warn(`⚠️ Port ${port} sedang dipakai. Memeriksa instance lama...`);
            checkAndKillOldInstance(
                port,
                () => {
                    console.log(`🔄 Instance lama di port ${port} dihentikan. Memulai ulang...`);
                    startServer(port);
                },
                () => {
                    console.warn(`⚠️ Port ${port} dipakai aplikasi lain. Mencoba port ${port + 1}...`);
                    startServer(port + 1);
                }
            );
        } else {
            console.error('Fatal server error:', err);
        }
    });
}

// Start
const portArgIdx = process.argv.indexOf('--port');
const initialPort = portArgIdx !== -1 && process.argv[portArgIdx + 1]
    ? parseInt(process.argv[portArgIdx + 1], 10)
    : DEFAULT_PORT;

startServer(initialPort);

module.exports = app;

