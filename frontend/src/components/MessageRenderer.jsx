// components/MessageRenderer.jsx
import React from 'react';

const formatCurrency = (val) => {
  if (typeof val === 'string' && val.startsWith('LKR')) return val;
  return val;
};

const Badge = ({ text, color = 'green' }) => (
  <span style={{
    background: color === 'green' ? '#dcfce7' : color === 'blue' ? '#dbeafe' : '#fee2e2',
    color: color === 'green' ? '#166534' : color === 'blue' ? '#1e40af' : '#991b1b',
    padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: '600'
  }}>{text}</span>
);

// ── Renderers per response type ──────────────────────────────────

const BalanceCard = ({ data, note }) => (
  <div>
    <div style={{ background: 'linear-gradient(135deg, #1a4480, #0ea5e9)', borderRadius: '12px', padding: '20px', color: '#fff', marginBottom: '12px' }}>
      <div style={{ fontSize: '12px', opacity: 0.8, marginBottom: '4px' }}>Account Holder</div>
      <div style={{ fontWeight: '700', fontSize: '16px', marginBottom: '12px' }}>{data.accountHolder}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <div style={{ fontSize: '11px', opacity: 0.75 }}>Available Balance</div>
          <div style={{ fontSize: '26px', fontWeight: '800', letterSpacing: '-0.5px' }}>{data.balance}</div>
        </div>
        <div style={{ textAlign: 'right', fontSize: '12px', opacity: 0.85 }}>
          <div>{data.accountType} Account</div>
          <div>{data.accountNumber}</div>
          <div>{data.branch} Branch</div>
        </div>
      </div>
    </div>
    <div style={{ fontSize: '11px', color: '#6b7280', fontStyle: 'italic' }}>{note}</div>
  </div>
);

const TransactionList = ({ transactions }) => (
  <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid #e5e7eb' }}>
    {transactions.map((txn, i) => (
      <div key={txn.id} style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '10px 14px', borderBottom: i < transactions.length - 1 ? '1px solid #f3f4f6' : 'none',
        background: i % 2 === 0 ? '#fafafa' : '#fff'
      }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '13px', fontWeight: '500', color: '#111827' }}>{txn.description}</div>
          <div style={{ fontSize: '11px', color: '#9ca3af' }}>{txn.date} · {txn.id}</div>
        </div>
        <div style={{ textAlign: 'right', marginLeft: '12px' }}>
          <div style={{ fontWeight: '700', fontSize: '14px', color: txn.type === 'credit' ? '#16a34a' : '#dc2626' }}>
            {txn.type === 'credit' ? '+' : ''}{txn.amount.toLocaleString('en-LK', { style: 'currency', currency: 'LKR' })}
          </div>
        </div>
      </div>
    ))}
  </div>
);

const LoanCards = ({ loans }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
    {loans.map((loan, i) => (
      <div key={i} style={{ border: '1px solid #e5e7eb', borderRadius: '10px', padding: '14px', background: '#f9fafb' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontWeight: '700', fontSize: '14px', color: '#1a4480' }}>{loan.type}</span>
          <span style={{ fontSize: '13px', fontWeight: '600', color: '#0ea5e9' }}>{loan.interestRate}</span>
        </div>
        <div style={{ fontSize: '12px', color: '#4b5563', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
          <div>💰 Up to {(loan.maxAmount / 100000).toFixed(1)}L</div>
          <div>📅 {loan.minTenure}–{loan.maxTenure} months</div>
          <div>📋 Fee: {loan.processingFee}</div>
          <div>⚡ {loan.disbursalTime}</div>
        </div>
      </div>
    ))}
  </div>
);

const FDTable = ({ fdRates }) => (
  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
    <thead>
      <tr style={{ background: '#1a4480', color: '#fff' }}>
        <th style={{ padding: '8px 12px', textAlign: 'left' }}>Tenure</th>
        <th style={{ padding: '8px 12px', textAlign: 'right' }}>Interest Rate</th>
        <th style={{ padding: '8px 12px', textAlign: 'right' }}>Min. Amount</th>
      </tr>
    </thead>
    <tbody>
      {fdRates.map((fd, i) => (
        <tr key={i} style={{ background: i % 2 === 0 ? '#f0f7ff' : '#fff', borderBottom: '1px solid #e5e7eb' }}>
          <td style={{ padding: '8px 12px', fontWeight: '500' }}>{fd.tenure}</td>
          <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: '700', color: '#16a34a' }}>{fd.interestRate}</td>
          <td style={{ padding: '8px 12px', textAlign: 'right', color: '#6b7280' }}>LKR {fd.minAmount.toLocaleString()}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

const BranchList = ({ branches }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
    {branches.map((br, i) => (
      <div key={i} style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '12px', background: '#fafafa' }}>
        <div style={{ fontWeight: '700', fontSize: '13px', color: '#1a4480', marginBottom: '4px' }}>
          🏦 {br.name}
        </div>
        <div style={{ fontSize: '12px', color: '#6b7280' }}>
          <div>📍 {br.address}</div>
          <div>📞 {br.phone} · ⏰ {br.hours}</div>
          <div>🏧 ATM Available</div>
        </div>
      </div>
    ))}
  </div>
);

const PasswordHelp = ({ methods, emergency }) => (
  <div>
    {methods.map((m, i) => (
      <div key={i} style={{ marginBottom: '10px', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '12px' }}>
        <div style={{ fontWeight: '600', fontSize: '13px', color: '#1a4480', marginBottom: '6px' }}>
          {i + 1}. {m.method}
        </div>
        <ol style={{ margin: 0, paddingLeft: '16px', color: '#4b5563', fontSize: '12px' }}>
          {m.steps.map((s, j) => <li key={j} style={{ marginBottom: '2px' }}>{s}</li>)}
        </ol>
      </div>
    ))}
    <div style={{ background: '#fef3c7', borderRadius: '8px', padding: '10px', fontSize: '12px', color: '#92400e', fontWeight: '600' }}>
      {emergency}
    </div>
  </div>
);

const TransferInfo = ({ transferModes, steps, note }) => (
  <div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
      {transferModes.map((t, i) => (
        <div key={i} style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '12px', background: '#f0f9ff' }}>
          <div style={{ fontWeight: '700', fontSize: '13px', color: '#0ea5e9', marginBottom: '4px' }}>{t.name}</div>
          <div style={{ fontSize: '12px', color: '#4b5563' }}>
            <div>{t.description}</div>
            <div style={{ display: 'flex', gap: '12px', marginTop: '4px' }}>
              <span>💰 {t.limit}</span>
              <span>💸 {t.fee}</span>
              <span>⚡ {t.time}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
    <div style={{ background: '#f0fdf4', borderRadius: '8px', padding: '10px', fontSize: '12px', color: '#166534', whiteSpace: 'pre-line' }}>
      {steps}
    </div>
  </div>
);

const AccountTypes = ({ accounts, process: proc, online }) => (
  <div>
    {accounts.map((a, i) => (
      <div key={i} style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '12px', marginBottom: '8px', background: '#fafafa' }}>
        <div style={{ fontWeight: '700', fontSize: '14px', color: '#1a4480', marginBottom: '6px' }}>🏦 {a.type}</div>
        <div style={{ fontSize: '12px', color: '#4b5563', marginBottom: '6px' }}>
          <span>💰 Min Balance: LKR {a.minBalance.toLocaleString()}</span>
          <span style={{ marginLeft: '12px' }}>📈 {a.interestRate}</span>
        </div>
        <ul style={{ margin: 0, paddingLeft: '16px', color: '#6b7280', fontSize: '12px' }}>
          {a.features.map((f, j) => <li key={j}>{f}</li>)}
        </ul>
      </div>
    ))}
    <div style={{ background: '#eff6ff', borderRadius: '8px', padding: '10px', fontSize: '12px', color: '#1e40af', whiteSpace: 'pre-line', marginTop: '8px' }}>
      {proc}
    </div>
    <div style={{ marginTop: '8px', fontSize: '12px', color: '#059669', fontStyle: 'italic' }}>{online}</div>
  </div>
);

const FaqList = ({ faqs }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
    {faqs.map((f, i) => (
      <div key={i} style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '12px', background: '#fafafa' }}>
        <div style={{ fontWeight: '600', fontSize: '13px', color: '#1a4480', marginBottom: '4px' }}>❓ {f.q}</div>
        <div style={{ fontSize: '12px', color: '#4b5563' }}>{f.a}</div>
      </div>
    ))}
  </div>
);

const ComplaintChannels = ({ channels, responseTime, tip }) => (
  <div>
    <div style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '12px', background: '#fafafa', marginBottom: '10px' }}>
      {channels.map((c, i) => (
        <div key={i} style={{ fontSize: '13px', color: '#374151', marginBottom: '6px' }} dangerouslySetInnerHTML={{ __html: c.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
      ))}
    </div>
    <div style={{ background: '#f0fdf4', borderRadius: '8px', padding: '10px', fontSize: '12px', color: '#166534', marginBottom: '8px' }}>{responseTime}</div>
    <div style={{ background: '#fef3c7', borderRadius: '8px', padding: '10px', fontSize: '12px', color: '#92400e' }}>{tip}</div>
  </div>
);

// ── Main renderer ─────────────────────────────────────────────────
export default function MessageRenderer({ response }) {
  const { type, message, data, transactions, loans, fdRates, branches, methods, emergency,
          transferModes, steps, accounts, process: proc, online, channels, responseTime, tip,
          faqs, note, features, cardDetails, actions, steps: steps2, hotline } = response;

  const renderMarkdown = (text) => {
    if (!text) return null;
    return (
      <div dangerouslySetInnerHTML={{
        __html: text
          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          .replace(/\n/g, '<br/>')
      }} />
    );
  };

  return (
    <div style={{ fontSize: '14px', lineHeight: '1.6', color: '#1f2937' }}>
      {message && <div style={{ marginBottom: '12px' }}>{renderMarkdown(message)}</div>}

      {type === 'balance' && data && <BalanceCard data={data} note={note} />}
      {type === 'transactions' && transactions && <TransactionList transactions={transactions} />}
      {type === 'loan_products' && loans && <LoanCards loans={loans} />}
      {type === 'fd_rates' && fdRates && (
        <div>
          <FDTable fdRates={fdRates} />
          {features && (
            <div style={{ marginTop: '10px' }}>
              {features.map((f, i) => <div key={i} style={{ fontSize: '12px', color: '#4b5563', marginBottom: '3px' }}>{f}</div>)}
            </div>
          )}
          {note && <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '8px', fontStyle: 'italic' }}>{note}</div>}
        </div>
      )}
      {type === 'branches' && branches && <BranchList branches={branches} />}
      {type === 'password_help' && methods && <PasswordHelp methods={methods} emergency={emergency} />}
      {type === 'transfer_info' && transferModes && <TransferInfo transferModes={transferModes} steps={steps} note={note} />}
      {type === 'account_types' && accounts && <AccountTypes accounts={accounts} process={proc} online={online} />}
      {type === 'faq' && faqs && <FaqList faqs={faqs} />}
      {type === 'complaint' && channels && <ComplaintChannels channels={channels} responseTime={responseTime} tip={tip} />}
      {type === 'card_info' && cardDetails && (
        <div>
          <div style={{ background: 'linear-gradient(135deg, #1e3a5f, #2563eb)', borderRadius: '10px', padding: '16px', color: '#fff', marginBottom: '12px' }}>
            <div style={{ fontSize: '11px', opacity: 0.75, marginBottom: '2px' }}>{cardDetails.type} · {cardDetails.network}</div>
            <div style={{ fontSize: '18px', letterSpacing: '2px', fontWeight: '600', marginBottom: '8px' }}>{cardDetails.number}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
              <span>Expiry: {cardDetails.expiry}</span>
              <Badge text={cardDetails.status} />
            </div>
          </div>
          <div>
            {actions && actions.map((a, i) => (
              <div key={i} style={{ fontSize: '13px', color: '#374151', padding: '6px 0', borderBottom: i < actions.length - 1 ? '1px solid #f3f4f6' : 'none' }}
                dangerouslySetInnerHTML={{ __html: a.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
            ))}
          </div>
          {emergency && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '10px', marginTop: '10px', fontSize: '12px', color: '#dc2626' }}
              dangerouslySetInnerHTML={{ __html: emergency.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
          )}
        </div>
      )}

      {type === 'fraud_alert' && (
        <div>
          {actions && (
            <div style={{ background: '#fef2f2', border: '2px solid #fecaca', borderRadius: '10px', padding: '12px', marginBottom: '10px' }}>
              {actions.map((a, i) => (
                <div key={i} style={{ fontSize: '13px', color: '#7f1d1d', padding: '6px 0', borderBottom: i < actions.length - 1 ? '1px solid #fecaca' : 'none', fontWeight: '500' }}
                  dangerouslySetInnerHTML={{ __html: a.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
              ))}
            </div>
          )}
          {emergency && (
            <div style={{ background: '#dc2626', color: '#fff', borderRadius: '8px', padding: '12px', fontSize: '13px', fontWeight: '600' }}
              dangerouslySetInnerHTML={{ __html: emergency.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
          )}
        </div>
      )}

      {type === 'teaching_prompt' && (
        <div style={{ background: '#fefce8', border: '1px dashed #facc15', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', color: '#854d0e', marginTop: '4px' }}>
          💡 Type your answer below — or "skip" to cancel.
        </div>
      )}

      {type === 'learned_answer' && (
        <div style={{ fontSize: '11px', color: '#6b7280', fontStyle: 'italic', marginTop: '4px' }}>
          📚 This answer was taught to me by a previous user.
        </div>
      )}
    </div>
  );
}
