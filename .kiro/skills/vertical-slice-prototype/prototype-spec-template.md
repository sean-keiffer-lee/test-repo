# Prototype Spec: {{PROTOTYPE_NAME}}

## Overview
{{DESCRIPTION}}

## Configuration
- **Depth:** {{DEPTH}} (look-only | look-and-feel | full)
- **UI Framework:** {{UI_FRAMEWORK}} (ids-enterprise-wc | styled-html)
- **Module:** {{MODULE_NAME}}
- **Tab:** {{TAB_NAME}}
- **Output Path:** {{OUTPUT_PATH}}

## Fields

| Name | Type | Label | Required | Options/Notes |
|------|------|-------|----------|---------------|
{{#FIELDS}}
| {{name}} | {{type}} | {{label}} | {{required}} | {{notes}} |
{{/FIELDS}}

## Behaviors

{{#BEHAVIORS}}
- **When:** {{trigger}}
  **Then:** {{action}}
{{/BEHAVIORS}}

## Sample Data

```json
{{SAMPLE_DATA_JSON}}
```

## Data Schema

**Table:** {{TABLE_NAME}}

| Column | Type | Length | Nullable | Notes |
|--------|------|--------|----------|-------|
{{#COLUMNS}}
| {{name}} | {{type}} | {{length}} | {{nullable}} | {{notes}} |
{{/COLUMNS}}

## App Shell Configuration

```yaml
module_name: "{{MODULE_NAME}}"
user_name: "Demo User"
agency_name: "Demo Agency"
tabs:
  - label: "{{TAB_NAME}}"
    active: true
  - label: "General"
    active: false
record_status: "New"
```

## Developer Instructions

1. Use the app-shell-template.html as the HTML wrapper
2. Replace `{{PROTOTYPE_CONTENT}}` with the form/grid layout for the fields above
3. Replace `{{PROTOTYPE_SCRIPT}}` with client-side logic for the behaviors
4. For the dev server (server.js):
   - GET /api/{{RESOURCE}} → return all records from db.json
   - POST /api/{{RESOURCE}} → add a record to db.json
   - PUT /api/{{RESOURCE}}/:id → update a record in db.json
   - DELETE /api/{{RESOURCE}}/:id → remove a record from db.json
5. Pre-populate db.json with the sample data above
6. Generate schema.sql as a reference (CREATE TABLE statement)
7. Include a README.md with plain-language setup instructions
