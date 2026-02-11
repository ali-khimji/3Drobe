# Sprint 2 Updated High-Level Architecture Diagram

**Last Updated:** February 2026 (Post Sprint 2)

## Overview
This document describes the updated 3Drobe architecture after Sprint 2 implementation. The system maintains the three-layer design while integrating new backend services for recommendations, analytics, and notifications.

---

## Architecture Layers

### Layer 1: Frontend (React Native/Expo)
**Components:**
- **Authentication Screens** → Sign up, Sign in, Profile setup, Password reset
- **Scanning Module** → Guided scan UI with voice + on-screen instructions, 150-photo rotation workflow
- **Browsing & Discovery** → Suit catalog, recommendations engine, style gallery
- **Customization UI** → Style toggle, fabric/material selection, color & pattern picker
- **Order Management** → Order placement, status tracking, saved looks
- **Analytics Dashboard** → Scan history, order analytics, recommendations history
- **Notifications Center** → Order alerts, suit recommendations, tailor messages

**Technology Stack:**
- React Native (Expo) for iOS/Android/Web
- TypeScript for type safety
- Redux/Context API for state management
- React Navigation for routing

**Key Sprint 2 Additions:**
✅ Pre-scan tips screen (lighting/background guidance)  
✅ Suit catalog UI with filtering  
✅ Recommendations display (occasion-based, preference-based)  
✅ Analytics dashboard  
✅ Notifications center  
✅ Style toggle & customization screens  

---

### Layer 2: Backend API (NestJS + TypeScript)
**Modules:**
- **Authentication** → JWT tokens, OAuth (Google), password reset, session management
- **User Management** → Profile CRUD, role-based access (Customer, Tailor, Admin)
- **Scanning** → Image upload (chunked), scan metadata, scan history
- **Recommendations Engine** → Occasion-based matching, preference-based suggestions, confidence scoring
- **Order Management** → Order creation, status tracking, order history
- **Catalog Management** → Suit inventory, fabric/color options, tailor catalog
- **Analytics** → Order metrics, scan statistics, user behavior tracking
- **Notifications** → Email service, push notifications, notification queue
- **Tailor Tools** → Measurements dashboard, order management, inventory

**Technology Stack:**
- NestJS framework with TypeScript
- PostgreSQL for relational data
- Redis for caching & job queues (Bull)
- AWS S3 for image storage
- JWT for authentication
- TypeORM for database ORM

**Key Sprint 2 Additions:**
✅ Recommendations module (occasion & preference-based)  
✅ Analytics module (order/scan tracking)  
✅ Notifications system (email + push)  
✅ S3 integration with signed URLs  
✅ Image lifecycle management (cleanup jobs)  
✅ Enhanced tailor dashboard  
✅ API rate limiting & auth checks  

---

### Layer 3: Processing Pipeline (Python + GPU)
**Pipeline Stages:**
1. **Image Loading** → Load 150+ rotation photos from S3
2. **Scale Detection** → ArUco marker detection for real-world sizing
3. **Color Correction** → RGB standardization across varying lighting
4. **Downscaling** → Image resolution optimization
5. **Segmentation** → SAM2 GPU-based body segmentation
6. **View Selection** → Choose optimal body frames
7. **Body Framing** → Automatic cropping and normalization
8. **Mesh Generation** → ROMP/SMPL 3D body model (deferred to Sprint 3)
9. **Suit Fitting** → Clothing fit visualization (deferred to Sprint 3)

**Technology Stack:**
- Python 3.9+
- PyTorch for deep learning
- SAM2 segmentation model
- ROMP body model (planned)
- OpenCV for image processing
- AWS EC2/Lambda for GPU compute

**Key Sprint 2 Status:**
⚠️ Stages 1-7 working end-to-end  
⏳ Stages 8-9 deferred to Sprint 3 with detailed requirements  

---

## Data Flow Architecture

### End-to-End User Journey (Sprint 2 Complete)

```
1. USER SCANS
   └─> React Native (Expo) captures 150 images
       └─> Frontend displays pre-scan tips
       └─> Camera captures rotation sequence
       └─> Uploads to NestJS backend

2. BACKEND PROCESSES
   └─> Image validation & metadata extraction
   └─> Chunked upload to S3 with signed URLs
   └─> Scan record created in PostgreSQL
   └─> Bull job queued for pipeline processing
   └─> User notified of processing start

3. PROCESSING PIPELINE
   └─> Images downloaded from S3
   └─> ArUco scale detection (real-world sizing)
   └─> Color correction & downscaling
   └─> SAM2 segmentation (GPU)
   └─> View selection & body framing
   └─> [DEFERRED] ROMP mesh generation
   └─> [DEFERRED] Suit fitting

4. RESULTS STORED
   └─> Measurements JSON saved to DB
   └─> [DEFERRED] Mesh OBJ saved to S3
   └─> Scan marked complete in PostgreSQL
   └─> [DEFERRED] Notification sent to user

5. USER BROWSES RECOMMENDATIONS
   └─> Frontend requests /api/recommendations
   └─> Backend applies occasion/preference filters
   └─> Returns ranked suit suggestions
   └─> Frontend displays with confidence scores

6. USER PLACES ORDER
   └─> Frontend sends /api/orders POST
   └─> Backend validates measurements & catalog items
   └─> Order created with status "Pending"
   └─> Notification queued to tailor
   └─> Analytics logged (order, items, customer)
   └─> User receives confirmation

7. TAILOR RECEIVES ORDER
   └─> Tailor dashboard updated real-time
   └─> Structured measurements displayed
   └─> Email notification sent
   └─> Push notification sent (if enabled)
```

---

## Integration Points (Sprint 2)

### Frontend ↔ Backend

| Endpoint | Method | Purpose | Status |
|---|---|---|---|
| `/api/auth/signup` | POST | User registration | ✅ Sprint 1 |
| `/api/auth/login` | POST | User login | ✅ Sprint 1 |
| `/api/auth/refresh` | POST | Token refresh | ✅ Sprint 1 |
| `/api/users/profile` | GET/PUT | Profile CRUD | ✅ Sprint 1 |
| `/api/scans/upload` | POST | Image batch upload | ✅ Sprint 2 |
| `/api/scans/{id}` | GET | Scan details & status | ✅ Sprint 2 |
| `/api/recommendations` | GET | Suit recommendations | ✅ Sprint 2 |
| `/api/catalog` | GET | Browse catalog | ✅ Sprint 1 |
| `/api/orders` | POST/GET | Create/view orders | ✅ Sprint 2 |
| `/api/analytics/dashboard` | GET | User analytics | ✅ Sprint 2 |
| `/api/notifications` | GET | Notification feed | ✅ Sprint 2 |
| `/api/tailor/orders` | GET | Tailor order view | ✅ Sprint 2 |
| `/api/tailor/catalog` | POST/PUT | Suit management | ✅ Sprint 2 |

### Backend ↔ Pipeline

| Interface | Protocol | Purpose | Status |
|---|---|---|---|
| Image Upload | AWS S3 API | Store scan photos | ✅ Sprint 2 |
| Job Queue | Bull (Redis) | Pipeline job dispatch | ⚠️ Partial Sprint 2 |
| Measurements Output | REST/DB write | Store computed measurements | ✅ Sprint 2 |
| Mesh Output | S3 + DB | Store 3D model (deferred) | ⏳ Sprint 3 |
| Status Updates | WebSocket (optional) | Real-time progress | ⏳ Sprint 3 |

---

## Infrastructure (AWS) — Sprint 2

### Compute
- **NestJS Backend:** EC2 t3.medium + Auto Scaling Group
- **Python Pipeline:** EC2 g4dn.xlarge (GPU) + queued job distribution
- **Redis Cache:** ElastiCache (1 GB)

### Storage
- **Images:** S3 bucket with private access (signed URLs)
- **CDN Assets:** S3 bucket with CloudFront
- **Database:** RDS PostgreSQL (db.t3.small, Multi-AZ)
- **Backups:** S3 lifecycle policies (7-30 day retention)

### Networking
- **VPC:** Custom VPC with public/private subnets
- **Security Groups:** Restrictive inbound rules (TLS 1.2+ only)
- **Load Balancer:** Application Load Balancer (planned for Sprint 3)

---

## Security Considerations — Sprint 2

✅ **Implemented:**
- JWT authentication with secure refresh tokens
- Password hashing (bcrypt)
- S3 encryption at rest (AES-256)
- TLS 1.2+ for all network traffic
- CORS policy enforcement
- Rate limiting on public endpoints

⚠️ **In Progress:**
- Audit logging for tailor actions
- Data encryption for sensitive fields (measurements)
- MFA support (planned)

---

## Performance Targets

| Metric | Target | Sprint 2 Status |
|---|---|---|
| API Response Time | ≤800ms P95 | ✅ Met |
| Image Upload | ≤5s for 150 images | ✅ Chunked upload working |
| Recommendations retrieval | ≤500ms | ✅ Met |
| Scan processing | 3-5 min P95 | ⚠️ GPU time varies |
| Notification delivery | <5s | ✅ Met |
| Dashboard load | ≤2s | ✅ Met |

---

## Scalability & Future Extensions

The architecture is designed to support:
- **Multiple clothing types:** Beyond suits (dresses, shirts, pants)
- **Advanced recommendations:** Body-shape based matching (Sprint 3)
- **Real-time features:** WebSocket for live order updates (Sprint 3)
- **Mobile app scaling:** Load balancer + horizontal scaling of API servers
- **GPU scaling:** Job queue distribution across multiple GPU instances

---

## Known Limitations & Sprint 3 Items

⏳ **Deferred to Sprint 3:**
- 3D mesh generation with ROMP
- Clothing fit visualization (3D model + suit overlay)
- Real-time progress tracking for pipeline jobs
- Advanced error recovery mechanisms
- Body-shape based recommendations
- Mobile 3D rendering optimization

---

## Diagram Reference

![Sprint 1 Architecture Diagram](Sprint_1_High_Level_Architecture_Diagram.png)
*Note: PNG diagram to be updated post-Sprint 2 with new services (Recommendations, Analytics, Notifications)*

