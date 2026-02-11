# Sprint 2 Updated High-Level Architecture Diagram

**Last Updated:** February 2026 (Post Sprint 2)

## Overview

This document describes the updated 3Drobe architecture after Sprint 2 implementation. The system maintains the three-layer design established in Sprint 1 while integrating new backend services for recommendations, analytics, notifications, and full scan-to-order integration.

---

## Architecture Layers

### Layer 1: Frontend (React Native / Expo)

The frontend is a cross-platform mobile application built with React Native and Expo, supporting iOS, Android, and Web.

**Sprint 2 Additions:**
- Pre-scan tips screen with lighting and background guidance
- Full scanner flow with height input, image count configuration, countdown, and S3 upload with progress tracking
- Measurements display screen showing extracted body measurements
- Suit catalog with category, price, and tailor filtering
- Suit detail screen with fabric, color, and style selection
- Order summary with price calculation and order placement
- Order history with status tracking and cancellation
- Tailor dashboard with active/completed order stats and quick actions
- Tailor order management with status updates, notes, and delivery estimates
- Tailor catalog management (create, edit, toggle, delete suits)
- Admin dashboard with user/tailor statistics
- Admin user management (suspend, activate, delete)
- Admin tailor management (approve/reject pending tailors)
- Notifications center with read/unread tracking
- Personalized suit recommendations on home screen (popular and best-fit)
- Edit profile and account settings screens
- Change password functionality

**Technology Stack:**
- React Native (Expo) for iOS, Android, and Web
- TypeScript
- React Navigation (Stack Navigator)
- React Context API for auth state management
- AsyncStorage for token persistence
- Expo Camera for scan image capture

---

### Layer 2: Backend API (NestJS + MongoDB)

The backend is a RESTful API built with NestJS and TypeScript, using MongoDB Atlas as the primary database and Mongoose as the ODM.

**Modules:**
- **Auth** — JWT authentication, OAuth (Google + Apple Sign In), email verification, password reset via SMTP, refresh tokens, role-based guards (Admin, Tailor, JWT)
- **Users** — Profile CRUD, admin user management, tailor approval/rejection workflow, style preferences
- **Scans** — Scan initiation with pre-signed S3 URLs, image upload tracking, scan completion trigger, scan history and deletion
- **Measurements** — Body measurements CRUD with active/archived status, manual and scan-derived sources
- **Suits** — Suit catalog with fabrics, styles, colors, customization options, occasions, and popularity tracking
- **Orders** — Full order lifecycle (pending → confirmed → in-progress → ready → completed → cancelled), email notifications to tailor and customer, tailor notes, status history
- **Recommendations** — Occasion-based, popularity-based, similar suit matching, and personalized best-fit recommendations with scoring and reasoning
- **Analytics** — Suit interaction tracking (view, try_on, add_to_cart, order), trending suits by recent activity, user interaction history
- **Notifications** — In-app notifications (new_order, order_update, scan_complete, reminder, system), read/unread management, pagination
- **Common** — AWS S3 service for pre-signed URL generation and object management

**Technology Stack:**
- NestJS framework with TypeScript
- MongoDB Atlas (cloud-hosted database)
- Mongoose ODM
- AWS S3 for image and scan storage
- JWT for authentication with refresh token support
- Nodemailer with Gmail SMTP for email notifications
- Swagger/OpenAPI for API documentation
- bcrypt for password hashing

---

### Layer 3: Processing Pipeline (Python + GPU)

The Python scanning pipeline processes captured images to extract body measurements and generate 3D body models.

**Pipeline Stages:**
1. **Image Loading** — Load rotation photos from S3 storage
2. **ArUco Scale Detection** — Detect ArUco markers for real-world sizing calibration
3. **RGB Color Correction** — Standardize colors across varying lighting conditions
4. **Downscaling** — Optimize image resolution for processing
5. **SAM2 Segmentation** — GPU-based body segmentation using Meta's SAM2 model
6. **View Selection** — Select optimal body frames from the rotation sequence
7. **Body Framing** — Automatic cropping and normalization
8. **Mesh Generation** — SMPL-based 3D body model generation (very close to completion)
9. **Measurement Extraction** — Extract body measurements from the generated mesh

**Technology Stack:**
- Python 3.10
- PyTorch for deep learning
- SAM2 for body segmentation (GPU mode) / GrabCut fallback (CPU mode)
- OpenCV for image processing
- SMPL body model for mesh generation

**Sprint 2 Status:**
- Stages 1–7 are fully functional and tested end-to-end
- Stages 8–9 are very close to completion but not yet fully integrated with the backend API

---

## Data Flow

### End-to-End User Journey

```
1. USER SCANS
   └─> Expo app captures ~150 rotation images
       └─> User enters height for scale calibration
       └─> Pre-scan tips guide lighting and background setup
       └─> Camera captures rotation sequence with countdown

2. IMAGES UPLOADED
   └─> Backend generates pre-signed S3 URLs
   └─> Frontend uploads images directly to S3 with progress tracking
   └─> Scan record created in MongoDB
   └─> Scan marked as uploaded upon completion

3. PIPELINE PROCESSES (stages 1–7 working)
   └─> Images downloaded from S3
   └─> ArUco scale detection (real-world sizing)
   └─> Color correction & downscaling
   └─> SAM2 segmentation (GPU)
   └─> View selection & body framing
   └─> Mesh generation & measurement extraction (near completion)

4. RESULTS STORED
   └─> Measurements saved to MongoDB
   └─> Scan marked complete
   └─> Notification sent to user

5. USER BROWSES SUITS
   └─> Suit catalog with filtering (category, price, tailor)
   └─> Personalized recommendations (occasion, popularity, best-fit)
   └─> Suit detail with fabric, color, and style selection
   └─> Analytics tracked for trending and interaction history

6. USER PLACES ORDER
   └─> Order created with selected suit, customizations, and measurements
   └─> Email notification sent to tailor
   └─> Email confirmation sent to customer
   └─> Order appears in tailor dashboard

7. TAILOR MANAGES ORDER
   └─> Tailor views order details with customer measurements
   └─> Tailor updates order status (confirmed → in-progress → ready → completed)
   └─> Customer receives status update emails
   └─> In-app notifications delivered
```

---

## Infrastructure

- **Database:** MongoDB Atlas (cloud-hosted, no local database required)
- **Image Storage:** AWS S3 with pre-signed URLs for secure direct upload
- **Email:** Gmail SMTP via Nodemailer for transactional emails
- **Deployment:** Docker Compose for local development (frontend + backend containers)
- **API Documentation:** Swagger UI at `/swagger` endpoint

---

## Security

- JWT authentication with configurable expiration and refresh tokens
- Password hashing with bcrypt
- S3 pre-signed URLs for time-limited image access
- Role-based access control with dedicated guards (AdminGuard, TailorGuard, JwtAuthGuard)
- CORS policy enforcement
- Email verification required for new accounts

---

## Diagram Reference

![Sprint 1 Architecture Diagram](Sprint_1_High_Level_Architecture_Diagram.png)

*The Sprint 2 architecture maintains the same three-layer structure with additional backend modules (Recommendations, Analytics, Notifications) and full S3 integration for scan image storage.*
