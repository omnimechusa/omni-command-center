// Offline copy; the SharePoint catalog replaces the list.
window.CC_TOOL_CATALOG = [
  {
    "id": "proposal",
    "name": "Proposal",
    "page": "runtime"
  },
  {
    "id": "hpwh",
    "name": "HPWH Sizer",
    "what": "Central heat pump water heating: size from units, people or the existing plant, heat pumps vs storage, good / better / best equipment, Gas to Electric code tab.",
    "page": "boards/hpwh/index.html",
    "full": "https://claude.ai/artifact/EU75rAPgszxmWcYqzp9QBr",
    "where": "skill omni-hpwh-sizing"
  },
  {
    "id": "pipe",
    "name": "Pipe Pricer",
    "what": "Material cost for linesets (soft, rigid, pre-insulated), interior and underground gas. Run it before the bid sheet; the sheet adds markup.",
    "page": "boards/pipe/index.html",
    "full": "https://claude.ai/artifact/BdTHUh41nqasmXJau3naT8",
    "where": "Pipe-Pricer-Default-Step.md"
  },
  {
    "id": "plumb",
    "name": "Plumbing Pricer",
    "what": "Plumbing / hydronic sub price range from GS Mechanical, Parker and Robson: low and high named, hours, rate, material and excludes.",
    "page": "boards/plumb/index.html",
    "full": "https://claude.ai/artifact/F2yNKJeEM4fGZTYRMB97YK",
    "where": "Plumbing-Pricer-Tool.md"
  },
  {
    "id": "duct",
    "name": "Duct Pricer",
    "what": "Duct material cost from real QuickTin quotes: presets for warehouse packaged units, RTU TIs and ERVs, price + 15%, confidence and suggested install hours.",
    "page": "boards/duct/index.html",
    "full": "https://claude.ai/artifact/R5LuNWXNvoAP7k975G6nhC",
    "where": "Duct-Pricer-Tool.md"
  },
  {
    "id": "elec",
    "name": "Electrical Pricer",
    "what": "Electrical sub cost to Omni (what Apex Power Systems would charge), off Apex's real proposals and paid invoices: one number + 15%, confidence on every line. Sub cost; the bid sheet marks it up.",
    "page": "boards/elec/index.html",
    "full": "https://claude.ai/artifact/BzzNWWVARUM3rtn9D1JLTm",
    "where": "skill omni-pricer-refresh · Proposal Engine r18"
  },
  {
    "id": "credits",
    "name": "Energy Credits",
    "what": "WSEC-R R406 and WSEC-C C406 + C401.3 credit counter: heating type, options, equipment checks, pass/short and the G0.1 / permit text for the architect.",
    "page": "boards/credits/index.html",
    "full": "https://claude.ai/artifact/FohyDRPajVTHdKT4HhSUjV",
    "where": "Energy-Credits-Tool.md"
  },
  {
    "id": "heatwise",
    "name": "HeatWise Load Calcs",
    "what": "Manual J / commercial load calcs for every bid that needs sizing. Hand calcs are ROM only.",
    "ext": "https://app.heatwise-hvac.com",
    "chat": "Run a HeatWise load calc (skill omni-heatwise-load-calc) for: ",
    "where": "Tom's account · skill omni-heatwise-load-calc"
  },
  {
    "id": "codes",
    "name": "Gas to Electric Conversion Codes",
    "what": "Seattle and Washington code sections that force heat pumps, new and existing buildings, with exceptions and sources. Also the Codes tab inside the HPWH Sizer.",
    "page": "boards/hpwh/index.html",
    "full": "https://claude.ai/artifact/1KjFibJnA9wChDTxSX54yH",
    "where": "Proposal Engine › Gas to Electric Codes"
  },
  {
    "id": "rebates",
    "name": "Rebates Tracker",
    "what": "Utility, state and federal money for heat pump and electrification work. Recheck the source before you promise a number.",
    "full": "https://claude.ai/artifact/1KjFibJnA9wChDTxSX54yH",
    "where": "Proposal Engine › Rebates"
  },
  {
    "id": "catalog",
    "name": "Proposal Catalog",
    "what": "Every past proposal and ROM: scope, equipment, client, total. Search it for past-work wording before writing a new bid.",
    "full": "https://claude.ai/artifact/1KjFibJnA9wChDTxSX54yH",
    "where": "Proposal Engine › Proposal Catalog"
  },
  {
    "id": "quotes",
    "name": "Quote Request Engine",
    "what": "Plan takeoff and vendor quote requests (equipment reps, duct, linesets, controls). Runs in a Claude chat.",
    "chat": "Plan takeoff + quote requests (skill omni-plan-takeoff-and-quotes) for: ",
    "where": "skill omni-plan-takeoff-and-quotes"
  },
  {
    "id": "qr",
    "name": "QR Codes",
    "what": "One sticker per job: scan it and land on that job's live controls login. Builds both sizes to the art spec and decodes every file before it saves; shows which jobs still point at the interim page.",
    "page": "boards/qr/index.html",
    "where": "OMNI JOB QR CODES spec · art in Claude outputs/qr-stickers/"
  }
];
