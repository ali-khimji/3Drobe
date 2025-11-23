# 🎨 3Drobe Interactive Prototype

## 1. Purpose
This prototype demonstrates **high-risk user flows** for validation before implementation.  
It was built using **Figma**, a design tool the team already knows, to create **clickable screens** simulating the real app experience.

---

## 2. Live Clickable Demo
👉 **Figma Prototype Link:** [3Drobe Interactive Prototype](https://laud-dense-31352274.figma.site/)

The prototype allows testers to click through:
- **Login (Email, Google, Apple)**
- **3D Body Scan Setup**
- **Model Preview & Rescan Flow**
- **Suit Customization**
- **Order Confirmation**
- **Tailor Dashboard**

---

## 3. Technology Used
- **Platform:** Figma (interactive prototype)
- **Design System:** Blue holographic gradient, rounded corners, shadows
- **Screens:** 7 main user flow screens + annotations
- **Transitions:** Slide + fade animations between screens
- **Logo:** Integrated “3Drobe” logo in headers and landing page

This demonstrates how the final app’s UI would behave in a **React Native mobile app** environment.

---

## 4. Mock Data for Validation
This prototype includes **mock user and scan data** to simulate realistic interactions during early usability testing.

| **Mock Data Type** | **Description** | **Purpose** |
|--------------------|-----------------|--------------|
| **User Account Flow** | Simulated “Sign Up” and “Sign In” process without real credentials; clicking sign-in completes the flow for demo purposes. | Used to validate authentication and onboarding without backend integration. |
| **3D Scan Data** | Placeholder mannequin model and “Scan failed” error variant. | Simulates body scanning, measurement capture, and retry flow. |
| **Suit Options** | Static thumbnails for suit fit, fabric, and color variations. | Used to validate the customization and preview interface. |
| **Orders** | Mock order confirmation screens and sample dashboard entries. | Enables end-to-end flow testing (placing and viewing orders) without backend logic. |


> 🧠 These mocks enable “remote” or in-person usability validation before real backend coding.  
> They are not connected to a live database — only simulated in Figma.

---

## 5. Validation Features
- ✅ **Clickable navigation flow**
- ✅ **Error states:** Invalid login, Scan failed
- ✅ **Accessibility:** Notes for large font & high contrast
- ✅ **Annotations:** Contextual notes explaining flow logic
- ✅ **Mock data placeholders for realistic testing**

---

## 6. GitHub Location
📂 `src/prototypes/prototype.md`

---
