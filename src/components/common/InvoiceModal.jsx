const PLAN_DETAILS = {
  Basic: {
    price: 2499,
    pv: '1 PV',
    levels: '7 Levels Income',
    courses: ['Social Media Growth', 'Canva & AI Design', 'Personal Branding'],
  },
  Standard: {
    price: 4999,
    pv: '2 PV',
    levels: '10 Levels Income',
    courses: [
      'Social Media Growth',
      'Canva & AI Design',
      'Personal Branding',
      'AI Mastery',
      'Digital Marketing Mastery',
    ],
  },
  Premium: {
    price: 9999,
    pv: '4 PV',
    levels: '15 Levels Income',
    courses: [
      'Social Media Growth',
      'Canva & AI Design',
      'Personal Branding',
      'AI Mastery',
      'Digital Marketing Mastery',
      'No-Code Website & App Building',
      'UI/UX Design Mastery',
      'Data Analytics & Power BI',
      'Trading Skills',
    ],
  },
}

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export default function InvoiceModal({ invoice, member, onClose }) {
  if (!invoice) return null

  const pkgName = invoice.package || member?.package || 'Standard'
  const plan = PLAN_DETAILS[pkgName] || PLAN_DETAILS.Standard
  const amount = Number(invoice.amount ?? plan.price)
  const invoiceNo = invoice.txnId || invoice.id || `INV-${member?.memberCode || '001'}`
  const utr = invoice.utr && invoice.utr !== '-' ? invoice.utr : 'N/A'
  const method = invoice.method || 'UPI'
  const status = invoice.status || 'Success'
  const dateStr = invoice.createdAt
    ? new Date(invoice.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : member?.joinedOn || new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

  const addressLine =
    [member?.address, member?.city, member?.state, member?.pincode].filter(Boolean).join(', ') ||
    'Address not provided'

  const handlePrintPdf = () => {
    const coursesHtml = plan.courses
      .map((c) => `<li style="margin:2px 0;">✓ ${escapeHtml(c)}</li>`)
      .join('')

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(invoiceNo)} - NetGain Affiliate</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; background: #ffffff; }
    .sheet { max-width: 780px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #06153d 0%, #0b2a73 100%); color: #fff; padding: 26px 30px; display: flex; justify-content: space-between; align-items: center; border-bottom: 4px solid #eab308; }
    .brand { font-size: 22px; font-weight: 700; letter-spacing: 0.4px; color: #fde047; }
    .brand-sub { font-size: 12px; color: #cbd5e1; margin-top: 3px; }
    .inv-label { text-align: right; }
    .inv-title { font-size: 20px; font-weight: 700; letter-spacing: 1px; }
    .inv-no { font-size: 12.5px; color: #fde047; margin-top: 4px; }
    .body { padding: 26px 30px; }
    .grid { display: flex; justify-content: space-between; gap: 20px; margin-bottom: 24px; }
    .box { flex: 1; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; font-size: 12.5px; line-height: 1.6; }
    .box-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.7px; color: #1e3a8a; margin-bottom: 6px; }
    .badge { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #dcfce7; color: #166534; border: 1px solid #86efac; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th { background: #081c4f; color: #fff; font-size: 12px; font-weight: 600; text-align: left; padding: 10px 12px; }
    th:last-child, td:last-child { text-align: right; }
    td { padding: 12px; border-bottom: 1px solid #e2e8f0; font-size: 13px; vertical-align: top; }
    .courses { list-style: none; padding: 0; margin: 6px 0 0; font-size: 11.5px; color: #475569; columns: 2; }
    .totals { margin-top: 18px; margin-left: auto; width: 280px; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; }
    .tot-row { display: flex; justify-content: space-between; padding: 9px 14px; font-size: 13px; border-bottom: 1px solid #e2e8f0; }
    .tot-grand { background: #06153d; color: #fde047; font-weight: 700; font-size: 15px; border-bottom: none; }
    .footer { margin-top: 28px; padding-top: 14px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; align-items: flex-end; font-size: 11.5px; color: #64748b; }
    .sign { text-align: right; color: #0f172a; font-weight: 600; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="brand">NETGAIN AFFILIATE</div>
        <div class="brand-sub">Learn • Apply • Grow • Gain | support@netgainaffiliate.com</div>
        <div class="brand-sub">Lucknow, Uttar Pradesh – 226001, India</div>
      </div>
      <div class="inv-label">
        <div class="inv-title">INVOICE</div>
        <div class="inv-no">${escapeHtml(invoiceNo)}</div>
      </div>
    </div>
    <div class="body">
      <div class="grid">
        <div class="box">
          <div class="box-title">Billed To</div>
          <div><strong>${escapeHtml(member?.name || 'Valued Member')}</strong> (${escapeHtml(member?.memberCode || member?.id || '')})</div>
          <div>Email: ${escapeHtml(member?.email || 'N/A')}</div>
          <div>Mobile: ${escapeHtml(member?.mobile || 'N/A')}</div>
          <div>Address: ${escapeHtml(addressLine)}</div>
          ${member?.pan ? `<div>PAN: ${escapeHtml(member.pan)}</div>` : ''}
        </div>
        <div class="box">
          <div class="box-title">Payment Details</div>
          <div>Invoice Date: <strong>${escapeHtml(dateStr)}</strong></div>
          <div>Transaction ID: <strong>${escapeHtml(invoiceNo)}</strong></div>
          <div>UTR / Ref: <strong>${escapeHtml(utr)}</strong></div>
          <div>Method: <strong>${escapeHtml(method)}</strong></div>
          <div style="margin-top:4px;">Status: <span class="badge">${escapeHtml(status)}</span></div>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Course Plan &amp; Included Learning Modules</th>
            <th>PV / Eligibility</th>
            <th>Qty</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <strong>${escapeHtml(pkgName)} Course Plan</strong>
              <ul class="courses">${coursesHtml}</ul>
            </td>
            <td>
              <div><strong>${escapeHtml(plan.pv)}</strong></div>
              <div style="font-size:11.5px;color:#475569;">${escapeHtml(plan.levels)}</div>
            </td>
            <td>1</td>
            <td><strong>${escapeHtml(formatRupee(amount))}</strong></td>
          </tr>
        </tbody>
      </table>
      <div class="totals">
        <div class="tot-row"><span>Subtotal</span><span>${escapeHtml(formatRupee(amount))}</span></div>
        <div class="tot-row"><span>Platform Fee</span><span>₹0</span></div>
        <div class="tot-row tot-grand"><span>Total Paid</span><span>${escapeHtml(formatRupee(amount))}</span></div>
      </div>
      <div class="footer">
        <div>
          <strong>Terms &amp; Notes:</strong><br/>
          Digital learning course access activated as per NetGain Affiliate Program.<br/>
          This is a computer-generated invoice and does not require a physical signature.
        </div>
        <div class="sign">
          NetGain Affiliate<br/>
          <span style="font-weight:400;font-size:11px;color:#64748b;">Authorized Billing Desk</span>
        </div>
      </div>
    </div>
  </div>
  <script>window.onload = function() { window.focus(); window.print(); };</script>
</body>
</html>`

    const win = window.open('', '_blank', 'width=900,height=720')
    if (win) {
      win.document.open()
      win.document.write(html)
      win.document.close()
    } else {
      window.print()
    }
  }

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-[780px] overflow-y-auto rounded-2xl border border-sky-400/40 bg-[#040f2e] p-4 shadow-[0_0_50px_rgba(56,189,248,0.28)] sm:p-5"
      >
        {/* Top Modal Controls */}
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[16px] font-semibold text-white">Official Course Plan Invoice</h3>
            <p className="text-[11.5px] text-sky-200/80">Ready to print or save as A4 PDF</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] shadow-[0_4px_14px_rgba(234,179,8,0.35)] hover:brightness-105"
            >
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f] px-3 py-2 text-[12.5px] font-medium text-slate-200 hover:text-white"
            >
              Close
            </button>
          </div>
        </div>

        {/* Crisp White Paper Invoice Preview */}
        <div className="overflow-hidden rounded-xl border border-slate-300 bg-white text-slate-900 shadow-xl">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-4 border-[#eab308] bg-gradient-to-r from-[#06153d] to-[#0b2a73] px-6 py-5 text-white">
            <div>
              <p className="text-[20px] font-bold tracking-wide text-[#fde047]">NETGAIN AFFILIATE</p>
              <p className="mt-0.5 text-[11.5px] text-slate-200">
                Learn • Apply • Grow • Gain | support@netgainaffiliate.com
              </p>
              <p className="text-[11px] text-slate-300">Lucknow, Uttar Pradesh – 226001, India</p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[18px] font-bold tracking-widest">INVOICE</p>
              <p className="mt-0.5 text-[12.5px] font-semibold text-[#fde047]">{invoiceNo}</p>
            </div>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            {/* Billed To + Payment Details */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-[12.5px] leading-relaxed">
                <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-blue-900">
                  Billed To
                </p>
                <p className="font-semibold text-slate-900">
                  {member?.name || 'Valued Member'}{' '}
                  <span className="text-slate-600">({member?.memberCode || member?.id})</span>
                </p>
                <p className="text-slate-700">Email: {member?.email || 'N/A'}</p>
                <p className="text-slate-700">Mobile: {member?.mobile || 'N/A'}</p>
                <p className="text-slate-700">Address: {addressLine}</p>
                {member?.pan && <p className="text-slate-700">PAN: {member.pan}</p>}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-[12.5px] leading-relaxed">
                <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-blue-900">
                  Payment Details
                </p>
                <p className="text-slate-700">
                  Invoice Date: <strong className="text-slate-900">{dateStr}</strong>
                </p>
                <p className="text-slate-700">
                  Transaction ID: <strong className="text-slate-900">{invoiceNo}</strong>
                </p>
                <p className="text-slate-700">
                  UTR / Ref: <strong className="text-slate-900">{utr}</strong>
                </p>
                <p className="text-slate-700">
                  Method: <strong className="text-slate-900">{method}</strong>
                </p>
                <p className="mt-1">
                  Status:{' '}
                  <span className="inline-block rounded-full border border-emerald-300 bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    {status}
                  </span>
                </p>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead>
                  <tr className="bg-[#081c4f] text-[11.5px] font-semibold text-white">
                    <th className="px-4 py-2.5">Course Plan &amp; Included Modules</th>
                    <th className="px-3 py-2.5">PV / Eligibility</th>
                    <th className="px-3 py-2.5">Qty</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{pkgName} Course Plan</p>
                      <ul className="mt-1.5 grid grid-cols-1 gap-0.5 text-[11px] text-slate-600 sm:grid-cols-2">
                        {plan.courses.map((c) => (
                          <li key={c}>✓ {c}</li>
                        ))}
                      </ul>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <p className="font-semibold text-slate-900">{plan.pv}</p>
                      <p className="text-[11px] text-slate-600">{plan.levels}</p>
                    </td>
                    <td className="px-3 py-3">1</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-900">
                      {formatRupee(amount)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Totals Box */}
            <div className="ml-auto w-full max-w-[270px] overflow-hidden rounded-xl border border-slate-200 text-[12.5px]">
              <div className="flex justify-between border-b border-slate-200 px-4 py-2 text-slate-700">
                <span>Subtotal</span>
                <span>{formatRupee(amount)}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 px-4 py-2 text-slate-700">
                <span>Platform Fee</span>
                <span>₹0</span>
              </div>
              <div className="flex justify-between bg-[#06153d] px-4 py-2.5 text-[14px] font-bold text-[#fde047]">
                <span>Total Paid</span>
                <span>{formatRupee(amount)}</span>
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-end justify-between gap-3 border-t border-dashed border-slate-300 pt-3 text-[11px] text-slate-500">
              <div>
                <p className="font-semibold text-slate-700">Terms &amp; Notes:</p>
                <p>Digital learning course access activated as per NetGain Affiliate Program.</p>
                <p>This is a computer-generated invoice and does not require a physical signature.</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-slate-800">NetGain Affiliate</p>
                <p>Authorized Billing Desk</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
