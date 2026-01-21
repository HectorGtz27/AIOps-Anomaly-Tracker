# AIOps Frontend - React + TypeScript + Vite

Modern React frontend for the AIOps Anomaly Tracker platform. Built with React 19, TypeScript, Vite, and Tailwind CSS, providing an intuitive interface for incident management, AI-powered analytics, and interactive data visualization.

## 🚀 Features

- **Modern React 19** with TypeScript for type safety
- **Vite** for fast development and optimized builds
- **Tailwind CSS 4** for modern, responsive UI
- **Radix UI** components for accessible primitives
- **Recharts** for data visualization
- **Firebase Authentication** integration
- **AI Chat Interface** with natural language SQL queries
- **Real-time Dashboard** with customizable widgets
- **Incident Management** with AI-powered resolution
- **Post-Mortem Reports** with PDF export
- **E2E Testing** with Cypress

## 📋 Prerequisites

- Node.js 22.19.0+
- npm or yarn
- Firebase project configured
- Backend API running (see backend README)

## 🛠️ Installation

### 1. Install Dependencies

```bash
cd front
npm install
```

### 2. Environment Variables

Create a `.env` file in the `front/` directory:

```env
# API Configuration
VITE_API_URL=http://localhost:5000

# Firebase Configuration
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
```

## 🏃 Running the Application

### Development Server

```bash
npm run dev
```

The application will start on `http://localhost:5173` (or next available port)

### Production Build

```bash
npm run build
```

The built files will be in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

## 🧪 Testing

### Run E2E Tests with Cypress

```bash
# Open Cypress Test Runner
npm run cypress:open

# Run tests headlessly
npm run cypress:run

# Or use the test script
npm run test:e2e
```

### Test Coverage

E2E tests cover:
- **Login/Authentication** flows
- **Incident Management** (create, filter, resolve, escalate)
- **Chat Interface** (SQL queries, chart generation)
- **Post-Mortem** creation and export
- **Dashboard** interactions

## 📁 Project Structure

```
front/
├── src/
│   ├── api/                    # API client functions
│   │   ├── chat.ts
│   │   ├── dashboard.ts
│   │   ├── incidents.ts
│   │   ├── postMortem.ts
│   │   └── users.ts
│   ├── components/
│   │   ├── auth/               # Authentication components
│   │   ├── chatbox/            # Chat interface components
│   │   ├── dashboard/           # Dashboard widgets
│   │   ├── incidents/           # Incident management components
│   │   ├── postMortem/          # Post-mortem components
│   │   └── ui/                  # Reusable UI primitives
│   ├── contexts/
│   │   └── AuthContext.tsx      # Authentication context
│   ├── hooks/                   # Custom React hooks
│   ├── pages/                   # Main page components
│   │   ├── Dashboard.tsx
│   │   ├── Incidents.tsx
│   │   ├── PostMortem.tsx
│   │   └── Configuration.tsx
│   ├── routes/
│   │   └── Routes.tsx           # Route configuration
│   ├── services/
│   │   └── auth.ts              # Firebase auth service
│   ├── App.tsx                  # Root component
│   └── main.tsx                 # Application entry point
├── cypress/
│   ├── e2e/                     # E2E test files
│   └── support/                 # Cypress support files
├── public/                      # Static assets
├── vite.config.ts               # Vite configuration
└── package.json
```

## 🔐 Authentication

The frontend uses Firebase Authentication:

1. User logs in with email/password via Firebase
2. Receives Firebase ID token
3. Exchanges token for custom JWT from backend
4. Uses JWT for all API requests
5. Token stored in context and localStorage

### Protected Routes

- `/configuration` - Requires Administrator role (role_id = 1)
- All other routes require authentication

## 📊 Dashboard Features

- **Real-time Metrics** - Process time, FTP metrics, anomalies
- **Active Incidents Table** - Live incident monitoring
- **AI-Generated Charts** - Natural language chart creation
- **Customizable Layout** - Drag-and-drop widget arrangement
- **Chart Persistence** - Saved charts reload on page refresh

## 💬 Chat Interface

The chat interface allows users to:

- Ask questions in natural language
- Generate SQL queries automatically
- Create visualizations (bar, line, pie, radial charts)
- Save charts to dashboard
- View chat history
- Export data as tables

## 🐛 Incident Management

Features:

- **Incident List** with pagination and filters
- **Status Filtering** (Active, Working On, Closed)
- **Importance Filtering** (Critical, Moderate, Low)
- **AI-Powered Resolution** via agents
- **Incident Escalation**
- **Execution History** tracking
- **Post-Mortem Generation** for closed incidents

## 📄 Post-Mortem Reports

- **Automated Generation** using LLM
- **PDF Export** functionality
- **Incident Analysis**
- **Structured Format** with sections:
  - Summary
  - Timeline
  - Root Cause
  - Impact
  - Resolution
  - Prevention

## 🐳 Docker Deployment

### Build

```bash
docker build \
  --build-arg VITE_API_URL=$VITE_API_URL \
  --build-arg VITE_FIREBASE_API_KEY=$VITE_FIREBASE_API_KEY \
  --build-arg VITE_FIREBASE_AUTH_DOMAIN=$VITE_FIREBASE_AUTH_DOMAIN \
  --build-arg VITE_FIREBASE_PROJECT_ID=$VITE_FIREBASE_PROJECT_ID \
  --build-arg VITE_FIREBASE_STORAGE_BUCKET=$VITE_FIREBASE_STORAGE_BUCKET \
  --build-arg VITE_FIREBASE_MESSAGING_SENDER_ID=$VITE_FIREBASE_MESSAGING_SENDER_ID \
  --build-arg VITE_FIREBASE_APP_ID=$VITE_FIREBASE_APP_ID \
  -t aiops-frontend .
```

### Run

```bash
docker run -p 80:80 aiops-frontend
```

The application will be available on `http://localhost`


## 📝 Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run cypress:open` - Open Cypress test runner
- `npm run cypress:run` - Run Cypress tests headlessly
- `npm run test:e2e` - Alias for cypress:run

## 🔄 CI/CD

The frontend is deployed via Azure DevOps:

- **Build**: Docker image with environment variables
- **Deploy**: Nginx serves static files
- **Configuration**: Environment variables injected at build time
