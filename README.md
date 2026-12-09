# PromoLocal AI — AI-Powered Localized Promotion Drafting Platform

**Academic Case Study No. 197:** *AI-Powered Localized Promotion Drafting*  
**Subject:** AI and Prompt Engineering (School of Future Tech, ITM Skills University)

PromoLocal AI is a full-stack retail-technology web application that generates localized promotional drafts for individual retail branches (English, Hindi, Marathi across WhatsApp, Instagram, SMS, and Email) while strictly preserving approved offer terms, running deterministic + AI-assisted validation against source database records, and enforcing branch-scoped manager approval before publishing.

---

## Key Capabilities & Case Study Deliverables

1. **Promotion Drafting Workflow (`Draft → Validation → Pending Approval → Approved / Rejected → Published`)**
   - Visual workflow diagram embedded in Dashboard and Settings.
   - Server-enforced state transitions preventing unvalidated, expired, or unapproved drafts from being published.
2. **Localization Prompt with Strict Offer-Preservation Rules (`v1.2.0`)**
   - Versioned system & user prompt templates stored in MongoDB (`PromptVersion`).
   - 13 explicit offer-preservation principles and prompt-injection isolation treating Creator Notes as untrusted user input.
   - Real backend LLM integration supporting Google Gemini (`GEMINI_API_KEY`) and OpenAI (`OPENAI_API_KEY`) structured JSON output, with a clearly labeled **Demonstration Mode** when no API key is configured.
3. **Sample Branch Offers & Generated Drafts (Mumbai & Pune Demonstration Data)**
   - Three fictional retail branches (`BR-MUM-01`, `BR-MUM-02`, `BR-PUN-01`).
   - Approved active, upcoming, and expired offers (`OFF-2026-101` through `OFF-2026-104`, plus expired `OFF-2026-099`).
   - Pre-seeded localized drafts across Hindi/WhatsApp, Marathi/Instagram, English/Email, plus a negative validation showcase (`CMP-NEG-004`).
4. **12-Point Offer Validation & Approval Checklist**
   - Deterministic server-side verification for original price, discount percentage, promotional price, start/expiration dates, exclusions, stock conditions, branch restrictions, forbidden scarcity claims, invented promo codes, and Campaign/Branch IDs.
   - AI-assisted (or clearly labeled heuristic demonstration) review for translation accuracy and unsupported claims.

---

## Project Folder Structure

```text
AI MAJOR PROJECT/
├── package.json
├── README.md
├── docs/
│   └── Project_Report_Case_Study_197.md
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   └── src/
│       ├── index.ts
│       ├── config/
│       │   ├── db.ts
│       │   └── env.ts
│       ├── middleware/
│       │   └── auth.ts
│       ├── models/
│       │   ├── ApprovalRecord.ts
│       │   ├── Branch.ts
│       │   ├── Offer.ts
│       │   ├── Promotion.ts
│       │   ├── PromptVersion.ts
│       │   ├── User.ts
│       │   └── ValidationReport.ts
│       ├── routes/
│       │   ├── authRoutes.ts
│       │   ├── branchRoutes.ts
│       │   ├── dashboardRoutes.ts
│       │   ├── offerRoutes.ts
│       │   ├── promotionRoutes.ts
│       │   ├── settingsRoutes.ts
│       │   └── validationRoutes.ts
│       ├── seed/
│       │   └── seedData.ts
│       ├── services/
│       │   ├── aiService.ts
│       │   ├── promptService.ts
│       │   └── validationService.ts
│       └── tests/
│           └── workflow.test.ts
└── client/
    ├── package.json
    ├── index.html
    ├── tailwind.config.js
    ├── vite.config.ts
    └── src/
        ├── App.tsx
        ├── main.tsx
        ├── index.css
        ├── api/client.ts
        ├── context/AuthContext.tsx
        ├── types/index.ts
        ├── components/
        │   ├── Layout.tsx
        │   ├── StatusBadge.tsx
        │   ├── ValidationPanel.tsx
        │   └── WorkflowDiagram.tsx
        └── pages/
            ├── ApprovalCenterPage.tsx
            ├── BranchManagementPage.tsx
            ├── CreatePromotionPage.tsx
            ├── DashboardPage.tsx
            ├── LoginPage.tsx
            ├── OfferManagementPage.tsx
            ├── PromotionLibraryPage.tsx
            ├── SettingsPage.tsx
            └── ValidationHistoryPage.tsx
```

---

## Environment Variables (`server/.env`)

Copy `server/.env.example` to `server/.env`:

```env
PORT=5001
MONGODB_URI=mongodb://127.0.0.1:27017/promolocal_ai
JWT_SECRET=replace-with-a-secure-random-secret-key
CLIENT_ORIGIN=http://localhost:5173

# AI Integration (configure either Gemini or OpenAI; leave blank for clearly labeled Demonstration Mode)
AI_PROVIDER=gemini
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
```

---

## Database Setup & Running the Application

1. **Install dependencies:**
   ```bash
   npm install && npm --prefix server install && npm --prefix client install
   ```

2. **Start MongoDB locally** (for example using Homebrew `mongod`):
   ```bash
   mkdir -p data/db
   mongod --dbpath ./data/db --port 27017
   ```

3. **Seed sample demonstration data** (also runs automatically on server startup if the database is empty):
   ```bash
   npm run seed
   ```

4. **Start both Backend API (`5001`) and Frontend (`5173`):**
   ```bash
   npm run dev
   ```

5. **Run end-to-end & negative validation tests:**
   ```bash
   npm run test
   ```

---

## Sample Demonstration Login Credentials

| Role | Name | Email | Password | Branch Scope |
| :--- | :--- | :--- | :--- | :--- |
| Administrator | Ananya Deshmukh | `admin@promolocal.in` | `Admin@123` | All Branches (Setup & Publishing) |
| Promotion Creator | Rohan Kulkarni | `creator@promolocal.in` | `Creator@123` | All Branches (Draft, Validate, Submit) |
| Branch Manager (Mumbai) | Vikramaditya Joshi | `manager.mumbai@promolocal.in` | `Manager@123` | `BR-MUM-01`, `BR-MUM-02` |
| Branch Manager (Pune) | Sneha Patwardhan | `manager.pune@promolocal.in` | `Manager@123` | `BR-PUN-01` |
