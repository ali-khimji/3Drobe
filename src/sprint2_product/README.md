# Sprint 2 Product — 3Drobe

**End-to-End Custom Suit Ordering Platform with 3D Body Scanning**

## What's Included

A fully functional custom suit ordering platform with:
- User authentication (Customer, Tailor, Admin roles) with email, Google, and Apple Sign In
- 3D body scanning with guided camera capture and S3 image upload
- Body measurements display
- Suit catalog browsing with filtering and customization (fabric, color, style)
- Order placement with price calculation and email notifications
- Tailor dashboard for catalog and order management
- Admin dashboard for user and tailor management (approve/reject)
- Personalized suit recommendations (occasion-based, popular, best-fit)
- In-app notifications and analytics tracking

---

## Prerequisites

**Only Docker is required:**
- Docker Desktop (version 20.10+)
- Docker Compose (version 2.0+)

Download Docker: https://www.docker.com/products/docker-desktop
Ensure Docker is running.

---

## Quick Start (3 Steps)

### 1. Setup Environment Files

Rename the `.env.example` files to `.env` in both backend and frontend:

```bash
# Backend
mv src/prototypes/backend/.env.example src/prototypes/backend/.env

# Frontend
mv src/prototypes/frontend/.env.example src/prototypes/frontend/.env
```

Or manually rename:
- `src/prototypes/backend/.env.example` → `src/prototypes/backend/.env`
- `src/prototypes/frontend/.env.example` → `src/prototypes/frontend/.env`

### 2. Start the Application

```bash
cd src/sprint2_product
docker-compose up --build
```

**First build takes 5–10 minutes** (installs dependencies). Subsequent starts are faster.

**Wait 15–20 seconds** after the build completes for the backend to connect to MongoDB Atlas and seed the database with test accounts.

### 3. Access the Application

Once all services are running:

- **Frontend (Web App):** http://localhost:19006
- **Backend API:** http://localhost:3000
- **API Documentation:** http://localhost:3000/swagger

**Note:** The application uses **MongoDB Atlas** (cloud database) with pre-seeded test accounts. The frontend is optimized for mobile apps but works on web browsers for easy testing.

**Web Browser Tip:** Some pages may require you to **zoom out** (Cmd/Ctrl + `-`) to see all content, as the UI is designed for mobile screens. Use browser zoom at 75–90% for optimal viewing on desktop.

---

## Test Credentials

### Customer Account
```
Email: emahdi8000@gmail.com
Password: Password$123
```

### Tailor Account
```
Email: emahdi9000@gmail.com
Password: Password$123
```

### Admin Account
```
Email: emahdi12000@gmail.com
Password: Password$123
```

---

## Core User Journeys

### Customer Journey
1. Open http://localhost:19006
2. Click **"Sign In"** and login with customer credentials
3. View the **Home Screen** with personalized suit recommendations
4. Click **"Browse Suits"** to open the suit catalog
5. Filter suits by category (two-piece, three-piece, tuxedo, etc.)
6. Select a suit to view details
7. Choose fabric, color, and style options
8. Click **"Continue"** to see the order summary with price calculation
9. Place the order — tailor receives an email notification
10. View **Order History** to track order status
11. Check **Notifications** for order updates

### Scanner Journey
1. Login as customer
2. Click **"Start Scan"** from the home screen
3. Read through the **Scan Tips** screen
4. Enter your height (in cm) and number of images (default 150)
5. Click **"Start Scan"** to begin the countdown
6. The camera captures rotation photos
7. Images upload to S3 with a progress bar
8. View extracted measurements on the **Measurements** screen

### Tailor Journey
1. Login with tailor credentials
2. View the **Tailor Dashboard** with active and completed order counts
3. Click **"Order Management"** to view incoming orders
4. Select an order to view details and customer measurements
5. Update order status (confirmed → in-progress → ready → completed)
6. Add tailor notes and estimated delivery date
7. Click **"Catalog Management"** to manage your suit catalog
8. Create a new suit with fabrics, styles, colors, and pricing

### Admin Journey
1. Login with admin credentials
2. View the **Admin Dashboard** with user and tailor statistics
3. Click **"User Management"** to view all users
4. Filter users by role and account status
5. Suspend, activate, or delete user accounts
6. Click **"Tailor Management"** to manage tailor applications
7. Approve or reject pending tailor registrations

---

## Stopping the Application

```bash
docker-compose down

# Stop and remove all containers and data
docker-compose down -v
```

**Note:** Data is stored in MongoDB Atlas (cloud), so it persists even after stopping the containers.

---

## Troubleshooting

### Port Already in Use
```bash
# Find and kill process using port 3000
lsof -ti:3000 | xargs kill -9

# Find and kill process using port 19006
lsof -ti:19006 | xargs kill -9
```

### Containers Won't Start
```bash
# Check logs
docker-compose logs backend
docker-compose logs frontend

# Rebuild from scratch
docker-compose down
docker-compose up --build
```

### Backend Can't Connect to MongoDB Atlas
- Check that `.env` file has the correct `MONGO_URI` for MongoDB Atlas
- Ensure your IP address is whitelisted in MongoDB Atlas (or use 0.0.0.0/0 for all IPs)
- Verify your MongoDB Atlas cluster is running

### Frontend Can't Connect to Backend
- Ensure both containers are running: `docker-compose ps`
- Check backend health: http://localhost:3000/swagger
- Verify `.env` files are in correct locations

### Web Display Issues
- **Zoom out** if content appears cut off (Cmd/Ctrl + `-` or 75% zoom recommended)

---

## Architecture

- **Frontend:** React Native with Expo (iOS, Android, Web)
- **Backend:** NestJS REST API with TypeScript
- **Database:** MongoDB Atlas (cloud)
- **Image Storage:** AWS S3 with pre-signed URLs
- **Authentication:** JWT with refresh tokens, OAuth (Google, Apple)
- **Email:** Nodemailer with Gmail SMTP
- **API Documentation:** Swagger/OpenAPI

---

## Sprint 2 Features Delivered

**Authentication & Authorization**
- Email/password registration with email verification
- Google and Apple OAuth Sign In
- Password reset via email
- Change password for authenticated users
- Role-based access control (Customer, Tailor, Admin)
- Tailor self-registration with admin approval workflow

**3D Body Scanning**
- Guided camera scan with pre-scan tips
- Height input for scale calibration
- Configurable image count (1–300, default 150)
- Direct S3 upload with progress tracking
- Scan history and deletion
- Pipeline stages 1–7 fully working (ArUco detection, SAM2 segmentation, view selection)
- Mesh generation and measurement extraction very close to completion

**Suit Catalog & Customization**
- Browse suits with category, price, and tailor filtering
- View suit details with multiple images
- Select fabric (with price modifiers), color, and style
- Customization options (lapel types, button styles, pockets, vents, lining)

**Order Management**
- Place orders with selected customizations and measurements
- Order summary with price calculation
- Order history with status tracking
- Cancel pending orders
- Tailor receives email notifications for new orders
- Customer receives status update emails

**Tailor Features**
- Dashboard with order statistics
- Order management with status updates, notes, and delivery estimates
- Catalog management (create, edit, toggle active/inactive, delete suits)

**Admin Features**
- Dashboard with user and tailor counts
- User management (view, suspend, activate, delete)
- Tailor management (approve/reject pending registrations)

**Recommendations & Analytics**
- Occasion-based suit recommendations
- Popularity-based recommendations
- Personalized best-fit recommendations with scoring
- Similar suit suggestions
- Suit interaction tracking (views, try-ons, cart additions)
- Trending suits based on recent activity

**Notifications**
- In-app notifications (new order, order update, scan complete, system)
- Read/unread tracking with mark all as read
- Notification deletion

---

## Scanner Pipeline (Separate Service)

The 3D body scanning pipeline is a separate Python service that processes captured images:

- Pipeline stages 1–7 are fully functional (image loading, ArUco scale detection, color correction, SAM2 segmentation, view selection, body framing)
- Mesh generation (SMPL body model) and measurement extraction are very close to completion
- Full documentation: `src/prototypes/scanner/README.md`

---

## Source Code

Full source code is available in `src/prototypes/`:
- `backend/` — NestJS backend application
- `frontend/` — React Native frontend application
- `scanner/` — Python scanner pipeline
