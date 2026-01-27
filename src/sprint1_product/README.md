# Sprint 1 Product - 3Drobe

**End-to-End Custom Suit Ordering System**

## What's Included

A complete suit ordering platform with:
- User authentication (Customer, Tailor, Admin roles)
- Suit catalog browsing and customization
- Order placement and management
- Tailor dashboard for catalog and order management
- Admin dashboard for user and tailor management

---

## Prerequisites

**Only Docker is required:**
- Docker Desktop (version 20.10+)
- Docker Compose (version 2.0+)

Download Docker: https://www.docker.com/products/docker-desktop
Ensure Docker is running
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
cd src/sprint1_product
docker-compose up --build
```

**First build takes 5-10 minutes** (installs dependencies). Subsequent starts are faster.

**Wait 15-20 seconds** after the build completes for the backend to connect to MongoDB Atlas and seed the database with test accounts.

### 3. Access the Application

Once all services are running:

- 🌐 **Frontend (Web App):** http://localhost:19006 ← **Test the full application here**
- 🔌 **Backend API:** http://localhost:3000
- 📚 **API Documentation:** http://localhost:3000/swagger

**Note:** The application uses **MongoDB Atlas** (cloud database) with pre-seeded test accounts. The frontend is optimized for mobile apps but works on web browsers for easy testing. All features (login, browse suits, place orders, etc.) are fully functional on web.

**Recommended Browsers:** Chrome, Firefox, Safari, or Edge (latest versions)

**Web Browser Tip:** Some pages may require you to **zoom out** (Cmd/Ctrl + `-` or Cmd/Ctrl + Mouse wheel down) to see all content, as the UI is designed for mobile screens. Use browser zoom at 75-90% for optimal viewing on desktop.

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
password: Password$123
```

---

## Automated Testing Script

**For TAs/Professors:** We've provided a guided testing script that walks you through every feature step-by-step:

```bash
cd src/sprint1_product
./test-execution-flow.sh
```

This interactive script will:
- Guide you through Customer, Tailor, and Admin workflows
- Provide exact steps and expected outcomes
- Help verify all features are working correctly
- Explain what to look for at each step

Alternatively, test manually by following the workflows below.

## Manual Testing Workflows

### Customer Journey
1. Open http://localhost:19006
2. Click **"Sign In"**
3. Login with customer credentials
4. Click **"Browse Suits"** from home screen
5. Select any suit from the catalog
6. Choose fabric, color, and style
7. Click **"Continue"** to see order summary
8. ⚠️ **Note:** "Place Order" button is currently non-functional (backend integration issue)
9. Navigate back to browse other features

### Tailor Journey
1. Logout from customer account
2. Login with tailor credentials
3. See Tailor Dashboard
4. Click **"Order Management"** to view pending orders
5. Accept or update order status
6. Click **"Catalog Management"** to manage suits
7. Add new suit or edit existing ones

### Admin Journey
1. Logout from tailor account
2. Login with admin credentials
3. See Admin Dashboard with statistics
4. Click **"User Management"** to view all users
5. Click **"Tailor Management"** to create/manage tailors
6. Create a new tailor account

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
- Ensure all three containers are running: `docker-compose ps`
- Check backend health: http://localhost:3000/swagger
- Verify `.env` files are in correct locations

### Web Display Issues
- **Zoom out** if content appears cut off (Cmd/Ctrl + `-` or 75% zoom recommended)
- Use browser zoom (Cmd/Ctrl + Mouse wheel) to adjust view
- **Enable browser popups**: Some browsers block `window.confirm()` and `window.alert()` by default
  - Chrome/Edge: Allow popups for localhost in browser settings
  - Firefox: Popups should work by default
  - Safari: Allow popups in Preferences → Websites → Pop-up Windows
  - If dialogs don't appear, check browser console for blocked popup warnings

### Order Placement Not Working
- The "Place Order" button is currently non-functional
- This is a known issue with the backend order creation endpoint
- All other features work correctly including:
  - ✅ Suit browsing and customization
  - ✅ Tailor catalog management
  - ✅ Admin user management
  - ✅ Account deletion (fully functional)
  - ✅ Profile management
## Architecture

- **Frontend:** React Native with Expo (web build)
- **Backend:** NestJS REST API
- **Database:** MongoDB Atlas (cloud)
- **Authentication:** JWT with refresh tokens
- **API Documentation:** Swagger/OpenAPIweb build)
- **Backend:** NestJS REST API
- **Database:** MongoDB 6.0
- **Authentication:** JWT with refresh tokens
- **API Documentation:** Swagger/OpenAPI

---

## Sprint 1 Features Delivered

✅ **Authentication System**
- Email/password registration with validation
- Login/logout with JWT tokens
- Role-based access control (Customer, Tailor, Admin)

✅ **Suit Catalog**
- Browse available suits
- View suit details (price, tailor info, available options)
- Filter and search functionality

✅ **Suit Customization**
- Choose fabric (Italian Wool, Premium Cotton, etc.)
- Select color (Navy, Charcoal, Black, etc.)
- Pick style (Slim Fit, Regular Fit, Relaxed Fit)

✅ **Order Management**
- Customer: Place orders, view order history, cancel pending orders
- Tailor: View assigned orders, accept/reject orders, update status
- Order status tracking (pending → confirmed → in-progress → ready → completed)

✅ **Tailor Features**
- Catalog management (create/edit/delete suits)
- Fabric and style customization options
- Order queue management

✅ **Admin Features**
- User management (view, suspend, delete users)
- Tailor management (create tailor accounts)
- System statistics dashboard

# 📸 Scanner Component (In Development)

Alongside the suit‑ordering system, the 3Drobe platform includes a **scanner pipeline** that converts a ~150‑frame guided rotation into:

- Clean segmentation masks  
- Selected key views  
- True scale estimation using ArUco markers  
- A full **SMPL body mesh**  
- Body measurements used for custom tailoring  

This scanner is a **separate service**.

Full documentation:  
👉 `src/prototypes/scanner/README.md`

### Current Scanner Progress

- Pipeline architecture built in Python  
- Modules for segmentation, SAM2 support, view selection, scale estimation  
- Dummy pipeline produces:
  - `mesh.obj`
  - `measurements.json`
- Integration with UI will occur in future sprints  

# Instructions to Run Scanner in CMD (Windows Only — GPU or CPU)

This is not required or related to running the frontend.  
These steps apply **only to Windows**.

👉 **Steps:**

---

## 1. Open CMD

---

## 2. Navigate to the scanner directory

```cmd
cd src/prototypes/scanner
```

---

## 3. Create a virtual environment using Python 3.10  
(Make sure Python 3.10 is installed on your system.)

```cmd
py -3.10 -m venv .venv
```

---

## 4. Activate the virtual environment

```cmd
.venv\Scripts\activate
```

You should now see something like:

```
(.venv) C:\path\to\project>
```

---

## 5. Install required dependencies

### If you have an Nvidia GPU (recommended, better quality + speed)

```cmd
pip install -r requirements.txt
```

### If you do **not** have a GPU (CPU only, worse results)

```cmd
pip install -r requirements_cpu.txt
```

> **Note:**  
> CPU mode uses **GrabCut** instead of SAM2 for segmentation.  
> It is **much slower** and the segmentation quality is **significantly worse**.  
> This mode is mainly for debugging or low‑fidelity testing.

---

## 6. Run the scanner pipeline

### With GPU (SAM2 segmentation, best quality)

```cmd
python -m src.main PersonTest data/scans/PersonSpinning aruco 175 --seg-backend sam2 --output-dir data/outputs
```

### Without GPU (GrabCut segmentation, lower quality)

```cmd
python -m src.main PersonTest data/scans/PersonSpinning aruco 175 --seg-backend grabcut --output-dir data/outputs
```

---

## 7. View results in the output folder

Outputs appear in:

```
data/outputs/
```

Expected files:

- `mesh.obj`
- `measurements.json`

---

# 🔧 Troubleshooting / Debugging (Windows Only)

---

## 1. GPU expected but CUDA not detected

```cmd
python -c "import torch; print(torch.cuda.is_available())"
```

If it prints `False`, either install CUDA-enabled PyTorch correctly or switch to CPU mode:

```cmd
pip uninstall -y torch torchvision torchaudio
pip install -r requirements_cpu.txt
```

---

## 2. SAM2 import errors (GPU mode)

```cmd
pip install --upgrade git+https://github.com/facebookresearch/sam2.git
```

---

## 3. OpenCV cannot load images

Check folder structure:

```
data/scans/PersonSpinning/
    frame_0001.jpg
    frame_0002.jpg
    ...
```

---

## 4. “ModuleNotFoundError: src.main”

Run the command **inside**:

```
src/prototypes/scanner/
```




---

## Source Code

Full source code is available in `src/prototypes/`:
- `backend/` - NestJS backend application
- `frontend/` - React Native frontend application
- `scanner/` - Python scanner backend.

For detailed development setup, see:
- Backend: `src/prototypes/backend/README.md`
- Frontend: `src/prototypes/frontend/README.md`
- Scanner: `src/prototypes/scanner/README.md`