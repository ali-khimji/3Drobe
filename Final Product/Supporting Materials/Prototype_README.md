# Sprint 1 Prototype - 3Drobe Source Code

This document contains the complete source code for the Sprint 1 deliverable.

## Structure

```
prototypes/
├── backend/        # NestJS REST API
├── frontend/       # React Native with Expo
└── README.md       # This file
```

## Sprint 1 Features Implemented

### Authentication & User Management
- Email/password registration with validation
- Login/logout with JWT access and refresh tokens
- Email verification flow
- Role-based access control (Customer, Tailor, Admin)
- Password reset functionality
- Account management (edit profile, change password)

### Customer Features
- Browse suit catalog
- View suit details with tailor information
- Customize suits (fabric, color, style selection)
- Place orders with order summary review
- View order history
- Cancel pending orders
- Track order status

### Tailor Features
- Tailor dashboard with order statistics
- Order management (view, accept, update status)
- Catalog management (create, edit, delete suits)
- Manage fabrics, colors, styles, and customization options
- View assigned orders queue

### Admin Features
- Admin dashboard with system statistics
- User management (view, suspend, activate, delete users)
- Tailor account creation and management
- System-wide user statistics

### Technical Features
- RESTful API with Swagger documentation
- MongoDB database with Mongoose ODM
- JWT authentication with refresh token rotation
- Role-based guards and decorators
- Input validation and error handling
- CORS configuration
- Docker containerization
- Health checks and monitoring

## Running the Application

### Option 1: Using Docker (Recommended)

See instructions in `/src/sprint1_product/README.md` for the complete Docker setup that runs both backend and frontend together.

### Option 2: Running Services Locally

First, switch all services to local mode from the repo root:
```bash
./dev-mode.sh local
```

Then start each service in a separate terminal:

#### Terminal 1 — Backend
```bash
cd backend
cp .env.example .env  # First time only — configure environment variables
npm install
npm run start:dev
```
Access at: http://localhost:3000
API Docs: http://localhost:3000/swagger

#### Terminal 2 — Scanner
```bash
cd scanner
source .venv/bin/activate
pip install -r requirements.txt  # First time only
python -m src.server
```
Access at: http://localhost:8000
Health check: http://localhost:8000/health

#### Terminal 3 — Frontend
```bash
cd frontend
npm install
npx expo start --web
```
Access at: http://localhost:19006

**Note:** Frontend requires backend to be running.

**Web Browser Tip:** The UI is optimized for mobile screens. On desktop browsers, you may need to **zoom out** (Cmd/Ctrl + `-` or set zoom to 75-90%) to see all content properly on certain pages.

#### Switching back to AWS
```bash
# From the repo root
./dev-mode.sh aws
```

Run `./dev-mode.sh status` to check which mode you're in.

## Test Credentials

Pre-seeded accounts for testing:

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
password: Password$123
```

## Test Data

The application includes:
- Sample suits in the catalog
- Pre-configured fabrics, colors, and styles
- Test user accounts with different roles

## Sample Execution Flow

### Complete Customer Journey
1. Register new account or login with customer credentials
2. Navigate to "Browse Suits" from home screen
3. Select a suit (e.g., "Classic Navy Business Suit")
4. Customize:
   - Fabric: Italian Wool (+$100)
   - Color: Navy Blue
   - Style: Slim Fit
5. Review order summary showing total price
6. Place order
7. View order confirmation with order ID
8. Check "My Orders" to see order status (pending)

### Complete Tailor Journey
1. Login with tailor credentials
2. View tailor dashboard showing active/completed orders
3. Navigate to "Order Management"
4. View pending orders
5. Accept an order (status changes to confirmed)
6. Update order status through workflow (confirmed → in-progress → ready → completed)
7. Navigate to "Catalog Management"
8. Create new suit:
   - Enter name, description, base price
   - Add fabrics with price modifiers
   - Define available colors
   - Add style options
   - Set customization options
9. Edit existing suit details
10. Delete suits from catalog

### Complete Admin Journey
1. Login with admin credentials
2. View admin dashboard showing total users and tailors
3. Navigate to "User Management"
4. View all users with filtering
5. Suspend/activate user accounts
6. Delete user accounts
7. Navigate to "Tailor Management"
8. Create new tailor account:
   - Enter name, email, password
   - Optionally add phone number
9. View tailor details
10. Manage tailor account status

## Architecture Overview

### Backend Architecture
- **Framework:** NestJS (Node.js framework)
- **Database:** MongoDB with Mongoose ODM
- **Authentication:** JWT with refresh token strategy
- **API Documentation:** Swagger/OpenAPI
- **Validation:** class-validator and class-transformer
- **Security:** Helmet, CORS, bcrypt password hashing

### Frontend Architecture
- **Framework:** React Native with Expo
- **Navigation:** React Navigation (Stack Navigator)
- **State Management:** Context API (AuthContext)
- **UI:** Custom components with responsive design
- **Styling:** StyleSheet with theme system
- **Platform:** Web, iOS, Android support

### Database Schema
- **Users:** name, email, password, role, accountStatus, profile
- **Suits:** name, description, basePrice, category, availableFabrics, availableColors, availableStyles, customizationOptions, tags, tailor reference
- **Orders:** customer, suit, tailor, selectedFabric, selectedColor, selectedStyle, totalPrice, status, timestamps

## API Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `POST /auth/logout` - Logout user
- `POST /auth/refresh` - Refresh access token
- `POST /auth/google` - Google OAuth login
- `POST /auth/apple` - Apple Sign In

### Users
- `GET /users` - Get all users (admin only)
- `GET /users/:id` - Get user by ID
- `PATCH /users/:id` - Update user
- `DELETE /users/:id` - Delete user
- `POST /users/tailor` - Create tailor account (admin only)
- `PATCH /users/:id/suspend` - Suspend user
- `PATCH /users/:id/activate` - Activate user

### Suits
- `GET /suits` - Get all suits
- `GET /suits/:id` - Get suit by ID
- `GET /suits/tailor/my-suits` - Get tailor's suits
- `POST /suits` - Create suit (tailor only)
- `PATCH /suits/:id` - Update suit (tailor only)
- `DELETE /suits/:id` - Delete suit (tailor only)

### Orders
- `GET /orders/my-orders` - Get customer's orders
- `GET /orders/tailor` - Get tailor's orders
- `GET /orders/:id` - Get order by ID
- `POST /orders` - Create order
- `PATCH /orders/:id/status` - Update order status
- `PATCH /orders/:id/cancel` - Cancel order

## Development Setup

### Backend Requirements
- Node.js 22+
- MongoDB 6.0+
- npm or yarn

### Frontend Requirements
- Node.js 20+
- Expo CLI
- npm or yarn

### Environment Variables

**Backend (.env):**
```
MONGO_URI=mongodb://localhost:27017/3drobe
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-refresh-secret
JWT_REFRESH_EXPIRES_IN=30d
PORT=3000
NODE_ENV=development
```

**Frontend (.env):**
```
EXPO_PUBLIC_API_URL=http://localhost:3000
```

## Known Limitations

- **Order placement currently non-functional** (backend endpoint integration issue)
- Email verification emails not sent (requires SMTP configuration)
- 3D body scanning feature placeholder (future implementation)
- Measurements entry manual only (full scanning coming in Sprint 2)
- Payment integration not yet implemented
- Push notifications not configured
- No real-time order updates (polling only)

## Technologies Used

### Backend
- NestJS 10.x
- MongoDB 6.x with Mongoose
- Passport JWT
- bcrypt
- class-validator
- Swagger/OpenAPI
- Docker

### Frontend
- React Native
- Expo SDK 52
- React Navigation 6
- AsyncStorage
- Expo Linear Gradient
- Ionicons

## For Detailed Setup

- **Backend Development:** See `backend/README.md`
- **Frontend Development:** See `frontend/README.md`
- **Quick Demo Setup:** See `/src/sprint1_product/README.md`

# 🆕 Scanner System (Sprint 1 – Implemented)

As part of Sprint 1, we completed the foundation of the **3Drobe body-scanning pipeline**, built as a standalone Python module inside the `prototypes/` directory. This system processes a user’s 360-degree rotation photos and produces segmentation masks, cleaned multi-view selections, scale estimation results, and early mesh outputs.

## Scanner Folder Structure

```
prototypes/
├── backend/
├── frontend/
├── scanner/              # NEW: Python-based scanning engine
└── README.md
```

Inside the scanner module:

```
scanner/
├── src/
│   ├── main.py               # Entry point for running scans
│   ├── pipeline/
│   │   ├── full_pipeline.py  # Unified pipeline controller
│   │   ├── image_loader.py   # Loads and preprocesses images
│   │   ├── segmentation.py   # Initial GrabCut backend (Sprint 1)
│   │   ├── scan_quality.py   # Blur + quality filtering
│   │   ├── view_selection.py # Selects best multi-view images
│   │   ├── scale_estimation.py
│   │   └── mesh_stub.py      # Placeholder mesh generator
└── data/
    ├── scans/                # Input rotation photo folders
    └── outputs/              # Pipeline results
```

## Sprint 1 Scanner Features Implemented

### Image Loading & Preprocessing
- Added loader for 150+ rotation frames
- Automatic sorting & validation of input folders
- Conversion to uniform resolution for processing

### Segmentation (Initial Backend – GrabCut)
- Implemented classical GrabCut segmentation pipeline
- Removes background and isolates human subject
- Outputs masks into `seg_debug/`
- Provides cleaned foreground images for downstream steps

### View Selection System
- Implemented blur detection & quality scoring
- Automatically selects **best 8–12 views** from 150+ frames
- Saves outputs in `views_debug/`
- Reproducible deterministic scoring

### Scale Estimation (ArUco + User Height)
- Detects two 100mm ArUco markers
- Calculates real-world scale using:
  - Marker size
  - User height
  - Camera distance heuristics
- Outputs scale debug visualizations

### Early Mesh Pipeline Stub
- Stub for SMPL mesh generation added
- Generates placeholder `.obj` mesh files
- Proper SMPL model integration planned for Sprint 2

### Output System
The Sprint 1 pipeline produces:

```
<scan_id>_mask_outputs/
<scan_id>_views/
<scan_id>_scale.json
<scan_id>_mesh.obj   (placeholder)
```

## Running the Scanner

Inside the `scanner/` folder:

### As a local HTTP service (used by backend)
```bash
cd scanner
source .venv/bin/activate
python -m src.server
```
The scanner listens on port 8000 and receives jobs from the backend via POST `/process`.

### CLI mode (for testing the pipeline directly)
```bash
cd scanner
source .venv/bin/activate
python -m src.main <scan_id> data/scans/<folder_name> aruco <height_cm>
```

Example:
```bash
python -m src.main TestUser data/scans/PersonSpinning aruco 175
```

Outputs are placed in:
```
scanner/data/outputs/
```

## Sprint 1 Scanner Summary

Sprint 1 delivered a fully working **end-to-end prototype** of the scanning flow:

✔ Loads and validates rotation images  
✔ Performs segmentation (GrabCut)  
✔ Selects best frames for multi-view  
✔ Estimates scale with markers + height  
✔ Produces early mesh & debug visuals  
✔ Sets foundation for SAM2 + SMPL integration in Sprint 2  

This completes the Sprint 1 scanning deliverable.

## For Detailed Setup

- **Running Scanner in CMD** See `3Drobe\src\prototypes\scanner\README.md`