
## 🏗️ System Architecture

> Architecture visualization of the Nheb Panha Skills Registry,
> CLI, Portfolio and AI Coding Agents.

```mermaid
flowchart TD
    GH["🐙 GitHub Repository<br/>panhanheb/myskill"]
    SK["📁 Skills / SKILL.md"]
    CI["⚙️ GitHub Actions"]
    REG["📦 Registry / skills.json"]
    CLI["💻 panha-skills CLI"]
    WEB["🌐 Nuxt 4 Portfolio"]
    API["⚡ Registry API"]
    CACHE["🔄 Snapshot Cache"]
    DB[("🗄️ SQLite / D1")]
    AGENT["🤖 AI Coding Agents"]
    USER["👨‍💻 Developer"]
    DASH["📊 Dashboard / Admin"]

    GH --> SK
    SK e1@--> CI
    CI e2@--> REG
    REG e3@--> CLI
    REG e4@--> WEB
    GH e5@-->|Webhook| API
    WEB --> API
    API e6@<--> CACHE
    API e7@<--> DB
    CLI e8@-->|Install + SHA-256| AGENT
    CLI e9@-->|Telemetry / Sync| API
    USER --> CLI
    USER --> WEB
    WEB --> DASH
    DASH --> API

    %% Node styles
    classDef github fill:#161b22,stroke:#8b949e,color:#fff
    classDef frontend fill:#052e25,stroke:#00dc82,color:#fff
    classDef backend fill:#172554,stroke:#60a5fa,color:#fff
    classDef database fill:#2e1065,stroke:#a78bfa,color:#fff
    classDef tools fill:#431407,stroke:#fb923c,color:#fff

    %% Animation
    classDef animate stroke:#00dc82,stroke-width:2px,stroke-dasharray:9\,5,animation:dash 1.5s linear infinite

    class GH,SK,CI,REG github
    class WEB,DASH frontend
    class API,CACHE backend
    class DB database
    class CLI,AGENT,USER tools
    class e1,e2,e3,e4,e5,e6,e7,e8,e9 animate
```

### ⚙️ System Components

| Component | Technology | Responsibility |
|---|---|---|
| Source Control | GitHub | Skills source of truth |
| CI/CD | GitHub Actions | Validation and registry generation |
| CLI | Node.js / TypeScript | Skill installation and updates |
| Frontend | Nuxt 4 / Vue 3 | Skills marketplace |
| Backend | Nitro | Registry API and authentication |
| Cache | Nitro Storage | Registry snapshot caching |
| Database | SQLite / D1 | Persistent application data |
| AI Agents | Agent Skills | Installed skill instructions |

### ✨ Architecture Features

- Automated skill discovery
- Animated system relationships
- GitHub webhook integration
- Registry index generation
- SHA-256 checksum verification
- CLI installation and synchronization
- Snapshot caching
- Secure authentication
- Multi-platform deployment

> Animated connections illustrate system data flow.
> They do not represent actual live production traffic.
