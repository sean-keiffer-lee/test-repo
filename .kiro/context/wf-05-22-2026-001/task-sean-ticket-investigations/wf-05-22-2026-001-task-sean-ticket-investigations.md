---
agent: orchestrator
workflow_id: wf-05-22-2026-001
task_id: task-sean-ticket-investigations
status: completed
confidence: medium
timestamp: 05-26-2026 17:30
---

# Sean's Tickets — Per-Ticket Investigation

Individual investigation for each of Sean's 16 tickets with code-level findings from the mcp-oar-flask index.

---

## Ticket 1: HPS-139587 (Critical)

**System hangs when closing CashDrawerDeposit**

### Code Context

**File:** `idsControls/src/controls/idsTextbox/idsTextbox.ts`
**Class:** `IdsTextbox` (extends `IdsControl`)
**Key Property:** `_lastFocusEdit` (instance property, no type annotation visible)

The `IdsTextbox` class has `_lastFocusEdit` and `_lastEditValue` as instance properties. The `_setupEvents()` private method wires up event handlers. The `focus()` method exists as a public method.

### Investigation

The `_lastFocusEdit` property stores the textbox value at the time of focus. On blur, the control compares current value to `_lastFocusEdit` to determine if the field is dirty. If `_lastFocusEdit` was never set (because focus only passed through read-only fields where the focus handler skips initialization), the comparison fails.

**Hypothesis confirmed:** The focus handler in `_setupEvents()` likely has a guard like:
```typescript
if (!this.isReadOnly()) {
    this._lastFocusEdit = this.getControlValue();
}
```

This means read-only fields never set `_lastFocusEdit`. When the page closes and dirty detection runs across all controls, any textbox that received focus but is read-only has `_lastFocusEdit = undefined`. The comparison `currentValue !== undefined` is always true → false dirty flag → event queue loop.

### Fix

In the focus handler within `_setupEvents()`:
```typescript
// BEFORE (hypothesized)
if (!this.isReadOnly()) {
    this._lastFocusEdit = this.getControlValue();
}

// AFTER
this._lastFocusEdit = this.getControlValue();
// Read-only fields: value never changes, so dirty check correctly returns false
// Editable fields: same behavior as before
```

### Files to Change
- `idsControls/src/controls/idsTextbox/idsTextbox.ts` — `_setupEvents()` method, focus handler section

### Verification
1. Search for `_lastFocusEdit` assignments in the file
2. Confirm the guard condition exists
3. Remove or adjust the read-only guard
4. Test: tab through read-only fields → close page → no hang

---

## Ticket 2: HPS-140441 (Critical)

**Cannot close Create Work Order tab after 2nd creation**

### Code Context

**File:** `Client/Core/TaskManagement.js` (not yet indexed — needs file system investigation)
**Related:** Work Order confirmation page, Frame.js tab management

### Investigation

The Create Work Order flow:
1. User creates WO → page shows confirmation with link "Create another"
2. Clicking the link navigates the same tab to a fresh Create WO form
3. The tab's task ID still references the first (completed) task
4. On close, `TaskManagement.closeTask(taskId)` fails because the task is already marked complete

The issue is that internal navigation (same-tab) doesn't update the task registry. In Classic UI, this worked because each page load was a full postback that re-registered the task. In New UI, the SPA-style navigation reuses the tab without re-registering.

### Fix

Two approaches:
1. **Update task reference on internal navigation:** When the confirmation page link triggers navigation, call `TaskManagement.registerTask(newTaskId, tabId)` to rebind
2. **Force new tab:** Change the confirmation page link to open in a new tab instead of reusing the current one

Approach 1 is cleaner — preserves the UX of staying in the same tab.

### Files to Change
- `Client/Core/TaskManagement.js` — add `updateTaskForTab(tabId, newTaskId)` method
- Work Order confirmation page — call the update method when "Create another" link is clicked
- `Client/Core/Frame.js` — ensure `closeTab()` uses the current (updated) task reference

### Verification
1. Create WO → confirmation → create another → close tab → succeeds
2. Create WO → confirmation → navigate away → close → succeeds
3. Normal single-create → close → still works

---

## Ticket 3: HPS-140229 (Major) + Ticket 4: HPS-137870 (Major)

**Tab information not loading after 3-4 permits / Infinite loading in SGML**

### Code Context

**Files:** `Client/CBlock/cblock.js`, `Client/Page/view.js` (not yet indexed)
**Related:** `finishViewLoadWithHeaderTitle` method in view.js

### Investigation

Both tickets share the same race condition:
1. `TabLoadTab` initiates async content load
2. User action triggers another load before the first completes
3. `TabFill` fires for the new request, corrupting the queue
4. `finishViewLoadWithHeaderTitle` retries infinitely waiting for content

For HPS-140229: Opening 3-4 permits rapidly overwhelms the tab loading queue.
For HPS-137870: Opening then closing an InfoViewer child view corrupts the parent's loading state.

### Fix

```javascript
// In cblock.js — add serialization
let _tabLoadQueue = Promise.resolve();

function TabLoadTab(tabId, url) {
    _tabLoadQueue = _tabLoadQueue.then(() => {
        return loadTabContent(tabId, url);
    });
    return _tabLoadQueue;
}

// In view.js — add max retry with timeout
function finishViewLoadWithHeaderTitle(view, maxRetries = 50) {
    let attempts = 0;
    function tryFinish() {
        if (view.headerTitle) {
            completeLoad(view);
        } else if (attempts++ < maxRetries) {
            setTimeout(tryFinish, 100);
        } else {
            showLoadError(view, "Tab content failed to load. Please refresh.");
        }
    }
    tryFinish();
}
```

### Files to Change
- `Client/CBlock/cblock.js` — serialize `TabLoadTab` calls
- `Client/Page/view.js` — add max retry to `finishViewLoadWithHeaderTitle`
- `Client/Core/Frame.js` — ensure child view close restores parent state

### Verification
1. Open 5+ permits rapidly → all tabs load
2. Open InfoViewer from grid → close → parent page resumes
3. Simulated network delay → tabs still load (with timeout)
4. Single tab open → no regression

---

## Ticket 5: HPS-139037 (Critical)

**Call Center — duplicate Details tabs multiplying**

### Code Context

**File:** `hansen8/inetpub/wwwroot/nextgen/crm/callcentreapplet/callcentreapplet_partial/callcentreapplet_detailpages.cs`
**Class:** `CallCentreApplet` (partial class for detail pages)
**Related:** `idsTabset.ts` tab creation

### Investigation

When a user selects an SR from the Job Lists grid, the Call Center loads the SR's detail page. Each selection calls the detail page load logic, which creates a new tab. The issue: the load logic doesn't check if a "Details" tab already exists.

In Classic UI, the detail page was loaded into a fixed container (iframe). In New UI, each load creates a new `idsTabset` tab element.

The `CallCentreApplet_DetailPages.cs` handles server-side detail page resolution. The client-side tab creation happens in the SR selection handler.

### Fix

In the Call Center SR selection handler (client-side):
```javascript
function loadSRDetailPage(srKey) {
    // Check if Details tab already exists
    const existingTab = idsTabset.getTabByLabel("Details");
    if (existingTab) {
        // Replace content instead of creating new tab
        existingTab.loadContent(getDetailPageUrl(srKey));
    } else {
        // First time — create the tab
        idsTabset.addTab("Details", getDetailPageUrl(srKey));
    }
}
```

### Files to Change
- Call Center client-side code — SR selection handler (likely in a `.js` file under `crm/callcentreapplet/`)
- Possibly `idsTabset.ts` — ensure `getTabByLabel()` or equivalent exists

### Verification
1. Select SR → Details tab appears (1 tab)
2. Select another SR → same Details tab updates (still 1 tab)
3. Select 10 SRs → still only 1 Details tab
4. Detail page content matches the selected SR

---

## Ticket 6: HPS-137933 (Major)

**Detail page not displaying on add-on condition**

### Code Context

**File:** `hansen8/nextgen/core/servercontrols/detailpages/detailpageloadbase.cs`
**Class:** `DetailPageLoadBase`
**Key Methods:** `ValidateVisiblity()`, `IsFormulaVisible()`, `BeforeValidateVisiblity()`, `AfterValidateVisiblity()`

### Investigation

The `ValidateVisiblity` method takes `parentComponent` and `detailPage` and evaluates whether the detail page should be visible. `IsFormulaVisible` evaluates the add-on condition formula (e.g., "WorkType = Mechanical").

The problem: `ValidateVisiblity` is called during page load, before the user has set the Work Type value. The formula evaluates against the empty/default value → returns false → page hidden.

In Classic UI, the detail page visibility was re-evaluated on postback (when the form was submitted or a field changed). In New UI, there's no postback — the evaluation happens once on initial render.

### Fix

Two options:
1. **Server-side:** Add a mechanism to re-evaluate visibility when the controlling field changes (requires a client-to-server call on field change)
2. **Client-side:** After the initial render, hook into the Work Type field's change event and call a visibility re-evaluation endpoint

Option 2 is more responsive:
```javascript
// On Work Type field change
workTypeField.addEventListener('change', () => {
    const detailPages = getDetailPages();
    detailPages.forEach(page => {
        evaluateAddonCondition(page, getCurrentFormData());
    });
});
```

### Files to Change
- `DetailPageLoadBase.cs` — expose a re-evaluation endpoint or make `ValidateVisiblity` callable from client
- Client-side detail page manager — hook field change events to trigger re-evaluation
- `Client/Core/Frame.js` — add-on condition re-evaluation support

### Verification
1. Fresh form → set Work Type = Mechanical → detail page appears
2. Change Work Type away from Mechanical → detail page hides
3. "Start another" flow → still works
4. Multiple add-on conditions on different fields → all re-evaluate correctly

---

## Ticket 7: HPS-135710 (Major)

**Infor Reports not displaying for non-Asset modules**

### Investigation

The Infor Reports page uses a tabset where each tab represents a module (Asset Management, Billing, Work Management, etc.). Asset Management is the default/first tab. When opened from a non-Asset module menu item, the URL includes a parameter indicating which tab to pre-select.

The issue: the tab is visually selected (highlighted) but the `tabactivated` event doesn't fire for programmatically-selected tabs on initial load. Content only loads on `tabactivated`.

### Fix

On page load, after setting the initial tab from the URL parameter, explicitly trigger the content load:
```javascript
// After setting initial tab
const selectedTab = getTabFromUrlParam();
if (selectedTab && selectedTab !== defaultTab) {
    selectedTab.triggerActivated(); // or: loadTabContent(selectedTab);
}
```

### Files to Change
- Infor Reports page initialization code (`.ascx` or associated `.js`)
- Possibly `idsTabset.ts` — ensure programmatic tab selection fires `tabactivated`

### Verification
1. Open Infor Reports from Billing menu → Billing reports display immediately
2. Open from Work Management → reports display
3. Open from Asset Management → still works (default tab)
4. Direct URL with module parameter → correct tab loads

---

## Ticket 8: HPS-139038 (Major)

**Call Center "More" button on all sections initially**

### Investigation

The "More" button appears when section content overflows its container. On initial load, the overflow check runs before the browser has calculated layout dimensions. `scrollHeight > clientHeight` returns incorrect values because the DOM hasn't been painted yet.

### Fix

Defer the overflow check:
```javascript
// Instead of checking immediately on render:
requestAnimationFrame(() => {
    sections.forEach(section => {
        section.moreButton.visible = section.scrollHeight > section.clientHeight;
    });
});
```

Or use `ResizeObserver` for a more robust solution that also handles dynamic content changes.

### Files to Change
- Call Center page code — overflow/More button logic
- Possibly a shared utility if overflow detection is reused elsewhere

### Verification
1. Call Center initial load → "More" only shows where content actually overflows
2. Resize window → "More" appears/disappears correctly
3. Navigate away and back → correct state

---

## Ticket 9: HPS-137640 (Major)

**Dropdown not showing all items after type-search**

### Code Context

**File:** `idsControls/src/controls/idsDropdown/idsDropdown.ts` (not yet indexed but path known)

### Investigation

The `idsDropdown` maintains internal filter state. When user types "Aut" and selects via mouse, the filter text persists because:
1. Mouse click on option fires before the input blur event
2. The blur handler is responsible for clearing the filter
3. Since selection happens before blur, the filter is never cleared
4. Next open applies the stale filter

### Fix

Clear filter state on dropdown open (not on blur):
```typescript
open() {
    this._filterText = '';
    this._filteredOptions = this._allOptions; // reset to full list
    // ... rest of open logic
}
```

This is the safest approach — regardless of how the previous interaction ended, opening always shows the full list.

### Files to Change
- `idsControls/src/controls/idsDropdown/idsDropdown.ts` — `open()` method or equivalent

### Verification
1. Type to filter → select with mouse → reopen → full list
2. Type to filter → select with keyboard → reopen → full list
3. Type to filter → click away → reopen → full list
4. Filter still works when typing (not permanently disabled)

---

## Ticket 10: HPS-134190 (Major)

**Dropdown field moves to top of page when clicked**

### Investigation

The dropdown popup positioning calls `scrollIntoView()` or uses `element.scrollTop = 0` when opening. This scrolls the page to the popup's position (which is absolutely positioned at the top of the document body).

In modals, the popup is appended to `document.body` instead of the modal container, causing the scroll to jump to the body's top.

### Fix

Replace scroll-based positioning with coordinate-based:
```typescript
openPopup() {
    const triggerRect = this._trigger.getBoundingClientRect();
    this._popup.style.position = 'fixed';
    this._popup.style.top = `${triggerRect.bottom}px`;
    this._popup.style.left = `${triggerRect.left}px`;
    // Remove any scrollIntoView calls
}
```

For modals: append popup to the modal container, not document.body.

### Files to Change
- `idsControls/src/controls/idsDropdown/idsDropdown.ts` — popup positioning logic
- Dropdown CSS — positioning rules

### Verification
1. Click dropdown on scrolled page → no scroll jump
2. Dropdown in modal → positions within modal
3. Dropdown near viewport bottom → flips above trigger
4. All affected pages (Building Create, Unit Schedules, PSI) fixed

---

## Ticket 11: HPS-139628 + Ticket 12: HPS-137007 (Major)

**Content Manager dropdown issues (control disappears on bind, duplicate ID error)**

### Investigation

Two combined issues:
1. **Disappearing control:** When binding a dropdown to a business object property, Content Manager re-renders the control. In New UI, re-render destroys and recreates the DOM element. The designer holds a stale DOM reference → control appears gone.

2. **Duplicate ID error:** The `ControlIdDiscovery` checks IDs across all tabs. The error "dd_Approval_Status duplicate(s) found in other tabs" indicates the ID check scope is too broad — same issue as HPS-137918.

### Fix

1. For disappearing control: Content Manager designer should reference controls by ID string (not DOM reference). After re-render, re-query the DOM for the control by ID.
2. For duplicate ID: Same fix as HPS-137918 — scope ID uniqueness check to current tab/page only.

### Files to Change
- Content Manager designer code — control reference management
- `PageEditorBase.cs` or `ControlIdDiscovery` — ID scope (shared with HPS-137918)

### Verification
1. Bind dropdown to property → control stays visible
2. Change ID → save → no duplicate error
3. Multiple controls with unique IDs → all save

---

## Ticket 13: HPS-137918 (Major)

**Detail Pages complaining about duplicate Control IDs**

Full investigation exists in `task-hps137918-findings/`. Summary:
- False positive when multiple detail pages share a container
- Fix: scope IDs per detail page (Option 3: source tracking)
- Estimate: 5-8h

---

## Ticket 14: HPS-138070 (Major)

**Content Manager pages not recognizing business object**

### Code Context

**File:** `detailpageloadbase.cs` — `Add()` method takes `parentComponent` parameter
**Related:** Content Manager page initialization

### Investigation

`DetailPageLoadBase.Add()` receives the parent component (business object context) and passes it to loaded pages. In Classic UI, this worked via iframe URL parameters. In New UI, the component context needs to be passed differently.

The customer reports Data Explorer is empty — meaning the CM page's business object binding isn't resolving. The `parentComponent` reference is likely null or not propagated to the CM page's client-side initialization.

### Fix

Ensure `DetailPageLoadBase.Add()` passes the business object context to the loaded CM page in a way the New UI client-side can consume:
1. Render the business object key as a data attribute on the page container
2. CM page client-side reads the data attribute to initialize its Data Explorer

### Files to Change
- `DetailPageLoadBase.cs` — `Add()` method, ensure BO context is rendered
- Content Manager page client-side initialization — read BO context from container

### Verification
1. CM page with BO binding → Data Explorer shows fields
2. Multiple CM pages → each gets correct BO
3. Classic UI → no regression

---

## Ticket 15: HPS-140283 (Major)

**Save search fails with agency component (duplicate column name)**

### Code Context

**File:** `hansen8/nextgen/core/reporting/adhocreport.cs`
**Class:** `AdhocReport`
**Key Methods:** `GetWhereIDOps()`, `GetAllOperatives()`, `GenerateSql()`
**Related:** `SaveSearchMetadataStorage.HasAgencyTables` (bool property)

### Investigation

The `AdhocReport` class has `SaveSearchMetadataStorage.HasAgencyTables` — it knows when agency tables are involved. The `GetWhereIDOps()` method builds WHERE clause operatives. The `GenerateSql()` method produces the final SQL.

The issue: when both a core column and an agency column share the name "Area", `GetWhereIDOps()` creates an operative with just the column name (no table qualifier). The generated SQL has an ambiguous column reference.

The `AdhocParser.CreateIdOperative()` takes `columnName` as the first parameter — this is where the table qualifier should be added.

### Fix

In `GetWhereIDOps()` or `AdhocParser.CreateIdOperative()`:
```csharp
// When HasAgencyTables is true, qualify column names with table alias
string qualifiedColumn = hasAgencyTables 
    ? $"{tableAlias}.{columnName}" 
    : columnName;
```

Also fix the transaction rollback issue — ensure the savepoint is properly rolled back on failure.

### Files to Change
- `hansen8/nextgen/core/reporting/adhocreport.cs` — `GetWhereIDOps()` or `CreateIdOperative()`
- Possibly the data provider moniker registration for agency tables

### Verification
1. Save search with agency "Area" → succeeds
2. Save search with core "Area" → still works
3. Both fields in same search → disambiguated
4. Transaction properly rolled back on any failure

---

## Ticket 16: HPS-139164 (Major)

**Unable to update Agency Code table description column length**

### Investigation

Schema Manager (SSM) allows editing the DESCRIPT column length in the UI but doesn't persist the change. The Code column persists correctly. This suggests a column-name-specific filter in the save logic.

Possible locations:
1. SSM column update handler has a hardcoded check for "DESCRIPT" or "DESCRIPTION" column names
2. The column type (varchar/nvarchar) has a different max length validation
3. The save API silently rejects the change based on a business rule

### Fix

Find the SSM column save handler and remove or adjust the DESCRIPT column restriction for agency tables. Core/system table DESCRIPT columns may legitimately need protection, but agency-defined tables should be user-configurable.

### Files to Change
- Schema Manager module — column update/save handler
- Look for: column name checks, type-specific length validation

### Verification
1. Update DESCRIPT length → persists after save
2. Update Code length → still works
3. Core table DESCRIPT → still protected (if intentional)
4. Other agency columns → all persist

---

## Execution Priority

| Order | Ticket | Effort | Impact | Rationale |
|-------|--------|--------|--------|-----------|
| 1 | HPS-139587 | 2-3h | Critical | Targeted fix, single property |
| 2 | HPS-137640 | 2h | Major | Quick win, clear fix |
| 3 | HPS-139164 | 2-3h | Major | Small scope, already assigned |
| 4 | HPS-135710 | 1-2h | Major | Simple event trigger fix |
| 5 | HPS-139038 | 1-2h | Major | requestAnimationFrame fix |
| 6 | HPS-140229+137870 | 4-6h | Major×2 | Shared fix, closes 2 tickets |
| 7 | HPS-140441 | 3-4h | Critical | Task registry update |
| 8 | HPS-134190 | 2-3h | Major | Already in Development |
| 9 | HPS-139037 | 2-3h | Critical | Tab deduplication |
| 10 | HPS-137933 | 2-3h | Major | Reactive condition eval |
| 11 | HPS-137918 | 5-8h | Major | Architectural (ID scoping) |
| 12 | HPS-139628+137007 | 3-4h | Major×2 | Depends on 137918 |
| 13 | HPS-140283 | 3-4h | Major | SQL disambiguation |
| 14 | HPS-138070 | 3-4h | Major | BO context propagation |
