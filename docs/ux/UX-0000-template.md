# UX-0000: [Feature / Flow Title]

- **Status:** `DRAFT` | `IN_BUILD` | `ESCALATED_TO_PM`
- **Story ID:** `GBFP-000`
- **Related ADR:** `docs/adr/ADR-0000-template.md`
- **Designer:** `ux-designer`
- **Reviewer:** `ux-reviewer` (Pass: `0/2`)

---

## 1. Target Portals & Roles
- Portals impacted: `business` | `lender` | `investor` | `partner` | `admin`
- Route guards (`src/App.tsx`): `ProtectedRoute` `allowedAccountTypes` / `adminOnly`

## 2. User Flow & States
Document ASCII or Mermaid layout covering:
- Happy path
- Loading state
- Empty state
- Validation / error state
- Redacted / ungranted `AccessGrant` state (zero leaked borrower figures or filenames)

## 3. Bilingual Copy Table (`EN` / `FR`)
Compatible with `useLanguage().tr(en, fr)` in `src/context/LanguageContext.tsx`:

| Element / Key | English (`en`) | French (`fr`) |
|---|---|---|
| Primary heading | | |
| Primary CTA | | |
| Confirmation dialog | | |
| Indicative / non-binding disclaimer | | |

## 4. ISO 4217 Monetary Display & Financial Safety
- Formatting utility: `formatIntlCurrency` (`src/utils/currencies.ts`) — `'—'` when currency missing
- Distinguishes *indicative / heuristic / non-binding* outputs from *binding credit decisions / loans / commitments*? (`Yes` / `No`)
- AI extraction badges include `sourceFilename`, `sourceLocation`, `confidence`, and review status? (`Yes` / `No` / `N/A`)

## 5. WCAG 2.2 AA & ARIA Contract
- Semantic landmarks & heading order (`h1` → `h2` → `h3`)
- Keyboard traversal & visible focus indicators
- `aria-live` announcements for async extraction, validation, or status updates
- Text/icon pairing (no color-only indicators) and ≥ 4.5:1 text contrast

## 6. AuditLog Touchpoint Inventory
| User Action | Confirmation Dialog Required? | `AuditLog` Event / Reason Field |
|---|---|---|
| | `Yes` / `No` | |

## 7. UX Reviewer Sign-Off Block
- **Pass 1/2:** [Direct UX spec fixes / Verdict]
- **Pass 2/2:** [Direct UX spec fixes / Verdict — escalate if unresolved]
