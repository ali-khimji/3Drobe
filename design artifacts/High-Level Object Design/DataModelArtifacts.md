## 3DROBE - Conceptual Class Diagram
![3DROBE Class Diagram](3DROBE_ClassDiagram.png)

## 3DROBE — Data Quality Rules

| Entity / Field                  | Rule / Validation                                                                 | Rationale                                  | How to Test                                         |
|---------------------------------|----------------------------------------------------------------------------------|-------------------------------------------|----------------------------------------------------|
| **User.email**                  | Must be unique; valid format via regex                                           | Ensure users can be uniquely identified and contacted | DB unique index; regex validation; test with valid/invalid emails |
| **User.passwordHash**           | Nullable only if accountType allows OAuth                                         | Allows secure password storage; supports OAuth-only users | Attempt login with and without password; verify account works correctly |
| **BodyScan.scanDate**           | Must be ≤ current date (no future dates)                                         | Scan date should reflect when scan was captured | Attempt to create a scan with future date; verify rejection |
| **BodyScan.heightMm**           | Non-negative; reasonable range (1200–2300 mm)                                    | Prevent unrealistic height values from sensors | Test with real person; compare scan measurement to actual height |
| **BodyScan.widthMm**            | Non-negative                                                                      | Prevent unrealistic width values from sensors | Compare scan width to actual person measurements |
| **BodyScan.weightKg**           | Non-negative; optional                                                            | Ensure weight is physically plausible     | Compare recorded weight against scale or actual person |
| **BodyModel.accuracyScore**     | 0–100                                                                             | Quantify quality of 3D model from scan   | Generate body model from scan; visually inspect vs person |
| **Measurement.chestMm**         | Stored in mm; must be non-null                                                    | Chest measurement is critical for fitting | Measure actual person; compare to computed measurement |
| **Measurement.waistMm**         | Stored in mm; must be non-null                                                    | Waist measurement affects garment fit    | Measure actual person; verify computed value matches within tolerance |
| **Measurement.shoulderWidthMm** | Stored in mm; must be non-null                                                    | Shoulder width determines sleeve fit     | Test with real person; check fit of sample garment |
| **Measurement.armLengthMm**     | Stored in mm; must be non-null                                                    | Arm length affects sleeve length         | Measure real person; verify measurement with sample clothing |
| **Measurement.inseamMm**        | Stored in mm; must be non-null                                                    | Inseam ensures pants fit properly        | Compare to actual inseam of test subject |
| **Measurement.heightMm**        | Stored in mm; must be non-null                                                    | Overall height affects proportion calculations | Compare measured height vs scan-derived height |
| **Measurement.weightKg**        | Optional; must be non-negative                                                    | Ensure body weight is physically plausible | Compare to scale or known weight of person |
| **Measurement.accuracyScore**   | 0–100; must not exceed BodyModel.accuracyScore by more than ε                    | Measurement cannot exceed quality of source model | Compare computed accuracy vs BodyModel.accuracyScore |
| **Order.userId**                | Must reference existing User                                                     | Ensure order belongs to a valid user     | Try creating order with invalid userId; verify rejection |
| **Order.status**                | Must be a valid enum; only legal state transitions allowed                        | Prevent invalid order states             | Unit test state transitions; reject invalid status |
| **Order.orderDate < deliveryDate** | Temporal consistency; order date must be before delivery date                    | Ensure timeline coherence                | Create orders with invalid dates; verify validation rejects them |
| **OrderItem.qty**               | Integer ≥ 1                                                                      | Prevent zero or negative quantities      | Attempt to create order items with 0 or negative qty; verify rejection |
| **OrderItem.unitPrice**         | ≥0; use minor currency units (cents) to avoid float rounding                     | Ensure stable totals; prevent rounding errors | Verify prices stored in cents; calculate totals in tests |
| **CatalogItem.tailorId**        | Must reference an active Tailor                                                  | Only active tailors can sell items       | Create catalog item with inactive tailorId; verify rejection |
| **CatalogItem.brandId**         | Must exist in reference table                                                    | Ensure data normalization and consistency | Attempt to assign non-existent brand; verify FK validation |
| **CatalogItem.fabricId**        | Must exist in reference table                                                    | Ensure data normalization and consistency | Attempt to assign non-existent fabric; verify FK validation |
| **CatalogItem.colorId**         | Must exist in reference table                                                    | Ensure data normalization and consistency | Attempt to assign non-existent color; verify FK validation |
| **Recommendation.confidenceScore** | Range 0–1 or 0–100; standardized scoring for comparability                      | Allows consistent recommendation ranking | Verify score within range; unit tests for recommendation generation |
| **ImageAsset.checksum**         | Must be unique per binary                                                        | Prevent duplicate images                  | Try uploading duplicate image; verify checksum uniqueness enforced |
