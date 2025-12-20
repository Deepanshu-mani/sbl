# 🔍 AI-Powered Website Q&A

> **[📺 Demo Video](https://www.loom.com/share/bf92ff3af87a45998810cbfc7dff97f8)** - See the application in action!

Ask questions about any website and get AI-powered answers through intelligent web scraping.

## 🚀 Quick Start

### Prerequisites

- Node.js >= 18
- pnpm >= 9.0.0
- PostgreSQL database
- Redis server
- Google AI API key (free at [ai.google.dev](https://ai.google.dev))

### Setup

1. **Install dependencies**

   ```bash
   pnpm install
   ```

2. **Configure environment**

   ```bash
   cp .env.example .env
   # Edit .env with your credentials
   ```

3. **Setup database**

   ```bash
   cd packages/db
   pnpm db:push
   ```

4. **Start all services**

   ```bash
   pnpm dev
   ```

   This starts:
   - Frontend: http://localhost:3000
   - API: http://localhost:4000
   - Worker: Background processing

## 🐳 Docker Setup

### Quick Start with Docker

1. **Set your Google AI API key**

   ```bash
   export GOOGLE_AI_API_KEY=your_key_here
   ```

2. **Start all services**

   ```bash
   docker-compose up -d
   ```

3. **Initialize database**

   ```bash
   docker-compose exec api sh -c "cd /app/packages/db && npx drizzle-kit push"
   ```

4. **Access the app**
   - Frontend: http://localhost:3000
   - API: http://localhost:4000

### Docker Commands

```bash
# Start services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Rebuild after code changes
docker-compose up -d --build

# Remove all data
docker-compose down -v
```

## 🏗️ Architecture

**Turborepo Monorepo** with:

### Apps

- `apps/web` - Next.js 15 frontend with TanStack Query
- `apps/api` - Express.js REST API
- `apps/worker` - BullMQ background worker

### Packages

- `packages/db` - Drizzle ORM + PostgreSQL
- `packages/queue` - BullMQ configuration
- `packages/scrapper` - Playwright web scraping
- `packages/ai` - Google Gemini AI integration

## 🛠️ Tech Stack

- **Frontend:** Next.js 15, React 19, TanStack Query
- **Backend:** Express.js, TypeScript
- **Database:** PostgreSQL, Drizzle ORM
- **Queue:** BullMQ, Redis
- **Scraping:** Playwright
- **AI:** Google Gemini (gemini-2.5-flash)
- **Monorepo:** Turborepo, pnpm workspaces
- **Deployment:** Docker, docker-compose

## ✨ Features

- 🌐 Robust web scraping with 4-tier extraction strategy
- 🤖 AI-powered answers using Google's Gemini 2.5 Flash
- ⚡ Async background processing with BullMQ
- 📊 Real-time status updates
- 💾 PostgreSQL persistence
- 🎨 Modern, responsive UI
- 🐳 Docker containerization

## 📖 Usage

1. Open http://localhost:3000
2. Enter a website URL
3. Ask a question about the website
4. Submit and watch real-time processing
5. Get your AI-generated answer

## 🔧 Available Commands

```bash
pnpm dev          # Start all services
pnpm build        # Build for production
pnpm lint         # Lint all packages
pnpm format       # Format code
```

### Database Commands

```bash
cd packages/db
pnpm db:push      # Push schema to database
pnpm db:studio    # Open Drizzle Studio
```

## 📁 Project Structure

```
sbl/
├── apps/
│   ├── api/          # Express API
│   ├── web/          # Next.js frontend
│   └── worker/       # BullMQ worker
├── packages/
│   ├── ai/           # AI integration
│   ├── db/           # Database layer
│   ├── queue/        # Queue config
│   └── scrapper/     # Web scraping
├── docker-compose.yml
└── .env.example      # Environment template
```

## 🔒 Environment Variables

Required in `.env`:

```env
DATABASE_URL=postgresql://...
REDIS_URL=rediss://...
GOOGLE_AI_API_KEY=your_key_here
```

## 🐛 Troubleshooting

**Connection errors?**

- Ensure PostgreSQL and Redis are running
- Check your `.env` credentials

**Worker not processing?**

- Verify Redis connection
- Check GOOGLE_AI_API_KEY is valid

**Playwright errors?**

- Run `npx playwright install`

**Docker issues?**

- Ensure Docker is running
- Check logs: `docker-compose logs -f`

## 📝 License

ISC
