(() => {
  const fmt = new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP' });
  const fmtNum = new Intl.NumberFormat('ar-EG');

  function nowStr() {
    return new Date().toLocaleString('ar-EG', { hour12: false });
  }

  function parseDate(s) {
    if (!s) return null;
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }

  function withinRange(dateStr, fromStr, toStr) {
    const d = parseDate(dateStr);
    if (!d) return false;
    const f = parseDate(fromStr);
    const t = parseDate(toStr);
    if (f && d < f) return false;
    if (t && d > t) return false;
    return true;
  }

  function getState() {
    try {
      if (window.opener && window.opener.__pharmaPrintState) return window.opener.__pharmaPrintState;
    } catch (_) {}
    return {};
  }

  function getContext() {
    try {
      if (window.opener && window.opener.__pharmaPrintContext) return window.opener.__pharmaPrintContext;
    } catch (_) {}
    return {};
  }

  function setupButtons() {
    const btnPrint = document.getElementById('btn-print');
    const btnDownload = document.getElementById('btn-download');
    if (btnPrint) btnPrint.addEventListener('click', () => window.print());
    if (btnDownload) btnDownload.addEventListener('click', () => window.print());
  }

  function setDir(state) {
    const lang = (state && state.language) || 'ar';
    const rtl = lang === 'ar';
    document.documentElement.lang = rtl ? 'ar' : 'en';
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  }

  // --- Render Helpers ---

  function renderMeta(items) {
    const container = document.getElementById('meta-container');
    if (!container) return;
    container.innerHTML = '';
    items.forEach(item => {
      const div = document.createElement('div');
      div.className = 'meta-item';
      div.innerHTML = `<span>${item.label}:</span> <strong>${item.value}</strong>`;
      container.appendChild(div);
    });
    const dateDiv = document.createElement('div');
    dateDiv.className = 'meta-item';
    dateDiv.innerHTML = `<span>تاريخ الطباعة:</span> <strong>${nowStr()}</strong>`;
    container.appendChild(dateDiv);
  }

  function generateQR(){}

  /** يولّد رقم مرجع فريد للمستند + يعبئ تاريخ الإصدار والتذييل — هوية مستند رسمي */
  function renderDocumentMeta(ctx, branchName) {
    const now = new Date();
    const refNo = 'RPT-' + now.getFullYear() +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0') + '-' +
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0') +
      String(now.getSeconds()).padStart(2, '0');

    const refEl = document.getElementById('report-ref-no');
    if (refEl) refEl.textContent = refNo;

    const issuedEl = document.getElementById('report-issued-date');
    if (issuedEl) issuedEl.textContent = now.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

    const footerBranchEl = document.getElementById('report-footer-branch');
    if (footerBranchEl) footerBranchEl.textContent = branchName ? ('الفرع: ' + branchName) : '';

    const footerDateEl = document.getElementById('report-footer-datetime');
    if (footerDateEl) footerDateEl.textContent = nowStr();
  }

  function renderKPIs(mainCards, miniCards = []) {
    const container = document.getElementById('kpi-container');
    if (!container) return;
    container.innerHTML = '';

    if (mainCards.length > 0) {
      const section = document.createElement('section');
      section.className = 'report-section';
      section.innerHTML = '<h3 class="section-title-bar">ملخص التقرير</h3>';
      
      const grid = document.createElement('div');
      grid.className = 'kpi-grid';
      
      mainCards.forEach(card => {
        const div = document.createElement('div');
        div.className = `kpi-card kpi-${card.color || 'blue'}`;
        div.innerHTML = `
          <div class="kpi-label">${card.label}</div>
          <div class="kpi-value">${card.value}</div>
        `;
        grid.appendChild(div);
      });
      section.appendChild(grid);

      if (miniCards.length > 0) {
        const miniGrid = document.createElement('div');
        miniGrid.className = 'mini-grid';
        miniCards.forEach(card => {
          const div = document.createElement('div');
          div.className = 'mini-card';
          div.innerHTML = `
            <div class="mini-label">${card.label}</div>
            <div class="mini-value">${card.value}</div>
          `;
          miniGrid.appendChild(div);
        });
        section.appendChild(miniGrid);
      }
      container.appendChild(section);
    }
  }

  function renderTable(title, headers, rows) {
    const container = document.getElementById('table-container');
    if (!container) return;
    container.innerHTML = '';

    const section = document.createElement('section');
    section.className = 'report-section table-section';
    if (title) {
      section.innerHTML = `<h3 class="section-title-bar">${title}</h3>`;
    }

    const responsive = document.createElement('div');
    responsive.className = 'table-responsive';

    const table = document.createElement('table');
    table.className = 'report-table';

    // Header
    const thead = document.createElement('thead');
    const trHead = document.createElement('tr');
    headers.forEach(h => {
      const th = document.createElement('th');
      th.textContent = h;
      trHead.appendChild(th);
    });
    thead.appendChild(trHead);
    table.appendChild(thead);

    // Body
    const tbody = document.createElement('tbody');
    rows.forEach(row => {
      const tr = document.createElement('tr');
      if (row.isTotal) tr.classList.add('total-row');
      if (row.isExpected) tr.classList.add('expected-row');
      row.cells.forEach((cell, idx) => {
        const td = document.createElement('td');
        td.innerHTML = cell; // Allow HTML for formatting
        if (row.redIndex === idx) td.className = 'remaining-red';
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);

    responsive.appendChild(table);
    section.appendChild(responsive);
    container.appendChild(section);
  }

  function renderGenericHTML(html) {
    const container = document.getElementById('table-container');
    if (container) {
      container.innerHTML = `<section class="report-section"><h3 class="section-title-bar">بيانات التقرير</h3>${html}</section>`;
    }
  }

  function updateCoverPage(){}

  function renderAllBranchesAnalysisReport(ctx) {
    const k = ctx.kpis || {};
    renderMeta([
      { label: 'الفرع / الفروع', value: ctx.branch || '—' },
      { label: 'الفترة', value: ctx.periodText || '—' }
    ]);
    renderKPIs([
      { label: 'المبيعات', value: k.sales || '0.00', color: 'blue' },
      { label: 'المشتريات', value: k.purchases || '0.00', color: 'orange' },
      { label: 'المصروفات', value: k.expenses || '0.00', color: 'orange' },
      { label: 'الربح الصافي (' + (k.netPct || '0%') + ')', value: k.netProfit || '0.00', color: 'green' },
      { label: 'الربح الإجمالي (' + (k.grossPct || '0%') + ')', value: k.grossProfit || '0.00', color: 'green' },
      { label: 'الربح بعد الجرد (' + (k.gpPct || '0%') + ')', value: k.gp || '0.00', color: 'green' }
    ]);
    const rows = (ctx.tableRows || []).map(function(r) {
      return { cells: [r.label || '—', r.totalSales || '0.00', r.totalPurchases || '0.00', r.totalExpenses || '0.00', r.netProfit || '0.00', r.marginPct || '0.00%'] };
    });
    renderTable('البيانات حسب الفترة (شهري)', ['الفترة', 'المبيعات', 'المشتريات', 'المصروفات', 'الربح الصافي', 'نسبة الربح'], rows);
  }

  function renderAllBranchesMonthsCompareReport(ctx) {
    renderMeta([
      { label: 'الفرع / الفروع', value: ctx.branch || '—' },
      { label: 'الفترة', value: ctx.periodText || '—' },
      { label: 'التجميع', value: ctx.groupByLabel || 'شهري' }
    ]);
    const rows = (ctx.tableRows || []).map(function(r) {
      return { cells: [r.label || '—', r.totalSales || '0.00', r.totalPurchases || '0.00', r.totalExpenses || '0.00', r.netProfit || '0.00', r.marginPct || '0.00%'] };
    });
    const tot = ctx.totals || {};
    if (tot.totalSales !== undefined) {
      rows.push({ cells: ['الإجمالي', tot.totalSales || '0.00', tot.totalPurchases || '0.00', tot.totalExpenses || '0.00', tot.totalProfit || '0.00', tot.totalMarginPct || '0.00%'], isTotal: true });
    }
    renderTable('مقارنة الفترات', ['الفترة', 'المبيعات', 'المشتريات', 'المصروفات', 'الربح الصافي', 'نسبة الربح'], rows);
  }

  function renderHomeExpensesReport(ctx) {
    renderMeta([
      { label: 'الفرع', value: ctx.branch === 'HOME' ? 'المنزل' : (ctx.branch || '—') },
      { label: 'الفترة', value: ctx.periodText || '—' },
      { label: 'المستفيد', value: ctx.beneficiaryLabel || 'الكل' }
    ]);
    renderKPIs([
      { label: 'إجمالي المصروفات', value: fmt.format(Number(ctx.total || 0)), color: 'green' },
      { label: 'عدد السجلات', value: String(ctx.count || 0), color: 'blue' }
    ]);
    const tableRows = ctx.tableRows || [];
    const rows = tableRows.map(function(r) {
      return { cells: [r.date || '—', r.beneficiary || '—', r.amount || '0.00', r.note || '—'] };
    });
    if (rows.length === 0) {
      rows.push({ cells: ['لا توجد مصروفات في هذه الفترة', '—', '—', '—'] });
    } else if (ctx.total !== undefined) {
      rows.push({ cells: ['الإجمالي', '—', ctx.total || '0.00', '—'], isTotal: true });
    }
    renderTable('كشف مصروفات البيت', ['التاريخ', 'المستفيد', 'المبلغ', 'ملاحظات'], rows);
  }

  // --- Report Type Logic ---

  function renderSupplierReport(ctx, state) {
    const supplier = (state.suppliers || []).find(s => String(s.id) === String(ctx.supplierId));
    const branch = ctx.branch || state.currentBranch || '';
    const fromDate = ctx.fromDate || '';
    const toDate = ctx.toDate || '';

    // Meta
    renderMeta([
      { label: 'المورد', value: supplier ? supplier.name : '—' },
      { label: 'رقم المورد', value: supplier ? supplier.id : '—' },
      { label: 'الهاتف', value: supplier ? supplier.phone : '—' },
      { label: 'الفرع', value: branch }
    ]);

    // Data
    const purchases = (state.purchases || [])
      .filter(p => String(p.supplierId) === String(ctx.supplierId))
      .filter(p => p.branch === branch)
      .filter(p => withinRange(p.date, fromDate, toDate));

    const payments = (state.cashMoves || [])
      .filter(c => (c.type === 'supplierPayment' || c.type === 'SupplierPayment'))
      .filter(c => String(c.supplierId) === String(ctx.supplierId))
      .filter(c => c.branch === branch)
      .filter(c => withinRange(c.date, fromDate, toDate));

    let invTotal = 0, retTotal = 0, paidTotal = 0;
    purchases.forEach(p => { if (p.kind === 'invoice') invTotal += Number(p.amount||0); else retTotal += Number(p.amount||0); });
    payments.forEach(c => { paidTotal += Number(c.amount||0); });
    
    const opening = supplier ? Number(supplier.opening || 0) : 0;
    const netPurch = invTotal - retTotal;
    const debt = opening + netPurch - paidTotal;

    // KPIs
    renderKPIs([
      { label: 'إجمالي المديونية', value: fmt.format(debt), color: 'red' },
      { label: 'إجمالي المشتريات', value: fmt.format(netPurch), color: 'orange' },
      { label: 'إجمالي المدفوعات', value: fmt.format(paidTotal), color: 'green' }
    ], [
      { label: 'عدد الفواتير', value: purchases.filter(p => p.kind === 'invoice').length },
      { label: 'فواتير آجلة', value: purchases.filter(p => p.kind === 'invoice' && p.paytype === 'credit').length },
      { label: 'فواتير مكتملة', value: purchases.filter(p => p.kind === 'invoice' && p.paytype === 'cash').length }
    ]);

    // Table
    purchases.sort((a,b) => String(a.date||'').localeCompare(String(b.date||'')));
    const rows = purchases.map(p => {
      const amt = Number(p.amount||0);
      const isReturn = p.kind !== 'invoice';
      const remaining = (p.kind === 'invoice' && p.paytype === 'credit') ? amt : 0;
      return {
        cells: [
          p.date || '',
          p.id || '',
          p.kind === 'invoice' ? 'فاتورة' : 'مرتجع',
          p.paytype === 'cash' ? 'نقدي' : (p.paytype === 'credit' ? 'آجل' : '—'),
          isReturn ? `<span class="amount-negative">${fmt.format(-amt)}</span>` : fmt.format(amt),
          fmt.format(remaining)
        ],
        redIndex: 5 // Remaining column
      };
    });

    renderTable('حركات المورد', ['التاريخ', 'رقم المستند', 'النوع', 'الدفع', 'المبلغ', 'المتبقي'], rows);
  }

  function renderInvoice(ctx, state) {
    let record, typeLabel, items = [];
    
    if (ctx.invoiceType === 'sale') {
      record = (state.sales || []).find(s => String(s.id) === String(ctx.invoiceId));
      typeLabel = 'فاتورة بيع';
    } else {
      record = (state.purchases || []).find(p => String(p.id) === String(ctx.invoiceId));
      typeLabel = 'فاتورة شراء';
    }

    if (!record) {
      renderGenericHTML('<div class="error">Invoice not found</div>');
      return;
    }

    const branch = record.branch || state.currentBranch || '—';
    const amount = Number(record.amount || 0);

    renderMeta([
      { label: 'نوع الفاتورة', value: typeLabel },
      { label: 'رقم الفاتورة', value: record.id },
      { label: 'التاريخ', value: record.date },
      { label: 'الفرع', value: branch }
    ]);

    // Simple KPIs for single invoice
    renderKPIs([
      { label: 'إجمالي الفاتورة', value: fmt.format(amount), color: 'green' }
    ]);

    // Items Table (if items exist, otherwise description)
    const rows = [];
    if (record.notes) {
      rows.push({ cells: ['ملاحظات', record.notes] });
    }
    rows.push({ cells: ['الإجمالي', fmt.format(amount)] });

    renderTable('تفاصيل الفاتورة', ['البيان', 'القيمة'], rows);
  }

  function num(v) { return Number(v) || 0; }

  function supplierName(state, id) {
    const s = (state.suppliers || []).find(x => String(x.id) === String(id));
    return s ? s.name : '—';
  }

  function renderDashboardSuppliersReport(ctx) {
    const branchName = ctx.branchName || ctx.branch || '—';
    renderMeta([
      { label: 'الفرع', value: branchName },
      { label: 'الفترة', value: ctx.periodText || '—' }
    ]);
    const rows = ctx.tableRows || [];
    renderTable(
      'تحليل الموردين للفترة المحددة',
      ['اسم المورد', 'أول المدة', 'مشتريات الفترة', 'تسديدات الفترة', 'مرتجعات الفترة', 'الرصيد المتبقي'],
      rows
    );
  }

  function renderFinancialSummaryReport(ctx, state) {
    const summary = ctx.summary || {};
    const branchName = ctx.branchName || ctx.branch || state.currentBranch || '—';
    const expectedProfit = (summary.totalSales || 0) * 0.25;
    renderMeta([
      { label: 'الفرع', value: branchName },
      { label: 'الفترة', value: ctx.periodText || '—' }
    ]);
    const lines = [
      { label: 'المبيعات', value: summary.totalSales },
      { label: 'المشتريات', value: summary.totalPurchases },
      { label: 'المصروفات', value: summary.totalExpenses },
      { label: 'الربح المتوقع (25% من المبيعات)', value: expectedProfit, expected: true },
      { label: 'الربح الإجمالي', value: summary.grossProfitSellBuy },
      { label: 'صافي الربح', value: summary.netProfit, highlight: true }
    ];
    renderKPIs([
      { label: 'المبيعات', value: fmt.format(summary.totalSales), color: 'blue' },
      { label: 'المشتريات', value: fmt.format(summary.totalPurchases), color: 'blue' },
      { label: 'الربح المتوقع (25%)', value: fmt.format(expectedProfit), color: 'gold' }
    ]);
    const rows = lines.map(l => ({
      cells: [l.label, fmt.format(l.value)],
      isTotal: !!l.highlight,
      isExpected: !!l.expected
    }));
    renderTable('التقرير المالي', ['البند', 'القيمة'], rows);
  }

  function renderSalesReport(ctx, state) {
    const branch = ctx.branch || state.currentBranch || '';
    const from = ctx.fromDate;
    const to = ctx.toDate;
    const mode = ctx.mode || 'detail';
    renderMeta([
      { label: 'الفرع', value: branch },
      { label: 'الفترة', value: ctx.periodText || '—' },
      { label: 'العرض', value: mode === 'daily' ? 'يومي' : (mode === 'monthly' ? 'شهري' : 'تفصيلي') }
    ]);
    const list = (state.sales || []).filter(s => s && s.branch === branch && withinRange(s.date, from, to));
    let rows = [];
    let total = 0;
    if (mode === 'daily') {
      const groups = {};
      list.forEach(s => { groups[s.date] = (groups[s.date] || 0) + num(s.amount); });
      Object.keys(groups).sort().forEach(d => {
        total += groups[d];
        rows.push({ cells: [d, fmt.format(groups[d]), 'إجمالي يومي', ''] });
      });
      renderTable('تقرير المبيعات', ['التاريخ', 'المبلغ', 'البيان', ''], rows);
    } else if (mode === 'monthly') {
      const groups = {};
      list.forEach(s => {
        if (!s.date) return;
        const ym = s.date.slice(0, 7);
        groups[ym] = (groups[ym] || 0) + num(s.amount);
      });
      Object.keys(groups).sort().forEach(m => {
        total += groups[m];
        rows.push({ cells: [m, fmt.format(groups[m]), 'إجمالي شهري', ''] });
      });
      renderTable('تقرير المبيعات', ['الشهر', 'المبلغ', 'البيان', ''], rows);
    } else {
      list.sort((a, b) => String(a.date).localeCompare(String(b.date)));
      rows = list.map(s => {
        total += num(s.amount);
        return { cells: [s.date, s.id, fmt.format(s.amount), s.notes || ''] };
      });
      renderTable('تقرير المبيعات', ['التاريخ', 'رقم الفاتورة', 'المبلغ', 'ملاحظات'], rows);
    }
    renderKPIs([
      { label: 'إجمالي المبيعات', value: fmt.format(total), color: 'green' },
      { label: 'عدد العمليات', value: list.length, color: 'orange' },
      { label: 'الربح المتوقع (25%)', value: fmt.format(total * 0.25), color: 'gold' }
    ]);
  }

  function renderPurchReport(ctx, state) {
    const branch = ctx.branch || state.currentBranch || '';
    const from = ctx.fromDate;
    const to = ctx.toDate;
    const mode = ctx.mode || 'detail';
    const supId = ctx.supplierId && String(ctx.supplierId).trim() ? ctx.supplierId : null;
    renderMeta([
      { label: 'الفرع', value: branch },
      { label: 'الفترة', value: ctx.periodText || '—' },
      { label: 'المورد', value: supId ? supplierName(state, supId) : 'الكل' }
    ]);
    const base = (state.purchases || [])
      .filter(p => p && p.branch === branch && withinRange(p.date, from, to))
      .filter(p => !supId || String(p.supplierId) === String(supId));
    let rows = [];
    let totalNet = 0;
    if (mode === 'daily') {
      const groups = {};
      base.forEach(p => {
        if (!p.date) return;
        if (!groups[p.date]) groups[p.date] = { inv: 0, ret: 0 };
        if (p.kind === 'invoice') groups[p.date].inv += num(p.amount);
        else groups[p.date].ret += num(p.amount);
      });
      Object.keys(groups).sort().forEach(d => {
        const net = groups[d].inv - groups[d].ret;
        totalNet += net;
        rows.push({ cells: [d, fmt.format(groups[d].inv), fmt.format(groups[d].ret), fmt.format(net)] });
      });
      renderTable('تقرير المشتريات', ['التاريخ', 'فواتير', 'مرتجعات', 'الصافي'], rows);
    } else if (mode === 'monthly') {
      const groups = {};
      base.forEach(p => {
        if (!p.date) return;
        const ym = p.date.slice(0, 7);
        if (!groups[ym]) groups[ym] = { inv: 0, ret: 0 };
        if (p.kind === 'invoice') groups[ym].inv += num(p.amount);
        else groups[ym].ret += num(p.amount);
      });
      Object.keys(groups).sort().forEach(m => {
        const net = groups[m].inv - groups[m].ret;
        totalNet += net;
        rows.push({ cells: [m, fmt.format(groups[m].inv), fmt.format(groups[m].ret), fmt.format(net)] });
      });
      renderTable('تقرير المشتريات', ['الشهر', 'فواتير', 'مرتجعات', 'الصافي'], rows);
    } else {
      const groups = {};
      base.forEach(p => {
        if (!p.date) return;
        const key = p.date + '|' + String(p.supplierId || '');
        if (!groups[key]) groups[key] = { date: p.date, supplierId: p.supplierId, inv: 0, ret: 0 };
        if (p.kind === 'invoice') groups[key].inv += num(p.amount);
        else groups[key].ret += num(p.amount);
      });
      Object.values(groups).sort((a, b) => a.date.localeCompare(b.date)).forEach(g => {
        const net = g.inv - g.ret;
        totalNet += net;
        rows.push({
          cells: [g.date, supplierName(state, g.supplierId), fmt.format(g.inv), fmt.format(g.ret), fmt.format(net)]
        });
      });
      renderTable('تقرير المشتريات', ['التاريخ', 'المورد', 'فواتير', 'مرتجعات', 'الصافي'], rows);
    }
    renderKPIs([
      { label: 'صافي المشتريات', value: fmt.format(totalNet), color: 'orange' },
      { label: 'عدد الحركات', value: base.length, color: 'blue' }
    ]);
  }

  function renderPurchReturnsReport(ctx, state) {
    const branch = ctx.branch || state.currentBranch || '';
    const from = ctx.fromDate;
    const to = ctx.toDate;
    const supId = ctx.supplierId && String(ctx.supplierId).trim() ? ctx.supplierId : null;
    renderMeta([
      { label: 'الفرع', value: branch },
      { label: 'الفترة', value: ctx.periodText || '—' },
      { label: 'المورد', value: supId ? supplierName(state, supId) : 'الكل' }
    ]);
    const list = (state.purchases || [])
      .filter(p => p && p.branch === branch && p.kind === 'return' && withinRange(p.date, from, to))
      .filter(p => !supId || String(p.supplierId) === String(supId))
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
    let total = 0;
    const rows = list.map(p => {
      total += num(p.amount);
      return { cells: [p.date, p.id, supplierName(state, p.supplierId), fmt.format(p.amount), p.notes || ''] };
    });
    renderKPIs([
      { label: 'إجمالي المرتجعات', value: fmt.format(total), color: 'orange' },
      { label: 'عدد المرتجعات', value: list.length, color: 'blue' }
    ]);
    renderTable('مرتجعات المشتريات', ['التاريخ', 'رقم', 'المورد', 'المبلغ', 'ملاحظات'], rows);
  }

  function renderSimpleList(ctx, state, listType) {
    const branch = ctx.branch || state.currentBranch || '';
    const from = ctx.fromDate;
    const to = ctx.toDate;

    renderMeta([
      { label: 'الفرع', value: branch },
      { label: 'الفترة', value: ctx.periodText || '—' }
    ]);

    let data = [];
    let total = 0;
    let headers = [];
    let rowMapper = null;

    if (listType === 'sales') {
      return renderSalesReport(ctx, state);
    } else if (listType === 'purchases') {
      return renderPurchReport(ctx, state);
    } else if (listType === 'expenses') {
      data = (state.cashMoves || [])
        .filter(c => c.branch === branch && withinRange(c.date, from, to) && (c.type === 'operatingExpense' || c.type === 'Expense'));
      headers = ['التاريخ', 'البند', 'المبلغ', 'ملاحظات'];
      rowMapper = c => ({
        cells: [c.date, c.expenseCategory || 'مصروف', fmt.format(c.amount), c.notes || '']
      });
      total = data.reduce((a, c) => a + Number(c.amount||0), 0);
    }

    renderKPIs([
      { label: 'إجمالي المبلغ', value: fmt.format(total), color: 'green' },
      { label: 'عدد العمليات', value: data.length, color: 'orange' }
    ]);

    data.sort((a,b) => String(a.date).localeCompare(String(b.date)));
    const rows = data.map(rowMapper);
    renderTable('العمليات', headers, rows);
  }

  // --- Main Execution ---

  function buildReport() {
    const state = getState();
    setDir(state);
    const ctx = getContext();
    
    const title = ctx.reportName || ctx.title || 'Report';
    const titleEl = document.getElementById('report-title');
    if(titleEl) titleEl.textContent = title;
    const branchName = ctx.branchName || (ctx.branch === 'HOME' ? 'المنزل' : ctx.branch) || (state.currentBranch || '—');

    updateCoverPage();
    generateQR();
    renderDocumentMeta(ctx, branchName);

    // Routing
    if (ctx.type === 'supplier') {
      renderSupplierReport(ctx, state);
    } else if (ctx.type === 'invoice') {
      renderInvoice(ctx, state);
    } else if (ctx.type === 'dashboard-suppliers') {
      renderDashboardSuppliersReport(ctx);
    } else if (ctx.type === 'financial-summary') {
      renderFinancialSummaryReport(ctx, state);
    } else if (ctx.type === 'sales-report') {
      renderSalesReport(ctx, state);
    } else if (ctx.type === 'purch-report') {
      renderPurchReport(ctx, state);
    } else if (ctx.type === 'purch-returns-report') {
      renderPurchReturnsReport(ctx, state);
    } else if (ctx.type === 'expenses-report') {
      renderSimpleList(ctx, state, 'expenses');
    } else if (ctx.type === 'all-branches') {
      renderAllBranches(ctx, state);
    } else if (ctx.type === 'all-branches-analysis') {
      renderAllBranchesAnalysisReport(ctx);
    } else if (ctx.type === 'all-branches-months-compare') {
      renderAllBranchesMonthsCompareReport(ctx);
    } else if (ctx.type === 'home-expenses-report') {
      renderHomeExpensesReport(ctx);
    } else if (ctx.type === 'profit-report') {
      renderMeta([{ label: 'الفرع', value: branchName }, { label: 'الفترة', value: ctx.periodText || '—' }]);
      renderGenericHTML(ctx.html || '');
    } else if (ctx.html) {
      renderMeta([{ label: 'الفرع', value: branchName }, { label: 'الفترة', value: ctx.periodText || '—' }]);
      renderGenericHTML(ctx.html);
    } else {
      renderMeta([{ label: 'الفرع', value: branchName }, { label: 'الفترة', value: ctx.periodText || '—' }]);
      renderGenericHTML('');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupButtons();
    buildReport();
  });
  function renderAllBranches(ctx, state){
    const ids = Array.isArray(ctx.branchIds) ? ctx.branchIds.filter(b=>b&&b!=='HOME') : (state.branches||[]).filter(b=>b!=='HOME');
    const from = ctx.fromDate || '';
    const to = ctx.toDate || '';
    let totalSales=0, totalPurchases=0, totalExpenses=0, totalTransfers=0, totalStock=0;
    ids.forEach(b=>{
      const sales = (state.sales||[]).filter(s=>s.branch===b && withinRange(s.date, from, to)).reduce((a,s)=>a+Number(s.amount||0),0);
      const purchases = (state.purchases||[]).filter(p=>p.branch===b && withinRange(p.date, from, to) && p.kind==='invoice').reduce((a,p)=>a+Number(p.amount||0),0);
      const expenses = (state.cashMoves||[]).filter(c=>c.branch===b && withinRange(c.date, from, to) && (c.type==='operatingExpense'||c.type==='Expense')).reduce((a,c)=>a+Number(c.amount||0),0);
      const ext = (state.cashMoves||[]).filter(c=>c.branch===b && withinRange(c.date, from, to) && c.type==='transferToHome').reduce((a,c)=>a+Number(c.amount||0),0);
      totalSales+=sales; totalPurchases+=purchases; totalExpenses+=expenses; totalTransfers+=ext;
    });
    const gross = totalSales - totalPurchases;
    const net = gross - totalExpenses;
    const remaining = net - totalTransfers;
    const expectedProfit = totalSales * 0.25;
    renderMeta([{label:'الفروع',value: ctx.branch==='ALL'?'جميع الفروع':(ctx.branch||'—')},{label:'الفترة',value: ctx.periodText||'—'}]);
    renderKPIs([
      {label:'إجمالي المبيعات', value: fmt.format(totalSales), color:'green'},
      {label:'إجمالي المشتريات', value: fmt.format(totalPurchases), color:'orange'},
      {label:'إجمالي المصروفات', value: fmt.format(totalExpenses), color:'orange'},
      {label:'الربح المتوقع (25%)', value: fmt.format(expectedProfit), color:'gold'},
      {label:'صافي الربح', value: fmt.format(net), color:'green'}
    ],[
      {label:'التحويلات للخارج', value: fmt.format(totalTransfers)},
      {label:'الربح المتبقي', value: fmt.format(remaining)}
    ]);
    const supp = aggregateSuppliers(state, ids, from, to);
    const rows = supp.map(r=>({
      cells:[r.supplierName, r.openingBalance.toFixed(2), r.purchases.toFixed(2), r.payments.toFixed(2), r.returns.toFixed(2), r.remaining.toFixed(2)],
      redIndex:5
    }));
    renderTable('ملخص الموردين (جميع الفروع)', ['اسم المورد','أول المدة','مشتريات الفترة','تسديدات الفترة','مرتجعات الفترة','الرصيد المتبقي'], rows);
  }
  function aggregateSuppliers(state, branchIds, fromDate, toDate){
    const branches = Array.isArray(branchIds)?branchIds:[branchIds];
    const bs = branches.filter(b=>b&&b!=='HOME');
    const suppliers = (state.suppliers||[]).filter(s=>bs.includes(String(s.branchId||'').trim()));
    const purchases = (state.purchases||[]).filter(p=>bs.includes(String(p.branch||'').trim()));
    const payments = (state.cashMoves||[]).filter(c=>bs.includes(String(c.branch||'').trim()) && (c.type==='supplierPayment'||c.type==='SupplierPayment'));
    const f = fromDate||''; const t = toDate||'';
    const map = new Map();
    suppliers.forEach(s=>{
      const key = String(s.name||'').toLowerCase().trim();
      if(!map.has(key)) map.set(key,{supplierName:s.name||'—',openingBalance:0,purchases:0,payments:0,returns:0,remaining:0});
      const agg = map.get(key);
      const prevPurch = purchases.filter(p=>String(p.supplierId||'')===String(s.id) && String(p.branch||'').trim()===String(s.branchId||'').trim() && (!f || String(p.date)<f));
      const prevNet = prevPurch.reduce((a,p)=>a + (p.kind==='invoice'?Number(p.amount||0):-Number(p.amount||0)),0);
      const prevPay = payments.filter(c=>String(c.supplierId||'')===String(s.id) && String(c.branch||'').trim()===String(s.branchId||'').trim() && (!f || String(c.date)<f)).reduce((a,c)=>a+Number(c.amount||0),0);
      const opening = Number(s.opening||0) + prevNet - prevPay;
      const purIn = purchases.filter(p=>String(p.supplierId||'')===String(s.id) && String(p.branch||'').trim()===String(s.branchId||'').trim() && p.kind==='invoice' && withinRange(p.date,f,t)).reduce((a,p)=>a+Number(p.amount||0),0);
      const retIn = purchases.filter(p=>String(p.supplierId||'')===String(s.id) && String(p.branch||'').trim()===String(s.branchId||'').trim() && p.kind==='return' && withinRange(p.date,f,t)).reduce((a,p)=>a+Number(p.amount||0),0);
      const payIn = payments.filter(c=>String(c.supplierId||'')===String(s.id) && String(c.branch||'').trim()===String(s.branchId||'').trim() && withinRange(c.date,f,t)).reduce((a,c)=>a+Number(c.amount||0),0);
      const rem = opening + purIn - payIn - retIn;
      agg.openingBalance += opening; agg.purchases += purIn; agg.payments += payIn; agg.returns += retIn; agg.remaining += rem;
    });
    return Array.from(map.values()).sort((a,b)=>String(a.supplierName||'').localeCompare(String(b.supplierName||'')));
  }
})();
