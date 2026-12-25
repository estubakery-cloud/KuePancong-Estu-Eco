/**
 * Google Apps Script untuk Kue Pancong Estu Eco (Booth POS + Admin)
 * Cara pasang:
 * 1. Buka Google Sheets Anda -> Extensions -> Apps Script
 * 2. Hapus kode default, tempel seluruh kode ini, lalu Save (Ctrl+S)
 * 3. Klik Deploy -> New deployment -> pilih Type: Web app
 * 4. Execute as: Me | Who has access: Anyone
 * 5. Klik Deploy, salin Web app URL, lalu tempel ke lib/sheets-config.js
 */

const SHEET_ORDERS = 'Orderan_Booth';
const SHEET_DAILY = 'Rekap_Harian';
const SHEET_MONTHLY = 'Rekap_Bulanan';
const SHEET_STATE = 'App_State';

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length > 0) {
      sheet.appendRow(headers);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}

function ensureAllSheets() {
  getOrCreateSheet(SHEET_ORDERS, [
    'ID', 'No_Order', 'Tanggal', 'Jam', 'Penjaga_Booth', 'Pembeli',
    'Item_Dipesan', 'Total_Porsi', 'Metode_Bayar', 'Total_Rp',
    'Uang_Diterima', 'Kembalian', 'Catatan', 'Items_JSON', 'Created_At'
  ]);
  getOrCreateSheet(SHEET_DAILY, [
    'Tanggal', 'Hari', 'Jumlah_Orderan', 'Total_Porsi', 'Omset_Tunai',
    'Omset_QRIS', 'Total_Omset', 'Pengeluaran_Harian', 'Kas_Bersih', 'Catatan'
  ]);
  getOrCreateSheet(SHEET_MONTHLY, [
    'Bulan', 'Hari_Aktif', 'Total_Orderan', 'Total_Porsi', 'Omset_Tunai',
    'Omset_QRIS', 'Total_Omset', 'Total_Pengeluaran', 'Kas_Bersih'
  ]);
  getOrCreateSheet(SHEET_STATE, ['Key', 'Value_JSON', 'Updated_At']);
}

function formatDateYMD(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return String(val).slice(0, 10);
}

function getStateValue(key) {
  const sheet = getOrCreateSheet(SHEET_STATE, ['Key', 'Value_JSON', 'Updated_At']);
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === key && rows[i][1]) {
      try {
        return JSON.parse(rows[i][1]);
      } catch (e) {
        return null;
      }
    }
  }
  return null;
}

function setStateValue(key, valueObj) {
  const sheet = getOrCreateSheet(SHEET_STATE, ['Key', 'Value_JSON', 'Updated_At']);
  const rows = sheet.getDataRange().getValues();
  const jsonStr = JSON.stringify(valueObj);
  const nowStr = new Date().toISOString();

  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === key) {
      sheet.getRange(i + 1, 2, 1, 2).setValues([[jsonStr, nowStr]]);
      return true;
    }
  }
  sheet.appendRow([key, jsonStr, nowStr]);
  return true;
}

function readOrders(dateFilter) {
  const sheet = getOrCreateSheet(SHEET_ORDERS, [
    'ID', 'No_Order', 'Tanggal', 'Jam', 'Penjaga_Booth', 'Pembeli',
    'Item_Dipesan', 'Total_Porsi', 'Metode_Bayar', 'Total_Rp',
    'Uang_Diterima', 'Kembalian', 'Catatan', 'Items_JSON', 'Created_At'
  ]);
  const rows = sheet.getDataRange().getValues();
  const orders = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r[0]) continue;
    const rowDate = formatDateYMD(r[2]);
    if (dateFilter && rowDate !== dateFilter) continue;

    let parsedItems = [];
    try { parsedItems = JSON.parse(r[13] || '[]'); } catch (e) {}

    orders.push({
      id: String(r[0]),
      orderNumber: String(r[1] || ''),
      date: rowDate,
      cashierName: String(r[4] || 'Penjaga Booth'),
      customerName: String(r[5] || ''),
      totalQty: Number(r[7]) || 0,
      paymentMethod: String(r[8] || 'Tunai'),
      totalAmount: Number(r[9]) || 0,
      cashPaid: Number(r[10]) || 0,
      change: Number(r[11]) || 0,
      notes: String(r[12] || ''),
      items: parsedItems,
      createdAt: String(r[14] || new Date().toISOString())
    });
  }

  orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return orders;
}

function rebuildDailyAndMonthly(targetDate) {
  const dayOrders = readOrders(targetDate);
  const dailySheet = getOrCreateSheet(SHEET_DAILY, [
    'Tanggal', 'Hari', 'Jumlah_Orderan', 'Total_Porsi', 'Omset_Tunai',
    'Omset_QRIS', 'Total_Omset', 'Pengeluaran_Harian', 'Kas_Bersih', 'Catatan'
  ]);

  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const dayName = days[new Date(targetDate + 'T12:00:00').getDay()] || 'Hari';

  let orderCount = dayOrders.length;
  let totalPortions = 0;
  let cashRev = 0;
  let qrisRev = 0;

  dayOrders.forEach(o => {
    totalPortions += o.totalQty || 0;
    if (o.paymentMethod === 'QRIS') qrisRev += o.totalAmount || 0;
    else cashRev += o.totalAmount || 0;
  });

  const totalRev = cashRev + qrisRev;
  const rows = dailySheet.getDataRange().getValues();
  let existingRowIdx = -1;
  let existingExpense = 0;
  let existingNote = '';

  for (let i = 1; i < rows.length; i++) {
    if (formatDateYMD(rows[i][0]) === targetDate) {
      existingRowIdx = i + 1;
      existingExpense = Number(rows[i][7]) || 0;
      existingNote = String(rows[i][9] || '');
      break;
    }
  }

  const netCash = totalRev - existingExpense;
  const rowValues = [
    targetDate, dayName, orderCount, totalPortions, cashRev,
    qrisRev, totalRev, existingExpense, netCash,
    existingNote || ('Rekap ' + orderCount + ' orderan booth')
  ];

  if (existingRowIdx !== -1) {
    dailySheet.getRange(existingRowIdx, 1, 1, rowValues.length).setValues([rowValues]);
  } else if (orderCount > 0) {
    dailySheet.appendRow(rowValues);
  }

  // Rebuild Rekap_Bulanan from Rekap_Harian
  const monthlySheet = getOrCreateSheet(SHEET_MONTHLY, [
    'Bulan', 'Hari_Aktif', 'Total_Orderan', 'Total_Porsi', 'Omset_Tunai',
    'Omset_QRIS', 'Total_Omset', 'Total_Pengeluaran', 'Kas_Bersih'
  ]);
  const allDaily = dailySheet.getDataRange().getValues();
  const monthMap = {};

  for (let i = 1; i < allDaily.length; i++) {
    const dStr = formatDateYMD(allDaily[i][0]);
    if (!dStr) continue;
    const monthKey = dStr.slice(0, 7);
    if (!monthMap[monthKey]) {
      monthMap[monthKey] = { days: 0, orders: 0, portions: 0, cash: 0, qris: 0, total: 0, expense: 0, net: 0 };
    }
    const m = monthMap[monthKey];
    m.days += 1;
    m.orders += Number(allDaily[i][2]) || 0;
    m.portions += Number(allDaily[i][3]) || 0;
    m.cash += Number(allDaily[i][4]) || 0;
    m.qris += Number(allDaily[i][5]) || 0;
    m.total += Number(allDaily[i][6]) || 0;
    m.expense += Number(allDaily[i][7]) || 0;
    m.net += Number(allDaily[i][8]) || 0;
  }

  if (monthlySheet.getLastRow() > 1) {
    monthlySheet.getRange(2, 1, monthlySheet.getLastRow() - 1, 9).clearContent();
  }
  const monthKeys = Object.keys(monthMap).sort().reverse();
  monthKeys.forEach((mk, idx) => {
    const m = monthMap[mk];
    monthlySheet.getRange(idx + 2, 1, 1, 9).setValues([[
      mk, m.days, m.orders, m.portions, m.cash, m.qris, m.total, m.expense, m.net
    ]]);
  });

  return { targetDate, dayName, orderCount, totalPortions, cashRev, qrisRev, totalRev, existingExpense };
}

function doGet(e) {
  ensureAllSheets();
  const action = (e && e.parameter && e.parameter.action) || '';

  if (action === 'getConfig') {
    return jsonResponse({ data: getStateValue('config') });
  }
  if (action === 'getSales') {
    return jsonResponse({ data: getStateValue('sales') });
  }
  if (action === 'getOrders') {
    const date = (e.parameter && e.parameter.date) || '';
    return jsonResponse({ orders: readOrders(date) });
  }
  return jsonResponse({ ok: true, message: 'Kue Pancong Sheets API Active' });
}

function doPost(e) {
  ensureAllSheets();
  let body = {};
  try {
    body = JSON.parse(e.postData.contents || '{}');
  } catch (err) {
    return jsonResponse({ success: false, message: 'Invalid JSON body' });
  }

  const action = body.action || '';

  if (action === 'saveState') {
    const ok = setStateValue(body.key, body.value);
    return jsonResponse({ success: ok });
  }

  if (action === 'createOrder') {
    const p = body.payload || {};
    const items = Array.isArray(p.items) ? p.items.filter(i => (Number(i.qty) || 0) > 0) : [];
    if (items.length === 0) {
      return jsonResponse({ success: false, message: 'Pilih minimal 1 menu pesanan' });
    }

    const now = new Date();
    const orderDate = p.date || Utilities.formatDate(now, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    const timeStr = Utilities.formatDate(now, Session.getScriptTimeZone(), 'HH:mm');
    const existingToday = readOrders(orderDate);
    const orderNumber = '#' + String(existingToday.length + 1).padStart(3, '0');

    const totalQty = items.reduce((s, i) => s + (Number(i.qty) || 0), 0);
    const totalAmount = items.reduce((s, i) => s + ((Number(i.price) || 0) * (Number(i.qty) || 0)), 0);
    const paymentMethod = p.paymentMethod === 'QRIS' ? 'QRIS' : 'Tunai';
    const cashPaid = paymentMethod === 'Tunai' ? (Number(p.cashPaid) || totalAmount) : totalAmount;
    const change = paymentMethod === 'Tunai' ? Math.max(0, cashPaid - totalAmount) : 0;
    const id = 'ord-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    const createdAt = now.toISOString();
    const itemsSummary = items.map(i => i.qty + 'x ' + i.name).join(', ');

    const sheet = getOrCreateSheet(SHEET_ORDERS);
    sheet.appendRow([
      id, orderNumber, orderDate, timeStr,
      p.cashierName || 'Penjaga Booth',
      p.customerName || '',
      itemsSummary, totalQty, paymentMethod, totalAmount,
      cashPaid, change, p.notes || '', JSON.stringify(items), createdAt
    ]);

    rebuildDailyAndMonthly(orderDate);

    return jsonResponse({
      success: true,
      order: {
        id, orderNumber, date: orderDate, createdAt,
        cashierName: p.cashierName || 'Penjaga Booth',
        customerName: p.customerName || '',
        items, totalQty, totalAmount, paymentMethod, cashPaid, change,
        notes: p.notes || ''
      }
    });
  }

  if (action === 'deleteOrder') {
    const id = body.id;
    const sheet = getOrCreateSheet(SHEET_ORDERS);
    const rows = sheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(id)) {
        const orderDate = formatDateYMD(rows[i][2]);
        sheet.deleteRow(i + 1);
        if (orderDate) rebuildDailyAndMonthly(orderDate);
        return jsonResponse({ success: true });
      }
    }
    return jsonResponse({ success: false, message: 'Orderan tidak ditemukan' });
  }

  if (action === 'syncDaily') {
    const targetDate = body.date || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    const summary = rebuildDailyAndMonthly(targetDate);
    return jsonResponse({ success: summary.orderCount > 0, summary });
  }

  return jsonResponse({ success: false, message: 'Unknown action: ' + action });
}

