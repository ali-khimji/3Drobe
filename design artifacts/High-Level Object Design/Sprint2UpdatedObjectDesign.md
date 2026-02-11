# Sprint 2 Updated Object Design Diagram

**Last Updated:** February 2026 (Post Sprint 2)

---

## Overview

This document describes the updated object design after Sprint 2 implementation. All data models use MongoDB with Mongoose ODM. Sprint 2 added several new modules (Recommendations, Analytics, Notifications) and significantly expanded existing modules (Scans, Suits, Orders, Measurements).

---

## MongoDB Schemas

### User Schema

The core user model, expanded in Sprint 2 with tailor-specific fields and account status workflow.

```
User {
  name: String (required)
  email: String (required, unique)
  password: String
  role: 'admin' | 'customer' | 'tailor' (default: 'customer')
  googleId: String
  appleId: String
  avatarUrl: String
  isEmailVerified: Boolean (default: false)
  profile: {
    phone: String
    address: { street, city, state, postalCode, country }
    stylePreferences: { preferredColors[], preferredStyles[], formalVsCasual }
  }
  accountStatus: 'active' | 'suspended' | 'deleted' | 'pending' (default: 'active')
  businessName: String (tailor-specific)
  businessDescription: String (tailor-specific)
  lastLogin: Date
  timestamps: { createdAt, updatedAt }
}
```

**Sprint 2 Additions:** `appleId`, `accountStatus` (for tailor approval workflow), `businessName`, `businessDescription`, `stylePreferences`

---

### Suit Schema (New in Sprint 2)

Full suit catalog with customization options, fabrics, styles, and occasion tagging.

```
Suit {
  tailorId: ObjectId → User (required)
  name: String (required)
  description: String
  basePrice: Number (required)
  category: 'two-piece' | 'three-piece' | 'tuxedo' | 'blazer' | 'custom'
  images: String[] (S3 URLs)
  availableFabrics: [{
    fabricId: String
    name: String
    priceModifier: Number
    imageUrl: String
    description: String
  }]
  availableStyles: [{
    styleId: String
    name: String
    description: String
    priceModifier: Number
  }]
  availableColors: String[]
  customizationOptions: {
    lapelTypes: String[]
    buttonStyles: String[]
    pocketStyles: String[]
    ventTypes: String[]
    liningOptions: String[]
  }
  isActive: Boolean (default: true)
  orderCount: Number (default: 0)
  occasions: ['wedding' | 'business' | 'casual' | 'formal' | 'evening' | 'interview']
  popularity: Number (default: 0)
  timestamps: { createdAt, updatedAt }

  Indexes: tailorId, category, isActive, basePrice, occasions, popularity, orderCount
}
```

---

### Order Schema (New in Sprint 2)

Complete order model with customizations, measurements, status history, and payment info.

```
Order {
  customerId: ObjectId → User (required)
  tailorId: ObjectId → User (required)
  suitTemplateId: ObjectId → Suit (required)
  selectedFabric: { fabricId, name, priceModifier }
  selectedStyle: { styleId, name, priceModifier }
  selectedColor: String
  customizations: {
    lapelType, buttonStyle, pocketStyle, ventType, liningOption, specialInstructions
  }
  measurements: { chest, waist, hips, shoulders, inseam, neck, sleeveLength, armLength }
  measurementId: ObjectId → Measurement
  basePrice: Number
  totalPrice: Number
  status: 'pending' | 'confirmed' | 'in-progress' | 'ready' | 'completed' | 'cancelled'
  statusHistory: [{
    status: String
    changedAt: Date
    changedBy: ObjectId → User
    notes: String
  }]
  deliveryAddress: { street, city, state, postalCode, country }
  estimatedDelivery: Date
  estimatedCompletionDate: Date
  paymentInfo: {
    paymentStatus: 'pending' | 'paid' | 'refunded' | 'failed'
    paymentMethod: 'credit_card' | 'debit_card' | 'paypal' | 'stripe' | 'cash'
    transactionId: String
    paidAt: Date
    refundedAt: Date
  }
  tailorNotes: String
  customerNotes: String
  cancelledAt: Date
  cancellationReason: String
  timestamps: { createdAt, updatedAt }

  Indexes: customerId, tailorId, status, createdAt
}
```

---

### Scan Schema (Expanded in Sprint 2)

Tracks the full scan lifecycle from initiation through image upload to processing results.

```
Scan {
  userId: ObjectId → User (required)
  status: 'pending_upload' | 'uploading' | 'uploaded' | 'processing' | 'completed' | 'failed'
  userHeightCm: Number (required)
  scaleType: String (default: 'aruco')
  expectedImageCount: Number (default: 150)
  uploadedImageCount: Number (default: 0)
  imageKeys: String[] (S3 keys)
  meshKey: String (S3 key for generated mesh)
  resultsKey: String (S3 key for results JSON)
  processingResults: {
    status: 'success' | 'warn_quality' | 'error'
    segBackend: String
    numFrames: Number
    segmentedFrames: Number
    framesWithBbox: Number
    scanQuality: {
      grade: 'good' | 'borderline' | 'bad'
      notes: String[]
      numFrames, numWithBbox, fracWithBbox
      meanMaskCoverage, stdMaskCoverage
      meanBboxAreaFrac, minBboxAreaFrac, maxBboxAreaFrac
      numMasksTouchingEdges, fracMasksTouchingEdges
    }
    scaleEstimation: {
      userHeightMm, markerHeightMmMean, markerHeightMmStd
      mmPerPixelFloorMean, usedFrames
    }
    viewSelection: { selectedIndices[], numSelected }
    notes: String
  }
  measurements: { height, chest, waist, hips, shoulders, sleeveLength, inseam, neck, armLength }
  errorMessage: String
  processingStartedAt: Date
  processingCompletedAt: Date
  timestamps: { createdAt, updatedAt }

  Indexes: [userId, status], [userId, createdAt]
}
```

---

### Measurement Schema (New in Sprint 2)

Standalone body measurements with source tracking and versioning.

```
Measurement {
  userId: ObjectId → User (required)
  height: Number
  weight: Number
  chest: Number
  waist: Number
  hips: Number
  shoulders: Number
  sleeveLength: Number
  inseam: Number
  neck: Number
  armLength: Number
  source: 'manual' | 'scan' | 'estimated' (default: 'manual')
  accuracyScore: Number (0–100)
  status: 'active' | 'archived' (default: 'active')
  notes: String
  timestamps: { createdAt, updatedAt }

  Indexes: [userId, status]
}
```

---

### UserPreferences Schema (New in Sprint 2)

Stores user style preferences for personalized recommendations.

```
UserPreferences {
  userId: ObjectId → User (required, unique)
  preferredStyles: String[]
  preferredColors: String[]
  preferredFabrics: String[]
  priceRange: { min: Number, max: Number }
  occasions: ['wedding' | 'business' | 'casual' | 'formal' | 'evening' | 'interview']
  timestamps: { createdAt, updatedAt }

  Indexes: userId
}
```

---

### SuitInteraction Schema (New in Sprint 2)

Tracks user interactions with suits for analytics and trending features.

```
SuitInteraction {
  suitId: ObjectId → Suit (required)
  userId: ObjectId → User (optional, for anonymous tracking)
  action: 'view' | 'try_on' | 'add_to_cart' | 'order' (required)
  sessionId: String
  userAgent: String
  ipAddress: String
  timestamps: { createdAt, updatedAt }

  Indexes: suitId, userId, action, sessionId, createdAt, [suitId, action]
}
```

---

### Notification Schema (New in Sprint 2)

In-app notification system with read/unread tracking and typed event data.

```
Notification {
  userId: ObjectId → User (required)
  type: 'new_order' | 'order_update' | 'scan_complete' | 'reminder' | 'system' (required)
  title: String (required)
  message: String (required)
  data: {
    orderId: String
    scanId: String
    tailorId: String
    suitId: String
    metadata: Object
  }
  read: Boolean (default: false)
  readAt: Date
  sent: Boolean (default: false)
  sentAt: Date
  sendError: String
  timestamps: { createdAt, updatedAt }

  Indexes: userId, read, createdAt, [userId, read], [userId, createdAt]
}
```

---

## Service Dependencies

```
AuthService
  ├─> UsersService
  └─> JwtService

UsersService
  └─> User Model (Mongoose)

SuitsService
  └─> Suit Model (Mongoose)

OrdersService
  ├─> Suit Model
  ├─> EmailOrderUtil (sends order emails)
  └─> Order Model (Mongoose)

ScansService
  ├─> S3Service (pre-signed URLs, object deletion)
  ├─> Scan Model (Mongoose)
  └─> MeasurementsService

MeasurementsService
  └─> Measurement Model (Mongoose)

RecommendationsService
  ├─> Suit Model
  ├─> UserPreferences Model
  └─> Measurement Model

AnalyticsService
  ├─> SuitInteraction Model
  └─> Suit Model

NotificationsService
  └─> Notification Model (Mongoose)
```

---

## Diagram Reference

![Class Diagram](3DROBE_ClassDiagram.png)

![ER Diagram](er%20diagram%203drobe.png)

![Sprint 1 Object Design](UpdatedObjectDesign.png)

*The Sprint 2 object design expands upon the Sprint 1 foundation with new schemas for Suits, Orders, Scans, Measurements, UserPreferences, SuitInteractions, and Notifications — all using MongoDB with Mongoose ODM.*
