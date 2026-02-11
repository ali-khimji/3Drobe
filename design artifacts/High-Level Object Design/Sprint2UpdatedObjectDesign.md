# Sprint 2 Updated Object Design Diagram

**Last Updated:** February 2026 (Post Sprint 2)

---

## High-Level Class Diagram Updates

The following classes and modules were added or significantly updated in Sprint 2:

### New Recommendation Module

```
┌─────────────────────────────────────────┐
│         RecommendationService           │
├─────────────────────────────────────────┤
│ - reasoningEngine: ReasoningEngine       │
│ - catalogService: CatalogService        │
│ - userService: UserService              │
├─────────────────────────────────────────┤
│ + getOccasionBased(occasion): Suit[]    │
│ + getPreferenceBased(prefs): Suit[]     │
│ + rankByConfidence(suits): Ranked[]     │
│ + explainMatch(suit): string            │
└─────────────────────────────────────────┘
         │
         ├──> Occasion (enum)
         │    - CASUAL, FORMAL, WEDDING, BUSINESS, EVENING
         │
         ├──> UserPreference (class)
         │    - favoredColors: string[]
         │    - favoredStyles: string[]
         │    - sizeRange: Range
         │    - priceRange: Range
         │
         └──> Recommendation (entity)
              - suitId: UUID
              - userId: UUID
              - confidence: 0-100
              - reason: string
              - createdAt: DateTime
```

### New Notifications Module

```
┌──────────────────────────────────┐
│    NotificationService           │
├──────────────────────────────────┤
│ - emailService: EmailService     │
│ - pushService: PushService       │
│ - queue: Bull.Queue              │
├──────────────────────────────────┤
│ + sendNotification(event): void  │
│ + getUserNotifications(): []      │
│ + markAsRead(id): void           │
└──────────────────────────────────┘
         │
         ├──> NotificationEvent (enum)
         │    - ORDER_CREATED
         │    - ORDER_UPDATED
         │    - SCAN_COMPLETE
         │    - RECOMMENDATION_NEW
         │    - MEASUREMENT_READY
         │
         └──> Notification (entity)
              - id: UUID
              - userId: UUID
              - type: NotificationEvent
              - title: string
              - message: string
              - isRead: boolean
              - createdAt: DateTime
```

### New Analytics Module

```
┌─────────────────────────────────────┐
│       AnalyticsService              │
├─────────────────────────────────────┤
│ - db: Database                      │
│ - cache: Redis                      │
├─────────────────────────────────────┤
│ + trackOrderCreated(order): void    │
│ + trackScanCompleted(scan): void    │
│ + getUserMetrics(userId): Metrics   │
│ + getSystemMetrics(): SystemMetrics │
└─────────────────────────────────────┘
         │
         └──> AnalyticsRecord (entity)
              - id: UUID
              - userId: UUID
              - eventType: string
              - eventData: JSON
              - timestamp: DateTime
              - metadata: {region, device, version}
```

### Updated Scan Module

```
┌────────────────────────────────────────┐
│        ScanService (Updated)           │
├────────────────────────────────────────┤
│ - s3Service: S3Service                 │
│ - jobQueue: Bull.Queue                 │
│ - measurementService: MeasurementSvc   │
├────────────────────────────────────────┤
│ + uploadImages(images[]): ScanId       │ [NEW - Sprint 2]
│ + queuePipelineJob(scanId): JobId      │ [NEW - Sprint 2]
│ + deleteScan(scanId): void             │ [NEW - Sprint 2]
│ + getScanStatus(scanId): Status        │ [NEW - Sprint 2]
│ + reScan(userId): ScanId               │ [NEW - Sprint 2]
└────────────────────────────────────────┘
         │
         └──> ScanJob (entity)
              - id: UUID
              - userId: UUID
              - s3Path: string
              - status: PENDING|PROCESSING|COMPLETE|FAILED
              - jobId: string (Bull)
              - createdAt: DateTime
              - completedAt: DateTime (nullable)
              - errorMessage: string (nullable)
              - measurements: Measurement (FK)
```

### Updated Order Module

```
┌────────────────────────────────────────┐
│         OrderService (Updated)         │
├────────────────────────────────────────┤
│ - db: Database                         │
│ - notificationService: NotificationSvc │
│ - analyticsService: AnalyticsService   │
├────────────────────────────────────────┤
│ + createOrder(details): Order          │
│ + updateOrderStatus(id, status): void  │ [UPDATED - Sprint 2]
│ + getCustomerOrders(userId): Order[]   │
│ + getTailorOrders(tailorId): Order[]   │
│ + notifyTailor(orderId): void          │ [NEW - Sprint 2]
└────────────────────────────────────────┘
         │
         └──> Order (entity - updated)
              - id: UUID
              - customerId: UUID (FK)
              - tailorId: UUID (FK)
              - status: PENDING|IN_PROGRESS|COMPLETED|CANCELLED
              - items: OrderItem[]
              - measurements: Measurement (FK)
              - customizations: Customization[]
              - totalPrice: number
              - createdAt: DateTime
              - deliveryDate: DateTime (nullable)
              - auditLog: AuditEntry[] [NEW - Sprint 2]
```

### New Customization Module

```
┌────────────────────────────────────┐
│    CustomizationService            │
├────────────────────────────────────┤
│ - catalogService: CatalogService   │
│ - renderService: RenderService     │
├────────────────────────────────────┤
│ + applyStyle(suit, style): Preview │ [NEW - Sprint 2]
│ + applyFabric(suit, fabric): void  │ [NEW - Sprint 2]
│ + applyColor(suit, color): void    │ [NEW - Sprint 2]
│ + saveCustomization(cust): void    │ [NEW - Sprint 2]
│ + getSavedLooks(userId): Custom[]  │ [NEW - Sprint 2]
└────────────────────────────────────┘
         │
         └──> Customization (entity)
              - id: UUID
              - suitId: UUID (FK)
              - userId: UUID (FK)
              - style: string
              - fabric: string
              - color: string
              - pattern: string
              - previewUrl: string (S3)
              - isSavedLook: boolean
              - savedLookName: string (nullable)
              - createdAt: DateTime
```

### Updated Tailor Module

```
┌──────────────────────────────────────┐
│       TailorService (Updated)        │
├──────────────────────────────────────┤
│ - catalogService: CatalogService     │
│ - notificationService: NotificationSvc
├──────────────────────────────────────┤
│ + uploadSuit(suit): CatalogItem      │ [UPDATED - Sprint 2]
│ + editSuit(id, suit): void           │ [UPDATED - Sprint 2]
│ + deleteOrArchiveSuit(id): void      │ [NEW - Sprint 2]
│ + getDashboard(tailorId): Dashboard  │ [NEW - Sprint 2]
│ + updateOrderStatus(id, status): v   │ [NEW - Sprint 2]
│ + viewMeasurements(orderId): Meas    │ [NEW - Sprint 2]
│ + receiveOrderNotification(): Event  │ [NEW - Sprint 2]
└──────────────────────────────────────┘
         │
         └──> TailorDashboard (entity)
              - tailorId: UUID
              - pendingOrders: Order[]
              - inProgressOrders: Order[]
              - completedOrders: Order[]
              - catalogItems: CatalogItem[]
              - salesMetrics: {totalRevenue, orderCount, avgRating}
              - lastUpdated: DateTime
```

---

## Data Model Updates (Sprint 2)

### New Tables/Collections Added

#### `recommendations` Table
```sql
CREATE TABLE recommendations (
  id UUID PRIMARY KEY,
  suit_id UUID NOT NULL REFERENCES catalog_items(id),
  user_id UUID NOT NULL REFERENCES users(id),
  occasion VARCHAR(50),
  confidence_score INT (0-100),
  reason TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_recommendations_user ON recommendations(user_id);
CREATE INDEX idx_recommendations_occasion ON recommendations(occasion);
```

#### `notification_events` Table
```sql
CREATE TABLE notification_events (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  type VARCHAR(50) NOT NULL,
  title VARCHAR(255),
  message TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notification_events(user_id);
CREATE INDEX idx_notifications_unread ON notification_events(user_id, is_read);
```

#### `analytics_records` Table
```sql
CREATE TABLE analytics_records (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  event_type VARCHAR(50) NOT NULL,
  event_data JSONB,
  metadata JSONB,
  timestamp TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_analytics_event_type ON analytics_records(event_type);
CREATE INDEX idx_analytics_timestamp ON analytics_records(timestamp);
```

#### `customizations` Table
```sql
CREATE TABLE customizations (
  id UUID PRIMARY KEY,
  suit_id UUID NOT NULL REFERENCES catalog_items(id),
  user_id UUID NOT NULL REFERENCES users(id),
  style VARCHAR(100),
  fabric VARCHAR(100),
  color VARCHAR(100),
  pattern VARCHAR(100),
  preview_url VARCHAR(500),
  is_saved_look BOOLEAN DEFAULT FALSE,
  saved_look_name VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_customizations_user ON customizations(user_id);
```

#### `scan_jobs` Table (Updated)
```sql
CREATE TABLE scan_jobs (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  s3_path VARCHAR(500) NOT NULL,
  status VARCHAR(50) DEFAULT 'PENDING',
  job_id VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP,
  error_message TEXT,
  measurements_id UUID REFERENCES measurements(id)
);

CREATE INDEX idx_scan_jobs_user_status ON scan_jobs(user_id, status);
```

---

## Service Dependencies (Sprint 2)

```
AuthService
  ├─> UserService
  └─> JwtService

OrderService
  ├─> UserService
  ├─> CatalogService
  ├─> MeasurementService
  ├─> NotificationService [NEW]
  └─> AnalyticsService [NEW]

RecommendationService [NEW]
  ├─> UserService
  ├─> CatalogService
  └─> UserPreferenceService

ScanService
  ├─> S3Service
  ├─> JobQueueService (Bull) [UPDATED]
  ├─> MeasurementService
  └─> NotificationService [NEW]

NotificationService [NEW]
  ├─> EmailService
  ├─> PushService
  └─> JobQueueService (Bull)

AnalyticsService [NEW]
  ├─> Database
  └─> Cache (Redis)

TailorService
  ├─> CatalogService
  ├─> OrderService
  ├─> MeasurementService
  ├─> NotificationService [NEW]
  └─> AnalyticsService [NEW]

CustomizationService [NEW]
  ├─> CatalogService
  └─> S3Service
```

---

## Relationship Changes (ER Model Updates)

### New Relationships Added

| From | To | Type | Cardinality | Purpose |
|---|---|---|---|---|
| User | Recommendation | 1:N | One user, many recommendations | Track personalized recommendations |
| User | NotificationEvent | 1:N | One user, many notifications | User notification feed |
| CatalogItem | Customization | 1:N | One suit, many customizations | Multiple users customize same suit |
| User | Customization | 1:N | One user, many customizations | User saved looks |
| Order | AuditEntry | 1:N | One order, many audit entries | Track order status changes [NEW] |
| User | AnalyticsRecord | 1:N | One user, many records | User activity tracking |
| User | ScanJob | 1:N | One user, many scans | User scan history |

---

## Validation Rules Added (Sprint 2)

| Entity | Field | Rule | Test |
|---|---|---|---|
| **Recommendation** | confidence_score | 0 ≤ score ≤ 100 | Try creating with score > 100; verify rejection |
| **Notification** | type | Must be valid enum | Try creating with invalid type; verify rejection |
| **Customization** | fabric | Must exist in catalog | Try assigning invalid fabric; verify FK validation |
| **ScanJob** | status | Valid state transitions only | Try skipping PROCESSING state; verify rejection |
| **Order** | status | Legal transitions enforced | Try changing COMPLETED → PENDING; verify rejection |

---

## Diagram Reference

![Sprint 1 Class Diagram](3DROBE_ClassDiagram.png)
*Note: PNG diagram to be updated post-Sprint 2 with new modules (Recommendations, Notifications, Analytics, Customization)*

![Updated ER Diagram](er%20diagram%203drobe.png)
*Note: ER diagram to be updated with new tables and relationships*

---

## Summary of Sprint 2 Changes

**New Modules:** Recommendations, Notifications, Analytics, Customization  
**Updated Modules:** Scan, Order, Tailor  
**New Tables:** 5 (recommendations, notifications, analytics, customizations, scan_jobs)  
**New Relationships:** 6 (User→Recommendation, User→Notification, etc.)  
**Total New Classes:** 8  
**Total Updated Classes:** 5  

All changes maintain backward compatibility with Sprint 1 entities and support future Sprint 3 enhancements (mesh generation, advanced recommendations, real-time features).

