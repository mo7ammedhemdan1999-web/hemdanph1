/**
 * Shared report payloads — screen + print use the same numbers.
 */
(function (global) {
  'use strict';

  function formatMoney(v) {
    if (v == null || isNaN(v) || !isFinite(v)) return '0.00';
    return Math.abs(Number(v)).toFixed(2);
  }

  function getFinancialSummaryLines(summary) {
    const s = summary || {};
    const expectedProfit = (s.totalSales || 0) * 0.25;
    return [
      { key: 'sales',           label: 'المبيعات',        value: s.totalSales },
      { key: 'purchases',       label: 'المشتريات',       value: s.totalPurchases },
      { key: 'expenses',        label: 'المصروفات',       value: s.totalExpenses },
      { key: 'expected',        label: 'الربح المتوقع (25%)', value: expectedProfit, isExpected: true },
      { key: 'gross',           label: 'الربح الإجمالي',  value: s.grossProfitSellBuy },
      { key: 'net',             label: 'صافي الربح',      value: s.netProfit, highlight: true }
    ];
  }

  function renderFinancialSummaryLuxury(containerEl, summary) {
    if (!containerEl) return;
    const lines = getFinancialSummaryLines(summary);
    const cards = lines.map(function (l) {
      var cls = 'fin-lux-card';
      if (l.highlight)    cls += ' fin-lux-card--net';
      if (l.isExpected)   cls += ' fin-lux-card--expected';
      return (
        '<div class="' + cls + '">' +
        '<span class="fin-lux-label">' + l.label + '</span>' +
        '<span class="fin-lux-value">' + formatMoney(l.value) + '</span>' +
        '</div>'
      );
    }).join('');
    const rows = lines.map(function (l, i) {
      var trCls = '';
      if (l.highlight)  trCls = ' class="fin-lux-total"';
      if (l.isExpected) trCls = ' class="fin-lux-expected"';
      return (
        '<tr' + trCls + '><td>' + l.label + '</td><td class="num">' + formatMoney(l.value) + '</td></tr>'
      );
    }).join('');
    containerEl.innerHTML =
      '<div class="financial-summary-luxury">' + cards + '</div>' +
      '<div class="fin-lux-table-wrap"><table class="fin-lux-table">' +
      '<thead><tr><th>البند</th><th>القيمة</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function buildFinancialPrintContext(summary, opts) {
    const o = opts || {};
    const lines = getFinancialSummaryLines(summary);
    return {
      type: 'financial-summary',
      reportName: o.reportName || 'التقرير المالي',
      branch: o.branch,
      branchName: o.branchName,
      fromDate: o.fromDate,
      toDate: o.toDate,
      periodText: o.periodText || '',
      summary: summary,
      tableRows: lines.map(function (l) {
        return { cells: [l.label, formatMoney(l.value)], isTotal: !!l.highlight, isExpected: !!l.isExpected };
      })
    };
  }

  global.ReportBuilders = {
    formatMoney: formatMoney,
    getFinancialSummaryLines: getFinancialSummaryLines,
    renderFinancialSummaryLuxury: renderFinancialSummaryLuxury,
    buildFinancialPrintContext: buildFinancialPrintContext
  };
})(typeof window !== 'undefined' ? window : globalThis);
