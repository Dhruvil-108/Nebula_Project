const PDFDocument = require('pdfkit');

class AnalyticsExportService {
  /**
   * Escape and format CSV cell
   */
  escapeCsv(val) {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  }

  /**
   * Generates CSV string based on module data
   */
  generateCsv(moduleName, data = {}) {
    const lines = [];

    switch (moduleName) {
      case 'crm': {
        lines.push('Stage,Deals Count,Total Value,Weighted Value');
        (data.stages || []).forEach((s) => {
          lines.push([
            this.escapeCsv(s.stage),
            s.count || 0,
            s.value || 0,
            s.weightedValue || 0,
          ].join(','));
        });
        lines.push('');
        lines.push('Sales Leaderboard');
        lines.push('Representative,Deals Won,Closed Revenue');
        (data.leaderboard || []).forEach((l) => {
          lines.push([
            this.escapeCsv(l.repName),
            l.dealsWon || 0,
            l.closedValue || 0,
          ].join(','));
        });
        break;
      }

      case 'recruitment': {
        lines.push('Funnel Stage,Candidate Count,Conversion Rate %');
        (data.funnel || []).forEach((f) => {
          lines.push([
            this.escapeCsv(f.stage),
            f.count || 0,
            f.conversionPct || 0,
          ].join(','));
        });
        lines.push('');
        lines.push('Sourcing Channel ROI');
        lines.push('Source,Total Candidates,Hired Count,Hire Rate %');
        (data.sourcingRoi || []).forEach((s) => {
          lines.push([
            this.escapeCsv(s.source),
            s.candidates || 0,
            s.hired || 0,
            s.hireRatePct || 0,
          ].join(','));
        });
        break;
      }

      case 'expenses': {
        lines.push('Claim Status,Count,Total Amount');
        (data.claimStatuses || []).forEach((cs) => {
          lines.push([
            this.escapeCsv(cs.status),
            cs.count || 0,
            cs.total || 0,
          ].join(','));
        });
        lines.push('');
        lines.push('Top Expense Categories');
        lines.push('Category,Items Count,Total Amount');
        (data.categories || []).forEach((c) => {
          lines.push([
            this.escapeCsv(c.name),
            c.itemsCount || 0,
            c.totalAmount || 0,
          ].join(','));
        });
        break;
      }

      case 'inventory': {
        lines.push('Classification (ABC-XYZ),SKU Count,Total Valuation');
        (data.abcXyzDistribution || []).forEach((item) => {
          lines.push([
            this.escapeCsv(item.class),
            item.count || 0,
            item.valuation || 0,
          ].join(','));
        });
        lines.push('');
        lines.push('Supplier OTIF Compliance');
        lines.push('Supplier Name,Total Orders,Total Spend,OTIF Rate %');
        (data.suppliersOtif || []).forEach((s) => {
          lines.push([
            this.escapeCsv(s.supplierName),
            s.totalOrders || 0,
            s.totalSpend || 0,
            s.otifRate ? s.otifRate.toFixed(1) : 100,
          ].join(','));
        });
        break;
      }

      case 'hrms': {
        lines.push('Department,Active Headcount');
        (data.departmentDistribution || []).forEach((d) => {
          lines.push([
            this.escapeCsv(d.departmentName),
            d.count || 0,
          ].join(','));
        });
        lines.push('');
        lines.push('Attendance Status,Count,Total Minutes Worked');
        (data.attendanceBreakdown || []).forEach((a) => {
          lines.push([
            this.escapeCsv(a.status),
            a.count || 0,
            a.totalMinutes || 0,
          ].join(','));
        });
        break;
      }

      case 'ai': {
        lines.push('AI Token Consumption by Module');
        lines.push('Module,Runs,Input Tokens,Output Tokens,Total Tokens,Cost (USD),Cost (INR),Avg Latency (ms)');
        (data.byModule || []).forEach((m) => {
          lines.push([
            this.escapeCsv(m.moduleLabel || m.module),
            m.runs || 0,
            m.promptTokens || 0,
            m.completionTokens || 0,
            m.tokens || 0,
            `$${(m.costUsd || 0).toFixed(4)}`,
            `Rs ${(m.costInr || 0).toFixed(2)}`,
            m.avgLatency || 0,
          ].join(','));
        });
        lines.push('');
        lines.push('AI Token Consumption by User Account');
        lines.push('User Name,Email,Role,Invocations,Input Tokens,Output Tokens,Total Tokens,Cost (USD),Cost (INR)');
        (data.userConsumption || []).forEach((u) => {
          lines.push([
            this.escapeCsv(u.userName),
            this.escapeCsv(u.userEmail),
            this.escapeCsv(u.userRole),
            u.runs || 0,
            u.promptTokens || 0,
            u.completionTokens || 0,
            u.tokens || 0,
            `$${(u.costUsd || 0).toFixed(4)}`,
            `Rs ${(u.costInr || 0).toFixed(2)}`,
          ].join(','));
        });
        lines.push('');
        lines.push('Detailed AI Invocations Audit Log');
        lines.push('Module,Feature / Task,User Name,User Email,User Role,Input Tokens,Output Tokens,Total Tokens,Cost (USD),Cost (INR),Latency (ms),Status,Timestamp');
        (data.auditRuns || []).forEach((r) => {
          lines.push([
            this.escapeCsv(r.moduleLabel || r.module),
            this.escapeCsv(r.featureName || r.task),
            this.escapeCsv(r.user?.name || ''),
            this.escapeCsv(r.user?.email || ''),
            this.escapeCsv(r.user?.role || ''),
            r.inputTokens || 0,
            r.outputTokens || 0,
            r.totalTokens || 0,
            `$${(r.costUsd || 0).toFixed(6)}`,
            `Rs ${(r.costInr || 0).toFixed(4)}`,
            r.latencyMs || 0,
            r.status || 'success',
            r.createdAt || '',
          ].join(','));
        });
        break;
      }

      default: {
        lines.push('KPI Metric,Value');
        const kpis = data.kpis || {};
        Object.entries(kpis).forEach(([k, v]) => {
          lines.push([this.escapeCsv(k), this.escapeCsv(v)].join(','));
        });
      }
    }

    return lines.join('\r\n');
  }

  /**
   * Generates a PDF buffer using PDFKit
   */
  async generatePdf({ organizationName = 'Nebula Enterprise', title = 'Executive Analytics Report', data = {} }) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margin: 40,
          info: {
            Title: title,
            Author: organizationName,
            Subject: 'Executive Analytics Summary',
            Creator: 'Nebula HUB Analytics Engine',
          },
        });

        const buffers = [];
        doc.on('data', (chunk) => buffers.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(buffers)));
        doc.on('error', (err) => reject(err));

        // Header
        doc
          .fillColor('#ff7a59')
          .fontSize(20)
          .font('Helvetica-Bold')
          .text(organizationName, 40, 40);

        doc
          .fillColor('#334155')
          .fontSize(14)
          .font('Helvetica')
          .text(title, 40, 70);

        doc
          .fillColor('#64748b')
          .fontSize(10)
          .text(`Generated: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} (Asia/Kolkata)`, 40, 90);

        doc.moveTo(40, 110).lineTo(555, 110).strokeColor('#e2e8f0').stroke();

        // KPIs Section
        doc.fillColor('#0f172a').fontSize(14).font('Helvetica-Bold').text('Executive Key Performance Indicators', 40, 130);

        let y = 160;
        const kpis = data.kpis || {};
        const entries = Object.entries(kpis);

        for (let i = 0; i < entries.length; i += 2) {
          const [k1, v1] = entries[i];
          const second = entries[i + 1];

          doc.fillColor('#475569').fontSize(10).font('Helvetica-Bold').text(k1.toUpperCase(), 40, y);
          doc.fillColor('#0f172a').fontSize(12).font('Helvetica').text(String(v1), 40, y + 14);

          if (second) {
            const [k2, v2] = second;
            doc.fillColor('#475569').fontSize(10).font('Helvetica-Bold').text(k2.toUpperCase(), 300, y);
            doc.fillColor('#0f172a').fontSize(12).font('Helvetica').text(String(v2), 300, y + 14);
          }

          y += 40;
          if (y > 700) {
            doc.addPage();
            y = 50;
          }
        }

        // Footer
        doc
          .fillColor('#94a3b8')
          .fontSize(9)
          .text('Nebula HUB Multi-Tenant ERP · Confidential · Internal Business Intelligence', 40, 770, { align: 'center', width: 515 });

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }
}

module.exports = new AnalyticsExportService();
