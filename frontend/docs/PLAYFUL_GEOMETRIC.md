# CampusFlow · Playful Geometric

## Direction and review

**Stable grid, student sticker book.** Replace the Flat Design stylesheet rather
than layering a second theme on top. The subject is a private student workspace,
not a marketing site: no invented client logos, pricing plans or recruiting data.

Tokens:

- Paper `#FFFDF5`, ink `#1E293B`, white cards `#FFFFFF`.
- Violet `#8B5CF6` is the brand; pink `#F472B6`, yellow `#FBBF24` and mint
  `#34D399` rotate through illustrations, icon badges and emphasis.
- Outfit 700/800 for headings, Plus Jakarta Sans 400/500/600/700 for content.
- 8/16/24px radii, pill buttons and selective speech-bubble corners.
- Dark 2px frames; 4px hard button shadows, 6px hover, 2px press. Card offsets
  use slate-200 or featured pink, with **zero blur**. Mobile offsets reduce to 2px.

```text
Notebook navigation | Greeting + real demo controls
                    | Briefing copy  | Envelope/calendar stationery collage
                    | Sticker summaries on a 12-column grid
                    | Office + news  | Deadlines + focus + agent activity
```

Review against the brief: retain a memorable collage and sticker treatment, but
keep content aligned and readable. Remove the repeated all-caps page eyebrow,
avoid decorative numbering, and keep motion to one entrance pop and user-triggered
hover/press effects. No perpetual marquee in a working student dashboard.

## Implementation

- `src/playful-geometric.css` replaces the removed `src/flat-design.css`.
- Shared controls now use theme-neutral `ui-button`, `ui-dialog` and `ui-switch`
  hooks rather than names tied to the previous aesthetic.
- The briefing is text-left/art-right on wide screens and stacked on mobile.
  Decorative SVG is local, aria-hidden, non-interactive and contains no user data.
- The shared office SVG retains its accessible name, unique title ID and existing
  agent controls. Its colors and chunky outlines match the new stationery palette.
- Form content is white; keyboard focus uses the violet border/hard offset.
- Existing mobile Menu/X behavior, focus containment/return, scroll locking, inert
  background content and URL navigation are preserved.
- Reduced motion disables the entrance pop, wiggle and bouncy transitions.

White on the requested violet `#8B5CF6` is **4.23:1**, below AA for normal-size
text. Small white button labels therefore use `#7C3AED` (**5.70:1**); the brand
violet remains in illustrations and focus. Muted `#64748B` on paper is **4.67:1**,
and ink on paper **14.36:1**. These are token calculations, not a complete
accessibility certification.

No backend, OAuth, API ownership, persistence or integration behavior changed.
The frontend remains an explicit in-memory demo.

## Verification performed

Browser checks ran through REA's owned Chromium provider because the ordinary
shell still cannot launch PowerShell. Each browser used a temporary empty profile
and was terminated by the provider after capture.

| Check | Observed outcome |
|---|---|
| HTTP delivery | All ten page routes returned 200 and linked the playful theme, not the removed flat stylesheet |
| Dashboard hydration | `.app-shell[data-ready='true']` became visible |
| Desktop, 1440×1000 | Create sample task → Workspace task visible → Office → agent dialog: all steps completed |
| Mobile, 390×844 | Open/close/reopen menu → Office → Mail Agent dialog → close → Career empty state: all steps completed |
| Page exceptions | No `page-error` events observed during the selected scenarios |
| Career integrity | Actual visible content still says job sources are unconnected; no fabricated listings |

The first mobile run reached Career but its final `.empty-state` locator was
ambiguous because the page legitimately has two empty states. The selector was
narrowed to the listings panel; the corrected scenario completed. This was a
test-selector failure, not an application error.

Evidence:

- Dashboard hydration: `ev_1aef522b2ef3f232a9f42f932919f9e0fc5fdae49f0e3d9e569a0cf5f26541d0`
- Desktop workflow: `ev_3fc74c60f548c5852d2ae55b8a50e956264c48e30c74698358d780e9836a7a5f`
- Corrected mobile workflow: `ev_3ebfbfe472d67f19381d6eec0f271f46425aaee7588ae2d1934364e875029b3b`

Full observations, including the initial selector failure and viewport screenshot
artifacts, are exported under ignored
`artifacts/playful-geometric-browser-evidence.json` at the workspace root.
Captures establish the selected interactions, not exhaustive visual correctness,
all keyboard paths, contrast across every state, or a production integration.

## Deferred checks

PowerShell launch returns `Access is denied`. Production build, Vitest and the
standalone native Python smoke have **not** been run for this revision. The REA
browser scenarios above are actual runtime checks, not claims that those suites
passed.

```powershell
# In frontend, after terminal access is restored:
npm run build
npm test

# From the workspace root, with the frontend running:
uv pip install --python .venv/Scripts/python.exe -r backend/requirements-browser.lock
.venv/Scripts/python.exe frontend/tests/playful_geometric_smoke.py
```

The Python smoke additionally checks computed fonts, zero-blur shadows, violet
field focus, mobile overflow, reduced motion, touch sizes and screenshots.
