// Omni Command Center (phone app) settings. No secrets live here: every read
// goes through the signed-in person's own Microsoft 365 login.
window.OMNI_CONFIG = {
  // Microsoft Entra app registration "Omni Command Center" (single tenant, SPA).
  // Leave blank until it exists; the app then shows a one-time setup screen.
  clientId: "14c75dde-8270-473c-a47a-14094eedd3e2",
  tenant: "omnimechusa.com",

  // OmniMech SharePoint "Documents" library
  driveId: "b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz",
  paths: {
    boards: "Open Construction Projects/Claude outputs/boards",
    jobBoardPublish: "Accounting/Tom/JobBoard/publish",
    permits: "Open Construction Projects/Claude outputs/permits/desk-data.json",
    toolAccounts: "Accounting/AP/Employee Tool Purchase Assistance Program/Tool_Account_Master.xlsx",
    uniformOrders: "Open Construction Projects/Claude outputs/boards/marketing/uniform/orders.json"
  },

  // Rollout remains off until the deployed Hub and owner checks are confirmed.
  // Authenticated /v1/me profile.hub controls rollback; no public flag endpoint.
  hub: {
    mode: "off", deploymentVerified: false, teamChecksPassed: false, autoMigrate: true, autoFallback: true, legacyFallbackUrl: "./legacy61/index.html",
    baseUrl: "https://omni-hub-f6df4a.azurewebsites.net", bootstrap: false,
    scope: "api://f6df4acf-9197-40db-a065-b3fe92ac7bb8/access_as_user",
    profiles: {"tcm@omnimechusa.com": "off", "engineering@omnimechusa.com": "off"},
    // Optional page rollback overrides. Management uses the selected-site mirror
    // when Hub is enabled; the existing PC sync retains the original list.
    pages: {},
    // Exact library-relative JSON paths only; server authorizes independently.
    writePaths: {source: "authenticated /v1/me capabilities.fileWrites"}
  },

  // Mail sources
  joyce: "Joyce.Aguilar@omnimechusa.com",
  sigma: "info@send.sigmacomputing.com",
  sigmaReports: ["Daily Reports Weekly", "Weekly Timecard Exceptions Report"],

  // Microsoft To Do lists shown on Command (names; matched case-insensitive)
  todoMain: "Tom Current To Do",

  // Links that open in their own app/window
  links: {
    uniformApp: "https://claude.ai/artifact/DmjEGWzYQApfNVmiU3Tfws",
    claudeBoard: "https://claude.ai/artifact/Ni1J4DsD6J2it5XdBC1Epi",
    buildops: "https://live.buildops.com",
    toolPolicy: "https://claude.ai/artifact/BGDxrkfQhrKSmLzbrAfXTs"
  }
};
