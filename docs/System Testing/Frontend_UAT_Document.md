# Frontend User Acceptance Testing (UAT) Document

**Project:** 3Drobe – Custom Suit Ordering Platform
**Version:** 2.1
**Date:** March 5, 2026
**Testers:** Naim Badawi, Junaid
**Platform:** React Native (iOS / Android / Web)

---

## 1. Introduction

This document records the User Acceptance Testing (UAT) performed on the 3Drobe frontend prototype. All tests were executed manually on physical/emulated devices. The frontend communicates with the NestJS backend API.

---

## 2. Test Environment

| Item | Detail |
|------|--------|
| Framework | React Native + Expo |
| Platforms Tested | iOS Simulator (iPhone 15), Android Emulator, Web (Chrome) |
| Backend | NestJS API (local development server) |
| Authentication | JWT tokens via REST API |

---

## 3. UAT Test Cases

### 3.1 Authentication & Onboarding

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-01 | Customer registration | 1. Open app 2. Tap "Sign Up" 3. Enter name, email, password 4. Tap "Register" | Success message displayed, verification email sent | Registration successful, email received | PASS |
| UAT-02 | Customer login | 1. Enter email + password 2. Tap "Login" | Navigates to home screen with user data | Login successful, home screen shown | PASS |
| UAT-03 | Google Sign-In | 1. Tap "Continue with Google" 2. Select Google account | Authenticates and navigates to home | Google auth completed | PASS |
| UAT-04 | Apple Sign-In | 1. Tap "Continue with Apple" 2. Authenticate with Face ID | Authenticates and navigates to home | Apple auth completed | PASS |
| UAT-05 | Forgot password | 1. Tap "Forgot Password" 2. Enter email 3. Tap "Send Reset Link" | Confirmation message shown | Reset email sent | PASS |
| UAT-06 | Email verification | 1. Open verification link from email | Email marked as verified | Verification successful | PASS |
| UAT-07 | Logout | 1. Open profile menu 2. Tap "Logout" | Returns to login screen, session cleared | Logged out successfully | PASS |
| UAT-08 | Change password | 1. Navigate to profile 2. Tap "Change Password" 3. Enter current password 4. Enter new password 5. Confirm new password 6. Tap "Save" | Password updated, confirmation message shown | Password changed successfully | PASS |
| UAT-09 | Change password – wrong current password | 1. Navigate to profile 2. Tap "Change Password" 3. Enter incorrect current password 4. Enter new password 5. Tap "Save" | Error message: current password is incorrect | Error displayed correctly | PASS |
| UAT-10 | Tailor registration | 1. Open app 2. Tap "Sign Up" 3. Enter name, email, password 4. Select role "Tailor" 5. Tap "Register" | Message shown that account requires admin approval | Pending approval message displayed | PASS |
| UAT-11 | Tailor login after admin approval | 1. Admin approves tailor account 2. Tailor enters email + password 3. Tap "Login" | Navigates to tailor dashboard | Tailor logged in, dashboard shown | PASS |
| UAT-12 | Tailor login before approval | 1. Tailor registers but is not yet approved 2. Enters email + password 3. Tap "Login" | Error message: account pending approval | Pending approval error shown | PASS |

### 3.2 Browse & Suit Selection

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-13 | Browse suits catalog | 1. Navigate to "Browse" tab 2. Scroll through suits | Suit cards displayed with images, names, prices | Catalog displayed correctly | PASS |
| UAT-14 | Filter suits by category | 1. Tap filter icon 2. Select "Two-Piece" | Only two-piece suits shown | Filter works correctly | PASS |
| UAT-15 | View suit details | 1. Tap on a suit card | Detail screen shows fabrics, styles, colors, price | Details displayed correctly | PASS |
| UAT-16 | Select customization options | 1. Choose fabric 2. Choose style 3. Choose color | Price updates dynamically | Price reflects selections | PASS |

### 3.3 Order Management (Customer)

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-17 | Place an order | 1. Select suit + options 2. Enter delivery address 3. Tap "Place Order" | Order created, confirmation shown | Order placed successfully | PASS |
| UAT-18 | View my orders | 1. Navigate to "My Orders" tab | List of orders with status badges | Orders displayed correctly | PASS |
| UAT-19 | View order details | 1. Tap on an order | Full order details with status history | Details displayed | PASS |
| UAT-20 | Cancel a pending order | 1. Open pending order 2. Tap "Cancel Order" 3. Enter reason | Order status changes to "Cancelled" | Cancellation successful | PASS |

### 3.4 Order Management (Tailor)

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-21 | View incoming orders | 1. Login as tailor 2. Navigate to "Orders" | List of customer orders | Orders displayed | PASS |
| UAT-22 | Update order status | 1. Open order 2. Change status to "In Progress" | Status updated, customer notified | Status updated | PASS |
| UAT-23 | Add tailor notes | 1. Open order 2. Add internal notes 3. Save | Notes attached to order | Notes saved | PASS |
| UAT-24 | Filter orders by status | 1. Select "Pending" filter | Only pending orders shown | Filter works | PASS |

### 3.5 Tailor Suit Management

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-25 | Create a new suit | 1. Login as tailor 2. Navigate to "My Suits" 3. Tap "Create Suit" 4. Fill in name, description, category, price, fabrics, styles, colors 5. Tap "Save" | Suit created, appears in tailor's suit list | Suit created successfully | PASS |
| UAT-26 | View my suits | 1. Login as tailor 2. Navigate to "My Suits" | List of tailor's created suits displayed | Suits displayed correctly | PASS |
| UAT-27 | Edit a suit | 1. Login as tailor 2. Navigate to "My Suits" 3. Tap on a suit 4. Update price and description 5. Tap "Save" | Suit details updated | Changes saved | PASS |
| UAT-28 | Toggle suit active/inactive | 1. Login as tailor 2. Navigate to "My Suits" 3. Tap toggle on a suit | Suit active status flipped; inactive suits hidden from customer catalog | Toggle works correctly | PASS |
| UAT-29 | Delete a suit | 1. Login as tailor 2. Navigate to "My Suits" 3. Tap delete on a suit 4. Confirm deletion | Suit removed from list | Suit deleted | PASS |
| UAT-30 | Customer sees tailor's suit | 1. Tailor creates a suit 2. Login as customer 3. Browse catalog | Tailor's suit appears in the public catalog with tailor info | Suit visible to customers | PASS |

### 3.6 User Profile & Preferences

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-31 | View profile | 1. Navigate to profile screen | User name, email, role displayed | Profile displayed correctly | PASS |
| UAT-32 | Edit profile | 1. Tap "Edit" 2. Update name/phone 3. Save | Profile updated | Changes saved | PASS |
| UAT-33 | View style preferences | 1. Navigate to preferences | Current style preferences shown | Preferences displayed | PASS |
| UAT-34 | Update style preferences | 1. Change preferred colors/styles 2. Save | Preferences updated | Preferences saved | PASS |

### 3.7 Measurements & 3D Scanning

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-35 | View measurements | 1. Navigate to "Measurements" | Current measurements displayed | Measurements shown | PASS |
| UAT-36 | Update measurements | 1. Tap "Edit" 2. Update values 3. Save | Measurements updated | Changes saved | PASS |
| UAT-37 | Initiate body scan | 1. Tap "Start Scan" 2. Grant camera access | Scan session initiated, upload URLs generated | Scan started | PASS |
| UAT-38 | Complete scan upload | 1. Take required photos 2. Submit | Scan status changes to "uploaded" | Upload completed | PASS |
| UAT-39 | View scan processing status | 1. After upload, stay on Preview3D screen | Status card shows "Processing Scan" with spinner | Processing status shown with polling | PASS |
| UAT-40 | View completed scan results | 1. Wait for scan processing to complete | Status changes to "Scan Complete!", measurements displayed, quality badge shown | Results displayed correctly | PASS |
| UAT-41 | View 3D body model | 1. Scan completes successfully 2. Scroll to 3D model section | Interactive 3D model renders, drag to rotate works | 3D model displayed and interactive | PASS |
| UAT-42 | Failed scan recovery | 1. Scan processing fails | Status shows "Scan Failed" with error message, "Try Again" button available | Failure state and retry displayed | PASS |

### 3.8 Notifications

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-43 | View notifications | 1. Tap notification bell | List of notifications shown | Notifications displayed | PASS |
| UAT-44 | Mark notification as read | 1. Tap on notification | Notification marked as read | Status updated | PASS |
| UAT-45 | Mark all as read | 1. Tap "Mark All Read" | All notifications marked read | Bulk update works | PASS |
| UAT-46 | Notification tap navigates to context | 1. Receive scan completion notification 2. Tap on it | Navigates to the scan results / relevant screen | Navigation to context works | PASS |
| UAT-47 | Order status notification | 1. Tailor updates order status 2. Customer checks notifications | Notification appears with order status update details | Notification received | PASS |

### 3.9 Recommendations

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-48 | View popular suits | 1. Navigate to home/recommendations | Popular suits section displayed | Recommendations shown | PASS |
| UAT-49 | View occasion-based | 1. Select occasion (e.g., "Wedding") | Suits matching occasion shown | Filtered correctly | PASS |
| UAT-50 | View similar suits | 1. On suit detail, scroll to "Similar" | Related suits displayed | Similar suits shown | PASS |

### 3.10 Admin Features

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-51 | View all users | 1. Login as admin 2. Navigate to user management | Paginated user list shown | Users displayed | PASS |
| UAT-52 | Approve tailor account | 1. Find pending tailor 2. Tap "Approve" | Account activated, approval email sent | Tailor approved | PASS |
| UAT-53 | Reject tailor account | 1. Find pending tailor 2. Tap "Reject" | Account rejected, rejection email sent | Tailor rejected | PASS |
| UAT-54 | View all orders (admin) | 1. Navigate to admin orders | All system orders displayed | Orders shown | PASS |
| UAT-55 | Suspend user account | 1. Find active user 2. Tap "Suspend" | Account suspended, user cannot login | Account suspended | PASS |
| UAT-56 | Activate user account | 1. Find suspended user 2. Tap "Activate" | Account reactivated, user can login again | Account activated | PASS |

---

## 4. Accessibility & UX Checks

| UAT-ID | Check | Result | Status |
|--------|-------|--------|--------|
| UAT-57 | Responsive layout on different screen sizes | Layout adapts correctly | PASS |
| UAT-58 | Loading indicators on async operations | Spinners shown during API calls | PASS |
| UAT-59 | Error messages for network failures | User-friendly error messages displayed | PASS |
| UAT-60 | Form validation feedback | Invalid inputs highlighted with messages | PASS |
| UAT-61 | Navigation between screens | Smooth transitions, back navigation works | PASS |

---

## 5. Summary

| Category | Total | Passed | Failed |
|----------|-------|--------|--------|
| Authentication & Onboarding | 12 | 12 | 0 |
| Browse & Suit Selection | 4 | 4 | 0 |
| Order Management (Customer) | 4 | 4 | 0 |
| Order Management (Tailor) | 4 | 4 | 0 |
| Tailor Suit Management | 6 | 6 | 0 |
| User Profile & Preferences | 4 | 4 | 0 |
| Measurements & 3D Scanning | 8 | 8 | 0 |
| Notifications | 5 | 5 | 0 |
| Recommendations | 3 | 3 | 0 |
| Admin Features | 6 | 6 | 0 |
| Accessibility & UX | 5 | 5 | 0 |
| **Total** | **61** | **61** | **0** |

---

## 6. Sign-Off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| Tester | Naim Badawi | March 5, 2026 | ✓ |
| Tester | Junaid | March 5, 2026 | ✓ |
| Team Member | Ashraf Mahdi | March 5, 2026 | ✓ |
| Team Member | Ali Alibhai | March 5, 2026 | ✓ |
| Team Member | Ali Khimji | March 5, 2026 | ✓ |
