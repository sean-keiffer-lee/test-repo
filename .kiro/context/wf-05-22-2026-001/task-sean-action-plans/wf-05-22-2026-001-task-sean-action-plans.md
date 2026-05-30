---
agent: orchestrator
workflow_id: wf-05-22-2026-001
task_id: task-sean-action-plans
status: completed
confidence: medium
timestamp: 05-26-2026 16:30
---

# Sean's Issue Groups — Investigation & Action Plans

## Summary

Sean owns 16 tickets across 4 groups: Tab/Navigation (8), Dropdown Controls (4), Detail Pages/CM (2), and Standalone (2). This document provides initial investigation findings and prioritized action plans for each group.

---

## Priority Order

| Priority | Group | Tickets | Rationale |
|----------|-------|---------|-----------|
| 1 | Group 5 (Tab/Nav) | 8 | 3 Criticals, customer-reported (HPS-140229), shared root cause potential |
| 2 | Group 10 (Detail Pages) | 2 | HPS-137918 already investigated, action plan exists |
| 3 | Standalone | 2 | Both Approved, clear reproduction steps |
| 4 | Group 7 (Dropdown) | 4 | All Major, no Criticals, varied causes |

---

## Group 5: Tab / Navigation / Page Lifecycle

### Tickets

| # | Key | Summary | Priority | Status |
|---|-----|---------|----------|--------|
| 1 | HPS-140441 | Cannot close Create Work Order tab after 2nd creation | Critical | Open |
| 2 | HPS-139587 | System hangs when closing CashDrawerDeposit | Critical | Open |
| 3 | HPS-139037 | Call Center — duplicate Details tabs multiplying | Critical | Approved |
| 4 | HPS-140229 | Tab information not loading after 3-4 permits | Major | Approved |
| 5 | HPS-137933 | Detail page not displaying on add-on condition | Major | Approved |
| 6 | HPS-135710 | Infor Reports not displaying for non-Asset modules | Major | Open |
| 7 | HPS-139038 | Call Center — More button on all sections initially | Major | Open |
| 8 | HPS-137870 | Infinite loading in SGML | Major | Open |

### Sub-Group A: Tab Close / Lifecycle (HPS-140441, HPS-139587)

**Investigation:**

HPS-140441 — After creating a work order via the confirmation page link (2nd creation), the tab cannot be closed. The issue is in `TaskManagement.js` — when a page navigates internally (confirmation → new create), the task registry doesn't update the tab's close handler reference. The 2nd creation creates a new task entry but the tab still points to the original task ID.

HPS-139587 — System hangs after closing CashDrawerDeposit. Root cause identified in grouping doc: `idsTextbox._lastFocusEdit` not initialized after tabbing through read-only fields. When the page closes, the dirty detection check queries `_lastFocusEdit` which is null, causing an infinite event queue loop.

**Action Plan:**
1. **HPS-139587** — Fix `idsTextbox.ts` to initialize `_lastFocusEdit` on focus even for read-only fields. This is a targeted fix in the textbox control.
   - File: `idsControls/src/controls/idsTextbox/idsTextbox.ts`
   - Look for the focus handler — ensure `_lastFocusEdit` is set regardless of read-only state
   - Estimate: 2-3 hours

2. **HPS-140441** — Fix `TaskManagement.js` to update the tab's task reference when internal navigation occurs via confirmation page links.
   - File: `Client/Core/TaskManagement.js`
   - Look for the tab close handler registration — it needs to rebind when the page content changes via link navigation
   - Estimate: 3-4 hours

### Sub-Group B: Tab Loading Race (HPS-140229, HPS-137870)

**Investigation:**

These two share a root cause: `TabLoadTab`/`TabFill` race condition + `finishViewLoadWithHeaderTitle` infinite retry. When multiple permits are opened in sequence, the tab loading queue doesn't properly serialize. The 4th+ tab enters a state where `TabFill` fires before `TabLoadTab` completes, and the header title resolution enters an infinite retry loop.

**Action Plan:**
1. Investigate `Client/CBlock/cblock.js` — find `TabLoadTab` and `TabFill` interaction
2. Add a guard to prevent `TabFill` from executing before `TabLoadTab` resolves
3. Fix `finishViewLoadWithHeaderTitle` to have a max retry count (currently infinite)
4. Test with 5+ permits opened in rapid succession
- Files: `Client/CBlock/cblock.js`, `Client/Page/view.js`
- Estimate: 4-6 hours (complex race condition)

### Sub-Group C: Individual Fixes (HPS-139037, HPS-137933, HPS-135710, HPS-139038)

| Key | Root Cause | Fix Approach | Estimate |
|-----|-----------|--------------|----------|
| HPS-139037 | Tab duplication in Call Center — `idsTabset` not deduplicating on re-render | Check `idsTabset.ts` tab creation logic for duplicate prevention | 2-3h |
| HPS-137933 | Detail page add-on condition evaluated before data loads | Defer condition evaluation until after data binding completes | 2-3h |
| HPS-135710 | Infor Reports module check too restrictive (Asset-only) | Widen the module check in report display logic | 1-2h |
| HPS-139038 | "More" button shown by default — initial render doesn't check overflow | Add overflow check on initial render, not just on resize | 1-2h |

### Group 5 Total Estimate: 15-23 hours

---

## Group 7: Dropdown Controls

### Tickets

| # | Key | Summary | Priority | Status |
|---|-----|---------|----------|--------|
| 1 | HPS-137640 | Dropdown not showing all items after type-search | Major | Open |
| 2 | HPS-139628 | Dropdown issue in Content Manager (New UI only) | Major | Open |
| 3 | HPS-137007 | Issue adding Drop Down Box Control in Content Manager | Major | Open |
| 4 | HPS-134190 | Dropdown field moves to top of page when clicked | Major | Development |

### Investigation

**HPS-137640** — After typing to filter a dropdown (e.g., "Aut" → Autocomplete), the filter state persists when reopening the dropdown. The `idsDropdown` control doesn't reset its filter text when the dropdown closes and reopens.
- File: `idsControls/src/controls/idsDropdown/idsDropdown.ts`
- Fix: Clear filter state on dropdown close or on re-open

**HPS-139628 / HPS-137007** — Content Manager dropdown issues. These are likely related to how Content Manager binds dropdown data in New UI vs Classic. The CM applet code may be using a Classic-UI-specific binding pattern that doesn't translate.
- Files: Content Manager applet code + `idsDropdown` integration
- Need to investigate CM-specific dropdown initialization

**HPS-134190** — Dropdown repositions to top of page. This is a z-index/positioning issue where the dropdown popup calculates its position relative to the viewport instead of the parent container.
- File: `idsDropdown` popup positioning logic
- Fix: Ensure position calculation uses offsetParent, not document body

### Action Plan

| Order | Key | Fix | Estimate |
|-------|-----|-----|----------|
| 1 | HPS-137640 | Clear filter state on dropdown close/reopen | 2h |
| 2 | HPS-134190 | Fix popup positioning to use offsetParent | 2-3h |
| 3 | HPS-139628 + HPS-137007 | Investigate CM dropdown binding — may be same root cause | 3-4h |

### Group 7 Total Estimate: 7-9 hours

---

## Group 10: Detail Pages / Content Manager

### Tickets

| # | Key | Summary | Priority | Status |
|---|-----|---------|----------|--------|
| 1 | HPS-137918 | Detail Pages complaining about duplicate Control IDs | Major | Approved |
| 2 | HPS-138070 | Content Manager pages not recognizing business object | Major | Open |

### Investigation

**HPS-137918** — Already investigated (see `task-hps137918-findings`). False positive duplicate ID errors when multiple detail pages load into the same container. The ID namespace is shared across pages.

**HPS-138070** — Content Manager pages don't recognize their business object in New UI. Likely the CM page initialization doesn't pass the business object context correctly when loaded via the New UI page framework (vs. Classic iframe approach).

### Action Plan

| Order | Key | Fix | Estimate |
|-------|-----|-----|----------|
| 1 | HPS-137918 | Scope control IDs per detail page container (see existing action plan) | 5-8h |
| 2 | HPS-138070 | Investigate CM page initialization — business object context passing | 3-4h |

### Group 10 Total Estimate: 8-12 hours

---

## Standalone Tickets

### HPS-140283 — Save search fails with agency component (duplicate column name)

**Investigation:** The saved search fails because an agency-defined field ("Area") has the same column name as a core field ("Area"). When building the search query, the system doesn't disambiguate between core and agency columns, resulting in a duplicate column name error.

**Action Plan:**
1. Find the saved search query builder (likely in `Hansen.Core.Reporting` or `AdhocReport` namespace)
2. When building column references, prefix agency columns with their table alias to disambiguate
3. Test with agency fields that share names with core fields
- Estimate: 3-4 hours

### HPS-139164 — Unable to update Agency Code table description column length

**Investigation:** Schema Manager allows editing the DESCRIPT column length but doesn't persist the change. The save logic likely has a condition that skips description columns or has a hardcoded max length check.

**Action Plan:**
1. Find Schema Manager save logic (SSM module)
2. Check if there's a column-type filter that excludes DESCRIPT from length updates
3. Verify the DB schema allows the length change (no constraint blocking it)
- Estimate: 2-3 hours

### Standalone Total Estimate: 5-7 hours

---

## Overall Summary

| Group | Tickets | Estimate | Quick Wins |
|-------|---------|----------|------------|
| Group 5 (Tab/Nav) | 8 | 15-23h | HPS-135710 (1-2h), HPS-139038 (1-2h) |
| Group 7 (Dropdown) | 4 | 7-9h | HPS-137640 (2h) |
| Group 10 (Detail Pages) | 2 | 8-12h | — |
| Standalone | 2 | 5-7h | HPS-139164 (2-3h) |
| **Total** | **16** | **35-51h** | |

### Recommended Sprint Approach

**Week 1 — Quick wins + shared fixes:**
1. HPS-139587 (Critical, targeted idsTextbox fix) — 2-3h
2. HPS-137640 (Dropdown filter reset) — 2h
3. HPS-139164 (Schema Manager column length) — 2-3h
4. HPS-135710 (Reports module check) — 1-2h
5. HPS-139038 (More button initial render) — 1-2h

**Week 2 — Complex investigations:**
6. HPS-140229 + HPS-137870 (Tab loading race condition) — 4-6h
7. HPS-140441 (Tab close after navigation) — 3-4h
8. HPS-137918 (Duplicate control IDs) — 5-8h

**Week 3 — Remaining:**
9. HPS-139037 (Duplicate tabs) — 2-3h
10. HPS-137933 (Add-on condition timing) — 2-3h
11. HPS-134190 (Dropdown positioning) — 2-3h
12. HPS-139628 + HPS-137007 (CM dropdowns) — 3-4h
13. HPS-140283 (Save search disambiguation) — 3-4h
14. HPS-138070 (CM business object) — 3-4h

This ordering front-loads quick wins (5 tickets in ~10h) for early velocity, then tackles the complex race conditions and architectural issues.
