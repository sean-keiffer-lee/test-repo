---
agent: orchestrator
workflow_id: wf-05-22-2026-001
task_id: task-sean-deep-dive
status: completed
confidence: medium
timestamp: 05-26-2026 17:00
---

# Sean's Tickets — Deep Dive Investigation

## Summary

Deep investigation of all 16 tickets assigned to Sean, organized by sub-group with per-ticket analysis including reproduction steps, root cause hypothesis, fix approach, affected files, and test criteria.

---

## Group 5A: Tab Close / Lifecycle

### HPS-140441 — Cannot close Create Work Order tab after 2nd creation

| Field | Value |
|-------|-------|
| Priority | Critical |
| Status | Open |
| Type | Internal Defect |
| Module | Work Management |

**Reproduction:**
1. Navigate to Work Management > Work Order > Create Work Order
2. Fill required data, click Save
3. On confirmation page, click link to create another work order
4. Fill required data, click Save again
5. Try to close the "Create Work Order (WCWO)" tab
6. Tab does not close

**Root Cause Hypothesis:**

When the user clicks the confirmation page link to create another work order, the page navigates internally without creating a new tab. The `TaskManagement.js` task registry still holds the original task reference. On the 2nd save, a new task entry is created but the tab's close handler still points to the original (now completed) task ID. The close operation fails silently because it tries to close a task that's already in a completed state.

**Fix Approach:**
1. In `TaskManagement.js`, find the internal navigation handler (confirmation page link click)
2. When a page navigates internally via link, update the tab's task reference to the new task
3. Alternatively: force a new tab for the 2nd creation instead of reusing the existing one

**Files to Investigate:**
- `Client/Core/TaskManagement.js` — task registry, tab-to-task mapping
- `Client/Core/Frame.js` — tab close handler
- Work Order confirmation page `.ascx` — link click handler

**Test Criteria:**
- [ ] Create WO → confirmation → create another via link → close tab succeeds
- [ ] Create WO → confirmation → navigate away → close tab succeeds
- [ ] Multiple sequential creates via confirmation links all closeable
- [ ] Normal tab close (without 2nd creation) still works

**Estimate:** 3-4 hours

---

### HPS-139587 — System hangs when closing CashDrawerDeposit

| Field | Value |
|-------|-------|
| Priority | Critical |
| Status | Open |
| Type | Internal Defect |
| Module | Cashiering |
| Labels | NewUIPhase1, Regression |

**Reproduction:**
1. Navigate to Cashiering > Monitor Cashiering
2. Select a register (e.g., 1039-NReg3), click Drawer Deposit link
3. On CashDrawerDeposit page, set cursor on Employee field
4. Tab through ALL fields using keyboard (including read-only fields)
5. Close the CashDrawerDeposit tab, click Yes on confirmation
6. Monitor Cashiering page shows infinite loading spinner

**Root Cause Hypothesis:**

`idsTextbox._lastFocusEdit` is not initialized when focus passes through read-only fields. The focus handler only sets `_lastFocusEdit` for editable fields. When the page closes, the dirty detection logic checks `_lastFocusEdit` to determine if unsaved changes exist. Since it's null/undefined (never set because only read-only fields were focused), the comparison throws or enters an infinite loop in the event queue, blocking the parent page from resuming.

**Fix Approach:**
1. In `idsTextbox.ts`, find the focus event handler
2. Ensure `_lastFocusEdit` is initialized on ANY focus event, regardless of read-only state
3. The value stored can be the current value (for read-only fields, this never changes, so dirty detection correctly returns false)

**Files to Investigate:**
- `idsControls/src/controls/idsTextbox/idsTextbox.ts` — focus handler, `_lastFocusEdit` property
- `Client/Core/Frame.js` — dirty detection on tab close

**Test Criteria:**
- [ ] Tab through read-only fields → close page → no hang
- [ ] Tab through mix of editable + read-only → close → no hang
- [ ] Edit a field → close → dirty confirmation still appears
- [ ] Normal close without tabbing still works
- [ ] Other pages with read-only textboxes don't hang on close

**Estimate:** 2-3 hours

---

## Group 5B: Tab Loading Race Condition

### HPS-140229 — Tab information not loading after 3-4 permits

| Field | Value |
|-------|-------|
| Priority | Major |
| Status | Approved |
| Type | Bug |
| Assignee | Sean Keiffer Lee |
| Reporter | Customer (multiple agencies) |

**Reproduction:**
1. Open 3-4 permits in sequence (via InfoViewer or search results)
2. After the 4th permit, tabs appear blank — no content loads
3. Logging out and clearing cookies temporarily resolves it
4. Issue recurs after opening several more permits

**Root Cause Hypothesis:**

`TabLoadTab` and `TabFill` have a race condition. When multiple tabs are opened rapidly:
1. `TabLoadTab` initiates an async load for tab content
2. Before it completes, the user opens another tab
3. `TabFill` fires for the new tab before the previous `TabLoadTab` resolves
4. The tab loading queue gets corrupted — subsequent tabs never receive their content
5. `finishViewLoadWithHeaderTitle` enters an infinite retry loop waiting for content that will never arrive

The issue is exacerbated on MT environments where network latency is higher, explaining why it's reproducible on customer MT instances but harder to reproduce locally.

**Fix Approach:**
1. Add serialization to the tab loading queue — `TabFill` must wait for the current `TabLoadTab` to complete
2. Add a max retry count to `finishViewLoadWithHeaderTitle` (currently infinite)
3. Add a timeout fallback — if tab content doesn't load within N seconds, show an error state instead of infinite loading

**Files to Investigate:**
- `Client/CBlock/cblock.js` — `TabLoadTab`, `TabFill` methods
- `Client/Page/view.js` — `finishViewLoadWithHeaderTitle`
- `Client/Core/Frame.js` — tab queue management

**Test Criteria:**
- [ ] Open 5+ permits in rapid succession — all tabs load content
- [ ] Open permits with simulated network delay (throttle) — still loads
- [ ] Close and reopen tabs — content loads correctly
- [ ] Single permit open still works normally (no regression)
- [ ] If a tab fails to load, user sees error state (not infinite spinner)

**Estimate:** 4-6 hours

---

### HPS-137870 — Infinite loading in SGML

| Field | Value |
|-------|-------|
| Priority | Major |
| Status | Open |
| Type | Internal Defect |
| Labels | NewUIError, NewUIPhase1, NewUIUpgrade |

**Reproduction:**
1. Navigate to SGML (GIS Mapping Layers)
2. On the GIS Mappings grid, click Add button
3. Wait for GIS Mapping InfoViewer to fully load
4. Close the GIS Mapping InfoViewer
5. SGML page is stuck on infinite loading

**Root Cause Hypothesis:**

Shares root cause with HPS-140229. When the InfoViewer opens as a child view and then closes, the parent page's `TabLoadTab`/`TabFill` state is corrupted. The parent page tries to resume loading but `finishViewLoadWithHeaderTitle` enters the infinite retry loop because the view state was invalidated by the child's lifecycle.

**Fix Approach:**
Same fix as HPS-140229 — the serialization and max retry fixes will resolve both. Additionally:
1. Ensure child view close properly restores parent view state
2. The parent's loading state should be preserved/restored when a child InfoViewer opens and closes

**Files to Investigate:**
- Same as HPS-140229 plus:
- `Client/Page/view.js` — child view open/close lifecycle
- InfoViewer close handler — parent state restoration

**Test Criteria:**
- [ ] Open InfoViewer from grid → close → parent page resumes normally
- [ ] Open multiple InfoViewers in sequence → close all → parent loads
- [ ] SGML specifically: add GIS mapping → close InfoViewer → SGML responsive

**Estimate:** Included in HPS-140229 fix (shared root cause)

---

## Group 5C: Individual Tab/Nav Issues

### HPS-139037 — Call Center duplicate Details tabs multiplying

| Field | Value |
|-------|-------|
| Priority | Critical |
| Status | Approved |
| Type | Internal Defect |
| Assignee | Jerico Infante (but in Sean's group) |

**Reproduction:**
1. Go to Customer Service > Service Request Type, add a global detail page
2. Go to Customer Service > Call Center
3. Click search button — Job Lists tab shows service requests
4. Note: only one Details tab exists initially
5. Click an SR number from the Load SR column
6. Select another SR number
7. Each selection adds another Details tab (multiplying)

**Root Cause Hypothesis:**

When loading a new SR, the detail page tab creation logic doesn't check if a Details tab already exists. In Classic UI, the detail page was loaded into an existing container (iframe replacement). In New UI, each SR load triggers `idsTabset` to create a new tab instance without removing the previous one.

**Fix Approach:**
1. In the Call Center SR load handler, check if a Details tab already exists before creating a new one
2. If it exists, replace its content rather than creating a duplicate
3. Alternatively: remove the existing Details tab before adding the new one

**Files to Investigate:**
- `idsControls/src/controls/idsTabset/idsTabset.ts` — tab creation/removal
- Call Center page code — SR load handler
- Detail page loading logic — `DetailPageLoadBase`

**Test Criteria:**
- [ ] Load multiple SRs in sequence — only one Details tab exists at any time
- [ ] Details tab content updates to reflect the selected SR
- [ ] Detail page add-on conditions still evaluated correctly per SR

**Estimate:** 2-3 hours

---

### HPS-137933 — Detail page not displaying on add-on condition

| Field | Value |
|-------|-------|
| Priority | Major |
| Status | Approved |
| Type | Bug |
| Assignee | Pauline (but in Sean's group for investigation) |
| Reporter | City of Vancouver, WA |

**Reproduction:**
- Case 1: Start new application, set Work Type = Mechanical → detail page should appear but doesn't
- Case 2: Create app with different Work Type, save, then "Start another" and change to Mechanical → detail page appears
- Case 3: Case 2 fails if Details tab is rendered before changing Work Type

**Root Cause Hypothesis:**

The add-on condition is evaluated at tab render time, not reactively. When the user sets Work Type = Mechanical on a fresh form:
1. The Details tab renders before the Work Type value is committed to the business object
2. The add-on condition evaluates against the empty/default value → condition fails → page hidden
3. The condition is never re-evaluated when Work Type changes

In Case 2, the "Start another" flow pre-populates the business object before rendering, so the condition passes.

**Fix Approach:**
1. Make add-on condition evaluation reactive — re-evaluate when the controlling field changes
2. Or: defer initial condition evaluation until after the first data binding cycle completes
3. Hook into the field change event for the controlling field and trigger condition re-evaluation

**Files to Investigate:**
- `Client/Core/Frame.js` — add-on condition evaluation
- Detail page loading logic — condition check timing
- Business object binding — when values are committed

**Test Criteria:**
- [ ] Set Work Type = Mechanical on fresh form → detail page appears
- [ ] Change Work Type from Mechanical to something else → detail page hides
- [ ] "Start another" flow still works
- [ ] Other add-on conditions (non-Work Type) still function

**Estimate:** 2-3 hours

---

### HPS-135710 — Infor Reports not displaying for non-Asset modules

| Field | Value |
|-------|-------|
| Priority | Major |
| Status | Open |
| Type | Internal Defect |
| Labels | NewUIPhase1, NewUITabs |

**Reproduction:**
1. Open Infor Reports from Asset Management menu → reports display correctly
2. Open Infor Reports from Billing, Building Permits, Portal, or Work Management menu
3. Page opens with correct tab focused but no reports listed
4. Click to a different tab then back → reports appear

**Root Cause Hypothesis:**

The Infor Reports page has a tab-based layout. When opened from Asset Management, the initial tab load triggers correctly. For other modules, the tab is focused (highlighted) but the content load event doesn't fire. This is likely because the Asset Management tab is the default/first tab, and its content loads on page init. Other tabs only load content on the `tabactivated` event, which doesn't fire when the tab is pre-selected via URL parameter.

**Fix Approach:**
1. On page load, if a non-default tab is pre-selected (via module parameter), explicitly trigger the content load for that tab
2. Or: fire the `tabactivated` event programmatically when the initial tab is set from the URL

**Files to Investigate:**
- Infor Reports page `.ascx` — tab initialization
- `idsControls/src/controls/idsTabset/idsTabset.ts` — `tabactivated` event firing
- URL parameter handling for module selection

**Test Criteria:**
- [ ] Open Infor Reports from Billing → reports display immediately
- [ ] Open from Work Management → reports display immediately
- [ ] Open from Asset Management → still works (no regression)
- [ ] Direct URL with module parameter → correct tab loads content

**Estimate:** 1-2 hours

---

### HPS-139038 — Call Center "More" button on all sections initially

| Field | Value |
|-------|-------|
| Priority | Major |
| Status | Open |
| Type | Internal Defect |
| Labels | NewUIPhase1, NewUITabs |

**Reproduction:**
1. Go to Customer Service > Call Center
2. On initial load, "More" button appears under all sections
3. Navigate to different tabs and back — button disappears

**Root Cause Hypothesis:**

The "More" button visibility is controlled by an overflow check — it should only appear when content exceeds the visible area. On initial render, the overflow check runs before the layout is fully calculated (content hasn't been measured yet). Since the browser hasn't painted, `scrollHeight > clientHeight` returns true for all sections. After navigating away and back, the layout is recalculated correctly.

**Fix Approach:**
1. Defer the overflow check until after the first paint (use `requestAnimationFrame` or `setTimeout(0)`)
2. Or: run the overflow check on the `load` event rather than during initial render
3. Or: use a `ResizeObserver` to trigger the check when content dimensions stabilize

**Files to Investigate:**
- Call Center page code — "More" button visibility logic
- `Client/Page/view.js` — initial render timing
- Overflow detection utility (if shared)

**Test Criteria:**
- [ ] Call Center initial load — "More" button only shows where content actually overflows
- [ ] Resize window — "More" button appears/disappears correctly
- [ ] Other pages with "More" buttons not affected

**Estimate:** 1-2 hours

---

## Group 7: Dropdown Controls

### HPS-137640 — Dropdown not showing all items after type-search

| Field | Value |
|-------|-------|
| Priority | Major |
| Status | Open |
| Type | Internal Defect |
| Labels | NewUIDropdown, NewUIPhase1, SystemModule |

**Reproduction:**
1. Go to Configuration Editor (SCE)
2. In configuration dropdown, type "Aut" → highlight Autocomplete → press Enter
3. Confirm Autocomplete loads
4. Click the dropdown again → full list displays (correct)
5. Type "Aut" again → select Auto Complete with mouse
6. Click the dropdown
7. Dropdown only shows filtered results, not full list

**Root Cause Hypothesis:**

The `idsDropdown` control maintains a filter state internally. When the user types to filter and selects via keyboard (Enter), the filter is cleared on selection. But when selecting via mouse click, the filter clear logic doesn't execute — the `mousedown` event on the option fires before the `blur` event on the filter input, so the filter text remains in state. Next time the dropdown opens, it applies the stale filter.

**Fix Approach:**
1. In `idsDropdown.ts`, ensure the filter state is cleared on ANY selection (keyboard or mouse)
2. Or: clear the filter state when the dropdown opens (regardless of how the previous selection was made)
3. The safest fix is clearing on open — this handles all edge cases

**Files to Investigate:**
- `idsControls/src/controls/idsDropdown/idsDropdown.ts` — filter state management, open/close handlers, selection handlers

**Test Criteria:**
- [ ] Type to filter → select with mouse → reopen → full list shows
- [ ] Type to filter → select with keyboard → reopen → full list shows
- [ ] Type to filter → click away (no selection) → reopen → full list shows
- [ ] Filter still works correctly when typing (not permanently disabled)

**Estimate:** 2 hours

---

### HPS-134190 — Dropdown field moves to top of page when clicked

| Field | Value |
|-------|-------|
| Priority | Major |
| Status | Development |
| Type | Internal Defect |
| Assignee | Sean Keiffer Lee |
| Labels | NewUIDropdown, AssetManagementModule |

**Reproduction:**
1. Go to Asset Management > Facilities > Building > Create
2. Under 'Building Address', click Address dropdown
3. Page scrolls to top / dropdown appears at top of page
4. Also occurs in modals (PSI popups) and Create Unit Schedules

**Root Cause Hypothesis:**

The dropdown popup positioning uses `scrollIntoView()` or equivalent to ensure the dropdown is visible. However, it's calling this on the popup element rather than the trigger element, causing the page to scroll to where the popup is absolutely positioned (top of the document). In modals, the same issue occurs because the popup is appended to `document.body` rather than the modal container.

**Fix Approach:**
1. Remove or fix the `scrollIntoView` call — the dropdown should position relative to its trigger element using `getBoundingClientRect()`
2. For modals: ensure the popup is appended to the modal container (or positioned relative to it), not `document.body`
3. Use `position: fixed` with calculated coordinates from the trigger element

**Files to Investigate:**
- `idsControls/src/controls/idsDropdown/idsDropdown.ts` — popup positioning, open handler
- Dropdown popup CSS — positioning rules
- Modal integration — popup container

**Test Criteria:**
- [ ] Click dropdown on a page with scroll → page doesn't scroll
- [ ] Dropdown appears directly below the trigger field
- [ ] Dropdown in modal → positions correctly within modal
- [ ] Dropdown near bottom of viewport → flips above if needed
- [ ] All affected pages (Building Create, Unit Schedules, PSI popups) fixed

**Estimate:** 2-3 hours

---

### HPS-139628 + HPS-137007 — Content Manager dropdown issues

| Field | Value |
|-------|-------|
| Priority | Major |
| Status | Open |
| Type | Internal Defect |
| Labels | NewUIDropdown, NewUIPhase1 |

**Reproduction (both tickets share steps):**
1. Go to Lookup Work Orders (WLWO)
2. Click Content Manager button
3. Click Controls > New Drop-Down Box
4. Click on the drop-down box in the designer
5. In Control Explorer, go to Bind property
6. Select WorkOrder.IsCompleted
7. Control disappears from the designer
8. Change ID to `dd_Approval_Status`
9. File > Commit And Close → throws duplicate ID error

**Root Cause Hypothesis:**

Two issues combined:
1. **Control disappears on bind:** When a dropdown is bound to a business object property in New UI, the Content Manager re-renders the control. The re-render in New UI destroys and recreates the DOM element, but the designer's reference to the element is lost. In Classic UI, the re-render was in-place (innerHTML replacement).

2. **Duplicate ID error:** The `ControlIdDiscovery` logic (same system as HPS-137918) detects the dropdown's ID as a duplicate because the destroyed-and-recreated element briefly exists twice in the DOM during the re-render cycle. Or: the ID check runs against all tabs (as the error message states), and another tab has a control with the same auto-generated ID.

**Fix Approach:**
1. For the disappearing control: ensure Content Manager's designer maintains a reference to the control by ID (not DOM reference) and re-queries after bind
2. For the duplicate ID: scope the ID uniqueness check to the current tab/page only (same fix direction as HPS-137918)

**Files to Investigate:**
- Content Manager designer code — control binding handler
- `ControlIdDiscovery` / `PageEditorBase.cs` — ID uniqueness scope
- `idsDropdown` — re-render on property bind

**Test Criteria:**
- [ ] Bind dropdown to business object → control remains visible in designer
- [ ] Change control ID → save → no duplicate error
- [ ] Multiple dropdowns on same page with different IDs → all save correctly
- [ ] Classic UI behavior preserved (no regression)

**Estimate:** 3-4 hours (combined)

---

## Group 10: Detail Pages / Content Manager

### HPS-137918 — Duplicate Control IDs (false positive)

| Field | Value |
|-------|-------|
| Priority | Major |
| Status | Approved |
| Type | Bug |
| Assignee | Sean Keiffer Lee |

**Full investigation exists:** See `task-hps137918-findings/wf-05-22-2026-001-task-hps137918-findings.md`

**Summary:** False positive duplicate ID errors when multiple detail pages load into the same container. The ID namespace is shared across pages — two different `.ascx` files with the same auto-generated ID (e.g., `ctrl0`) collide.

**Fix:** Scope control IDs per detail page container. Three options evaluated (see existing action plan). Recommended: Option 3 (source tracking) as lowest-effort first pass.

**Estimate:** 5-8 hours

---

### HPS-138070 — Content Manager pages not recognizing business object

| Field | Value |
|-------|-------|
| Priority | Major |
| Status | Open |
| Type | Bug |
| Reporter | Town of Brookhaven (via Infor) |

**Reproduction:**
1. Enable Modernized UI
2. Open a page with Content Manager custom pages that reference a business object
3. Data Explorer is empty — business object not recognized
4. Reverting to Classic UI restores functionality

**Root Cause Hypothesis:**

In Classic UI, Content Manager pages are loaded in iframes that inherit the parent page's business object context via the URL or a shared JavaScript context. In New UI, pages are loaded as components within the same DOM — the business object context passing mechanism is different.

The Content Manager page initialization likely calls a method to get the current business object (e.g., `getBusinessObject()` or reads from a global variable). In New UI, this method/variable isn't populated because the page loading mechanism changed.

**Fix Approach:**
1. Find where Content Manager pages read their business object context
2. Ensure the New UI page loading mechanism passes the business object reference to CM pages
3. This may require updating `DetailPageLoadBase` or the CM page initialization to explicitly set the business object context

**Files to Investigate:**
- Content Manager page initialization code
- `DetailPageLoadBase.cs` — how business object context is passed to loaded pages
- New UI page framework — context propagation to child components
- Compare Classic UI iframe URL parameters vs New UI component props

**Test Criteria:**
- [ ] CM custom page with business object binding → Data Explorer shows fields
- [ ] Multiple CM pages on same parent → each gets correct business object
- [ ] Classic UI still works (no regression)
- [ ] Customer's specific scenario (Brookhaven) verified

**Estimate:** 3-4 hours

---

## Standalone Tickets

### HPS-140283 — Save search fails with agency component (duplicate column name)

| Field | Value |
|-------|-------|
| Priority | Major |
| Status | Approved |
| Type | Bug |
| Labels | City_of_Portland, Reproducible |

**Reproduction:**
1. Go to Asset lookup page
2. Note: core "Area" field is hidden, agency "Area" field is added (from AgencyDefined table linked to AssetManagement.COMP)
3. Use the agency "Area" field as search criteria
4. Try to save the search
5. Error: "A transaction had not been committed or rolledback prior to a request to close a connection. SAVEPOINTS: AddAdhocReport"
6. Additional error: "Could not find moniker for Hansen.AssetManagement.AgencyDefined.BESAllAssetsDP"

**Root Cause Hypothesis:**

The saved search query builder constructs column references without table qualification. When both a core field and an agency field share the same column name ("Area"), the SQL builder generates a query with an ambiguous column reference. The database throws a duplicate column error, which causes the transaction to fail without proper rollback.

The moniker error is secondary — it occurs because the agency data provider path isn't registered in the config file for the saved search context.

**Fix Approach:**
1. In the saved search query builder, qualify all column references with their table alias (e.g., `core.Area` vs `agency.Area`)
2. Register the agency data provider moniker in the appropriate config
3. Ensure the transaction is properly rolled back on failure (defensive fix)

**Files to Investigate:**
- Saved search / AdhocReport query builder (likely `Hansen.Core.Reporting` namespace)
- Agency component column resolution logic
- Data provider moniker registration config

**Test Criteria:**
- [ ] Save search with agency "Area" field → succeeds
- [ ] Save search with core "Area" field → still works
- [ ] Save search with both agency and core fields of same name → disambiguated correctly
- [ ] Other agency fields (non-conflicting names) still work

**Estimate:** 3-4 hours

---

### HPS-139164 — Unable to update Agency Code table description column length

| Field | Value |
|-------|-------|
| Priority | Major |
| Status | Approved |
| Type | Bug |
| Assignee | Sean Keiffer Lee |

**Reproduction:**
1. Go to Schema Manager (SSM)
2. Expand Enhancement Product Families > AgencyNASSCO > DirectionOfSurvey
3. Click Columns > Edit
4. Open the DESCRIPT column
5. Update the length value
6. Save
7. Length change is not persisted (reverts to original)

**Root Cause Hypothesis:**

The Schema Manager save logic has a condition that treats the DESCRIPT column differently. Possible causes:
1. The save handler checks column type and skips "description" columns (perhaps to protect system columns)
2. The UI allows editing but the API/backend rejects the change silently
3. There's a validation rule that caps description column length at a specific value

The fact that the Code column length CAN be updated suggests the issue is specific to the DESCRIPT column name or type.

**Fix Approach:**
1. Find the Schema Manager column save handler (SSM module)
2. Check if there's a column name filter (e.g., `if (columnName == "DESCRIPT") skip`)
3. Check if there's a column type restriction (varchar vs nvarchar length limits)
4. If it's a deliberate restriction, determine if it should apply to agency tables (probably not)

**Files to Investigate:**
- Schema Manager (SSM) module — column update handler
- Agency table schema management code
- Column length validation rules

**Test Criteria:**
- [ ] Update DESCRIPT column length → change persists after save
- [ ] Update Code column length → still works (no regression)
- [ ] Update other agency table columns → all persist
- [ ] System/core table DESCRIPT columns → should still be protected (if that's the intent)

**Estimate:** 2-3 hours

---

## Cross-Group Dependencies

| Ticket | Depends On | Reason |
|--------|-----------|--------|
| HPS-137870 | HPS-140229 | Same root cause — fix together |
| HPS-139628 + HPS-137007 | HPS-137918 | Shares duplicate ID detection issue |
| HPS-139037 | HPS-137933 | Both involve detail page tab lifecycle in New UI |

## Total Estimates

| Sub-Group | Tickets | Estimate |
|-----------|---------|----------|
| 5A: Tab Close/Lifecycle | 2 | 5-7h |
| 5B: Tab Loading Race | 2 | 4-6h |
| 5C: Individual Tab/Nav | 4 | 7-10h |
| 7: Dropdown Controls | 4 | 7-9h |
| 10: Detail Pages/CM | 2 | 8-12h |
| Standalone | 2 | 5-7h |
| **Total** | **16** | **36-51h** |
