# System Test Cases — 3Drobe Backend

**Project:** 3Drobe – Custom Suit Ordering Platform  
**Version:** 2.0  
**Date:** March 4, 2026  
**Total Test Cases:** 385  
**Test Suites:** 25

---

## TC-01: Auth Service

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

---

## TC-02: Auth Controller

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-02-01 | POST /auth/register – valid | Returns registration result | High |
| TC-02-02 | POST /auth/register – tailor role | Returns tailor result with approval note | High |
| TC-02-03 | POST /auth/login – valid | Returns JWT token | High |
| TC-02-04 | POST /auth/login – invalid | Returns error | High |
| TC-02-05 | GET /auth/verify-email/:token | Verifies email | High |
| TC-02-06 | POST /auth/google-login | Google OAuth flow | High |
| TC-02-07 | POST /auth/apple-login | Apple OAuth flow | High |
| TC-02-08 | POST /auth/refresh-token | Returns new access token | Medium |
| TC-02-09 | POST /auth/logout | Revokes session | Medium |
| TC-02-10 | POST /auth/forgot-password | Sends reset email | Medium |
| TC-02-11 | POST /auth/reset-password | Resets password | Medium |
| TC-02-12 | POST /auth/change-password | Changes password (authenticated) | Medium |

---

## TC-03: Users Service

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

---

## TC-04: Users Controller

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-04-01 | GET /users/me – authenticated | Returns current user profile | High |
| TC-04-02 | PATCH /users/me – update profile | Returns updated profile | High |
| TC-04-03 | GET /users/admin/all – admin only | Returns paginated user list | High |
| TC-04-04 | PATCH /users/admin/:id/approve-tailor | Approves tailor, sends email | High |
| TC-04-05 | PATCH /users/admin/:id/reject-tailor | Rejects tailor, sends email | High |
| TC-04-06 | GET /users/me/preferences | Returns user preferences | Medium |
| TC-04-07 | PATCH /users/me/preferences | Updates user preferences | Medium |

---

## TC-05: Orders Service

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

---

## TC-06: Orders Controller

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

---

## TC-07: Suits Service

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-07-01 | Create suit template | Returns suit document | High |
| TC-07-02 | Find suit by ID | Returns suit | High |
| TC-07-03 | Find all suits with filters | Returns filtered suits | Medium |
| TC-07-04 | Count suits | Returns count | Low |
| TC-07-05 | Update suit | Returns updated suit | High |
| TC-07-06 | Deactivate suit | Sets isActive=false | Medium |
| TC-07-07 | Increment order count | Increases count by 1 | Low |

---

## TC-08: Suits Controller

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-08-01 | POST /suits – create | Creates suit template | High |
| TC-08-02 | GET /suits – public listing | Returns active suits | High |
| TC-08-03 | GET /suits/:id – details | Returns suit details | High |
| TC-08-04 | GET /suits/:id – not found | Throws NotFoundException | Medium |
| TC-08-05 | PATCH /suits/:id – update | Updates suit | High |
| TC-08-06 | DELETE /suits/:id – deactivate | Soft-deletes suit | Medium |
| TC-08-07 | GET /suits/tailor/my-suits | Returns tailor's suits | Medium |

---

## TC-09: Measurements Service & Controller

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

---

## TC-10: Analytics Service & Controller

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

---

## TC-11: Notifications Service & Controller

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

---

## TC-12: Recommendations Service & Controller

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

---

## TC-13: Scans Service & Controller

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-13-01 | Initiate scan | Creates scan + pre-signed URLs | High |
| TC-13-02 | Complete scan upload – valid | Updates status to uploaded | High |
| TC-13-03 | Complete scan upload – wrong status | Throws BadRequestException | Medium |
| TC-13-04 | Complete scan upload – wrong image count | Throws BadRequestException | Medium |
| TC-13-05 | Get scan by ID – owner | Returns scan | Medium |
| TC-13-06 | Get scan by ID – not owner | Throws ForbiddenException | Medium |
| TC-13-07 | Get user scans | Returns user's scans | Medium |
| TC-13-08 | Get active scan | Returns in-progress scan | Medium |
| TC-13-09 | Delete scan – with S3 cleanup | Deletes scan + S3 objects | Medium |
| TC-13-10 | Update scan results | Updates measurements/model | Medium |
| TC-13-11 | Controller: POST /scans/initiate | Initiates scan | High |
| TC-13-12 | Controller: PATCH /scans/:id/complete | Completes upload | High |
| TC-13-13 | Controller: GET /scans/my-scans | Returns user's scans | Medium |
| TC-13-14 | Controller: GET /scans/active | Returns active scan | Medium |
| TC-13-15 | Controller: GET /scans/:id | Returns specific scan | Medium |
| TC-13-16 | Controller: DELETE /scans/:id | Deletes scan | Medium |

---

## TC-14: Email & S3 Services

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

---

## TC-15: Guards & Utilities

| ID | Test Case | Expected Result | Priority |
|----|-----------|----------------|----------|
| TC-15-01 | AdminGuard – admin user | canActivate returns true | High |
| TC-15-02 | AdminGuard – non-admin | canActivate returns false | High |
| TC-15-03 | AdminGuard – no user | canActivate returns false | Medium |
| TC-15-04 | TailorGuard – tailor user | canActivate returns true | High |
| TC-15-05 | TailorGuard – non-tailor | canActivate returns false | High |
| TC-15-06 | TailorGuard – no user | canActivate returns false | Medium |
| TC-15-07 | JwtAuthGuard – valid token | Allows access | High |
| TC-15-08 | JwtStrategy – valid payload | Returns user payload | High |
| TC-15-09 | OptionalJwtAuthGuard – user present | Returns user | Medium |
| TC-15-10 | OptionalJwtAuthGuard – null user | Returns null | Medium |
| TC-15-11 | OptionalJwtAuthGuard – error | Throws error | Low |
| TC-15-12 | Email order util – tailor email | Sends order email to tailor | Medium |
| TC-15-13 | Email order util – customer email | Sends order email to customer | Medium |
| TC-15-14 | Email order util – status update | Sends status change email | Medium |
| TC-15-15 | Email order util – with tailor notes | Includes notes in email | Low |
| TC-15-16 | Email order util – with delivery date | Includes date in email | Low |
