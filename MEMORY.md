# GAGIGO Project Memory

## Workspace

- Project root: `/mnt/hermes/workspace/GAGIGO`
- Product documents: `docs/product/`
- Current model: requester–carrier 1:1 route-aligned delivery; the recipient is a contact, not a separate approving transaction party.
- Current flow reference: `docs/product/wireframes/GAGIGO_mobile_wireframes_v0.2.html` and its `_notes.md` screen map (3 boards, 22 screens; initial draft subject to revision).
- Historical documents: UX v0.3–v0.5, prototype plan v0.1, pre-development checklist, `PRODUCT.md`, Notion/PDF/DOCX exports, `docs/superpowers/plans/`, and wireframes v0.1. Their three-party approval/negotiation flow is not the current baseline.

## Product Decisions

- Product name: 가지고 (GAGIGO)
- One app provides requester and carrier experiences. The recipient is a delivery contact, not a separate approval role.
- Each delivery is a requester–carrier 1:1 transaction aligned with the carrier's existing route.
- The default home is requester-focused; the carrier area appears after carrier registration.
- Draft flow: request creation → carrier proposals → requester approval/hold/rejection → transaction lock → escrow payment success/confirmed match → pickup evidence → delivery/completion evidence → requester completion confirmation → settlement less fees.
- Requesters can select multiple transport modes with estimated ranges and proposal caps. Carriers propose their mode, price and pickup/delivery ETA. Haggling and counteroffers are excluded.
- Payment failure retains the remaining lock and retry option; mismatched pickup and unsafe delivery expose refusal/report/recovery states. No silent automatic completion.
- Exact pickup address is disclosed after payment success, delivery address after pickup; valuation evidence stays private to the requester/platform.
- Prices, fees, names, addresses and locations in the wireframe are synthetic review examples, not finalized operating policy.
- Static Pages entry: `docs/index.html`; source: `main` + `/docs`; preserved v0.2 HTML/PNGs/notes remain unchanged during publication.
- All launch users must register and complete identity verification; local/QA development uses synthetic verified accounts only.
- Before match confirmation, disclose approximate areas/distances rather than exact addresses or carrier coordinates.
- After pickup, share live carrier location only for the active delivery; stop sharing at completion, cancellation, or dispute.
- Professional carrier features and advanced automatic matching are post-launch extensions.

## Design System Registry

- v0.2 wireframe token draft: `docs/product/wireframes/GAGIGO_mobile_wireframes_v0.2.html`.
- Semantic accents: violet `#5D14FE` = active/confirmed primary action; amber `#FAB310` = next action/current attention. Remaining hierarchy is neutral surface/ink/line/muted tokens.
- CSS variables define spacing, type scale, radius, shadow, and focus ring. Wireframe frames use 370×790px and 44px-or-larger CTA touch targets.
- This is an unapproved prototype draft; do not treat earlier planning-document teal/navy styling as the application design system.
