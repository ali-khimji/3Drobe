...existing code...
# UX Artifacts

## Personas
### Persona: Customer

| Field | Details |
|---|---|
| Persona | Customer |
| Tech Level | Low — Familiar with smartphones; can use basic app functions |
| Role | Account creation and management; scanning themselves; browsing suit options on a rendered 3D model; ordering selected suits; viewing orders and order history |
| Goals | <ul><li>Quick, secure, and easy account creation and login (app, Google, or Apple)</li><li>Fast, accurate, and user-friendly scanning and model rendering</li><li>Efficient, responsive, and realistic clothing try-on experience</li><li>Easy ordering process</li><li>Clear viewing of orders and order progress</li></ul> |
| Pain Points | <ul><li>Slow Wi‑Fi can cause issues with ordering</li><li>Older phones may render slowly or be less accurate (lack of LIDAR / older cameras)</li></ul> |
| Accessibility | <ul><li>Challenges on small-phone screens (size, legibility)</li><li>Needs: high-contrast text/icons, pinch-to-zoom, simple workflows, clear confirmation notifications</li></ul> |

### Persona: Store Worker

| Field | Details |
|---|---|
| Persona | Store Worker |
| Tech Level | Low — Familiar with smartphones; can use basic app functions |
| Role | Scanning clients; browsing suit options on the rendered model; placing orders; receiving and processing orders |
| Goals | <ul><li>Quick, secure, and easy login</li><li>Fast, accurate, and user-friendly scanning and rendering</li><li>Efficient and realistic try-on workflow</li><li>Easy ordering process for customers</li><li>Orders arrive quickly and are easy to navigate (clear contents, customer measurements); ability to mark progress</li></ul> |
| Pain Points | <ul><li>Slow Wi‑Fi can cause issues with ordering and receiving orders</li></ul> |
| Accessibility | <ul><li>Challenges on small-phone screens (size, legibility)</li><li>Needs: high-contrast text/icons, pinch-to-zoom, simple workflows, clear confirmation notifications</li></ul> |

### Persona: Admin

| Field | Details |
|---|---|
| Persona | Admin |
| Tech Level | Low — Familiar with smartphones; can use basic app functions |
| Role | Scanning clients; browsing suit options; placing and receiving orders; managing users and orders; exporting data for reports |
| Added Functionality | Create/edit/delete worker and client accounts; assign roles/permissions; process refunds; export data for analysis |
| Goals | <ul><li>Fast, accurate, and user-friendly scanning and rendering</li><li>Efficient and realistic try-on experience</li><li>Easy ordering and order navigation</li><li>Easy-to-use admin UI for managing users and orders</li></ul> |
| Pain Points | <ul><li>Slow Wi‑Fi can cause issues with ordering and receiving orders</li></ul> |
| Accessibility | <ul><li>Challenges on small-phone screens (size, legibility)</li><li>Needs: high-contrast text/icons, pinch-to-zoom, simple workflows, clear confirmation notifications</li></ul> |

## User Journey

### Customer
- Workflow 1:
  1. Open app
  2. Log in if token expired
  3. Scan person OR load previous scan
        - Edge Case: Scan Fails - 2 OPTIONS:
            1. Load general model based on common known measurements (height, body type, etc.)
            2. Provide tutorial on how to physically take required measurements then screen to input measured values
  4. Try on clothes on the 3D model
  5. Place order
  6. Close app
- Workflow 2:
  1. Open app
  2. Log in if token expired
  3. View order history and/or check order status
- Workflow 3:
  1. Open app
  2. Log in if token expired
  3. Manage account info
  4. Close app
- Edge Case for all Workflows: Faulty Wi‑Fi — notify user that they are not connected and the app cannot load data

### Store Worker
- Workflow 1:
  1. Open app
  2. Log in if token expired
  3. Scan customer in person OR load previous scan
        - Edge Case: Scan Fails - 2 OPTIONS:
            1. Load general model based on common known measurements (height, body type, etc.)
            2. Provide tutorial on how to physically take required measurements then screen to input measured values
  4. Try on clothes on the 3D model
  5. Place order
  6. Close app
  
- Workflow 2:
  1. Open app
  2. Log in if token expired
  3. Check for orders and process them
  4. Close app
- Edge Case for all Workflows: Faulty Wi‑Fi — notify user that they are not connected and the app cannot load data

### Admin
- Workflow 1:
  1. Open app
  2. Log in if token expired
  3. Scan customer in person OR load previous scan
        - Edge Case: Scan Fails - 2 OPTIONS:
            1. Load general model based on common known measurements (height, body type, etc.)
            2. Provide tutorial on how to physically take required measurements then screen to input measured values
  4. Try on clothes on the 3D model
  5. Place order
  6. Close app
- Workflow 2:
  1. Open app
  2. Log in if token expired
  3. Check for orders and process them
  4. Close app
- Workflow 3:
  1. Open app
  2. Log in if token expired
  3. Manage user accounts OR manage orders
  4. Close app
- Edge Case for all Workflows: Faulty Wi‑Fi — notify user that they are not connected and the app cannot load data

## Wireframe Sketches
![alt text](WireframeSketches.JPEG)