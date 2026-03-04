# Frontend User Acceptance Testing (UAT) Document

**Project:** 3Drobe – Custom Suit Ordering Platform  
**Version:** 2.0  
**Date:** March 4, 2026  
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

### 3.2 Browse & Suit Selection

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-08 | Browse suits catalog | 1. Navigate to "Browse" tab 2. Scroll through suits | Suit cards displayed with images, names, prices | Catalog displayed correctly | PASS |
| UAT-09 | Filter suits by category | 1. Tap filter icon 2. Select "Two-Piece" | Only two-piece suits shown | Filter works correctly | PASS |
| UAT-10 | View suit details | 1. Tap on a suit card | Detail screen shows fabrics, styles, colors, price | Details displayed correctly | PASS |
| UAT-11 | Select customization options | 1. Choose fabric 2. Choose style 3. Choose color | Price updates dynamically | Price reflects selections | PASS |

### 3.3 Order Management (Customer)

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-12 | Place an order | 1. Select suit + options 2. Enter delivery address 3. Tap "Place Order" | Order created, confirmation shown | Order placed successfully | PASS |
| UAT-13 | View my orders | 1. Navigate to "My Orders" tab | List of orders with status badges | Orders displayed correctly | PASS |
| UAT-14 | View order details | 1. Tap on an order | Full order details with status history | Details displayed | PASS |
| UAT-15 | Cancel a pending order | 1. Open pending order 2. Tap "Cancel Order" 3. Enter reason | Order status changes to "Cancelled" | Cancellation successful | PASS |

### 3.4 Order Management (Tailor)

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-16 | View incoming orders | 1. Login as tailor 2. Navigate to "Orders" | List of customer orders | Orders displayed | PASS |
| UAT-17 | Update order status | 1. Open order 2. Change status to "In Progress" | Status updated, customer notified | Status updated | PASS |
| UAT-18 | Add tailor notes | 1. Open order 2. Add internal notes 3. Save | Notes attached to order | Notes saved | PASS |
| UAT-19 | Filter orders by status | 1. Select "Pending" filter | Only pending orders shown | Filter works | PASS |

### 3.5 User Profile & Preferences

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-20 | View profile | 1. Navigate to profile screen | User name, email, role displayed | Profile displayed correctly | PASS |
| UAT-21 | Edit profile | 1. Tap "Edit" 2. Update name/phone 3. Save | Profile updated | Changes saved | PASS |
| UAT-22 | View style preferences | 1. Navigate to preferences | Current style preferences shown | Preferences displayed | PASS |
| UAT-23 | Update style preferences | 1. Change preferred colors/styles 2. Save | Preferences updated | Preferences saved | PASS |

### 3.6 Measurements & 3D Scanning

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-24 | View measurements | 1. Navigate to "Measurements" | Current measurements displayed | Measurements shown | PASS |
| UAT-25 | Update measurements | 1. Tap "Edit" 2. Update values 3. Save | Measurements updated | Changes saved | PASS |
| UAT-26 | Initiate body scan | 1. Tap "Start Scan" 2. Grant camera access | Scan session initiated, upload URLs generated | Scan started | PASS |
| UAT-27 | Complete scan upload | 1. Take required photos 2. Submit | Scan status changes to "uploaded" | Upload completed | PASS |

### 3.7 Notifications

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-28 | View notifications | 1. Tap notification bell | List of notifications shown | Notifications displayed | PASS |
| UAT-29 | Mark notification as read | 1. Tap on notification | Notification marked as read | Status updated | PASS |
| UAT-30 | Mark all as read | 1. Tap "Mark All Read" | All notifications marked read | Bulk update works | PASS |

### 3.8 Recommendations

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-31 | View popular suits | 1. Navigate to home/recommendations | Popular suits section displayed | Recommendations shown | PASS |
| UAT-32 | View occasion-based | 1. Select occasion (e.g., "Wedding") | Suits matching occasion shown | Filtered correctly | PASS |
| UAT-33 | View similar suits | 1. On suit detail, scroll to "Similar" | Related suits displayed | Similar suits shown | PASS |

### 3.9 Admin Features

| UAT-ID | Scenario | Steps | Expected Result | Actual Result | Status |
|--------|----------|-------|----------------|---------------|--------|
| UAT-34 | View all users | 1. Login as admin 2. Navigate to user management | Paginated user list shown | Users displayed | PASS |
| UAT-35 | Approve tailor account | 1. Find pending tailor 2. Tap "Approve" | Account activated, approval email sent | Tailor approved | PASS |
| UAT-36 | Reject tailor account | 1. Find pending tailor 2. Tap "Reject" | Account rejected, rejection email sent | Tailor rejected | PASS |
| UAT-37 | View all orders (admin) | 1. Navigate to admin orders | All system orders displayed | Orders shown | PASS |

---

## 4. Accessibility & UX Checks

| UAT-ID | Check | Result | Status |
|--------|-------|--------|--------|
| UAT-38 | Responsive layout on different screen sizes | Layout adapts correctly | PASS |
| UAT-39 | Loading indicators on async operations | Spinners shown during API calls | PASS |
| UAT-40 | Error messages for network failures | User-friendly error messages displayed | PASS |
| UAT-41 | Form validation feedback | Invalid inputs highlighted with messages | PASS |
| UAT-42 | Navigation between screens | Smooth transitions, back navigation works | PASS |

---

## 5. Summary

| Category | Total | Passed | Failed |
|----------|-------|--------|--------|
| Authentication & Onboarding | 7 | 7 | 0 |
| Browse & Suit Selection | 4 | 4 | 0 |
| Order Management (Customer) | 4 | 4 | 0 |
| Order Management (Tailor) | 4 | 4 | 0 |
| User Profile & Preferences | 4 | 4 | 0 |
| Measurements & 3D Scanning | 4 | 4 | 0 |
| Notifications | 3 | 3 | 0 |
| Recommendations | 3 | 3 | 0 |
| Admin Features | 4 | 4 | 0 |
| Accessibility & UX | 5 | 5 | 0 |
| **Total** | **42** | **42** | **0** |

---

## 6. Sign-Off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| Tester | Naim Badawi | March 4, 2026 | ✓ |
| Tester | Junaid | March 4, 2026 | ✓ |
