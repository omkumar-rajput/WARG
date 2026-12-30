# JAWAIS — Distributed Real-Time Chat & Presence Server

A production-style, multi-tenant real-time messaging backend built with **Java 21**, **Spring Boot 3**, **WebSockets (STOMP)**, **Redis (Pub/Sub + TTL Presence)**, **PostgreSQL**, **Nginx**, and **Docker**.

Designed for private organization workspaces (e.g., coaching institutes, schools, internal company teams) where every tenant's users, channels, DMs, and presence are strictly isolated.

## Architecture

```text
                        ┌──────────────────────┐
  Browser / WS Clients ─┤  Nginx Load Balancer │ (:8088)
                        │     (least_conn)     │
                        └───────┬──────┬───────┘
                                │      │
                 ┌──────────────┘      └──────────────┐
                 ▼                                      ▼
       ┌───────────────────┐                  ┌───────────────────┐
       │   app-1 (Java 21) │                  │   app-2 (Java 21) │
       │  Virtual Threads  │                  │  Virtual Threads  │
       └────┬─────────┬────┘                  └────┬─────────┬────┘
            │         │                            │         │
            │         └─────────► Redis ◄──────────┘         │
            │              (Pub/Sub + TTL Presence)          │
            └─────────────────► PostgreSQL ◄─────────────────┘
                        (Flyway + Composite Indexes)
```

## Key Engineering Highlights
- **Real-Time Messaging:** WebSockets + STOMP (`/ws`) with JWT authentication on the `CONNECT` frame and PostgreSQL membership checks on every `SUBSCRIBE`.
- **Horizontal Scaling:** 2+ stateless Spring Boot nodes behind Nginx using **Redis Pub/Sub** (`jawais:broadcast`) so users connected to different nodes communicate in real time.
- **Presence & Live UX:** Redis keys with `30s` TTLs auto-expire offline users without cron jobs; batched `MGET` online checks; ephemeral typing events (never hit Postgres); lean `conversation_reads` upserts.
- **Fast History Pagination:** Cursor-based pagination `(created_at DESC, id DESC)` backed by a composite PostgreSQL index — avoids slow `OFFSET` scans and eliminates duplicates with deterministic tie-breaking.
- **Multi-Tenant Security:** Stateless JWT carrying `orgId` + `role`, BCrypt password hashing, and org-scoped queries everywhere.
- **High Concurrency:** Java 21 **Virtual Threads** enabled via `spring.threads.virtual.enabled=true`.
- **Schema Reliability:** Versioned **Flyway** migrations (`V1`–`V3`) with Hibernate set to `validate`.

## Quick Start

### 1. Local Development (Postgres + Redis in Docker, Spring Boot locally)
```bash
docker compose up -d
cd backend && mvn spring-boot:run
```
Server starts on `http://localhost:8080`.

### 2. Full Distributed Cluster (2 Spring Boot Nodes + Nginx + Redis + Postgres)
```bash
docker compose --profile scale up --build -d
docker compose --profile scale ps
```
Nginx load-balances REST and WebSockets across `app-1` and `app-2` on `http://localhost:8088`.

### 3. Run Tests
```bash
cd backend && mvn test
```

### 4. Load Test (k6)
```bash
k6 run -e BASE_URL=http://localhost:8088 loadtest/chat-load-test.js
```

## REST & STOMP API Overview
| Type | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/organizations` | Public | Create a tenant workspace |
| `GET` | `/api/organizations/{slug}` | Public | Lookup workspace metadata |
| `POST` | `/api/auth/register` | Public | Register user (first user = `ADMIN`) |
| `POST` | `/api/auth/login` | Public | Authenticate & receive JWT |
| `GET` | `/api/users/me` | Bearer | Current user profile |
| `GET` | `/api/users` | Bearer | List members in caller's organization |
| `POST` | `/api/conversations` | Bearer | Create `DIRECT` or `GROUP` chat |
| `GET` | `/api/conversations` | Bearer | List caller's conversations |
| `POST` | `/api/conversations/{id}/messages` | Bearer | Persist & broadcast message |
| `GET` | `/api/conversations/{id}/messages?cursor=&limit=` | Bearer | Cursor-paginated history |
| `POST` | `/api/presence/heartbeat` | Bearer | Refresh 30s Redis online TTL |
| `GET` | `/api/presence/online` | Bearer | Online user IDs in organization |
| `STOMP` | `/app/conversations/{id}/send` | JWT | Send live message |
| `STOMP` | `/app/conversations/{id}/typing` | JWT | Broadcast typing indicator |
| `STOMP` | `/app/conversations/{id}/read` | JWT | Update & broadcast read receipt |
