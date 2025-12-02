# 🔒 Security & Compliance Overview
The Security & Compliance model defines how **3Drobe** protects user privacy, ensures data integrity, and maintains compliance with academic and third-party standards. It outlines user roles, permissions, and system controls used to secure sensitive data like 3D body measurements and order information.

---

## 👥 Roles & Controls

| **Role** | **Description** | **Permissions / Access** | **Security Controls** |
|-----------|-----------------|--------------------------|------------------------|
| **User (Customer)** | End-user who signs up, scans, customizes, and orders. | View/edit **own** profile, scans, orders; cannot access others’ data; can delete account & scans. | **Auth:** SHA-256 password + OAuth 2.0 (Google/Apple). **Transport:** HTTPS (TLS 1.2+) via AWS (ALB/API GW + ACM). **Sessions:** Access token (~60 min), Refresh token valid 7 days; no inactivity timeout. **Storage:** MongoDB Atlas encryption at rest. **RBAC:** self-scoped data only. **Deletion:** full purge on account delete. |
| **Tailor / Store Partner** | Business partner managing catalog and fulfilling orders. | Upload/update catalog; view **read-only** measurements for their own orders; update order status. | **Auth:** same as User (SHA-256 + OAuth). **Tenant scoping:** tailor sees only their customers’ orders/measurements. **Transport:** HTTPS (TLS 1.2+). **Storage:** Atlas encryption at rest. **Uploads:** image/JSON only; size/type checks (standard). **Password recovery:** via verified email. **Access revocation:** invalidate tokens on disable/delete. *(Audit logging skipped by choice.)* |
| **Admin** | Two types: **Developer Admin** (dev team) & **Working Admin** (operations). | Dev Admin – full system access including DB + raw scans. Working Admin – metadata + measurements only (no raw scans). Both manage users, tailors, refunds, and sessions. | **MFA:** required for both. **No IP allowlist.** **Audit logs** for admin actions. **Force reset/deauth.** **Tailor onboarding/offboarding.** **Backups oversight** via AWS/Atlas UI. **Break-glass account:** hardware key. **Logs/Metrics:** Working Admin read-only; Dev Admin full DB/logs. **Incident response:** both can declare + run 48-hour plan. |
| **System / Backend Services** | Background jobs, integrations, 3D processing. | Internal APIs, queues, storage; no human login. | **No raw frames stored** (only derived measurements). **Secrets:** AWS Secrets Manager/Parameter Store + KMS (avoid hard-coded keys). **IAM roles:** use if easy; static keys acceptable for MVP. **Key rotation:** static keys rotated each semester or on compromise. **Network:** HTTPS-only; DB in private subnet. **Rate limiting:** via API Gateway. **Monitoring/alerts:** CloudWatch. **Logs:** redact PII/tokens. **Backups:** Atlas automated (daily) + bi-weekly restore test. **Retries/timeouts:** with backoff for external calls. **Async jobs:** yes if processing is easy. **S3 encryption:** enabled. **Repo security:** Dependabot/CodeQL. |

---

## ✅ Compliance Checklist

| **Requirement** | **Description** | **How 3Drobe Meets It** | **Evidence / Notes** |
|------------------|------------------|--------------------------|----------------------|
| **PII Protection** | Protects user data and measurements. | HTTPS + Atlas encryption at rest + role-based access control. | Encryption config, RBAC table. |
| **Data Retention** | Defines how long data and logs are kept. | Atlas daily backups, bi-weekly restore tests; logs rotated ≤90 days. | DB policy, restore test logs. |
| **Consent for Data Use** | User consent before scans & profile creation. | Consent checkbox before scan + signup screen prompt. | Screenshot of UX prototype. |
| **Right to Erasure** | Allow user to delete their account and data. | Delete account triggers full purge of profile, scans, and orders. | Admin UI confirmation & audit log. |
| **Access Logging** | Track sensitive actions (admin, orders). | Admin activity logs (who/when/what). | Log export sample. |
| **Third-Party Compliance** | OAuth & payments handled by compliant vendors. | Google/Apple OAuth & Pay, Stripe/Adyen PCI L1. | Vendor compliance statements. |
| **Backup & Recovery** | Maintain recoverable copies of data. | MongoDB Atlas automated daily backups; restore verified bi-weekly. | Atlas dashboard screenshot. |
| **Incident Response** | Breach or downtime recovery process. | Either admin can declare incident; 48-hour remediation plan. | Incident response playbook. |
| **Security Training** | Team familiarity with security practices. | Developer team trained on AWS, OAuth, and PII handling. | Internal notes or team checklist. |

---

## 🧩 Notes
- Refresh tokens stored securely on device (`react-native-keychain` / `expo-secure-store`).  
- Access token ≈ 60 minutes; refresh token valid for 7 days.  
- Optional future features: certificate pinning, circuit breaker, field-level encryption.

![alt text](image.png)