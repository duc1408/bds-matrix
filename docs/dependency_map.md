# 🏗️ BDS MATRIX — Bản Đồ Phụ Thuộc & Tổng Quan Dự Án

> **BDS MATRIX** là một Micro SaaS quản lý bảng hàng bất động sản (BĐS) cho đội Sale.
> Tính năng chính: CRUD listings, **chống trùng khách** (Claim), **Lock căn**, audit trail minh bạch, realtime update.

---

## 📋 Thông Tin Kỹ Thuật

| Thành phần | Công nghệ |
|---|---|
| Framework | **Next.js 16** (App Router) |
| Language | **TypeScript 5** |
| UI | **React 19**, TailwindCSS 4, Lucide Icons |
| Backend/DB | **Supabase** (PostgreSQL + Auth + Storage + Realtime) |
| Validation | **Zod 4** |
| Styling | Dark-mode glassmorphism, oklch color system |
| Target | **Mobile-first** PWA |

---

## 🗂️ Cấu Trúc Thư Mục

```
bds-matrix/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── layout.tsx          # Root layout (font, metadata, viewport)
│   │   ├── page.tsx            # "/" → redirect to /login
│   │   ├── globals.css         # Design system (theme tokens, components)
│   │   ├── login/page.tsx      # Login page (phone + password)
│   │   └── (main)/             # Authenticated route group
│   │       ├── layout.tsx      # Header + Bottom nav
│   │       ├── listings/
│   │       │   ├── page.tsx    # Listing list (filter, search, realtime)
│   │       │   ├── [id]/page.tsx  # Listing detail (claim, lock, audit)
│   │       │   └── new/page.tsx   # New listing form (admin only)
│   │       ├── claims/page.tsx # User's claimed customers
│   │       └── profile/page.tsx # Profile + register new user (admin)
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts       # Browser Supabase client
│   │   │   ├── server.ts       # Server-side Supabase client
│   │   │   └── middleware.ts   # Session management + auth redirects
│   │   ├── utils.ts            # Formatters + helpers (price, date, status)
│   │   └── validations.ts     # Zod schemas (login, listing, claim, lock)
│   ├── types/index.ts          # TypeScript interfaces/types
│   └── middleware.ts           # Next.js middleware entry point
├── supabase/migrations/
│   └── 001_full_schema.sql     # Full DB schema (6 tables, RLS, triggers)
├── scripts/check-db.mjs       # Pre-start DB health check
├── package.json                # Dependencies & scripts
├── tsconfig.json               # TypeScript config (path alias @/ → ./src/)
├── next.config.ts              # Next.js config (minimal)
├── postcss.config.mjs          # PostCSS config
└── public/                     # Static assets (icons, manifest.json)
```

---

## 🔗 Bản Đồ Phụ Thuộc Giữa Các File

### Sơ đồ tổng quan

```mermaid
graph TB
    subgraph "🌐 Entry Points"
        MW["middleware.ts"]
        RL["app/layout.tsx"]
        RP["app/page.tsx"]
    end

    subgraph "🔐 Auth Flow"
        LP["app/login/page.tsx"]
    end

    subgraph "📱 Main App - (main)/ route group"
        ML["(main)/layout.tsx"]
        LLP["listings/page.tsx"]
        LDP["listings/[id]/page.tsx"]
        LNP["listings/new/page.tsx"]
        CP["claims/page.tsx"]
        PP["profile/page.tsx"]
    end

    subgraph "📚 Libraries (lib/)"
        SC["supabase/client.ts"]
        SS["supabase/server.ts"]
        SM["supabase/middleware.ts"]
        UT["utils.ts"]
        VA["validations.ts"]
    end

    subgraph "📝 Types & Styles"
        TI["types/index.ts"]
        GC["globals.css"]
    end

    subgraph "🗄️ Database"
        SQL["001_full_schema.sql"]
        CDB["scripts/check-db.mjs"]
    end

    %% Entry point dependencies
    MW --> SM
    RL --> GC

    %% Auth flow
    RP -->|redirect| LP
    LP --> SC

    %% Main layout
    ML --> SC
    ML --> TI

    %% Listings page
    LLP --> SC
    LLP --> UT
    LLP --> TI

    %% Listing detail
    LDP --> SC
    LDP --> UT
    LDP --> TI

    %% New listing
    LNP --> SC
    LNP --> VA

    %% Claims page
    CP --> SC
    CP --> UT
    CP --> TI

    %% Profile page
    PP --> SC
    PP --> UT
    PP --> TI

    %% Library internals
    SC -.->|"@supabase/ssr"| EXT1["@supabase/ssr"]
    SS -.-> EXT1
    SM -.-> EXT1
    VA -.->|"zod"| EXT2["zod"]
    UT -.->|"clsx + tailwind-merge"| EXT3["clsx / tw-merge"]

    %% Database relationship
    SQL -.->|"defines schema for"| SC
    CDB -.->|"health check before"| RL

    %% Styling
    GC -.->|"@import tailwindcss"| EXT4["tailwindcss"]

    classDef entry fill:#1e3a5f,stroke:#4a90d9,color:#fff
    classDef page fill:#2d1b4e,stroke:#8b5cf6,color:#fff
    classDef lib fill:#1b3c2d,stroke:#10b981,color:#fff
    classDef types fill:#3b2c1e,stroke:#f59e0b,color:#fff
    classDef db fill:#3b1e1e,stroke:#ef4444,color:#fff
    classDef ext fill:#1e1e1e,stroke:#6b7280,color:#9ca3af

    class MW,RL,RP entry
    class LP,ML,LLP,LDP,LNP,CP,PP page
    class SC,SS,SM,UT,VA lib
    class TI,GC types
    class SQL,CDB db
    class EXT1,EXT2,EXT3,EXT4 ext
```

---

## 📊 Ma Trận Phụ Thuộc Chi Tiết

### Ai import ai?

| File (← importer) | `supabase/client` | `supabase/server` | `supabase/middleware` | `utils` | `validations` | `types/index` | [globals.css](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/app/globals.css) |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| [middleware.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/middleware.ts) | | | ✅ | | | | |
| [app/layout.tsx](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/app/layout.tsx) | | | | | | | ✅ |
| [app/page.tsx](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/app/page.tsx) | | | | | | | |
| [app/login/page.tsx](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/app/login/page.tsx) | ✅ | | | | | | |
| [(main)/layout.tsx](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts#4-7) | ✅ | | | | | ✅ | |
| [listings/page.tsx](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/app/%28main%29/listings/page.tsx) | ✅ | | | ✅ | | ✅ | |
| `listings/[id]/page.tsx` | ✅ | | | ✅ | | ✅ | |
| [listings/new/page.tsx](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/app/%28main%29/listings/new/page.tsx) | ✅ | | | | ✅ | | |
| [claims/page.tsx](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/app/%28main%29/claims/page.tsx) | ✅ | | | ✅ | | ✅ | |
| [profile/page.tsx](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/app/%28main%29/profile/page.tsx) | ✅ | | | ✅ | | ✅ | |

### Hàm/export nào được sử dụng ở đâu?

| Export | Từ file | Sử dụng bởi |
|---|---|---|
| [createClient()](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/supabase/client.ts#3-9) | [supabase/client.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/supabase/client.ts) | login, main layout, listings, detail, new, claims, profile (7 files) |
| [createClient()](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/supabase/client.ts#3-9) | [supabase/server.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/supabase/server.ts) | *Chưa sử dụng trực tiếp* (sẵn cho Server Components) |
| [updateSession()](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/supabase/middleware.ts#4-54) | [supabase/middleware.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/supabase/middleware.ts) | [middleware.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/middleware.ts) |
| [formatPrice()](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts#8-19) | [utils.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts) | listings, listing detail |
| [formatArea()](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts#20-23) | [utils.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts) | listings, listing detail |
| [formatCommission()](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts#24-27) | [utils.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts) | listings, listing detail |
| [formatDateTime()](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts#28-38) | [utils.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts) | listing detail, claims, profile |
| [formatTimeAgo()](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts#39-53) | [utils.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts) | listing detail |
| [getCountdown()](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts#54-65) | [utils.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts) | listings, listing detail |
| [getDaysRemaining()](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts#66-72) | [utils.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts) | claims |
| `STATUS_CONFIG` | [utils.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts) | listings, listing detail |
| [cn()](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts#4-7) | [utils.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/utils.ts) | *Chưa sử dụng* (sẵn cho component composition) |
| `listingSchema` | [validations.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/validations.ts) | listings/new |
| `loginSchema` | [validations.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/validations.ts) | *Chưa sử dụng* (login page validate trực tiếp) |
| `claimSchema` | [validations.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/validations.ts) | *Chưa sử dụng* |
| `lockSchema` | [validations.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/lib/validations.ts) | *Chưa sử dụng* |
| Types ([Listing](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/types/index.ts#18-43), [Claim](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/types/index.ts#56-70), etc.) | [types/index.ts](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/src/types/index.ts) | main layout, listings, detail, claims, profile |

---

## 🗄️ Database Schema — Quan Hệ Giữa Các Bảng

```mermaid
erDiagram
    AUTH_USERS ||--|| USERS : "id = id (trigger auto-create)"
    USERS ||--o{ LISTINGS : "created_by"
    USERS ||--o{ CLAIMS : "user_id"
    USERS ||--o{ LOCKS : "user_id"
    USERS ||--o{ AUDIT_LOGS : "user_id"
    LISTINGS ||--o{ LISTING_IMAGES : "listing_id (CASCADE)"
    LISTINGS ||--o{ CLAIMS : "listing_id"
    LISTINGS ||--o{ LOCKS : "listing_id"
    LISTINGS ||--o{ AUDIT_LOGS : "entity_id"

    USERS {
        uuid id PK
        varchar phone UK
        varchar name
        varchar role "sale | admin"
        boolean is_active
    }

    LISTINGS {
        uuid id PK
        varchar title
        text address
        varchar area_district
        bigint price
        decimal area_sqm
        decimal commission_rate
        varchar status "available | locked | sold"
        uuid created_by FK
    }

    LISTING_IMAGES {
        uuid id PK
        uuid listing_id FK
        text storage_path
        smallint display_order
    }

    CLAIMS {
        uuid id PK
        uuid listing_id FK
        uuid user_id FK
        char phone_last4 "4 digits"
        varchar status "active | expired | converted"
        timestamptz expired_at "default +7 days"
    }

    LOCKS {
        uuid id PK
        uuid listing_id FK
        uuid user_id FK
        varchar status "active | released | expired | force_unlocked"
        timestamptz expires_at "default +48 hours"
    }

    AUDIT_LOGS {
        uuid id PK
        varchar entity_type "listing | claim | lock"
        uuid entity_id
        uuid user_id FK
        varchar action "create | update | delete | claim | lock | unlock"
        text old_value
        text new_value
    }
```

### Cơ chế bảo mật (RLS)

| Bảng | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `users` | Tất cả | Chỉ chính mình | Chỉ chính mình | ❌ |
| `listings` | Tất cả | Admin only | Admin only | Admin only |
| `listing_images` | Tất cả | Admin only | ❌ | Admin only |
| `claims` | Tất cả | Chính mình | ❌ | ❌ |
| `locks` | Tất cả | Chính mình | Chính mình hoặc Admin | ❌ |
| `audit_logs` | Tất cả | Tất cả | ❌ (immutable) | ❌ (immutable) |

### Triggers tự động

| Trigger | Bảng | Hành động |
|---|---|---|
| `on_auth_user_created` | `auth.users` | Tự tạo profile trong `users` khi đăng ký |
| `trg_listing_audit` | `listings` | Tự ghi audit log khi price/status/title/description/commission thay đổi |

### Realtime enabled

Tables: `listings`, `claims`, `locks`

---

## 🔄 Luồng Người Dùng (User Flows)

### 1. Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant MW as middleware.ts
    participant SM as supabase/middleware.ts
    participant LP as login/page.tsx
    participant SB as Supabase Auth

    U->>MW: Request any page
    MW->>SM: updateSession(request)
    SM->>SB: auth.getUser()
    alt Not authenticated
        SM-->>U: Redirect → /login
        U->>LP: Enter phone + password
        LP->>SB: signInWithPassword(phone@bdsmatrix.local)
        SB-->>LP: Session cookie
        LP-->>U: Redirect → /listings
    else Authenticated
        SM-->>U: Continue to requested page
    end
```

### 2. Claim Flow (Chống trùng khách)

```mermaid
sequenceDiagram
    participant S as Sale User
    participant LD as listings/[id]/page.tsx
    participant SB as Supabase DB

    S->>LD: Click "Báo khách"
    LD->>LD: Show digit input dialog
    S->>LD: Enter 4 last digits
    LD->>SB: Check existing active claim with same phone_last4
    alt Trùng khách
        SB-->>LD: Existing claim found
        LD-->>S: ⚠️ "Trùng! Đã được [Sale] báo ngày [date]"
    else Chưa trùng
        LD->>SB: INSERT claim (auto expires +7 days)
        LD->>SB: INSERT audit_log (action: claim)
        LD-->>S: ✅ "Quyền ưu tiên 7 ngày"
    end
```

### 3. Lock Flow

```mermaid
sequenceDiagram
    participant S as Sale User
    participant LD as listings/[id]/page.tsx
    participant SB as Supabase DB

    S->>LD: Click "Yêu cầu Lock"
    LD->>SB: INSERT lock (auto expires +48h)
    LD->>SB: UPDATE listing.status → 'locked'
    SB-->>LD: Lock info with countdown
    LD-->>S: Show lock badge with ⏱️ countdown
```

---

## ⚙️ Workflows (A-SDLC)

Dự án tuân theo quy trình **A-SDLC** (Agentic Software Development Lifecycle) với 3 workflows:

### `/daily-standup` — Báo cáo hàng ngày
- Đọc [context/PROJECT_STATUS.md](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/context/PROJECT_STATUS.md) → tính velocity → xác định status color (🟢🟡🔴)
- Tổng hợp **ACTION REQUIRED** (cần Solopreneur) và **Self-Resolved** (AI tự xử lý)
- Output: `DAILY_STANDUP.md` + webhook payload

### `/phase-transition` — Chuyển phase SDLC
- **HITL Gates**: P1→2 cần PRD approved, P2→3 cần Architecture approved, P3→4 auto, P4→5 cần UAT
- Tạo `HANDOFF_PACKAGE.md` khi chuyển phase
- Cập nhật [PROJECT_STATUS.md](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/context/PROJECT_STATUS.md) và activate Agent mới

### `/self-correction-loop` — Tự sửa lỗi
- **Dev-QA Loop**: QA report bug → Dev fix → QA verify (tối đa 3 vòng) → Escalate nếu fail
- **BLOCKED Resolution**: Tìm context trong codebase → Unblock hoặc tạo `DECISION_NEEDED.md`
- **Architecture Violation**: So sánh với [ARCHITECTURE.md](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/context/ARCHITECTURE.md) → Từ chối nếu vi phạm

```mermaid
graph LR
    subgraph "Workflow Dependencies"
        WF1["daily-standup"]
        WF2["phase-transition"]
        WF3["self-correction-loop"]
    end

    subgraph "Context Files"
        PS["PROJECT_STATUS.md"]
        PB["PROJECT_BRIEF.md"]
        AR["ARCHITECTURE.md"]
    end

    subgraph "Templates"
        T1["DAILY_STANDUP.md"]
        T2["DECISION_NEEDED.md"]
        T3["HANDOFF_PACKAGE.md"]
    end

    WF1 --> PS
    WF1 --> T1
    WF1 --> T2

    WF2 --> PS
    WF2 --> T2
    WF2 --> T3
    WF2 --> WF1

    WF3 --> PS
    WF3 --> PB
    WF3 --> AR
    WF3 --> T2
    WF3 --> WF1
```

---

## 🎨 Design System (globals.css)

| Token | Giá trị | Sử dụng |
|---|---|---|
| `--color-background` | `oklch(0.14)` | Nền tối chính |
| `--color-primary` | `oklch(0.65 0.2 250)` | Accent xanh dương |
| `--color-success` | `oklch(0.7 0.18 155)` | Trạng thái "Đang bán" |
| `--color-warning` | `oklch(0.75 0.15 80)` | Trạng thái "Locked" |
| `--color-danger` | `oklch(0.6 0.2 25)` | Trạng thái "Đã bán" |

### CSS Components

| Class | Mô tả |
|---|---|
| `.glass-card` | Card glassmorphism (blur + semi-transparent) |
| `.gradient-primary/success/warning/danger` | Gradient buttons/badges |
| `.status-available/locked/sold` | Badge trạng thái listing |
| `.btn-primary/secondary/danger` | System buttons |
| `.input-field` | Form input styling |
| `.animate-fade-in/slide-up/pulse-glow` | Micro-animations |

---

## 📦 NPM Scripts

| Script | Mô tả |
|---|---|
| `npm run dev` | [check-db.mjs](file:///c:/Users/admin12/.gemini/antigravity/playground/ghost-pinwheel/bds-matrix/scripts/check-db.mjs) → `next dev` |
| `npm run dev:skip-check` | `next dev` (bỏ qua kiểm tra DB) |
| `npm run build` | Production build |
| `npm run start` | Production server |
| `npm run lint` | ESLint |

---

## 🚀 Tóm Tắt Kiến Trúc

```
┌─────────────────────────────────────────────┐
│                  Browser                     │
├─────────────────────────────────────────────┤
│        Next.js Middleware (Auth Gate)        │
│   middleware.ts → lib/supabase/middleware.ts │
├─────────────────────────────────────────────┤
│              App Router Pages               │
│  /login  /listings  /listings/[id]  /claims │
│  /listings/new     /profile                 │
├─────────────────────────────────────────────┤
│           Shared Libraries                  │
│  supabase/client.ts  utils.ts  validations  │
│  types/index.ts      globals.css            │
├─────────────────────────────────────────────┤
│     Supabase (PostgreSQL + Auth + Storage)  │
│  6 tables, RLS, 2 triggers, 3 realtime     │
└─────────────────────────────────────────────┘
```
