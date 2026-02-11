# Tailor Self-Registration & Approval Backend Documentation

**Date:** February 2026  
**Status:** Backend Implementation Complete  
**Frontend Integration:** In Progress

---

## Overview

The Tailor Self-Registration & Approval system allows tailors to register their accounts independently. However, their accounts remain in a **pending** state until an admin approves them. This ensures quality control and prevents unauthorized users from accessing tailor features.

---

## Architecture & Data Flow

### 1. Tailor Registration Flow

```
Tailor fills registration form
    ↓
POST /auth/register-tailor
    ↓
Backend validates input
    ↓
Check if email exists
    ↓
Hash password
    ↓
Create user with tailorStatus = 'pending'
    ↓
Send verification email
    ↓
Send admin notification
    ↓
Return success response
    ↓
Tailor verifies email (cannot login yet)
```

### 2. Admin Approval Flow

```
Admin views GET /admin/tailors/pending
    ↓
Reviews pending tailor details
    ↓
Admin chooses: Approve / Reject / Delete
    ↓
POST /admin/tailors/{id}/approve (or reject/delete)
    ↓
Backend updates tailorStatus
    ↓
Email sent to tailor
    ↓
Tailor receives approval/rejection notification
```

### 3. Login Prevention for Pending Tailors

```
Pending tailor attempts login
    ↓
POST /auth/login
    ↓
Credentials validated
    ↓
✓ Email verified?
    ↓
BLOCKED: Check tailorStatus
    ↓
❌ tailorStatus = 'pending'
    ↓
Return 403 Forbidden
    → "Account pending admin approval"
```

---

## API Endpoints

### Authentication Endpoints

#### POST `/auth/register-tailor`
Register a new tailor account (pending approval)

**Request:**
```json
{
  "name": "John Tailor",
  "email": "john@tailor.com",
  "password": "SecurePass123!",
  "businessName": "Premium Tailors Inc.",
  "businessEmail": "business@tailor.com",
  "phone": "+1-647-555-0123",
  "address": {
    "street": "123 Main St",
    "city": "Toronto",
    "state": "ON",
    "postalCode": "M5V 3A8",
    "country": "Canada"
  },
  "portfolioUrl": "https://portfolio.example.com",
  "yearsOfExperience": 10,
  "specialties": ["Suits", "Dress Shirts", "Alterations"],
  "taxId": "123-45-6789",
  "certifications": ["Master Tailor", "ISO 9001"]
}
```

**Response (201 Created):**
```json
{
  "message": "Tailor registration successful! Please verify your email. Your account is pending admin approval.",
  "userId": "507f1f77bcf86cd799439011",
  "email": "john@tailor.com",
  "tailorStatus": "pending"
}
```

**Response (401 Conflict):**
```json
{
  "statusCode": 401,
  "message": "Email already exists",
  "error": "Unauthorized"
}
```

---

### Admin Management Endpoints

#### GET `/admin/tailors/pending`
Get all pending tailor registrations (Admin only)

**Authorization:** Bearer token (admin user)

**Response (200 OK):**
```json
[
  {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Tailor",
    "email": "john@tailor.com",
    "tailorStatus": "pending",
    "tailorDetails": {
      "businessName": "Premium Tailors Inc.",
      "yearsOfExperience": 10,
      "portfolioUrl": "https://portfolio.example.com",
      "specialties": ["Suits", "Dress Shirts"]
    },
    "tailorRegistrationDate": "2026-02-09T10:00:00Z",
    "isEmailVerified": true,
    "accountStatus": "active"
  },
  ...
]
```

---

#### GET `/admin/tailors/approved`
Get all approved tailors (Admin only)

**Authorization:** Bearer token (admin user)

**Response (200 OK):**
```json
[
  {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Tailor",
    "email": "john@tailor.com",
    "tailorStatus": "approved",
    "tailorApprovedDate": "2026-02-09T11:00:00Z",
    "tailorApprovedBy": "admin-user-id",
    ...
  },
  ...
]
```

---

#### GET `/admin/tailors/rejected`
Get all rejected tailors (Admin only)

**Authorization:** Bearer token (admin user)

**Response (200 OK):**
```json
[
  {
    "id": "507f1f77bcf86cd799439012",
    "name": "Jane Tailor",
    "email": "jane@tailor.com",
    "tailorStatus": "rejected",
    "tailorRejectionReason": "Portfolio does not meet quality standards",
    "tailorRejectedDate": "2026-02-09T12:00:00Z",
    ...
  },
  ...
]
```

---

#### GET `/admin/tailors/:id`
Get detailed information about a specific tailor (Admin only)

**Path Parameters:**
- `id` (string): Tailor user ID

**Response (200 OK):**
```json
{
  "id": "507f1f77bcf86cd799439011",
  "name": "John Tailor",
  "email": "john@tailor.com",
  "role": "tailor",
  "tailorStatus": "pending",
  "tailorDetails": {
    "businessName": "Premium Tailors Inc.",
    "businessEmail": "business@tailor.com",
    "phone": "+1-647-555-0123",
    "address": {
      "street": "123 Main St",
      "city": "Toronto",
      "state": "ON",
      "postalCode": "M5V 3A8",
      "country": "Canada"
    },
    "portfolioUrl": "https://portfolio.example.com",
    "yearsOfExperience": 10,
    "specialties": ["Suits", "Dress Shirts"],
    "taxId": "123-45-6789",
    "certifications": ["Master Tailor"]
  },
  "tailorRegistrationDate": "2026-02-09T10:00:00Z",
  "isEmailVerified": true,
  "accountStatus": "active",
  "lastLogin": null
}
```

**Response (404 Not Found):**
```json
{
  "statusCode": 404,
  "message": "Tailor with ID 507f1f77bcf86cd799439011 not found",
  "error": "Not Found"
}
```

---

#### POST `/admin/tailors/:id/approve`
Approve a pending tailor registration (Admin only)

**Path Parameters:**
- `id` (string): Tailor user ID

**Authorization:** Bearer token (admin user)

**Response (200 OK):**
```json
{
  "message": "Tailor approved successfully",
  "tailor": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Tailor",
    "email": "john@tailor.com",
    "tailorStatus": "approved",
    "tailorApprovedDate": "2026-02-09T11:00:00Z",
    "tailorApprovedBy": "admin-user-id",
    ...
  }
}
```

**Response (400 Bad Request):**
```json
{
  "statusCode": 400,
  "message": "Cannot approve tailor with status \"approved\". Only \"pending\" tailors can be approved.",
  "error": "Bad Request"
}
```

---

#### POST `/admin/tailors/:id/reject`
Reject a pending tailor registration (Admin only)

**Path Parameters:**
- `id` (string): Tailor user ID

**Authorization:** Bearer token (admin user)

**Request Body:**
```json
{
  "rejectionReason": "Portfolio does not meet our quality standards. Please reapply after improving your work samples."
}
```

**Response (200 OK):**
```json
{
  "message": "Tailor rejected successfully",
  "tailor": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Tailor",
    "email": "john@tailor.com",
    "tailorStatus": "rejected",
    "tailorRejectionReason": "Portfolio does not meet our quality standards...",
    "tailorRejectedDate": "2026-02-09T12:00:00Z",
    ...
  }
}
```

---

#### DELETE `/admin/tailors/:id`
Soft delete a tailor account (Admin only)

**Allowed Status:** pending or rejected only

**Path Parameters:**
- `id` (string): Tailor user ID

**Authorization:** Bearer token (admin user)

**Response (200 OK):**
```json
{
  "message": "Tailor account deleted successfully",
  "tailorId": "507f1f77bcf86cd799439011"
}
```

**Response (400 Bad Request):**
```json
{
  "statusCode": 400,
  "message": "Cannot delete tailor with status \"approved\". Only \"pending\" or \"rejected\" tailors can be deleted.",
  "error": "Bad Request"
}
```

---

#### PATCH `/admin/tailors/:id/restore`
Restore a deleted tailor account (Admin only)

**Path Parameters:**
- `id` (string): Tailor user ID

**Authorization:** Bearer token (admin user)

**Response (200 OK):**
```json
{
  "message": "Tailor account restored successfully",
  "tailor": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Tailor",
    "email": "john@tailor.com",
    "accountStatus": "active",
    ...
  }
}
```

---

#### GET `/admin/statistics/tailors`
Get tailor registration statistics (Admin only)

**Authorization:** Bearer token (admin user)

**Response (200 OK):**
```json
{
  "total": 15,
  "pending": 3,
  "approved": 10,
  "rejected": 2
}
```

---

## Database Schema Updates

### User Collection - New Fields

```typescript
// Tailor Status
tailorStatus: 'pending' | 'approved' | 'rejected' | null
tailorRegistrationDate: Date | null
tailorApprovedBy: string | null (Admin user ID)
tailorApprovedDate: Date | null
tailorRejectionReason: string | null
tailorRejectedDate: Date | null

// Tailor Business Details
tailorDetails: {
  businessName?: string
  businessEmail?: string
  phone?: string
  address?: {
    street?: string
    city?: string
    state?: string
    postalCode?: string
    country?: string
  }
  portfolioUrl?: string
  yearsOfExperience?: number
  specialties?: string[]
  taxId?: string
  certifications?: string[]
}
```

---

## Email Notifications

### 1. Tailor Registration Email (to Tailor)
- **Sent:** Upon registration
- **Subject:** "Verify Your Email - 3Drobe"
- **Content:** Email verification link (24-hour expiry)

### 2. Admin Notification Email (to Admin)
- **Sent:** Upon tailor registration
- **Subject:** "New Tailor Registration: [Business Name]"
- **Content:** Tailor details, link to admin dashboard

### 3. Approval Email (to Tailor)
- **Sent:** When admin approves registration
- **Subject:** "Your 3Drobe Tailor Account Has Been Approved"
- **Content:** Congratulations, account now active

### 4. Rejection Email (to Tailor)
- **Sent:** When admin rejects registration
- **Subject:** "Tailor Application Status - 3Drobe"
- **Content:** Rejection reason, opportunity to reapply

### 5. Admin Approval Confirmation (to Admin)
- **Sent:** When admin approves a tailor
- **Subject:** "Tailor Account Approved: [Name]"
- **Content:** Confirmation of approval action

### 6. Admin Rejection Confirmation (to Admin)
- **Sent:** When admin rejects a tailor
- **Subject:** "Tailor Account Rejected: [Name]"
- **Content:** Confirmation of rejection action with reason

---

## Login Prevention for Pending Tailors

The login endpoint must be updated to check `tailorStatus`:

```typescript
async login(email: string, password: string) {
  const user = await this.usersService.findByEmail(email);
  if (!user) throw new UnauthorizedException('Invalid credentials');

  const match = await bcrypt.compare(password, user.password);
  if (!match) throw new UnauthorizedException('Invalid credentials');

  // Check email verification
  if (!user.isEmailVerified) {
    throw new UnauthorizedException('Email not verified. Check your inbox.');
  }

  // NEW: Check tailor approval status
  if (user.role === 'tailor' && user.tailorStatus !== 'approved') {
    throw new UnauthorizedException(
      `Your tailor account is ${user.tailorStatus}. Please wait for admin approval.`
    );
  }

  user.lastLogin = new Date();
  await user.save();

  return this.generateToken(user);
}
```

---

## Security Considerations

✅ **Implemented:**
- Only admins can approve/reject tailors
- Pending tailors cannot login
- Email verification required
- Soft deletes preserve audit trail
- Admin actions logged with timestamp and admin ID

⚠️ **To Implement:**
- Rate limiting on registration endpoint
- CAPTCHA for registration form
- Audit log entries for all admin actions
- Email domain verification for business email
- Tax ID validation against government records

---

## File Locations

| File | Location |
|---|---|
| DTOs | `src/auth/dto/register-tailor.dto.ts` |
| Admin Service | `src/admin/admin.service.ts` |
| Admin Controller | `src/admin/admin.controller.ts` |
| Admin Module | `src/admin/admin.module.ts` |
| Admin DTOs | `src/admin/dto/` |
| User Schema | `src/users/schemas/user.schema.ts` (updated) |
| Auth Service | `src/auth/services/auth.service.ts` (updated) |
| Auth Controller | `src/auth/controllers/auth.controller.ts` (updated) |
| Email Service | `src/config/email.service.ts` (updated) |
| App Module | `src/app.module.ts` (updated) |

---

## Testing Checklist

- [ ] Tailor registration with valid data
- [ ] Tailor registration with invalid email
- [ ] Tailor registration with duplicate email
- [ ] Email verification for tailor
- [ ] Pending tailor cannot login
- [ ] Admin can view pending tailors
- [ ] Admin can view approved tailors
- [ ] Admin can approve pending tailor
- [ ] Admin can reject pending tailor with reason
- [ ] Admin can delete pending/rejected tailor
- [ ] Admin can restore deleted tailor
- [ ] Approved tailor can login
- [ ] Rejection email sent to tailor
- [ ] Approval email sent to tailor
- [ ] Admin notification emails sent
- [ ] Tailor statistics endpoint working
- [ ] Non-admin cannot access admin endpoints

---

## Next Steps (Frontend Integration)

1. **Tailor Registration Form**
   - Create multi-step form with validation
   - Business details section (name, email, phone)
   - Address information
   - Professional details (experience, specialties, certifications)
   - Portfolio URL
   - Submit to `/auth/register-tailor`

2. **Tailor Registration Success Page**
   - Display success message
   - Show pending approval status
   - Email verification instructions
   - Link to login page (after approval)

3. **Login Form Enhancement**
   - Display "Account pending approval" message if applicable
   - Show "Account rejected" message if applicable
   - Link to contact support

4. **Admin Dashboard**
   - List of pending tailors with details
   - Approve/Reject buttons
   - View detailed tailor profile
   - Delete/Restore options
   - Statistics dashboard

