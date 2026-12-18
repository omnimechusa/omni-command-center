const root='Open Construction Projects/Claude outputs/boards/finance/';
export const coverage=[
 {job:'Omni QBO live',producer:'C:/OmniAgent/qbolive/qbolive.py',path:root+'qbo/live.json',source:'QBO report/entity GET',implementation:'existing ../qbo.mjs',liveTestByThisWorker:false},
 {job:'Omni QBO live',producer:'C:/OmniAgent/qbolive/qbolive.py + qbo_margins.py',path:root+'department-margins.json',source:'QBO Classes MTD/QTD/YTD Accrual',implementation:'existing ../qbo.mjs',liveTestByThisWorker:false},
 {job:'Omni QBO live',producer:'C:/OmniAgent/qbolive/qbolive.py + bank_accounts26.py',path:root+'qbo/bank-accounts26.json',source:'QBO Account GET (Bank)',implementation:'existing ../qbo.mjs',liveTestByThisWorker:false},
 {job:'Omni AR Latest',producer:'C:/OmniAgent/finance-data/ar_latest.py',path:root+'ar-latest.json',source:'QBO AR detail/summary/balance, formerly emailed XLSX; cash requires separate AP workbook',implementation:'index.mjs/ar.mjs/cash.mjs; candidate-only, not wired to live invoker',liveTestByThisWorker:false},
 {job:'OmniAgent P&L by class',producer:'C:/OmniAgent/finance-data/plclass.py',path:root+'pl_class.json',source:'QBO Classes MTD/last-month/YTD Accrual, formerly emailed XLSX',implementation:'pl-class.mjs; candidate-only, not wired to live invoker',liveTestByThisWorker:false},
 {job:'OmniAgent paymix',producer:'C:/OmniAgent/finance-data/paymix.py + build_mix.py',path:root+'paymix-pc.json',source:'BuildOps Payments UI + BuildOps API; NOT QBO',implementation:'out of QBO scope; existing producer retained',liveTestByThisWorker:false},
 {job:'OmniAgent paymix',producer:'C:/OmniAgent/finance-data/paymix.py',path:root+'payments.json',source:'BuildOps payment/invoice history for cashflow; NOT QBO',implementation:'out of QBO scope; existing producer retained',liveTestByThisWorker:false},
 {job:'legacy paymix fallback',producer:'existing published fallback',path:root+'paymix.json',source:'BuildOps legacy snapshot; NOT QBO',implementation:'no replacement or fabricated QBO projection',liveTestByThisWorker:false}
];
