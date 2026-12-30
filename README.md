<div align="center">

<img src="frontend/public/warg-logo.png" alt="WARG Logo" width="140" />

<h1>WARG</h1>

<p><strong>Distributed, Multi-Tenant Real-Time Chat &amp; Presence Platform</strong></p>

<!-- Dynamic Animated Typing Banner -->
<a href="https://omkumar-rajput.github.io/WARG/">
  <img src="https://readme-typing-svg.demolab.com?font=Cinzel&weight=700&size=20&duration=2800&pause=1000&color=C9A96E&center=true&vCenter=true&width=680&lines=Every+message%2C+instant+%26+sovereign.;Java+21+Virtual+Threads+%2B+Spring+Boot+3;Horizontally+Scaled+with+Redis+Pub%2FSub+%26+Nginx;Multi-Tenant+Workspaces+%2B+Email+OTP+Security" alt="Typing SVG" />
</a>

<br />

<!-- Live & Tech Badges -->
[![Live Demo](https://img.shields.io/badge/LIVE_APP-omkumar--rajput.github.io%2FWARG-c9a96e?style=for-the-badge&logo=githubpages&logoColor=090a0d)](https://omkumar-rajput.github.io/WARG/)
[![Backend CI](https://github.com/omkumar-rajput/WARG/actions/workflows/ci.yml/badge.svg?style=for-the-badge)](https://github.com/omkumar-rajput/WARG/actions/workflows/ci.yml)
[![Deploy Pages](https://github.com/omkumar-rajput/WARG/actions/workflows/deploy-pages.yml/badge.svg?style=for-the-badge)](https://github.com/omkumar-rajput/WARG/actions/workflows/deploy-pages.yml)

![Java 21](https://img.shields.io/badge/Java-21_LTS-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.4.3-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7_Pub%2FSub-DC382D?style=flat-square&logo=redis&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-Load_Balancer-009639?style=flat-square&logo=nginx&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-12-0055FF?style=flat-square&logo=framer&logoColor=white)

<br />

[Live Web App](https://omkumar-rajput.github.io/WARG/) · [Backend API](https://warg-chat-backend.onrender.com) · [Architecture](#%EF%B8%8F-system-architecture) · [API Reference](#-api--websocket-reference) · [Quick Start](#-quick-start)

</div>

---

## Overview

**WARG** is a production-grade, horizontally scalable real-time messaging and presence platform built for **private organizations** — such as coaching institutes, schools, universities, and internal company teams.

Every organization operates inside its own **strictly isolated workspace** with role-based permissions (`ADMIN`, `MODERATOR`, `MEMBER`), one-time email OTP verification, persistent WebSockets, cross-server message fan-out via **Redis Pub/Sub**, live presence heartbeats, and fast **cursor-based history pagination** backed by PostgreSQL.

> **100% Free-Tier Cloud Deployment (₹0):** Deployed live using **GitHub Pages** (React UI) + **Render** (Spring Boot Docker) + **Neon** (PostgreSQL 16) + **Upstash** (Redis 7 w/ TLS) + **Gmail SMTP** (real OTP emails).

---

## Key Features

### Real-Time & Distributed Backend
- **Persistent Bidirectional Messaging:** WebSockets + STOMP (`/ws`) with JWT authentication inside the `CONNECT` frame and PostgreSQL membership authorization on every `SUBSCRIBE`.
- **Horizontal Scaling (2+ Nodes):** Stateless Spring Boot instances behind **Nginx (`least_conn`)** sharing real-time broadcasts through **Redis Pub/Sub** (`jawais:broadcast`).
- **Live Online Presence:** Redis keys (`presence:{orgId}:{userId}`) with **30-second TTLs** auto-expire disconnected users — zero cron jobs, zero stale "online" states, batched `MGET` lookups.
- **High Concurrency:** **Java 21 Virtual Threads** enabled (`spring.threads.virtual.enabled=true`) for lightweight concurrent request handling.
- **Fast Infinite History:** **Cursor-based pagination** `(created_at DESC, id DESC)` with a composite PostgreSQL index — O(log N) lookups with deterministic tie-breaking and zero `OFFSET` scans or `COUNT(*)` overhead.
- **Typing Indicators & Read Receipts:** Ephemeral typing events never touch PostgreSQL; read receipts use lean `conversation_reads` upserts (`O(members)`).
- **Schema Reliability:** Versioned **Flyway** migrations (`V1`–`V5`) with Hibernate locked to `ddl-auto: validate`.

### Security, Workspaces & Admin Console
- **Multi-Tenant Isolation:** Every JWT carries `orgId`; every query scopes strictly to the caller's organization.
- **One Unique Account Per Email:** Enforced in both Java (`AuthService`) and PostgreSQL (`UNIQUE INDEX` on `LOWER(email)`).
- **One-Time Email OTP Verification:** 6-digit `SecureRandom` OTPs stored in Redis (5-minute TTL), sent via SMTP, and deleted immediately upon verification.
- **Role-Based Admin Console:** Copy/rotate 8-char workspace invite codes, promote/demote roles (`ADMIN` / `MODERATOR` / `MEMBER`), remove members, and toggle **Announcement-Only** group channels (where only Admins/Moderators can post).
- **BCrypt Password Hashing** & centralized `@RestControllerAdvice` JSON error handling.

### Polished React Web UI
- **Signature WARG Theme:** Obsidian & Brushed Gold (**Dark**) + Aged Parchment & Bronze (**Light**) with `Cinzel` serif display typography, crisp sans-serif inputs, and a **one-click Settings toggle** back to classic calm teal.
- **Full-Page Split-Screen Auth:** Rotating astrolabe SVG rings, custom hexagonal `W` crest, 2-step email OTP verification with resend cooldown timer.
- **Effortless Chat UX:** Persistent per-conversation drafts (`localStorage`), real-time blue double ticks, clickable chat header opening full-page **Group/Contact Info**, step-by-step **New Chat / New Group** wizard, admin group photo editing, inline chat search, mute timers (`1h` / `8h` / `Until I change it`), `.txt` chat export, delete message (*for me / everyone*), Google Noto emoji picker, Tenor v2 GIF search, and custom wallpaper studio (blur & dim sliders).

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    subgraph Clients["Clients"]
        UA["User A (Browser / Mobile)"]
        UB["User B (Browser / Mobile)"]
    end

    subgraph Edge["Load Balancing Layer"]
        LB["Nginx Load Balancer\n(least_conn · WS Upgrade)"]
    end

    subgraph Compute["Stateless Spring Boot 3 Cluster (Java 21 Virtual Threads)"]
        N1["app-1\nREST + STOMP WS"]
        N2["app-2\nREST + STOMP WS"]
    end

    subgraph Data["Data & Messaging Layer"]
        PG[("PostgreSQL 16\nFlyway V1–V5\nComposite Indexes")]
        RD[("Redis 7 (TLS)\nPub/Sub Channel\n30s Presence TTL · 5m OTP")]
    end

    MAIL["Gmail SMTP\n6-Digit OTP Email"]

    UA -- "HTTPS / WSS + JWT" --> LB
    LB --> N1
    LB --> N2

    N1 -- "1. Save Message / Validate Org" --> PG
    N1 -- "2. PUBLISH jawais:broadcast" --> RD
    RD -- "3. Fan-out to All Nodes" --> N1
    RD -- "3. Fan-out to All Nodes" --> N2
    N2 -- "4. Push Instant Frame" --> UB

    N1 -. "OTP Delivery" .-> MAIL
    N2 -. "Presence Heartbeat" .-> RD
```

---

## 👥 Workspace, Organization & Role Flow

```mermaid
flowchart TD
    A["Visitor Opens WARG"] --> B{"New Organization?"}
    B -- Yes --> C["Create Workspace\n(name + unique slug + auto 8-char invite_code)"]
    C --> D[("PostgreSQL: organizations")]
    D --> E["First User Registers\n(Email + 6-Digit Redis OTP)"]
    E --> F["Auto-Assigned: ADMIN"]

    B -- No --> G["Register with Existing Workspace ID\n(Email + 6-Digit Redis OTP)"]
    G --> H["Auto-Assigned: MEMBER"]

    F --> I["Admin Console"]
    I --> J["Promote / Demote Roles\n(ADMIN · MODERATOR · MEMBER)"]
    I --> K["Copy / Rotate Invite Code"]
    I --> L["Toggle Announcement-Only\nGroup Channels"]
    I --> M["Remove Workspace Members"]
```

| Role | Typical Persona | Capabilities |
| :--- | :--- | :--- |
| **`ADMIN`** | Institute Director / Team Lead *(creator)* | Full Admin Console, rotate invite codes, promote/demote roles, remove members, update group photos, toggle Announcement-Only channels |
| **`MODERATOR`** | Teacher / Manager | Create DMs/groups, post even in **Announcement-Only** channels |
| **`MEMBER`** | Student / Employee | Chat in DMs & open groups, react/reply/star, read-only inside **Announcement-Only** channels |

---

## 🔐 Email OTP Registration & JWT Flow

```mermaid
sequenceDiagram
    autonumber
    participant U as Browser
    participant API as Spring Boot API
    participant DB as PostgreSQL
    participant R as Redis (TTL)
    participant M as Gmail SMTP

    U->>API: POST /api/auth/otp/send (organizationSlug, email)
    API->>DB: Verify workspace exists & email is globally unique
    API->>R: SET otp:register:<email> = 6-digit code (TTL 5m)
    API->>M: Send verification email via SMTP
    M-->>U: OTP arrives in inbox

    U->>API: POST /api/auth/register (slug, name, email, password, otp)
    API->>R: Verify code & DELETE immediately (one-time use)
    API->>API: Hash password with BCrypt
    API->>DB: INSERT user (1st user = ADMIN, others = MEMBER)
    API-->>U: Signed JWT (userId, orgId, email, role)
    U->>U: Persist JWT in localStorage (auto-login on refresh)
```

---

## 🧠 Key Engineering Decisions ("The Why")

| Challenge | Naive Approach | WARG Solution | Why It Wins |
| :--- | :--- | :--- | :--- |
| **Cross-Server Chat** | In-memory WebSocket broker | **Redis Pub/Sub** (`jawais:broadcast`) | A user on `app-1` messages a user on `app-2` in real time |
| **Online Presence** | DB `last_seen` + cron cleanup | **Redis keys w/ 30s TTL** + `MGET` | Zero ghost "online" users when laptops close; sub-ms reads |
| **Message History** | `LIMIT 30 OFFSET 100000` | **Cursor `(created_at DESC, id DESC)`** | O(log N) jumps via composite index; deterministic tie-breaking |
| **High Concurrency** | Heavy OS platform threads | **Java 21 Virtual Threads** | Thousands of concurrent blocking I/O tasks with minimal RAM |
| **Duplicate Accounts** | App-only email check | **Service check + DB `UNIQUE INDEX`** | Race-condition proof across concurrent sign-ups |
| **Email OTP Storage** | Permanent SQL OTP table | **Redis TTL (5m) + delete on verify** | Auto-expires cleanly; prevents replay attacks |
| **WebSocket Auth** | Unauthenticated `/ws` | **STOMP `CONNECT` JWT + `SUBSCRIBE` guard** | Blocks unauthorized sockets & room eavesdropping |
| **Announcement Mode** | Client-side disabled input | **Backend check in `MessageService`** | `MEMBER` role gets `403 Forbidden` even via raw `curl` |

---

## 📡 API & WebSocket Reference

### REST Endpoints
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/organizations` | Public | Create a new isolated workspace |
| `GET` | `/api/organizations/{slug}` | Public | Lookup workspace metadata |
| `POST` | `/api/auth/otp/send` | Public | Generate & email 6-digit Redis OTP |
| `POST` | `/api/auth/register` | Public | Verify OTP, create user & return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate & return JWT |
| `GET` | `/api/users/me` | Bearer | Current authenticated profile |
| `GET` | `/api/users` | Bearer | List members in caller's workspace |
| `POST` | `/api/conversations` | Bearer | Create `DIRECT` or `GROUP` conversation |
| `GET` | `/api/conversations` | Bearer | List caller's conversations w/ `memberIds` |
| `POST` | `/api/conversations/{id}/messages` | Bearer | Persist & publish via Redis Pub/Sub |
| `GET` | `/api/conversations/{id}/messages?cursor=&limit=` | Bearer | Cursor-paginated message history |
| `POST` | `/api/presence/heartbeat` | Bearer | Refresh 30s Redis online TTL |
| `GET` | `/api/presence/online` | Bearer | Online user IDs in workspace |
| `GET` | `/api/admin/workspace` | `ADMIN` | Workspace overview + invite code |
| `POST` | `/api/admin/workspace/rotate-invite` | `ADMIN` | Rotate 8-char invite code |
| `PATCH` | `/api/admin/users/{id}/role` | `ADMIN` | Promote / demote member role |
| `DELETE` | `/api/admin/users/{id}` | `ADMIN` | Remove member from workspace |
| `POST` | `/api/admin/conversations/{id}/announcement` | `ADMIN` | Toggle read-only announcement mode |

### STOMP WebSocket Destinations (`/ws`)
| Direction | Destination | Description |
| :--- | :--- | :--- |
| `SEND` | `/app/conversations/{id}/send` | Save message & fan-out via Redis Pub/Sub |
| `SEND` | `/app/conversations/{id}/typing` | Broadcast ephemeral typing indicator |
| `SEND` | `/app/conversations/{id}/read` | Persist `conversation_reads` & push blue tick |
| `SEND` | `/app/presence/heartbeat` | Refresh Redis presence TTL over socket |
| `SUB` | `/topic/conversations/{id}` | Receive live messages |
| `SUB` | `/topic/conversations/{id}/typing` | Receive live typing events |
| `SUB` | `/topic/conversations/{id}/read` | Receive live read receipt events |

---

## 📂 Project Structure

```text
WARG/
├── .github/workflows/
│   ├── ci.yml                  # Automated JDK 21 Maven test CI
│   └── deploy-pages.yml        # GitHub Pages frontend auto-deploy
├── backend/
│   ├── Dockerfile              # Multi-stage Maven → slim JRE 21 Alpine
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/jawais/
│       │   ├── controller/     # Auth, Admin, Org, User, Conversation, Message
│       │   ├── domain/         # JPA entities (Organization, User, Conversation, Message)
│       │   ├── dto/            # Java 21 record DTOs + Bean Validation
│       │   ├── exception/      # GlobalExceptionHandler (@RestControllerAdvice)
│       │   ├── presence/       # Redis TTL heartbeat service & controller
│       │   ├── pubsub/         # Redis Pub/Sub publisher & subscriber
│       │   ├── repository/     # Spring Data JPA repositories
│       │   ├── security/       # Stateless JWT filter, JwtService, SecurityConfig
│       │   ├── service/        # Auth, Otp, Admin, Org, Conversation, Message
│       │   └── websocket/      # STOMP config, JWT interceptor & controllers
│       ├── main/resources/db/migration/  # Flyway V1–V5 SQL migrations
│       └── test/java/com/jawais/         # JUnit 5 + Mockito unit tests
├── frontend/
│   ├── public/warg-logo.{png,svg}
│   ├── src/components/         # AuthPage, NavRail, ChatCanvas, InfoDrawer, AdminView, SettingsView...
│   └── src/lib/api.js          # REST + STOMP client (env-aware for local & cloud)
├── loadtest/chat-load-test.js  # k6 load-testing script
├── nginx/nginx.conf            # least_conn load balancer w/ WS Upgrade headers
├── docker-compose.yml          # Dev stack + 5-container `scale` cluster profile
└── render.yaml                 # Render Blueprint for zero-config backend deploy
```

---

## 🚀 Quick Start

### 1. Local Dev (Postgres + Redis in Docker, Spring Boot + Vite locally)
```bash
git clone https://github.com/omkumar-rajput/WARG.git
cd WARG
cp .env.example .env            # Optional: add Gmail App Password for real OTPs
docker compose up -d
cd backend && mvn spring-boot:run
```
In a second terminal:
```bash
cd frontend && npm install && npm run dev
```

### 2. Full 5-Container Distributed Cluster (`app-1` + `app-2` + `nginx` + `postgres` + `redis`)
```bash
docker compose --profile scale up --build -d
docker compose --profile scale ps
```
Nginx load-balances REST & WebSockets across both Spring Boot nodes at **`http://localhost:8088`**.

### 3. Run Tests & Load Benchmark
```bash
cd backend && mvn test
k6 run -e BASE_URL=http://localhost:8088 loadtest/chat-load-test.js
```

---

## 🗺️ Roadmap
- [ ] **Media Uploads** — Images & voice notes via object storage (**Cloudflare R2** / **Cloudinary**) storing only URL + metadata in PostgreSQL
- [ ] **Multi-Workspace Switcher** — `workspace_memberships` table so one verified email can join multiple organizations
- [ ] **Testcontainers Integration Tests** — Automated tests against ephemeral PostgreSQL & Redis containers in CI
- [ ] **Recorded k6 Throughput Benchmarks** — Single-node vs. 2-node cluster latency comparison

---

<div align="center">

Built with curiosity &amp; caffeine by **[Omkumar Rajput](https://github.com/omkumar-rajput)**

⭐ *If you found this architecture useful, consider starring the repo!*

</div>
