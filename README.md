<div align="center">

<img src="frontend/public/warg-logo.png" alt="WARG Crest Logo" width="140" />

<br />

<!-- Animated Typing Subtitle -->
<a href="https://omkumar-rajput.github.io/WARG/">
  <img src="https://readme-typing-svg.demolab.com?font=Cinzel&weight=700&size=20&duration=2600&pause=900&color=C9A96E&center=true&vCenter=true&width=760&lines=Every+message%2C+instant+%26+sovereign.;Java+21+Virtual+Threads+%7C+Spring+Boot+3+%7C+PostgreSQL;Zero-Latency+Fan-Out+via+Redis+Pub%2FSub+%26+STOMP;WebRTC+HD+Video+Calls+%2B+Privacy+Permissions+%2B+Media;Multi-Tenant+RBAC+%2B+Brevo+HTTPS+Email+OTP" alt="WARG Typing Animation" />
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
![WebRTC](https://img.shields.io/badge/WebRTC-P2P_HD_Calls-333333?style=flat-square&logo=webrtc&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16_%2B_Flyway_V1--V7-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7_Pub%2FSub_%2B_TTL-DC382D?style=flat-square&logo=redis&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-least__conn_LB-009639?style=flat-square&logo=nginx&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Multi--Stage-2496ED?style=flat-square&logo=docker&logoColor=white)
![JUnit 5](https://img.shields.io/badge/JUnit_5-Mockito-25A162?style=flat-square&logo=junit5&logoColor=white)
![k6](https://img.shields.io/badge/k6-Load_Testing-7D64FF?style=flat-square&logo=k6&logoColor=white)
![React](https://img.shields.io/badge/React-19_%2B_Vite-61DAFB?style=flat-square&logo=react&logoColor=black)

<br />

<img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=500&size=13&duration=3500&pause=1400&color=A6A29A&center=true&vCenter=true&width=780&lines=72+Java+Files+%E2%80%A2+22+React+Modules+%E2%80%A2+7+Flyway+Migrations+%E2%80%A2+68%2B+Commits;Zero-Cost+Cloud+Stack+(GitHub+Pages+%2B+Render+%2B+Neon+%2B+Upstash+%2B+Brevo)" alt="Stack Summary" />

</div>

---

## ⚡ Project Overview

**WARG** is a **production-style, multi-tenant real-time messaging, media, and WebRTC calling platform** engineered from scratch with **Java 21, Spring Boot 3, PostgreSQL 16, Redis 7, WebSockets/STOMP, WebRTC, and React 19**. It delivers an adaptive desktop & WhatsApp-aligned mobile experience with Obsidian & Brushed Gold visual polish, real-time cross-device sync, server-enforced privacy controls, and zero-cost cloud deployment.

| Resource | Link |
| :--- | :--- |
| **Live Web App** *(React 19 + Vite on GitHub Pages)* | [omkumar-rajput.github.io/WARG](https://omkumar-rajput.github.io/WARG/) |
| **Live Cloud Backend** *(Spring Boot 3 Docker on Render)* | `https://warg-chat-backend.onrender.com` |
| **Automated Backend CI** *(JDK 21 Maven tests on every push)* | [GitHub Actions → Backend CI](https://github.com/omkumar-rajput/WARG/actions/workflows/ci.yml) |
| **Commit History** *(68+ sequential engineering commits)* | [View Commits](https://github.com/omkumar-rajput/WARG/commits/main) |

| Metric | Count |
| :--- | :--- |
| Java Backend Source Files | **72** (`backend/src/main/java`) |
| Frontend React / JS / CSS Modules | **22** (`frontend/src`) |
| Flyway Versioned SQL Migrations | **7** (`V1` – `V7`) |
| Unit Tests (JUnit 5 + Mockito) | **6 / 6 passing** in CI |
| Cloud Infrastructure Cost | **₹0 / month** (Free tier stack) |

---

## ✨ Feature Highlights

### Real-Time Messaging & Sync Engine
- **Single Per-User Multiplex Stream:** Every device opens just two persistent STOMP subscriptions — `/topic/users/{userId}/events` and `/topic/orgs/{orgId}/presence` — receiving messages, typing indicators, read receipts, new DMs/Groups, call signals, and permission updates across **all** conversations in one hop.
- **0ms Optimistic Sending:** Outgoing bubbles appear instantly with a sending clock (`🕒`) and `clientMsgId` reconciliation directly over WebSocket (REST fallback if reconnecting), advancing cleanly to double ticks (`✓✓`) on server commit and glowing cyan-blue ticks (`#53bdeb`) on read receipt.
- **Non-Active Chat Popups & Live Sorting:** Messages arriving in background chats immediately bump that conversation to the top of the list, update the live preview & unread badge, trigger a clickable floating toast notification, and play a subtle chime (honoring per-chat mute & privacy toggles).
- **Bulletproof Cross-Device Typing Indicators:** Immediate keystroke ping (`1.0s` throttle), Android Gboard/IME composition handling, queued replay on reconnect + REST fallback (`POST /api/conversations/{id}/typing`), and a `4s` safety auto-clear timer so typing dots never get stuck.
- **Instant Multi-Device Presence:** `SessionConnectedEvent` / `SessionDisconnectEvent` listeners track active WebSocket session IDs per user alongside a `15s` Redis TTL and `4s` bidirectional STOMP heartbeats. Locking/closing one device flips teammates to **Offline** immediately only when no other device remains connected.

### Rich Media, Photo Editor & Voice Notes
- **Separate Binary Storage (`message_media` `BYTEA`):** Keeps chat history queries `O(log N)` fast by storing lightweight metadata on `messages` and raw binary blobs in a cascading `message_media` table (auto-purged on message or member deletion).
- **Authenticated Blob Fetching & Caching:** Media downloads enforce strict JWT + tenant membership checks (no tokens leaked in URLs), cached in RAM via `blob:` object URLs with instant local preview priming for the sender.
- **WhatsApp-Style Photo Preview & Editor (`PhotoEditorModal`):** Every selected photo opens an in-app editor before sending with:
  - **Aspect Ratio Crop** (`Original`, `1:1`, `4:5`, `16:9`) & **90° Rotation**
  - **7 Live Color Filters** (`Original`, `Vivid`, `Warm`, `Cool`, `Noir`, `Fade`, `Gold`)
  - **Freehand Draw / Markup** (6 ink colors, undo stroke, clear)
  - **Text Overlay** stamped directly onto the image
  - **Smart Progressive Compression** (automatically shrinks large phone camera shots to ≤ 900 KB while displaying the live output size badge; keeps animated GIFs intact under 4 MB)
  - **Captions** + full-screen **Lightbox** preview & download button
- **Real `MediaRecorder` Voice Notes:** Records compressed `opus`/`mp4` audio with a WhatsApp-style recording bar (pulsing indicator, live `AnalyserNode` microphone waveform, elapsed timer, trash/cancel & send). Playback features **interactive seekable waveform bars** and **`1× / 1.5× / 2×` speed control**.

### WebRTC HD Audio & Video Calls + Privacy Controls
- **True Peer-to-Peer Media:** Full SDP Offer/Answer + Trickle ICE candidate relay over Redis Pub/Sub using Google STUN servers (`stun.l.google.com:19302`) — zero media servers required.
- **Server-Enforced Call Privacy (`V7`):** Default policy is **`Approved only` (`ALLOWLIST`)** — nobody in a workspace can ring you without explicit permission. Three switchable modes inside **Settings → Privacy**:
  - **`Approved only`** — Only members you explicitly approve can call you
  - **`Everyone`** — All workspace members can call you freely
  - **`No one`** — Silence all incoming calls (outbound still allowed)
- **Zero-Leakage Gate Order:** Call permission is checked **before** online presence on every `OFFER`, preventing unapproved callers from ringing you *or* probing whether you are online.
- **Live Request → Allow Flow:** Unapproved callers see a clean `Request Permission` button that delivers a real-time **`Allow` / `Ignore`** card to the callee — granting unlocks calling instantaneously without refreshing.
- **Online/Offline Ring Gate:** Online peers ring immediately with a luxury pulsing overlay and incoming ringtone; offline peers **never ring** and immediately return `Offline • Unable to ring` with a soft double-beep. Busy guard replies `Busy on another call`; unanswered calls time out cleanly at `35s`.
- **Market-Level Video Call Experience (`CallOverlay`):**
  - **Native Camera Aspect Ratio:** Requests `1280×720` HD on laptops and native sensor ratio on phones; remote video defaults to **`Fit` (`object-contain`)** with a **`Fit / Fill`** toggle.
  - **Draggable & Resizable Self-Preview (PiP):** Smooth pointer/touch dragging anywhere inside the viewport, double-click/tap resize, and automatic aspect ratio matching (`16:9` on laptop, portrait on phone).
  - **Synced Live Video Filters:** 7 GPU-accelerated real-time filters (`Natural`, `Warm`, `Cinema`, `Studio`, `Soft Glow`, `Noir`, `Vintage`) relayed live via `FILTER` signaling so both caller and callee see the effect.
  - **Pro Controls:** Mic mute, Camera on/off, Mirror preview toggle, Front/Back camera switch on mobile, Fullscreen mode, and live `MM:SS` duration timer.

### Luxury Web Audio Sound Engine
- **Zero External MP3 Assets (`soundEngine.js`):** Instant Web Audio API synthesis that auto-unlocks on the first user gesture and respects both global sound toggles and per-chat mute:
  - Outgoing **message pop** (subtle wooden/glass pitch sweep)
  - Incoming **soft tap** (active chat) vs **warm dual-chime** (background chats)
  - Voice note **ascending start bip** & **descending stop chirp**
  - Outgoing **ringback tone** (`440 + 480 Hz` dual-sine)
  - Luxury incoming **D-major marimba/harp arpeggio ringtone**
  - **Offline / denied call** low double-beep, **connected chord**, and **hang-up drop**

### Adaptive Desktop & Mobile UI
- **Automatic Device Detection (`useIsMobile`):** Automatically renders the sleek 3-pane desktop layout (`NavRail` + `ConversationList` + `ChatCanvas`/`InfoDrawer`) on laptops/tablets and a native **WhatsApp-style single-pane interface** on phones (`< 768px`).
- **Mobile Polish:** `100dvh` viewport height with `viewport-fit=cover` and `interactive-widget=resizes-content`, safe-area padding for notches/gesture bars, bottom navigation tab bar (with total unread badge), floating `+` action button (FAB), full-screen chat view with `←` back arrow, circular high-contrast avatars, tap-to-react pills, rounded-full pill composer, and `16px` input font to eliminate iOS Safari auto-zoom.
- **Themes & Workspace Polish:** Obsidian & Brushed Gold dark theme + Parchment & Bronze light theme (`Cinzel` display typography, readable sans-serif inputs, `JetBrains Mono` timestamps/codes), toggleable classic WhatsApp-inspired minimal theme, custom wallpaper upload with blur/dim sliders, bubble shapes & spacing density, persistent per-chat drafts, and full Google Noto emoji picker + Tenor v2 GIF search.

### Authentication, Email OTP & Hard-Delete Admin Console
- **Cloud-Ready Email OTP (`OtpService`):** Delivery priority: **1. Brevo HTTPS Email API** (port `443` — bypasses Render Free tier outbound SMTP port `587` block, dark-and-gold HTML template, 300 free emails/day) → **2. SMTP** (local dev with `5s` fail-fast timeouts) → **3. Inline `dev` OTP fallback** (never hangs).
- **Atomic Workspace Founding:** Creating an organization requires verifying the founder's email via OTP first (`POST /api/auth/found-workspace`), inserting the `Organization` and founding `ADMIN` together in one `@Transactional` block (prevents unverified/spam workspaces).
- **Forgot Password Flow:** Full 2-step **Email OTP Password Reset** (`POST /api/auth/otp/send-reset` + `POST /api/auth/reset-password`) that replaces the BCrypt hash and signs the user straight back in.
- **Global Unique Identity:** Enforced both in service logic and via PostgreSQL functional unique index on `LOWER(email)` (`V4`).
- **Workspace Admin Console:** Copy/rotate 8-character invite code, promote/demote roles (`ADMIN` / `MODERATOR` / `MEMBER`), toggle announcement-only group channels, and **hard-delete members** — atomically removing their `DIRECT` chats, transferring owned `GROUP` channels to the admin, deleting all their messages & `message_media` blobs, clearing Redis presence, and freeing their email to require fresh OTP re-registration.
- **Clean Error Handling:** `GlobalExceptionHandler` handles `400`, `401`, `403`, `404`, `409` (`DataIntegrityViolationException`), `413` (`MaxUploadSizeExceededException`), and `500` — with `DispatcherType.ERROR` permitted in `SecurityConfig` so backend errors are never masked as fake `401`s.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    subgraph Clients["Adaptive Clients (Desktop & Mobile)"]
        UA["User A\nReact 19 + STOMP + WebRTC"]
        UB["User B\nReact 19 + STOMP + WebRTC"]
    end

    subgraph Edge["Load Balancing Layer"]
        LB["Nginx Load Balancer\nleast_conn · WS Upgrade"]
    end

    subgraph Compute["Stateless Spring Boot 3 Cluster (Java 21 Virtual Threads)"]
        N1["app-1\nREST + Multipart + STOMP WS"]
        N2["app-2\nREST + Multipart + STOMP WS"]
    end

    subgraph Data["Data & Messaging Layer"]
        PG[("PostgreSQL 16 (Neon)\nFlyway V1–V7\nComposite Indexes + BYTEA Media")]
        RD[("Redis 7 TLS (Upstash)\nPub/Sub · 15s Presence TTL\n5m One-Time OTP")]
    end

    MAIL["Brevo HTTPS API (Port 443)\nHTML 6-Digit OTP Emails"]
    STUN["Google STUN\n(P2P NAT Traversal)"]

    UA -- "HTTPS / WSS + JWT" --> LB
    LB --> N1
    LB --> N2

    N1 -- "1. Auth + Tenant Check\n2. Persist Msg / Media / Perms" --> PG
    N1 -- "3. PUBLISH jawais:broadcast" --> RD
    RD -- "4. Fan-out to Every Node" --> N1
    RD -- "4. Fan-out to Every Node" --> N2
    N2 -- "5. Push to /topic/users/{id}/events\n& /topic/orgs/{orgId}/presence" --> UB

    N1 -. "HTTPS OTP Email" .-> MAIL
    N2 -. "4s WS Heartbeat / 15s TTL" .-> RD
    UA <-. "WebRTC P2P Audio/Video (SRTP)" .-> UB
    UA -. "ICE Discovery" .-> STUN
    UB -. "ICE Discovery" .-> STUN
```

---

## 🗄️ Database Schema (ER Diagram — Flyway `V1` to `V7`)

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ USERS : isolates
    ORGANIZATIONS ||--o{ CONVERSATIONS : owns
    USERS ||--o{ CONVERSATION_MEMBERS : joins
    CONVERSATIONS ||--o{ CONVERSATION_MEMBERS : contains
    CONVERSATIONS ||--o{ MESSAGES : stores
    USERS ||--o{ MESSAGES : sends
    MESSAGES ||--o| MESSAGE_MEDIA : attaches
    CONVERSATIONS ||--o{ CONVERSATION_READS : tracks
    USERS ||--o{ CONVERSATION_READS : updates
    USERS ||--o{ CALL_PERMISSIONS : grants
    USERS ||--o{ CALL_PERMISSIONS : receives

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
        varchar call_policy "ALLOWLIST | EVERYONE | NOBODY"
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
        varchar msg_type "TEXT | IMAGE | AUDIO"
        varchar media_mime
        int media_duration_ms
        timestamptz created_at
    }
    MESSAGE_MEDIA {
        uuid message_id PK,FK "ON DELETE CASCADE"
        bytea data "Binary image or audio blob"
    }
    CONVERSATION_READS {
        uuid conversation_id PK,FK
        uuid user_id PK,FK
        uuid last_read_message_id FK "ON DELETE SET NULL"
        timestamptz last_read_at
    }
    CALL_PERMISSIONS {
        uuid owner_id PK,FK "ON DELETE CASCADE"
        uuid allowed_caller_id PK,FK "ON DELETE CASCADE"
        timestamptz granted_at
    }
```

---

## 🔄 Key Protocol Flows

### WebRTC Call Signaling with Privacy-First & Presence Gates
```mermaid
sequenceDiagram
    autonumber
    participant A as Caller (Device A)
    participant WS as Spring Boot CallSignalingController
    participant DB as PostgreSQL (call_permissions)
    participant RD as Redis (Presence + Pub/Sub)
    participant B as Callee (Device B)

    A->>WS: STOMP /app/calls/signal (OFFER + SDP)
    WS->>WS: Verify JWT + orgId + conversation membership
    WS->>DB: 1. Check callee call_policy & call_permissions
    alt Not Permitted
        WS-->>A: CALL PERMISSION_DENIED (canRequest?)
        Note over A,B: Never rings and never leaks online status!
        A->>WS: POST /api/call-permissions/{B}/request
        WS-->>B: Live Allow / Ignore card
    else Permitted
        WS->>RD: 2. Check presence:{orgId}:{B}
        alt Callee Offline
            WS-->>A: CALL OFFLINE (soft double-beep, no ring)
        else Callee Online
            WS-->>B: CALL OFFER (luxury ringtone + Accept/Decline)
            B->>WS: STOMP /app/calls/signal (ANSWER + SDP)
            WS-->>A: CALL ANSWER
            A<<->>B: Trickle ICE + Direct P2P SRTP Audio/Video
            opt Live Video Filter Sync
                A->>WS: STOMP /app/calls/signal (FILTER: "studio")
                WS-->>B: Applies filter to remote video live
            end
        end
    end
```

### Workspace Founding, Registration & Password Reset OTP Flow
```mermaid
sequenceDiagram
    autonumber
    participant U as Browser / Phone
    participant API as Spring Boot 3
    participant DB as Neon PostgreSQL
    participant R as Upstash Redis
    participant M as Brevo HTTPS API (Port 443)

    U->>API: POST /api/auth/otp/send (or send-org / send-reset)
    API->>DB: Validate slug uniqueness / account existence
    API->>R: SET otp:register:<email> (TTL 5m)
    API->>M: POST https://api.brevo.com/v3/smtp/email
    M-->>U: Branded HTML 6-digit OTP arrives in inbox

    U->>API: POST /api/auth/register (or found-workspace / reset-password)
    API->>R: Verify OTP & DELETE (one-time use)
    API->>API: BCrypt hash password
    API->>DB: Atomic @Transactional write
    API-->>U: Signed JWT (userId, orgId, email, role)
```

---

## ☕ Engineering Highlights

<details open>
<summary><strong>1. Single-Shot JSON Serialization User Fan-Out (<code>RedisEventPublisher</code>)</strong></summary>

Instead of forcing every client to subscribe to dozens of individual conversation topics, WARG serializes each event payload **once** and fans it out to each member's personal `/topic/users/{userId}/events` stream over Redis Pub/Sub.

```java
public void publishToUsers(Collection<UUID> userIds, Object payload) {
    if (userIds == null || userIds.isEmpty()) return;
    String payloadJson = objectMapper.writeValueAsString(payload);
    for (UUID userId : userIds) {
        String destination = "/topic/users/" + userId + "/events";
        String envelope = objectMapper.writeValueAsString(new BroadcastEvent(destination, payloadJson));
        redisTemplate.convertAndSend(CHANNEL, envelope);
    }
}
```
</details>

<details>
<summary><strong>2. Strict 3-Prefix STOMP Authorization Guard (<code>StompJwtChannelInterceptor</code>)</strong></summary>

Verifies the JWT on `CONNECT`, then strictly authorizes every `SUBSCRIBE` destination — preventing cross-user snooping and cross-tenant presence leakage.

```java
if (destination.startsWith(CONV_TOPIC_PREFIX)) {
    conversationService.requireMembership(user, UUID.fromString(rawId));
} else if (destination.startsWith(USER_TOPIC_PREFIX)) {
    if (!user.userId().equals(UUID.fromString(rawId))) {
        throw new MessagingException("Access denied for user topic");
    }
} else if (destination.startsWith(ORG_TOPIC_PREFIX)) {
    if (!user.organizationId().equals(UUID.fromString(rawId))) {
        throw new MessagingException("Access denied for org topic");
    }
}
```
</details>

<details>
<summary><strong>3. Privacy-Before-Presence Call Gate (<code>CallSignalingController</code>)</strong></summary>

Validates workspace membership and explicit call permission **before** querying Redis presence — so unapproved callers cannot ring you *or* detect when you are online.

```java
if ("OFFER".equals(type)) {
    var permission = callPermissionService.checkCanCall(currentUser.userId(), msg.targetUserId());
    if (!permission.allowed()) {
        // Immediately notify caller without touching presence or ringing callee
        publishCallEvent(currentUser.userId(), msg.conversationId(), "PERMISSION_DENIED", permission);
        return;
    }
    if (!presenceService.isOnline(currentUser.organizationId(), msg.targetUserId())) {
        publishCallEvent(currentUser.userId(), msg.conversationId(), "OFFLINE", null);
        return;
    }
}
```
</details>

<details>
<summary><strong>4. FK-Safe Binary Media Persistence (<code>MessageMediaService</code>)</strong></summary>

Stores raw binary bytes in `message_media` (`BYTEA`) separate from `messages`, calling `saveAndFlush` before the `JdbcTemplate` insert so PostgreSQL's foreign-key constraint is always satisfied inside the transaction.

```java
// Flush messages row immediately before inserting into message_media (FK constraint)
Message saved = messageRepository.saveAndFlush(
        new Message(conversation, sender, content, msgType, baseMime, durationMs)
);
jdbcTemplate.update(
        "INSERT INTO message_media (message_id, data) VALUES (?, ?)",
        saved.getId(),
        bytes
);
```
</details>

<details>
<summary><strong>5. O(log N) Cursor-Based History Pagination</strong></summary>

Backed by the composite index `(conversation_id, created_at DESC, id DESC)` with a `limit + 1` probe — zero `OFFSET` scans and zero `COUNT(*)` overhead.

```sql
CREATE INDEX idx_messages_conv_created_id
    ON messages(conversation_id, created_at DESC, id DESC);
```
</details>

---

## 🧩 Technical Skills Matrix

| Domain | Technologies & Engineering Patterns |
| :--- | :--- |
| **Core Java 21** | Virtual Threads (`spring.threads.virtual.enabled`), `record` DTOs, `java.net.http.HttpClient`, `SecureRandom`, Streams, `Optional`, `ConcurrentHashMap`, UTC `Instant` |
| **Spring Ecosystem** | Spring Boot 3.4.3, Spring Web (REST + Multipart), Spring Data JPA/Hibernate, Spring Security 6, WebSocket/STOMP + `TaskScheduler`, Spring Data Redis, Spring Mail |
| **Database Engineering** | PostgreSQL 16 (Neon), Flyway versioned migrations (`V1`–`V7`), composite indexing, cursor pagination, functional unique index `LOWER(email)`, separated `BYTEA` blob table, atomic hard-deletes |
| **Real-Time & Media** | STOMP bidirectional `4s` heartbeats, Redis Pub/Sub single-stream fan-out, multi-device session presence, WebRTC P2P (`RTCPeerConnection`, Trickle ICE, Google STUN), `MediaRecorder` + `AnalyserNode`, HTML5 Canvas image editor & progressive compression |
| **Security & Privacy** | Stateless JWT + RBAC (`ADMIN`/`MODERATOR`/`MEMBER`), strict `orgId` isolation, server-enforced call allowlist checked before presence, BCrypt hashing, Brevo HTTPS OTP + one-time Redis keys, authenticated media downloads |
| **Frontend Engineering** | React 19, Vite, Tailwind CSS v4, Framer Motion (spring physics, draggable PiP), Web Audio API synthesis, responsive desktop/mobile architecture (`100dvh`, safe-area insets), `emoji-picker-react` + Tenor v2 |
| **DevOps & Quality** | Multi-stage Dockerfile (non-root JRE 21 Alpine), Docker Compose (`scale` profile + Nginx `least_conn`), JUnit 5 + Mockito, GitHub Actions CI/CD (Maven + GitHub Pages), Render Blueprint, k6 load testing |

---

## 📡 API & WebSocket Reference

### REST API
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/organizations/{slug}` | Public | Lookup workspace metadata |
| `POST` | `/api/auth/otp/send-org` | Public | Validate unique slug & email, send founding OTP |
| `POST` | `/api/auth/found-workspace` | Public | Atomically verify OTP, create org & founding `ADMIN` |
| `POST` | `/api/auth/otp/send` | Public | Send 6-digit registration OTP (Brevo HTTPS / SMTP / dev fallback) |
| `POST` | `/api/auth/register` | Public | Verify OTP, create member & return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate & return JWT |
| `POST` | `/api/auth/otp/send-reset` | Public | Send 6-digit password reset OTP |
| `POST` | `/api/auth/reset-password` | Public | Verify OTP, update BCrypt hash & return JWT |
| `GET` | `/api/users/me` | Bearer | Current authenticated user profile |
| `GET` | `/api/users` | Bearer | List members inside caller's workspace |
| `POST` | `/api/conversations` | Bearer | Create `DIRECT` or `GROUP` chat (fans out `CONVERSATION_CREATED`) |
| `GET` | `/api/conversations` | Bearer | List conversations with `memberIds` & latest message preview |
| `POST` | `/api/conversations/{id}/typing` | Bearer | REST fallback for ephemeral typing indicators |
| `POST` | `/api/conversations/{id}/messages` | Bearer | Persist text message & fan out via Redis Pub/Sub |
| `POST` | `/api/conversations/{id}/messages/media` | Bearer | Multipart image/audio upload (8 MB max) into `message_media` |
| `GET` | `/api/conversations/{id}/messages/{msgId}/media` | Bearer | Stream authenticated binary image/audio blob |
| `GET` | `/api/conversations/{id}/messages?cursor=&limit=` | Bearer | Cursor-paginated message history |
| `POST` | `/api/presence/heartbeat` | Bearer | Refresh 15s Redis online TTL |
| `POST` | `/api/presence/offline` | Bearer | Mark user offline immediately & broadcast |
| `GET` | `/api/presence/online` | Bearer | Online user IDs in caller's workspace |
| `GET` | `/api/call-permissions` | Bearer | Get caller's `policy`, `allowedCallerIds`, and `canCallUserIds` |
| `PUT` | `/api/call-permissions/policy` | Bearer | Switch `ALLOWLIST` / `EVERYONE` / `NOBODY` |
| `POST` | `/api/call-permissions/{userId}` | Bearer | Approve a workspace member to call you (live event) |
| `DELETE` | `/api/call-permissions/{userId}` | Bearer | Revoke call permission from a member (live event) |
| `POST` | `/api/call-permissions/{userId}/request` | Bearer | Send live `Allow` / `Ignore` call permission request |
| `GET` | `/api/admin/workspace` | `ADMIN` | Workspace overview + invite code + member count |
| `POST` | `/api/admin/workspace/rotate-invite` | `ADMIN` | Rotate 8-character invite code |
| `PATCH` | `/api/admin/users/{id}/role` | `ADMIN` | Promote / demote member role |
| `DELETE` | `/api/admin/users/{id}` | `ADMIN` | Hard-delete member, DMs, messages, media & presence |
| `POST` | `/api/admin/conversations/{id}/announcement` | `ADMIN` | Toggle read-only announcement channel mode |

### STOMP WebSocket Destinations
| Direction | Destination | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `PUBLISH` | `/app/conversations/{id}/send` | JWT | Send text message with `clientMsgId` reconciliation |
| `PUBLISH` | `/app/conversations/{id}/typing` | JWT | Ephemeral typing start/stop event |
| `PUBLISH` | `/app/conversations/{id}/read` | JWT | Persist & broadcast live read receipt |
| `PUBLISH` | `/app/presence/heartbeat` | JWT | Zero-HTTP WebSocket keepalive (`8s` interval) |
| `PUBLISH` | `/app/presence/offline` | JWT | Instant single-device session disconnect |
| `PUBLISH` | `/app/calls/signal` | JWT | WebRTC `OFFER` / `ANSWER` / `ICE` / `FILTER` / `REJECT` / `BUSY` / `END` / `CANCEL` |
| `SUBSCRIBE` | `/topic/users/{userId}/events` | Owner Only | Multiplexed live stream (`MESSAGE`, `TYPING`, `READ`, `CONVERSATION_CREATED`, `CALL`, `CALL_PERMISSION`, `CALL_PERMISSION_REQUEST`) |
| `SUBSCRIBE` | `/topic/orgs/{orgId}/presence` | Same Org | Real-time online/offline presence transitions |

---

## 💡 Architecture Decisions (Q&A)

<details>
<summary><strong>Why Brevo HTTPS API instead of Gmail SMTP on Render Free tier?</strong></summary>
Cloud free tiers such as Render block outbound SMTP ports (<code>25</code>, <code>465</code>, <code>587</code>), causing JavaMail calls to hang indefinitely. Using Java 21's built-in <code>HttpClient</code> against Brevo's HTTPS endpoint on port <code>443</code> delivers branded HTML OTP emails reliably to any inbox in ~1s with 300 free emails/day — while keeping SMTP (with <code>5s</code> timeouts) for local dev and an inline fallback so auth never hangs.
</details>

<details>
<summary><strong>Why store binary media in a separate <code>message_media</code> table instead of a column on <code>messages</code>?</strong></summary>
Putting <code>BYTEA</code> blobs directly on <code>messages</code> forces PostgreSQL to touch large TOAST pages during history scans. Splitting raw bytes into <code>message_media</code> with <code>ON DELETE CASCADE</code> keeps chat history queries lean, avoids sending megabytes of base64 over Redis Pub/Sub, and guarantees hard-deleting a user or message purges their media bytes automatically.
</details>

<details>
<summary><strong>Why check call permission before Redis online presence?</strong></summary>
If presence were checked first, an unapproved caller could repeatedly tap Call just to discover whether someone is currently online or offline. Enforcing <code>call_permissions</code> first blocks both unwanted ringing and presence probing.
</details>

<details>
<summary><strong>Why a single <code>/topic/users/{id}/events</code> subscription instead of subscribing per chat?</strong></summary>
Subscribing to 3 topics per conversation scales poorly as chat counts grow and leaves non-active chats deaf to popups, typing updates, and brand-new conversations. One multiplexed per-user stream guarantees constant <code>O(1)</code> WebSocket subscription count per device and instant cross-chat updates.
</details>

---

## 🚀 Quick Start

### Local Development
```bash
git clone https://github.com/omkumar-rajput/WARG.git
cd WARG
cp .env.example .env            # Optional: set BREVO_API_KEY or Gmail SMTP for real OTP emails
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

### Environment Variables (Cloud / Render)
| Variable | Purpose |
| :--- | :--- |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | PostgreSQL 16 connection (e.g. Neon) |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `REDIS_SSL` | Redis 7 connection (`REDIS_SSL=true` for Upstash TLS) |
| `JWT_SECRET` | Random secret key (minimum 32 bytes) |
| `BREVO_API_KEY`, `MAIL_FROM`, `MAIL_FROM_NAME` | HTTPS email OTP delivery on port `443` |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` | Optional local SMTP fallback |

---

## 🗺️ Roadmap
- [x] Real image & voice note storage with progressive compression & photo editor
- [x] Synthesized Web Audio sound engine & WebRTC HD audio/video calls
- [x] Server-enforced per-member call permissions & live Request → Allow flow
- [x] Adaptive WhatsApp-aligned mobile UI & instant multi-device presence
- [x] Brevo HTTPS email OTP delivery & OTP-verified password reset
- [ ] **TURN Relay Integration** — Guarantee WebRTC media traversal on strict symmetric carrier/corporate NATs
- [ ] **Multi-Workspace Switcher** — `workspace_memberships` join table so one verified email joins multiple organizations
- [ ] **Group Audio/Video Calls** — Mesh/SFU upgrade for multi-party rooms
- [ ] **Testcontainers Suite** — Automated CI integration tests against ephemeral PostgreSQL & Redis
- [ ] **Published k6 Benchmarks** — Recorded p95 latency & throughput comparing 1-node vs. 2-node cluster

---

<div align="center">

### Crafted with ☕ &amp; Java 21 by **[Omkumar Rajput](https://github.com/omkumar-rajput)**

[![GitHub](https://img.shields.io/badge/GitHub-omkumar--rajput-090a0d?style=for-the-badge&logo=github&logoColor=c9a96e)](https://github.com/omkumar-rajput)
[![Live App](https://img.shields.io/badge/Try_WARG_Live-c9a96e?style=for-the-badge&logo=sparkles&logoColor=090a0d)](https://omkumar-rajput.github.io/WARG/)

</div>
