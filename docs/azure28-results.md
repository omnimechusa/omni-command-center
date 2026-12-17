# R28 Azure setup and live receipts

2026-12-16 PT. These are actual Azure/Graph/Flow results, not fixture results. No existing proposals resources or jobs were removed or disabled.

| Setup check | Result |
|---|---|
| Subscription | Omni Platform, `a358fd12-8a53-4524-821d-76f5b8298a78`; active CLI administrator `omuser03@`; both administrator and tcm@ have Owner |
| Existing resources | 14 inventoried: proposals production/staging apps and identities, B1 Linux plan, shared Key Vault/storage/ACR/PostgreSQL/network/logging, Network Watcher. Retained |
| Hub app | Client `f6df4acf-9197-40db-a065-b3fe92ac7bb8`; object `57240132-48ca-403c-874f-2fa5ad49fcb3`; correct tenant, single-tenant URI, scope and consent-route redirect |
| Browser-to-Hub consent | Command Center service principal `27c3d366-f101-4ef0-854e-e905d6366b00` has `AllPrincipals` consent for `access_as_user` on Hub SP `416fa126-bba0-411a-930a-7b18f2e31b09` |
| Hub application Graph permission | Real certificate-authenticated token contains **only Sites.Selected** |
| Selected-site boundary | OmniMech GET 200; ungranted root-site GET 403 |
| Selected-site WRITE | Setup receipt `gate/hub-setup28.json` PUT 201 and exact JSON read-back 200. No existing business record changed |
| Certificate | Nonexportable RSA-2048 self-signed `hub-graph` generated in the new vault; only public certificate uploaded to Hub registration. Remote Key Vault signing successfully authenticated to Graph |
| Secrets | Existing BuildOps three credentials and QBO four values copied unchanged into the new vault; Teams callback fetched as tcm@ directly into vault; PC heartbeat key generated only in vault |
| Teams flow | Correct environment/flow, Started; `For_each` reference valid. Fixed condition's incorrect uppercase `Attachments` lookup to actual lowercase `attachments` |
| One authorized Teams test | HTTP 202; run `08584041331256114545891569992CU10` Succeeded; `For_each` and its post action Succeeded. Direct-card branch payload checked without a second send; live branch was the attachment branch |
| Acceptance identity | Real tcm@ Microsoft session acquired a Hub-audience v1 token with delegated `access_as_user`. Added TCM-only consent for the existing Microsoft Azure CLI public client to this Hub scope; no new Graph permission, password or client secret. This is a test client, not a production dependency |

## New/reused infrastructure

- New resource group: `rg-omni-hub`, West US 2.
- New Key Vault: `omni-hub-kv-f6df4a`. Existing shared vault and proposals secrets unchanged.
- New Windows Consumption Y1 plan: `omni-hub-consumption`; app `omni-hub-f6df4a`, slot `staging`. Both initially use isolated staging writes; all migration timers initially disabled.
- Runtime UAMI: `omni-hub-runtime`. Key Vault secrets/certificate-read/cryptographic-sign permissions scoped to the new vault. Storage data/host roles scoped to the reused existing account.
- Existing storage: `omnisharedblobkxzes2tldz`. Added private `hub-staging`, `hub-audit`, `hub-job-checkpoints` containers and HubAudit/HubHealth production/staging tables. No anonymous access.
- New Free SWA: `omni-cc-preview-f6df4a`, host `victorious-hill-0f13d711e.6.azurestaticapps.net`. Production remains GitHub Pages.
- Deploy UAMI: `omni-hub-github-deploy`, client `c1b41b27-d25e-437a-93a7-3d609ac241d1`; Contributor only on `rg-omni-hub`. OIDC federations bound to this repository's `hub-preview` and `hub-production` environments. No GitHub deployment secret.
- Slot-sticky settings: write mode, timer enablement, audit/health tables and overlay container. Azure manages `WEBSITE_CONTENTSHARE`; it explicitly rejects marking that setting sticky.

Consumption supports one staging slot; Flex supports none, and existing B1 has none. Therefore the requested rollback uses Windows Consumption without upgrading or disturbing the existing plan. [Microsoft slot support](https://learn.microsoft.com/en-us/azure/azure-functions/functions-deployment-slots).

The requested Node 20 setting is retained. Azure CLI warns that Node 20 reached end of support on 2026-04-30. Deployment/runtime acceptance must be reported separately; a successful resource create is not proof of a working worker. [Functions runtime support](https://learn.microsoft.com/en-us/azure/azure-functions/functions-versions).

Estimated **incremental $0–20/month** for low-volume Consumption executions, vault operations, additional storage and Free SWA; existing resources retained. This is a workload estimate, not a billing cap. Heavy photo storage/transfer or execution volume can increase it. [Hosting](https://learn.microsoft.com/en-us/azure/azure-functions/functions-scale), [SWA plans](https://learn.microsoft.com/en-us/azure/static-web-apps/plans).

## Scope boundary discovered

Uniforms lists are on the selected OmniMech site. Management To Do's list is on Joyce's personal SharePoint site, outside the approved grant. The Hub must not silently acquire another site's access, change the source, or label a fixture as a working bridge. PC existing-auth bridge and original hub=off behavior are the preservation paths under investigation.

Deployment, live API writes, timers and cutover results follow in REPORT-28. Resource provisioning alone is not migration completion.
