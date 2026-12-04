# Command Center visual review

The eight pairs below use the actual phone shell and view renderers at **390×844**, with the same fictional data, clock and routes in each pair. Construction uses Lead Times to show the real date input. Command Email shows the read-only quote, the editable reply, and the primary action.

| Screen | Before | After |
|---|---|---|
| Command | [Before](before/command.png) | [After](after/command.png) |
| Wrap-Up | [Before](before/wrap.png) | [After](after/wrap.png) |
| Construction | [Before](before/construction.png) | [After](after/construction.png) |
| Sales | [Before](before/sales.png) | [After](after/sales.png) |
| Finance | [Before](before/finance.png) | [After](after/finance.png) |
| Marketing | [Before](before/marketing.png) | [After](after/marketing.png) |
| Tools | [Before](before/tools.png) | [After](after/tools.png) |
| Command email | [Before](before/command-email.png) | [After](after/command-email.png) |

[WebKit with a light system appearance](webkit/webkit-light.png) · [WebKit with a dark system appearance](webkit/webkit-dark.png)

Playwright WebKit on Windows used an iPhone 13 viewport profile for both appearances. The app stayed dark, the native date control retained light color scheme and dark text, text-field focus showed the neon glow, and the bottom targets measured at least 44×44 CSS pixels. Chromium renders the date icon in the Construction image. A physical iPhone was not available to verify the OS date-picker popup, Safari zoom, or the home-indicator inset.

## Contrast

WCAG relative luminance was calculated at the lightest rendered gradient stop and against the adjacent surface for control borders. Passive divider lines are decorative. The specified base colors remain in CSS. Black overlays lift white label contrast on the badge, primary, and refresh controls. A 10% white tint on the alert-red delete border clears the edge-contrast floor.

| Pair | Contrast | Minimum |
|---|---:|---:|
| Body and metadata / raised surface | 12.28:1 | 4.5:1 |
| Muted text / raised surface | 4.59:1 | 4.5:1 |
| Placeholder / white field | 4.52:1 | 4.5:1 |
| Input ink / white field | 18.46:1 | 4.5:1 |
| Off-tab text / tinted white | 7.45:1 | 4.5:1 |
| Badge text / red with overlay | 4.78:1 | 4.5:1 |
| Badge dark ring / off tab | 18.46:1 | 3:1 |
| Badge outer ring / active tab | 4.72:1 | 3:1 |
| Active board tab label / bright stop | 4.72:1 | 4.5:1 |
| Ordinary button label / bright stop | 6.16:1 | 4.5:1 |
| Primary label / bright stop | 4.72:1 | 4.5:1 |
| Primary hover label / bright stop | 4.66:1 | 4.5:1 |
| Refresh label / bright stop | 5.15:1 | 4.5:1 |
| Refresh hover label / bright stop | 4.63:1 | 4.5:1 |
| Delete label / hover | 10.31:1 | 4.5:1 |
| Action count or focus ring / raised surface | 9.06:1 | 3:1 |
| Ordinary control border / raised surface | 3.08:1 | 3:1 |
| Field border / raised surface | 9.12:1 | 3:1 |
| Refresh border / raised surface | 4.76:1 | 3:1 |
| Delete border / raised surface | 3.18:1 | 3:1 |

## Styling decisions and limits

- Reply all is primary as specified by Tom. Reply and File are secondary while Reply all is available. A File action can remain primary on an already-sent email.
- Neon numbers are reserved for available action hooks such as Unread in Inbox, Needs you, overdue To Do and management To Do, and Posts to approve. No separate numeric Claude-incidents card was available to style through a distinct existing CSS hook.
- Existing state hooks distinguish faded history, waiting pills and past date breaks. A few active and archived states share the same markup. Tools and third-party previews can carry their own document styles inside an iframe.
- Body, meta and title text use 13px, 12px and 15px. The 16px text-entry controls, compact badges, and existing bottom-tab icons and labels retain their own sizes.
