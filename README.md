<!-- Top Animated Obsidian & Gold Wave Banner -->
<img width="100%" src="https://capsule-render.vercel.app/api?type=waving&color=0:090a0d,50:171922,100:262015&height=170&section=header&text=WARG&fontSize=64&fontColor=c9a96e&fontAlignY=38&desc=Distributed%20Real-Time%20Messaging%20%26%20Presence%20Platform&descSize=16&descColor=e6d3ad&descAlignY=62&animation=fadeIn" alt="WARG Header Banner" />

<div align="center">

<img src="frontend/public/warg-logo.png" alt="WARG Crest Logo" width="128" />

<br />

<!-- Animated Typing Subtitle -->
<a href="https://omkumar-rajput.github.io/WARG/">
  <img src="https://readme-typing-svg.demolab.com?font=Cinzel&weight=700&size=20&duration=2600&pause=900&color=C9A96E&center=true&vCenter=true&width=720&lines=Every+message%2C+instant+%26+sovereign.;Java+21+Virtual+Threads+%7C+Spring+Boot+3+%7C+PostgreSQL;Horizontally+Scaled+via+Redis+Pub%2FSub+%26+Nginx;Multi-Tenant+RBAC+%2B+Email+OTP+%2B+Live+Presence" alt="WARG Typing Animation" />
</a>

<br /><br />

<!-- Live Links & Build Status Badges -->
[![Live Web App](https://img.shields.io/badge/LIVE_WEB_APP-OPEN_WARG-c9a96e?style=for-the-badge&logo=googlechrome&logoColor=090a0d)](https://omkumar-rajput.github.io/WARG/)
[![Live API](https://img.shields.io/badge/LIVE_API-RENDER_CLOUD-10b981?style=for-the-badge&logo=render&logoColor=white)](https://warg-chat-backend.onrender.com/api/organizations/health)
[![Backend CI](https://github.com/omkumar-rajput/WARG/actions/workflows/ci.yml/badge.svg?style=for-the-badge)](https://github.com/omkumar-rajput/WARG/actions/workflows/ci.yml)
[![Deploy Pages](https://github.com/omkumar-rajput/WARG/actions/workflows/deploy-pages.yml/badge.svg?style=for-the-badge)](https://github.com/omkumar-rajput/WARG/actions/workflows/deploy-pages.yml)

<br />

![Java 21](https://img.shields.io/badge/Java-21_LTS-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.4.3-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![Spring Security](https://img.shields.io/badge/Spring_Security-Stateless_JWT-6DB33F?style=flat-square&logo=springsecurity&logoColor=white)
![WebSockets](https://img.shields.io/badge/WebSockets-STOMP-111827?style=flat-square&logo=socketdotio&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16_%2B_Flyway-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7_Pub%2FSub_%2B_TTL-DC382D?style=flat-square&logo=redis&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-least__conn_LB-009639?style=flat-square&logo=nginx&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Multi--Stage-2496ED?style=flat-square&logo=docker&logoColor=white)
![JUnit 5](https://img.shields.io/badge/JUnit_5-Mockito-25A162?style=flat-square&logo=junit5&logoColor=white)
![k6](https://img.shields.io/badge/k6-Load_Testing-7D64FF?style=flat-square&logo=k6&logoColor=white)
![React](https://img.shields.io/badge/React-19_%2B_Vite-61DAFB?style=flat-square&logo=react&logoColor=black)

<br />

<img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=500&size=13&duration=3500&pause=1400&color=A6A29A&center=true&vCenter=true&width=760&lines=Open+to+Paid+Java+Backend+Internships+%E2%80%A2+Spring+Boot+%E2%80%A2+Distributed+Systems;100%25+Zero-Cost+Cloud+Deployment+(GitHub+Pages+%2B+Render+%2B+Neon+%2B+Upstash)" alt="Internship Status" />

</div>

---

## 🎯 Recruiter / Hiring Manager TL;DR (30 Seconds)

**WARG** is a **production-style, multi-tenant real-time chat and presence server** built from scratch in **Java 21 & Spring Boot 3** — modeling the core messaging architecture behind WhatsApp, Slack, and Discord.

| What You Can Verify Right Now | Link |
| :--- | :--- |
| **Live Public App** *(React + Vite on GitHub Pages)* | [omkumar-rajput.github.io/WARG](https://omkumar-rajput.github.io/WARG/) |
| **Live Cloud Backend** *(Spring Boot 3 Docker on Render)* | `https://warg-chat-backend.onrender.com` |
| **Automated CI** *(JDK 21 Maven tests on every push)* | [GitHub Actions → Backend CI](https://github.com/omkumar-rajput/WARG/actions/workflows/ci.yml) |
| **Commit History** *(50+ sequential engineering commits)* | [View Commits](https://github.com/omkumar-rajput/WARG/commits/main) |

> **Why I built this:** Instead of building another basic CRUD to-do app, I engineered WARG to deeply master **Java 21 concurrency (Virtual Threads)**, **stateless distributed security (JWT + RBAC)**, **real-time WebSocket/STOMP routing**, **Redis Pub/Sub cross-node fan-out**, **composite-indexed PostgreSQL cursor pagination**, **Flyway schema migrations**, and **Docker/Nginx horizontal scaling** — deployed live at **₹0 cost**.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    subgraph Clients["Clients (Browser / Mobile)"]
        UA["User A\nReact + STOMP"]
        UB["User B\nReact + STOMP"]
    end

    subgraph Edge["Load Balancing Layer"]
        LB["Nginx Load Balancer\nleast_conn · WS Upgrade"]
    end

    subgraph Compute["Stateless Spring Boot 3 Cluster (Java 21 Virtual Threads)"]
        N1["app-1\nREST + STOMP WS"]
        N2["app-2\nREST + STOMP WS"]
    end

    subgraph Data["Data & Messaging Layer"]
        PG[("PostgreSQL 16 (Neon)\nFlyway V1–V5\nComposite Indexes")]
        RD[("Redis 7 TLS (Upstash)\nPub/Sub · 30s Presence TTL\n5m One-Time OTP")]
    end

    MAIL["Gmail SMTP\n6-Digit OTP Emails"]

    UA -- "HTTPS / WSS + JWT" --> LB
    LB --> N1
    LB --> N2

    N1 -- "1. Auth + Tenant Check\n2. Persist Message" --> PG
    N1 -- "3. PUBLISH jawais:broadcast" --> RD
    RD -- "4. Fan-out to Every Node" --> N1
    RD -- "4. Fan-out to Every Node" --> N2
    N2 -- "5. Instant Push (<5ms local)" --> UB

    N1 -. "OTP Email" .-> MAIL
    N2 -. "Heartbeat TTL" .-> RD
```

---

## 🗄️ Database Schema (ER Diagram — Flyway `V1` to `V5`)

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ USERS : isolates
    ORGANIZATIONS ||--o{ CONVERSATIONS : owns
    USERS ||--o{ CONVERSATION_MEMBERS : joins
    CONVERSATIONS ||--o{ CONVERSATION_MEMBERS : contains
    CONVERSATIONS ||--o{ MESSAGES : stores
    USERS ||--o{ MESSAGES : sends
    CONVERSATIONS ||--o{ CONVERSATION_READS : tracks
    USERS ||--o{ CONVERSATION_READS : updates

    ORGANIZATIONS {
        uuid id PK
        varchar name
        varchar slug UK
        varchar invite_code UK
        timestamptz created_at
    }
    USERS {
        uuid id PK
        uuid organization_id FK
        varchar display_name
        varchar email UK "Global unique LOWER(email)"
        varchar password_hash "BCrypt salted hash"
        varchar role "ADMIN | MODERATOR | MEMBER"
        timestamptz created_at
    }
    CONVERSATIONS {
        uuid id PK
        uuid organization_id FK
        varchar type "DIRECT | GROUP"
        varchar name
        boolean is_read_only "Announcement-only mode"
        uuid created_by FK
        timestamptz created_at
    }
    CONVERSATION_MEMBERS {
        uuid conversation_id PK,FK
        uuid user_id PK,FK
        timestamptz joined_at
    }
    MESSAGES {
        uuid id PK
        uuid conversation_id FK "Indexed (conv_id, created_at DESC, id DESC)"
        uuid sender_id FK
        text content
        timestamptz created_at
    }
    CONVERSATION_READS {
        uuid conversation_id PK,FK
        uuid user_id PK,FK
        uuid last_read_message_id FK
        timestamptz last_read_at
    }
```

---

## ☕ Java 21 Backend Engineering Highlights

<details open>
<summary><strong>1. Redis Pub/Sub Cross-Node Fan-Out (Horizontal Scaling)</strong></summary>

Every backend node publishes events to a shared Redis channel instead of only its local memory broker — so a message saved on `app-1` is delivered instantly to a user connected to `app-2`.

```java
@Service
public class RedisEventPublisher {
    public static final String CHANNEL = "jawais:broadcast";
    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    public void publish(String destination, Object payload) {
        String payloadJson = objectMapper.writeValueAsString(payload);
        String envelope = objectMapper.writeValueAsString(new BroadcastEvent(destination, payloadJson));
        redisTemplate.convertAndSend(CHANNEL, envelope);
    }
}
```
</details>

<details>
<summary><strong>2. O(log N) Cursor-Based Pagination with Deterministic Tie-Breaking</strong></summary>

Instead of slow `OFFSET` queries that scan and discard thousands of rows, WARG uses a composite PostgreSQL index `(conversation_id, created_at DESC, id DESC)` and fetches `limit + 1` rows to compute `hasMore` with **zero `COUNT(*)` queries**.

```sql
CREATE INDEX idx_messages_conv_created_id
    ON messages(conversation_id, created_at DESC, id DESC);
```

```java
var pageable = PageRequest.of(0, pageSize + 1);
List<Message> rows = (cursor == null || cursor.isBlank())
        ? messageRepository.findLatest(conversationId, pageable)
        : messageRepository.findBeforeCursor(conversationId, decoded.createdAt(), decoded.id(), pageable);

boolean hasMore = rows.size() > pageSize;
```
</details>

<details>
<summary><strong>3. STOMP WebSocket JWT Authentication & Subscription Guard</strong></summary>

Browser WebSocket APIs cannot send arbitrary HTTP headers during the upgrade handshake. WARG validates the JWT inside the STOMP `CONNECT` frame and checks PostgreSQL room membership on every `SUBSCRIBE` — blocking eavesdropping outright.

```java
if (StompCommand.CONNECT.equals(accessor.getCommand())) {
    authenticateConnect(accessor);   // Parses & verifies JWT Bearer token
} else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
    authorizeSubscribe(accessor);    // Verifies orgId + conversation_members row
}
```
</details>

<details>
<summary><strong>4. Zero-Cron-Job Presence & One-Time Email OTP via Redis TTLs</strong></summary>

- **Online Presence:** `presence:{orgId}:{userId}` with a `30s` TTL — automatically expires if a laptop sleeps or Wi-Fi drops, queried in one batched `MGET` call.
- **Email OTP:** `otp:register:{email}` with a `5m` TTL — verified and deleted immediately after use (prevents replay attacks, zero DB table clutter).
- **Virtual Threads:** Enabled via `spring.threads.virtual.enabled=true` on **Java 21 LTS**.
</details>

---

## 👥 Workspace, Role Hierarchy & OTP Flow

```mermaid
flowchart TD
    A["Visitor Opens WARG"] --> B{"New Organization?"}
    B -- Yes --> C["Found Workspace Tab\n(org name + slug + founder name/email/password)"]
    C --> D["POST /api/auth/otp/send-org\n(Rejects duplicate slug or email)"]
    D --> E["Verify 6-Digit Redis OTP\nPOST /api/auth/found-workspace (Atomic @Transactional)"]
    E --> F["Creates Org + Founding ADMIN Together\n(Zero unverified/orphan workspaces!)"]

    B -- No --> G["Join Existing Workspace\n(Workspace ID + Email OTP)"]
    G --> H["Auto-Assigned: MEMBER"]

    F --> I["Admin Console"]
    I --> J["Promote / Demote Roles\n(ADMIN · MODERATOR · MEMBER)"]
    I --> K["Copy / Rotate Invite Code"]
    I --> L["Toggle Announcement-Only Channels"]
    I --> M["Remove Workspace Members"]
```

```mermaid
sequenceDiagram
    autonumber
    participant U as Browser
    participant API as Spring Boot 3
    participant DB as Neon PostgreSQL
    participant R as Upstash Redis
    participant M as Gmail SMTP

    U->>API: POST /api/auth/otp/send (slug, email)
    API->>DB: Verify org exists & email globally unique
    API->>R: SET otp:register:<email> (TTL 5m)
    API->>M: Dispatch 6-digit OTP email
    M-->>U: Email arrives in inbox

    U->>API: POST /api/auth/register (slug, name, email, password, otp)
    API->>R: Verify OTP & DELETE (one-time use)
    API->>API: BCrypt hash password
    API->>DB: INSERT user (1st = ADMIN, others = MEMBER)
    API-->>U: Signed JWT (userId, orgId, email, role)
```

---

## 🧩 Java Backend Skills Matrix

| Category | Skills Demonstrated in WARG |
| :--- | :--- |
| **Core Java 21** | `record` DTOs, Virtual Threads, `SecureRandom`, `Optional`, Streams, Enums, `Instant` UTC timestamps |
| **Spring Ecosystem** | Spring Boot 3.4, Spring Web (REST), Spring Data JPA/Hibernate, Spring Security 6, Spring WebSocket + STOMP, Spring Data Redis, Spring Mail |
| **Database Engineering** | PostgreSQL 16, Flyway versioned migrations (`V1`–`V5`), composite indexing, cursor pagination, unique functional index `LOWER(email)` |
| **Distributed Systems** | Stateless JWT auth, Redis Pub/Sub cross-node fan-out, Redis TTL heartbeats, Nginx `least_conn` WebSocket load balancing |
| **Security** | BCrypt salted hashing, multi-tenant `orgId` query isolation, RBAC (`ADMIN`/`MODERATOR`/`MEMBER`), one-time OTP, CORS, env-based secrets |
| **DevOps & Quality** | Multi-stage Dockerfile (non-root JRE 21 Alpine), Docker Compose (`scale` profile), JUnit 5 + Mockito, GitHub Actions CI/CD, k6 load testing |

---

## 📡 API & WebSocket Reference

| Type | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/otp/send-org` | Public | Verify slug & email unique, send founding OTP |
| `POST` | `/api/auth/found-workspace` | Public | Atomically verify OTP, create org & founding `ADMIN` |
| `GET` | `/api/organizations/{slug}` | Public | Lookup workspace metadata |
| `POST` | `/api/auth/otp/send` | Public | Generate & email 6-digit Redis OTP |
| `POST` | `/api/auth/register` | Public | Verify OTP, create user & return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate & return JWT |
| `GET` | `/api/users/me` | Bearer | Current user profile |
| `GET` | `/api/users` | Bearer | List members in caller's workspace |
| `POST` | `/api/conversations` | Bearer | Create `DIRECT` or `GROUP` chat |
| `GET` | `/api/conversations` | Bearer | List conversations w/ `memberIds` |
| `POST` | `/api/conversations/{id}/messages` | Bearer | Save & broadcast via Redis Pub/Sub |
| `GET` | `/api/conversations/{id}/messages?cursor=&limit=` | Bearer | Cursor-paginated history |
| `POST` | `/api/presence/heartbeat` | Bearer | Refresh 30s Redis online TTL |
| `GET` | `/api/presence/online` | Bearer | Online user IDs in workspace |
| `GET` | `/api/admin/workspace` | `ADMIN` | Workspace overview + invite code |
| `POST` | `/api/admin/workspace/rotate-invite` | `ADMIN` | Rotate 8-char invite code |
| `PATCH` | `/api/admin/users/{id}/role` | `ADMIN` | Promote / demote role |
| `DELETE` | `/api/admin/users/{id}` | `ADMIN` | Remove workspace member |
| `POST` | `/api/admin/conversations/{id}/announcement` | `ADMIN` | Toggle read-only announcement mode |
| `STOMP` | `/app/conversations/{id}/send` | JWT | Send live message |
| `STOMP` | `/app/conversations/{id}/typing` | JWT | Ephemeral typing indicator |
| `STOMP` | `/app/conversations/{id}/read` | JWT | Persist & broadcast read receipt |

---

## 💡 Interview Q&A Cheat Sheet

<details>
<summary><strong>Q: Why not use HTTP sessions for authentication?</strong></summary>
HTTP sessions live in one server's RAM. Behind Nginx with 2+ instances, a user logged into <code>app-1</code> would fail on <code>app-2</code>. Stateless JWTs carry signed <code>userId</code>, <code>orgId</code>, and <code>role</code> claims so any node verifies requests in memory with zero shared session DB.
</details>

<details>
<summary><strong>Q: How does a message sent on Server 1 reach a user on Server 2?</strong></summary>
<code>app-1</code> persists the message in PostgreSQL and publishes a JSON envelope to Redis channel <code>jawais:broadcast</code>. Both <code>app-1</code> and <code>app-2</code> subscribe to that channel and push the frame over WebSocket to whichever clients are connected locally.
</details>

<details>
<summary><strong>Q: Why cursor pagination instead of OFFSET?</strong></summary>
<code>OFFSET 100000</code> forces PostgreSQL to read and discard 100,000 rows on every page turn and can duplicate/skip rows when new messages arrive. A composite index on <code>(conversation_id, created_at DESC, id DESC)</code> jumps straight to the cursor in O(log N) time with deterministic tie-breaking.
</details>

<details>
<summary><strong>Q: Why did you choose Redis TTLs for presence instead of PostgreSQL?</strong></summary>
If a user loses Wi-Fi or closes their browser, no logout request ever arrives. Storing <code>presence:{orgId}:{userId}</code> with a 30s TTL lets Redis expire stale users automatically with zero cron jobs and sub-millisecond batched <code>MGET</code> reads.
</details>

<details>
<summary><strong>Q: How do you prevent duplicate accounts under race conditions?</strong></summary>
Application-level checks alone can race under simultaneous sign-ups. WARG pairs the service check in <code>AuthService</code> with a PostgreSQL functional unique index on <code>LOWER(email)</code> (Flyway <code>V4</code>) so the database guarantees uniqueness atomically.
</details>

---

## 🚀 Quick Start

### Local Development
```bash
git clone https://github.com/omkumar-rajput/WARG.git
cd WARG
cp .env.example .env            # Optional: add Gmail App Password for real email OTPs
docker compose up -d            # Starts PostgreSQL 16 & Redis 7
cd backend && mvn spring-boot:run
```
In a second terminal:
```bash
cd frontend && npm install && npm run dev
```

### Full 5-Container Distributed Cluster (`app-1` + `app-2` + `nginx` + `postgres` + `redis`)
```bash
docker compose --profile scale up --build -d
docker compose --profile scale ps
# Nginx load balancer is live on http://localhost:8088
```

### Tests & Load Benchmark
```bash
cd backend && mvn test
k6 run -e BASE_URL=http://localhost:8088 loadtest/chat-load-test.js
```

---

## 🗺️ Roadmap
- [ ] **Media Storage** — Photos & voice notes via Cloudflare R2 / Cloudinary (URL + metadata in Postgres)
- [ ] **Multi-Workspace Switcher** — `workspace_memberships` join table so one verified email joins multiple orgs
- [ ] **Testcontainers Suite** — Automated integration tests against ephemeral Postgres & Redis in CI
- [ ] **Published k6 Benchmarks** — Recorded p95 latency & throughput comparing 1-node vs. 2-node cluster

---

<div align="center">

### Crafted with ☕ &amp; Java 21 by **[Omkumar Rajput](https://github.com/omkumar-rajput)**

**Computer Engineering Student · Aspiring Java Backend Engineer**
*Open to paid Java / Spring Boot backend internships!*

[![GitHub](https://img.shields.io/badge/GitHub-omkumar--rajput-090a0d?style=for-the-badge&logo=github&logoColor=c9a96e)](https://github.com/omkumar-rajput)
[![Live App](https://img.shields.io/badge/Try_WARG_Live-c9a96e?style=for-the-badge&logo=sparkles&logoColor=090a0d)](https://omkumar-rajput.github.io/WARG/)

</div>

<!-- Bottom Animated Wave Footer -->
<img width="100%" src="https://capsule-render.vercel.app/api?type=waving&color=0:262015,50:171922,100:090a0d&height=110&section=footer" alt="WARG Footer Banner" />
