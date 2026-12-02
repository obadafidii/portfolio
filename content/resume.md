# David Dada

Backend & Systems Engineer · Distributed Systems, Go & Compilers

## CONTACT

- linkedin: [linkedin.com/in/obadafidi](https://www.linkedin.com/in/obadafidi)
- github: [github.com/obadafidii](https://github.com/obadafidii)
- site: [obadafidi.me](https://www.obadafidi.me/)
- email: davidtofunmidada@gmail.com
- location: Lagos · Remote (Global / US)

## SUMMARY

Backend and systems engineer with 4+ years shipping high-throughput, low-latency systems in fintech, blockchain, and SaaS environments. Deep expertise in Go and Node.js/TypeScript, with Rust for trading infrastructure, distributed data pipelines, and cloud-native infrastructure (Kubernetes, Docker, AWS/GCP). Track record of cutting processing latency by 70%, scaling architectures by 76%, and securing production platforms end-to-end, from OAuth providers to Kubernetes-deployed trading infrastructure. Builds systems from first principles: a heterogeneous CPU/GPU compiler in Zig on LLVM, merged upstream contributions to LLVM and Modular's Mojo toolchain, and a sharded key-value database and cache server in Go.

## TECHNICAL SKILLS

- Languages: Go, TypeScript/Node.js, Rust, Zig, C++, Mojo, JavaScript, PHP
- Compilers: LLVM, MLIR, Apple Metal, LLVM libc, Language Server Protocol
- Frameworks: Gin, Fiber, Express.js, NestJS, Next.js, Laravel
- Data & Messaging: PostgreSQL, MySQL, MongoDB, ClickHouse, TimescaleDB, Redis, Kafka, RabbitMQ, gRPC, GraphQL, Typesense
- Infrastructure: Kubernetes, Docker, Terraform, ArgoCD/Helm, GitHub Actions, Prometheus, Grafana
- Cloud: AWS (S3, EC2, IAM, RDS, Redshift, SQS), GCP (Compute Engine), Azure, Digital Ocean
- AI Tooling: Claude, Codex for AI-assisted engineering workflows

## PROFESSIONAL EXPERIENCE

### Golang Engineer | Mar 2026 – Present

_Satsio · United Kingdom (Remote)_

- Designing and building perps-service, a Rust service for USDT-margined perpetual futures, starting with a per-second BTC/USDT index price weighted across Binance, OKX, Bybit, Gate and KuCoin with per-pair configurable weights.
- Built the index pricing dashboard in Next.js for operators and traders, streaming live per-exchange prices, trade charts and the index price over WebSocket every second and flagging unavailable providers.
- Designed an administrative portal for matching-engine management on a live trading platform, giving operators real-time control over exchange operations.
- Built a geolocation-based access control service to enforce regional compliance across platform features.
- Hardened authentication and the browser surface: improved Google Authenticator (2FA), moved Google OAuth to a server-side flow to close client-side token exposure, and replaced `unsafe-inline` in the Content Security Policy with per-request nonces plus a Permissions-Policy header.
- Designed a role-based permission system securing the admin portal against privilege escalation.
- Owned Kubernetes deployments end-to-end using Helm charts and ArgoCD for GitOps-driven releases.

### Senior Golang Engineer | Nov 2025 – Mar 2026

_Jobited · Germany (Remote)_

- Built a full-stack job board (Go, Next.js, PostgreSQL) supporting both anonymous and authenticated company job postings.
- Implemented dual-stack authentication: Web2 OAuth (Google, GitHub) and Web3 wallet login (Phantom, MetaMask).
- Designed an administrative approval/rejection pipeline for job listings and shipped the Next.js frontend, deployed on Vercel.
- Containerized and deployed the backend on Digital Ocean behind a Caddy reverse proxy for TLS termination, caching, and security.

### Mid-Level Backend & Data Engineer (Blockchain) | Jan 2025 – Jun 2025

_Terrace · United States (Remote)_

- Architected a decentralized, cross-chain data ingestion pipeline transforming daily Solana market pool data into order books and trading metrics.
- Built wallet balance synchronization services reconciling on-chain and off-chain state for users, with gRPC services for ledger and balance-sheet data.
- Implemented a finite-state-machine trade engine to guarantee safe, deterministic trade execution.
- Integrated TimescaleDB and Redis for real-time and historical analytics, cutting end-to-end processing latency by 70% while sustaining 99.9% trading-insight accuracy.
- Engineered order-book construction from Solana CLMM/AMM pools and led execution infrastructure for Solana trades using Bloxroute, optimizing for security and low latency.
- Built a blockchain security microservice on the GoPlus API to detect and blacklist malicious tokens in real time, with WebSocket-based risk alerts for DeFi protection.
- Paired with peers to raise ETL ingestion throughput for Solana markets by 70%+, with service health tracked in Prometheus and Grafana.

### Backend Engineer | Aug 2023 – Jan 2025

_Udux_

- Built an ETL pipeline migrating PostgreSQL to MongoDB with advanced transformations, lifting data quality by 89% with zero data loss.
- Redesigned the server architecture, improving scalability by 76% while reducing downtime under high workloads.
- Integrated Stripe and Paystack payment gateways, streamlining transaction throughput by 50%.
- Led development of a custom OAuth 2.0 provider enabling secure SSO across external services, in close collaboration with cross-functional teams.

### Lead Backend & DevOps Engineer (Contract) | May 2024 – Jul 2024

_Curaboard_

- Led a zero-downtime domain migration ("Wishpo" → "Curaboard") via GoDaddy DNS and AWS Amplify, restoring full access within 24 hours.
- Provisioned SSL certificates across the stack, achieving a fully encrypted data path and eliminating unsecured endpoints.

### Lead Backend Engineer | Feb 2023 – Mar 2024

_SlideScribeAI (Microsoft ADC)_

- Built multi-source extraction pipelines (audio + documents) using Azure Document Intelligence, generating contextual notes at 70% accuracy to power faster information retrieval.
- Shipped AI-driven slide generation with Azure OpenAI, improving output slide quality by 60%.
- Led localization of educational content into three Nigerian indigenous languages and shipped a Firebase Notification system, lifting platform event interactions by 73%.

## COMPILERS & OPEN SOURCE

### HTO _(Zig, LLVM, Apple Metal · B.Sc. thesis)_

- Designed and built a compiler-driven DSL for heterogeneous CPU-GPU task scheduling, with task-level constructs, explicit device placement, an LLVM CPU backend, an Apple Metal GPU backend, and a runtime that loads and executes LLVM-compiled pipelines ([eagle-lang/hto](https://github.com/eagle-lang/hto)).
- Implemented eight scheduling policies (CPU-only, GPU-only, threshold, cost-based, guarded-cost, locality-aware, HEFT, CPOP) driven by hardware calibration, evaluated on Apple M4 Pro with LLVM 21.

### LLVM _(C++, upstream contributions)_

- Merged: implemented a file-mode class and helper functions for opened files in LLVM libc ([#220906](https://github.com/llvm/llvm-project/pull/220906)).
- In review: InstCombine reassociation fix ([#239837](https://github.com/llvm/llvm-project/pull/239837)).
- In review: flush stdout on normal program exit in LLVM libc ([#227143](https://github.com/llvm/llvm-project/pull/227143)).

### Modular / Mojo _(Mojo, C++, upstream contributions)_

- Merged: fixed a mojo-lsp-server abort on `textDocument/completion` and added a regression test ([#7590](https://github.com/modular/modular/pull/7590)).
- Merged: stdlib temporary-directory cleanup when it contains symlinks ([#7806](https://github.com/modular/modular/pull/7806)).
- Merged: string-literal comparison test for non-static origins ([#7532](https://github.com/modular/modular/pull/7532)).
- In review: clearer closure type error in the Mojo compiler when `thin` is not passed ([#7789](https://github.com/modular/modular/pull/7789)).
- In review: reworked `assert_raises` API and implementation in the stdlib ([#7698](https://github.com/modular/modular/pull/7698)).

### mojols _(Mojo language server, in progress)_

- Building a Mojo language server for Zed and CLion on top of Modular's mojo-lsp-server, adding indexing and crash resilience ([obadafidii/mojols](https://github.com/obadafidii/mojols)).

### Emmy PTX Hackathon _(2026)_

- Merged kernelc code cleanup, typing edge-case fixes and portable tests ([#4](https://github.com/mrbahrani/emmy-hackathon-2026/pull/4)).

## SELECTED PROJECTS

### KvShard _(Go, distributed systems)_

- Built a natively sharded, shared-nothing key-value database with an optional write-ahead log (WAL) supporting crash recovery and WAL rotation.

### Minired _(Go, RESP, Docker)_

- Built a high-performance concurrent cache server with RESP protocol and Pub/Sub support, queued-command transactions, and persistent storage across multi-cluster deployments.

### Orchestra _(Go, Gin)_

- Architected a workload orchestration system from scratch, including a Gin-based API server and worker-node monitoring/profiling via pprof and the Linux proc filesystem.

### DiceDB _(open-source contribution, Go)_

- Built and optimized the HTTP server test suite, ensuring full RESP command coverage and independent startup from the RESP server during tests ([#1220](https://github.com/dicedb/dicedb/pull/1220)).

## EDUCATION

### University of Lagos, B.Sc. Computer Science | Lagos · 2026

<!-- synced from resume.pdf on 2026-12-01 -->
