# System Test Cases

### Test Case ID: TC-01
**Title:** Customer Onboarding & Authentication
**Pre-conditions:** Test device loaded with Expo app. Database contains no user with the test email.
**Steps:**
1. Launch the application and select "Sign Up".
2. Fill in the name, a unique test email, and password. Tap "Register".
3. Wait for UI redirect to registration confirmation. Log in using the same credentials on the login screen.
**Expected Result:** System successfully registers the customer, creates a JWT session on login, and redirects to the Home Screen.
**Actual Result (Phase 5):** Pass. JWT token issued correctly, UI routes to Home.
**Non-Functional Check:** Unauthorized login/invalid credentials return secure error responses (no sensitive info leakage).
**Acceptance Check:** Journey completed end-to-end in demo environment with no blocker.
**Backend Coverage Link:** Auth service/controller cases TC-01-01..38 and TC-02-01..24.

---

### Test Case ID: TC-02
**Title:** 3D Body Scanning & Measurement Extraction
**Pre-conditions:** User is authenticated. Scanner Python API is active. Local lighting is adequate.
**Steps:**
1. Navigate to the "Scan" tab and initiate "Start Scan".
2. Follow prompts to capture front-facing and side-facing images. Grant camera permissions.
3. Tap "Submit" and remain on the Preview3D loading screen.
**Expected Result:** Photos upload successfully via pre-signed S3 links. Status changes sequentially from "Uploading" -> "Processing" -> "Scan Complete!". 3D object renders and specific tailor measurements (chest, inseam, etc.) calculate from the model. 
**Actual Result (Phase 5):** Initial Run Fail, Re-run Pass after routing fix (`navigate` -> `replace`) to prevent broken back-navigation while processing.
**Non-Functional Check:** Usability check for loading states, retry/failure messaging, and safe navigation behavior during async processing.
**Acceptance Check:** Completed scan produces stable measurements and display-ready results in target demo flow.
**Backend Coverage Link:** Scans service/controller cases TC-13-01..32.

---

### Test Case ID: TC-03
**Title:** Browsing Catalog & Suit Personalization
**Pre-conditions:** Customer is authenticated. DB contains at least 1 active Suit listing.
**Steps:**
1. Navigate to the "Browse" tab. Scroll down to view the Suit Catalog.
2. Select a Suit card to view details.
3. Toggle different personalization options (Fabric, Color/Style) in the view.
**Expected Result:** Dynamic re-calculation of the display limits, visual changes, and real-time pricing updates happen smoothly without lagging.
**Actual Result (Phase 5):** Pass. React Native state updates reflect accurately per user tap.
**Non-Functional Check:** Basic performance check confirms no blocking lag during option toggles in demo conditions.
**Acceptance Check:** Suit discovery/customization flow is demo-ready for customer role.
**Backend Coverage Link:** Suits service/controller cases TC-07-01..07 and TC-08-01..07.

---

### Test Case ID: TC-04
**Title:** Order Placement & Measurement Application
**Pre-conditions:** User is authenticated, has previously generated measurements from TC-02, and is viewing a Suit detail screen.
**Steps:**
1. On the customized Suit screen, tap "Place Order".
2. Verify the shipping form rendering and enter sample delivery data. 
3. Confirm order placement. Navigate to "My Orders" tab.
**Expected Result:** The order confirms. The system automatically associates the customer's *latest* scan measurements with the newly created Order document. Status defaults to "Pending".
**Actual Result (Phase 5):** Pass. DB captures order properly mapped with measurements included.
**Non-Functional Check:** Error paths return controlled messages for invalid suit/order input without app crash.
**Acceptance Check:** Customer can place and later retrieve order details successfully.
**Backend Coverage Link:** Orders service/controller cases TC-05-01..12 and TC-06-01..29.

---

### Test Case ID: TC-05
**Title:** Tailor Order Fulfillment & Role Security
**Pre-conditions:** TC-04 order exists. A different user with an admin-approved 'Tailor' role is logged in.
**Steps:**
1. Tailor user accesses the Tailor Dashboard ("Orders"). 
2. Select the order created by the customer in TC-04.
3. Change the order status from "Pending" to "In Progress". Save changes.
4. *Non-Functional Security Check*: Intercept the Tailor's JWT token. Use Postman to send a GET request to `/users/admin/all` (which is Admin-exclusive).
**Expected Result:** Tailor successfully updates order status and email/notification fires. The non-functional postman request must gracefully block the tailor via `403 Forbidden`.
**Actual Result (Phase 5):** Pass. Role guards restrict the tailor efficiently while letting intended fulfillment actions proceed.
**Acceptance Check:** Tailor workflow is demo-ready with secure access boundaries.
**Backend Coverage Link:** Users/orders guard and controller cases including TC-04-03..07 and role-protected auth/order endpoints.

---

### Test Case ID: TC-06
**Title:** Admin Governance & Operational Control
**Pre-conditions:** Admin account is active. System has pending tailor registrations and existing users/orders.
**Steps:**
1. Log in as admin and open user management.
2. Approve one pending tailor and reject another.
3. Suspend and then reactivate a selected user account.
4. Open admin orders listing and verify pagination/filtering.
**Expected Result:** Admin-only actions succeed, account status transitions apply correctly, and non-admin attempts are blocked by role guards.
**Actual Result (Phase 5):** Pass. Admin governance operations complete and restrictions behave correctly.
**Non-Functional Check:** Basic security validation confirms admin endpoints remain inaccessible to non-admin roles.
**Acceptance Check:** Admin control path is acceptable for final demo and hand-in.
**Backend Coverage Link:** Users controller admin cases TC-04-03..05 and orders admin cases TC-06-27..29.

---

### Test Case ID: TC-07
**Title:** Backend Automated Regression & Acceptance Gate
**Pre-conditions:** Backend dependencies installed; test environment/mocks configured.
**Steps:**
1. Run `npm run test:cov` in backend project.
2. Confirm all suites execute and collect coverage metrics.
3. Review critical modules for pass/fail and known uncovered lines.
**Expected Result:** All suites pass with no failures and coverage remains at release target levels.
**Actual Result (Phase 5):** Pass. 25 suites passed, 405 tests passed, 0 failures, Statement 97.18%, Function 97.6%.
**Acceptance Check:** Backend quality gate passes and is acceptable for final demo/hand-in.
**Backend Coverage Link:** Full backend suites across auth, users, orders, suits, measurements, analytics, notifications, recommendations, scans, guards, config, and common services.

---

### Test Case ID: TC-08
**Title:** Frontend-Backend API Integration Gate
**Pre-conditions:** Docker is running. Test ports 3000 and 27018 are available. Frontend dependencies installed.
**Steps:**
1. From repository root, run: `docker compose -f docker-compose.ci.yml up -d --build`.
2. Wait for backend health (`http://localhost:3000/swagger`).
3. From `src/prototypes/frontend`, run: `API_BASE_URL=http://localhost:3000 TEST_MONGO_URI=mongodb://localhost:27018/3drobe_test TEST_MONGO_DB=3drobe_test npm run test:integration`.
4. Verify the 4 critical integration flows pass: auth/session refresh, order placement, scan lifecycle, and admin/tailor auth boundary.
5. Cleanup with: `docker compose -f docker-compose.ci.yml down -v`.
**Expected Result:** Integration suite passes with no failures against live backend + test DB stack.
**Actual Result (Phase 5):** Pass after backend/environment stabilization. 4/4 integration tests passed.
**Acceptance Check:** Frontend API client behavior is validated against real backend endpoints before sign-off.
**Backend Coverage Link:** Auth (`/auth/*`), users (`/users/*`), orders (`/orders/*`), scans (`/scans/*`) via frontend service layer integration.

---

## How These Tests Run (Current)

- **Manual journey tests (TC-01 to TC-06):** Executed on app clients and recorded in `Test_Execution_Log.md`.
- **Backend regression gate (TC-07):** Run in `src/prototypes/backend` via `npm run test:cov`.
- **Frontend integration gate (TC-08):** Run in `src/prototypes/frontend` via `npm run test:integration` against stack from `docker-compose.ci.yml`.
- **CI automation:** `.github/workflows/frontend-integration.yml` runs TC-08 automatically on qualifying pushes or workflow_dispatch.

---

## Appendix A: Full Backend Detailed Test Matrix (Merged)

### TC-01: Auth Service

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-01-01 | Register customer with valid data | Returns message + token | High |
| TC-01-02 | Register with existing email | Throws UnauthorizedException | High |
| TC-01-03 | Register as tailor | Returns requiresApproval: true | High |
| TC-01-04 | Login with valid credentials | Returns JWT access token | High |
| TC-01-05 | Login with invalid email | Throws UnauthorizedException | High |
| TC-01-06 | Login with wrong password | Throws UnauthorizedException | High |
| TC-01-07 | Login with unverified email | Throws UnauthorizedException | Medium |
| TC-01-08 | Login with pending account | Throws UnauthorizedException | Medium |
| TC-01-09 | Login with suspended account | Throws UnauthorizedException | Medium |
| TC-01-10 | Login with rememberMe=true | Returns access + refresh token | Medium |
| TC-01-11 | Verify email with valid token | Returns success message | High |
| TC-01-12 | Verify email with invalid token | Throws BadRequestException | Medium |
| TC-01-13 | Google login – new user | Creates user, returns token | High |
| TC-01-14 | Google login – existing user | Returns token | High |
| TC-01-15 | Google login – link to email | Links Google ID to existing user | Medium |
| TC-01-16 | Google login – missing payload | Throws UnauthorizedException | Medium |
| TC-01-17 | Google login – no email in payload | Throws UnauthorizedException | Medium |
| TC-01-18 | Google login – network error | Throws UnauthorizedException | Low |
| TC-01-19 | Apple login – new user | Creates user, returns token | High |
| TC-01-20 | Apple login – existing user by Apple ID | Returns token | High |
| TC-01-21 | Apple login – link to email | Links Apple ID to existing user | Medium |
| TC-01-22 | Apple login – missing payload | Throws UnauthorizedException | Medium |
| TC-01-23 | Generate token without rememberMe | Returns access token only | Medium |
| TC-01-24 | Generate token with rememberMe | Returns access + refresh token | Medium |
| TC-01-25 | Refresh access token – valid | Returns new tokens | High |
| TC-01-26 | Refresh access token – invalid | Throws UnauthorizedException | High |
| TC-01-27 | Logout – revoke refresh token | Clears refresh token + returns message | Medium |
| TC-01-28 | Logout – non-existent user | Returns message gracefully | Low |
| TC-01-29 | Request password reset – existing user | Sends reset email | High |
| TC-01-30 | Request password reset – non-existent | Returns same message (security) | Medium |
| TC-01-31 | Reset password – valid token | Updates password successfully | High |
| TC-01-32 | Reset password – invalid token | Throws BadRequestException | Medium |
| TC-01-33 | Reset password – expired token | Throws BadRequestException | Medium |
| TC-01-34 | Send tailor account email | Delegates to email service | Medium |
| TC-01-35 | Change password – valid | Updates password | Medium |
| TC-01-36 | Change password – user not found | Throws UnauthorizedException | Medium |
| TC-01-37 | Change password – OAuth user (no password) | Throws BadRequestException | Medium |
| TC-01-38 | Change password – wrong old password | Throws UnauthorizedException | Medium |

### TC-02: Auth Controller

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-02-01 | POST /auth/register – valid | Returns registration result | High |
| TC-02-02 | POST /auth/register – email exists | Throws UnauthorizedException | High |
| TC-02-03 | POST /auth/login – valid | Returns JWT token | High |
| TC-02-04 | POST /auth/login – rememberMe | Returns access + refresh token | Medium |
| TC-02-05 | POST /auth/login – invalid credentials | Throws UnauthorizedException | High |
| TC-02-06 | POST /auth/login – unverified email | Throws UnauthorizedException | Medium |
| TC-02-07 | GET /auth/verify-email – valid token | Serves verification HTML page | High |
| TC-02-08 | GET /auth/verify-email – invalid token | Returns 400 JSON error | Medium |
| TC-02-09 | POST /auth/login/google – valid | Returns AuthResponse | High |
| TC-02-10 | POST /auth/login/google – invalid token | Throws UnauthorizedException | Medium |
| TC-02-11 | POST /auth/login/apple – with fullName | Returns AuthResponse | High |
| TC-02-12 | POST /auth/login/apple – without fullName | Returns AuthResponse | Medium |
| TC-02-13 | POST /auth/login/apple – invalid token | Throws UnauthorizedException | Medium |
| TC-02-14 | POST /auth/refresh – valid | Returns new tokens | Medium |
| TC-02-15 | POST /auth/refresh – invalid | Throws UnauthorizedException | Medium |
| TC-02-16 | POST /auth/request-password-reset – existing | Returns success message | Medium |
| TC-02-17 | POST /auth/request-password-reset – non-existing | Returns same message (security) | Medium |
| TC-02-18 | POST /auth/reset-password – valid token | Resets password | Medium |
| TC-02-19 | POST /auth/reset-password – invalid token | Throws BadRequestException | Medium |
| TC-02-20 | POST /auth/logout | Revokes session | Medium |
| TC-02-21 | POST /auth/change-password – valid | Changes password | Medium |
| TC-02-22 | POST /auth/change-password – wrong old password | Throws UnauthorizedException | Medium |
| TC-02-23 | POST /auth/change-password – OAuth user | Throws BadRequestException | Medium |
| TC-02-24 | GET /auth/reset-password – serve page | Serves reset password HTML page | Low |

### TC-03: Users Service

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-03-01 | Create user | Returns created user document | High |
| TC-03-02 | Find user by ID | Returns user | High |
| TC-03-03 | Find user by email | Returns user | High |
| TC-03-04 | Find user by Google ID | Returns user | Medium |
| TC-03-05 | Find user by Apple ID | Returns user | Medium |
| TC-03-06 | Find user by verification token | Returns user | Medium |
| TC-03-07 | Find one by arbitrary filter | Returns matching user | Medium |
| TC-03-08 | Find many by filter | Returns array of users | Medium |
| TC-03-09 | Find all with pagination | Returns paginated users | Medium |
| TC-03-10 | Count users | Returns count number | Low |
| TC-03-11 | Update user | Returns updated user | High |
| TC-03-12 | Update user with profile merge | Merges nested profile fields | Medium |
| TC-03-13 | Delete user | Returns deleted user | Medium |
| TC-03-14 | Get user preferences | Returns preferences by userId | Medium |
| TC-03-15 | Update user preferences (upsert) | Creates/updates preferences | Medium |
| TC-03-16 | Update preferences – failure | Throws NotFoundException | Low |

### TC-04: Users Controller

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-04-01 | GET /users/me – authenticated | Returns current user profile | High |
| TC-04-02 | PATCH /users/me – update profile | Returns updated profile | High |
| TC-04-03 | GET /users/admin/all – admin only | Returns paginated user list | High |
| TC-04-04 | PATCH /users/admin/:id/approve-tailor | Approves tailor, sends email | High |
| TC-04-05 | PATCH /users/admin/:id/reject-tailor | Rejects tailor, sends email | High |
| TC-04-06 | GET /users/me/preferences | Returns user preferences | Medium |
| TC-04-07 | PATCH /users/me/preferences | Updates user preferences | Medium |

### TC-05: Orders Service

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-05-01 | Create order | Returns order document with calculated price | High |
| TC-05-02 | Find order by ID (with populate) | Returns populated order | High |
| TC-05-03 | Find orders by customer ID | Returns customer's orders | High |
| TC-05-04 | Find all with filter + pagination | Returns filtered, paginated orders | Medium |
| TC-05-05 | Count orders by filter | Returns count | Low |
| TC-05-06 | Update order status – valid transition | Updates status + history | High |
| TC-05-07 | Update order status – unauthorized tailor | Throws ForbiddenException | High |
| TC-05-08 | Cancel order – pending status | Cancels order | High |
| TC-05-09 | Cancel order – non-pending status | Throws BadRequestException | Medium |
| TC-05-10 | Cancel order – wrong customer | Throws ForbiddenException | Medium |
| TC-05-11 | Get order stats (populated) | Returns stats with totals/averages | Medium |
| TC-05-12 | Get order stats (empty) | Returns zero stats | Low |

### TC-06: Orders Controller

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-06-01 | POST /orders – valid | Creates order, sends emails | High |
| TC-06-02 | POST /orders – suit not found | Throws BadRequestException | High |
| TC-06-03 | POST /orders – inactive suit | Throws BadRequestException | Medium |
| TC-06-04 | GET /orders/my-orders | Returns customer orders | High |
| TC-06-05 | GET /orders/tailor/incoming | Returns paginated tailor orders | High |
| TC-06-06 | GET /orders/tailor/incoming?status=pending | Filters by status | Medium |
| TC-06-07 | GET /orders/tailor/incoming – empty result | Returns empty array | Low |
| TC-06-08 | GET /orders/tailor/incoming – date range filter | Filters by date | Medium |
| TC-06-09 | GET /orders/tailor/incoming – customerName filter | Filters by name (match) | Medium |
| TC-06-10 | GET /orders/tailor/incoming – customerName no match | Returns empty | Medium |
| TC-06-11 | GET /orders/:id – customer access | Returns order details | High |
| TC-06-12 | GET /orders/:id – tailor access | Returns order details | High |
| TC-06-13 | GET /orders/:id – admin access | Returns order details | Medium |
| TC-06-14 | GET /orders/:id – not found | Throws NotFoundException | Medium |
| TC-06-15 | GET /orders/:id – invalid ID | Throws BadRequestException | Low |
| TC-06-16 | GET /orders/:id – no access | Throws BadRequestException | High |
| TC-06-17 | PATCH /orders/:id/status – valid | Updates status, sends email | High |
| TC-06-18 | PATCH /orders/:id/status – not found | Throws NotFoundException | Medium |
| TC-06-19 | PATCH /orders/:id/status – invalid ID | Throws BadRequestException | Low |
| TC-06-20 | PATCH /orders/:id/tailor-notes – valid | Updates notes | Medium |
| TC-06-21 | PATCH /orders/:id/tailor-notes – not found | Throws NotFoundException | Medium |
| TC-06-22 | PATCH /orders/:id/tailor-notes – not owner | Throws BadRequestException | Medium |
| TC-06-23 | PATCH /orders/:id/tailor-notes – invalid ID | Throws BadRequestException | Low |
| TC-06-24 | PATCH /orders/:id/cancel – valid | Cancels order | High |
| TC-06-25 | PATCH /orders/:id/cancel – not found | Throws NotFoundException | Medium |
| TC-06-26 | PATCH /orders/:id/cancel – invalid ID | Throws BadRequestException | Low |
| TC-06-27 | GET /orders/admin/all | Returns all orders (admin) | Medium |
| TC-06-28 | GET /orders/admin/all?status=pending | Filters by status | Medium |
| TC-06-29 | GET /orders/admin/all – pagination | Handles page + limit params | Medium |

### TC-07: Suits Service

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-07-01 | Create suit template | Returns suit document | High |
| TC-07-02 | Find suit by ID | Returns suit | High |
| TC-07-03 | Find all suits with filters | Returns filtered suits | Medium |
| TC-07-04 | Count suits | Returns count | Low |
| TC-07-05 | Update suit | Returns updated suit | High |
| TC-07-06 | Deactivate suit | Sets isActive=false | Medium |
| TC-07-07 | Increment order count | Increases count by 1 | Low |

### TC-08: Suits Controller

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-08-01 | POST /suits – create | Creates suit template | High |
| TC-08-02 | GET /suits – public listing | Returns active suits | High |
| TC-08-03 | GET /suits/:id – details | Returns suit details | High |
| TC-08-04 | GET /suits/:id – not found | Throws NotFoundException | Medium |
| TC-08-05 | PATCH /suits/:id – update | Updates suit | High |
| TC-08-06 | DELETE /suits/:id – deactivate | Soft-deletes suit | Medium |
| TC-08-07 | GET /suits/tailor/my-suits | Returns tailor's suits | Medium |

### TC-09: Measurements Service & Controller

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-09-01 | Create measurement | Returns measurement | High |
| TC-09-02 | Find by user ID | Returns user measurements | High |
| TC-09-03 | Find by ID | Returns measurement | Medium |
| TC-09-04 | Update measurement | Returns updated measurement | High |
| TC-09-05 | Delete measurement | Returns deleted measurement | Medium |
| TC-09-06 | Controller: GET /measurements/mine | Returns user's measurements | High |
| TC-09-07 | Controller: POST /measurements | Creates measurement | High |
| TC-09-08 | Controller: PATCH /measurements/:id | Updates measurement | Medium |
| TC-09-09 | Controller: DELETE /measurements/:id | Deletes measurement | Medium |

### TC-10: Analytics Service & Controller

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-10-01 | Track interaction (view) | Creates interaction, updates score | Medium |
| TC-10-02 | Track interaction (try_on) | 3-point weight | Medium |
| TC-10-03 | Track interaction (add_to_cart) | 5-point weight | Medium |
| TC-10-04 | Track interaction (order) | 10-point weight | Medium |
| TC-10-05 | Get suit popularity | Returns aggregated score | Medium |
| TC-10-06 | Get trending suits | Returns top suits by score | Medium |
| TC-10-07 | Get trending with custom limit | Respects limit param | Low |
| TC-10-08 | Get user interaction history | Returns user's interactions | Medium |
| TC-10-09 | Update popularity scores | Batch updates all scores | Low |
| TC-10-10 | Controller: POST /analytics/track – valid | Tracks interaction | Medium |
| TC-10-11 | Controller: POST /analytics/track – invalid suitId | Throws BadRequestException | Medium |
| TC-10-12 | Controller: POST /analytics/track – invalid action | Throws BadRequestException | Medium |
| TC-10-13 | Controller: GET /analytics/trending | Returns trending suits | Medium |
| TC-10-14 | Controller: GET /analytics/my-interactions | Returns user history | Medium |

### TC-11: Notifications Service & Controller

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-11-01 | Create notification | Returns notification | Medium |
| TC-11-02 | Get user notifications (all) | Returns user's notifications | Medium |
| TC-11-03 | Get user notifications (unread only) | Filters by isRead=false | Medium |
| TC-11-04 | Get unread count | Returns count of unread | Medium |
| TC-11-05 | Mark as read | Sets isRead=true | Medium |
| TC-11-06 | Mark all as read | Bulk update | Medium |
| TC-11-07 | Delete notification | Removes notification | Medium |
| TC-11-08 | Get notification by ID – owner | Returns notification | Medium |
| TC-11-09 | Get notification by ID – not owner | Throws ForbiddenException | Medium |
| TC-11-10 | Get total count | Returns total count | Low |
| TC-11-11 | Cleanup old notifications | Removes old entries | Low |
| TC-11-12 | Controller: GET /notifications | Paginated list | Medium |
| TC-11-13 | Controller: GET /notifications/unread-count | Returns count | Medium |
| TC-11-14 | Controller: PATCH /notifications/:id/read | Marks read | Medium |
| TC-11-15 | Controller: PATCH /notifications/read-all | Marks all read | Medium |
| TC-11-16 | Controller: DELETE /notifications/:id | Deletes notification | Medium |
| TC-11-17 | Controller: Invalid ID format | Throws BadRequestException | Low |

### TC-12: Recommendations Service & Controller

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-12-01 | Get by occasion | Returns suits matching occasion | Medium |
| TC-12-02 | Get popular | Returns top suits by popularity | Medium |
| TC-12-03 | Get similar (valid suit) | Returns similar suits | Medium |
| TC-12-04 | Get similar (invalid suit) | Throws NotFoundException | Medium |
| TC-12-05 | Get best fit (with preferences) | Returns scored recommendations | Medium |
| TC-12-06 | Get best fit scoring (style match) | +25 score for matching style | Medium |
| TC-12-07 | Get best fit scoring (color match) | +20 score for matching color | Medium |
| TC-12-08 | Get best fit scoring (fabric match) | +20 score for matching fabric | Medium |
| TC-12-09 | Get best fit scoring (price match) | +15 score for price in range | Medium |
| TC-12-10 | Get best fit scoring (occasion match) | +20 score for matching occasion | Medium |
| TC-12-11 | Increment popularity | Increases popularity score | Low |
| TC-12-12 | Controller: GET /recommendations/occasion/:occasion – valid | Returns suits | Medium |
| TC-12-13 | Controller: GET /recommendations/occasion/:occasion – invalid | Throws BadRequestException | Medium |
| TC-12-14 | Controller: GET /recommendations/popular | Returns popular suits | Medium |
| TC-12-15 | Controller: GET /recommendations/similar/:suitId | Returns similar suits | Medium |
| TC-12-16 | Controller: GET /recommendations/best-fit | Returns best-fit for user | Medium |

### TC-13: Scans Service & Controller

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-13-01 | Initiate scan | Creates scan + pre-signed URLs | High |
| TC-13-02 | Initiate scan – default image count | Defaults to 150 images | Medium |
| TC-13-03 | Complete scan upload – valid | Updates status to uploaded | High |
| TC-13-04 | Complete scan upload – wrong status | Throws BadRequestException | Medium |
| TC-13-05 | Complete scan upload – insufficient images | Throws BadRequestException | Medium |
| TC-13-06 | Complete scan upload – not found | Throws NotFoundException | Medium |
| TC-13-07 | Complete scan upload – not owner | Throws ForbiddenException | Medium |
| TC-13-08 | Get scan by ID – owner | Returns scan DTO | Medium |
| TC-13-09 | Get scan by ID – not found | Throws NotFoundException | Medium |
| TC-13-10 | Get scan by ID – not owner | Throws ForbiddenException | Medium |
| TC-13-11 | Get scan by ID – invalid ID format | Throws BadRequestException | Low |
| TC-13-12 | Get user scans | Returns user's scans sorted by date | Medium |
| TC-13-13 | Get active scan – exists | Returns most recent completed scan | Medium |
| TC-13-14 | Get active scan – none | Returns null | Low |
| TC-13-15 | Delete scan – with S3 cleanup | Deletes images, mesh, results from S3 + DB | Medium |
| TC-13-16 | Delete scan – S3 failure non-fatal | Continues deletion even if S3 fails | Medium |
| TC-13-17 | Delete scan – no image keys | Skips S3 image deletion | Low |
| TC-13-18 | Delete scan – mesh S3 failure non-fatal | Deletes results even if mesh delete fails | Low |
| TC-13-19 | Update scan results – completed | Updates status, mesh, results, measurements | Medium |
| TC-13-20 | Update scan results – with processingResults | Stores full pipeline diagnostics | Medium |
| TC-13-21 | Update scan results – failed | Sets error status and message | Medium |
| TC-13-22 | Update scan results – not found | Throws NotFoundException | Medium |
| TC-13-23 | toResponseDto – scanQuality mapping | Maps processingResults.scanQuality to response | Medium |
| TC-13-24 | toResponseDto – measurements mapping | Maps all measurement fields to response | Medium |
| TC-13-25 | toResponseDto – meshUrl generation | Generates signed URL for completed scan with meshKey | High |
| TC-13-26 | toResponseDto – no meshUrl for non-completed | Does not generate URL for processing scan | Medium |
| TC-13-27 | toResponseDto – errorMessage | Includes error message in response | Medium |
| TC-13-28 | toResponseDto – completedAt | Includes processingCompletedAt as completedAt | Low |
| TC-13-29 | toResponseDto – minimal fields | Excludes optional fields when not present | Low |
| TC-13-30 | Controller: POST /scans/initiate | Initiates scan | High |
| TC-13-31 | Controller: POST /scans/:id/complete | Completes upload | High |
| TC-13-32 | Controller: GET /scans/my-scans | Returns user's scans with total | Medium |
| TC-13-33 | Controller: GET /scans/my-scans – empty | Returns empty list with total 0 | Low |
| TC-13-34 | Controller: GET /scans/active | Returns active scan | Medium |
| TC-13-35 | Controller: GET /scans/active – none | Returns null | Low |
| TC-13-36 | Controller: GET /scans/:id | Returns specific scan | Medium |
| TC-13-37 | Controller: DELETE /scans/:id | Deletes scan | Medium |

### TC-14: Email & S3 Services

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-14-01 | Send verification email | Calls nodemailer transport | High |
| TC-14-02 | Send password reset email | Sends reset link | High |
| TC-14-03 | Send tailor account email | Sends credentials email | Medium |
| TC-14-04 | Send tailor approval email | Sends approval notification | Medium |
| TC-14-05 | Send tailor rejection email | Sends rejection notification | Medium |
| TC-14-06 | Email on transport error | Returns false | Medium |
| TC-14-07 | S3: Get signed upload URL | Returns pre-signed PUT URL | High |
| TC-14-08 | S3: Get signed download URL | Returns pre-signed GET URL | High |
| TC-14-09 | S3: Batch signed upload URLs | Returns array of URLs | Medium |
| TC-14-10 | S3: Delete object | Deletes S3 object | Medium |
| TC-14-11 | S3: Delete multiple objects | Batch delete | Medium |
| TC-14-12 | S3: Check object exists | Returns boolean | Medium |
| TC-14-13 | S3: List objects | Returns object list | Medium |
| TC-14-14 | S3: Generate scan image key | Returns formatted key | Low |
| TC-14-15 | S3: Generate suit asset key | Returns formatted key | Low |
| TC-14-16 | S3: Generate avatar key | Returns formatted key | Low |
| TC-14-17 | S3: Get public URL | Returns HTTPS URL | Low |

### TC-15: Guards & Utilities

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-15-01 | AdminGuard – admin user (real impl) | canActivate returns true via super + role check | High |
| TC-15-02 | AdminGuard – customer user | Throws ForbiddenException with admin message | High |
| TC-15-03 | AdminGuard – tailor user | Throws ForbiddenException | High |
| TC-15-04 | AdminGuard – parent auth fails | canActivate returns false | Medium |
| TC-15-05 | AdminGuard – null user | Throws ForbiddenException | Medium |
| TC-15-06 | AdminGuard – undefined user | Throws ForbiddenException | Medium |
| TC-15-07 | AdminGuard – no role property | Throws ForbiddenException | Low |
| TC-15-08 | TailorGuard – tailor user (real impl) | canActivate returns true via super + role check | High |
| TC-15-09 | TailorGuard – customer user | Throws ForbiddenException with tailor message | High |
| TC-15-10 | TailorGuard – admin user | Throws ForbiddenException | High |
| TC-15-11 | TailorGuard – parent auth fails | canActivate returns false | Medium |
| TC-15-12 | TailorGuard – null user | Throws ForbiddenException | Medium |
| TC-15-13 | TailorGuard – undefined user | Throws ForbiddenException | Medium |
| TC-15-14 | TailorGuard – no role property | Throws ForbiddenException | Low |
| TC-15-15 | JwtAuthGuard – valid token | Allows access | High |
| TC-15-16 | JwtStrategy – valid payload | Returns user payload | High |
| TC-15-17 | OptionalJwtAuthGuard – user present | Returns user | Medium |
| TC-15-18 | OptionalJwtAuthGuard – null user | Returns null | Medium |
| TC-15-19 | OptionalJwtAuthGuard – error | Throws error | Low |
| TC-15-20 | Email order util – tailor email | Sends order email to tailor | Medium |
| TC-15-21 | Email order util – customer email | Sends order email to customer | Medium |
| TC-15-22 | Email order util – status update | Sends status change email | Medium |
| TC-15-23 | Email order util – with tailor notes | Includes notes in email | Low |
| TC-15-24 | Email order util – with delivery date | Includes date in email | Low |

---

## Sign-Off

| Role | Name | Student Number | Date | Signature |
|------|------|----------------|------|-----------|
| Team Member | Ali Alibhai | 251237040 | March 5, 2026 | ✓ |
| Team Member | Ali Khimji | 250237110 | March 5, 2026 | ✓ |
| Team Member | Ashraf Mahdi | 251146581 | March 5, 2026 | ✓ |
| Tester | Naim Badawi | 251239373 | March 5, 2026 | ✓ |
| Tester | Junaid Mohammed | 251241676 | March 5, 2026 | ✓ |