# AIOps Backend - Flask API

Backend API for the AIOps Anomaly Tracker platform. Built with Python/Flask, providing REST APIs for incident management, AI-powered remediation, dashboard analytics, and chat-based data visualization.

## 🚀 Features

- **RESTful API** with Flask and async operations
- **PostgreSQL Database** with connection pooling for Azure Cosmos DB
- **AI-Powered Incident Remediation** using LangChain, OpenAI, and MCP (Model Context Protocol)
- **Firebase Authentication** with custom JWT tokens
- **Role-Based Access Control (RBAC)** with secure middleware
- **Natural Language SQL Queries** via AI chat interface
- **Automated Post-Mortem Generation** using LLMs
- **Real-time Dashboard Metrics** and analytics
- **Docker Support** for containerized deployment
- **Azure DevOps CI/CD** integration

## 📋 Prerequisites

- Python 3.12+
- PostgreSQL database (or Azure Cosmos DB for PostgreSQL)
- Node.js 18+ (for MCP tools)
- Firebase project with service account credentials
- OpenAI API key (or compatible API)

## 🛠️ Installation

### 1. Clone the repository

```bash
cd back
```

### 2. Install Python dependencies

```bash
pip install -r src/requirements.txt
```

### 3. Install Node.js dependencies (for MCP tools)

```bash
cd src
npm install
cd ..
```

### 4. Environment Variables

Create a `.env` file in the `back/` directory with the following variables:

```env
# Database Configuration
DB_HOST=your-postgres-host
DB_PORT=5432
DB_NAME=your-database-name
DB_USER=your-database-user
DB_PASSWORD=your-database-password
DB_SSLMODE=require

# Connection Pool Configuration (optional)
DB_POOL_MIN=2
DB_POOL_MAX=10

# Firebase Configuration
FIREBASE_SERVICE_ACCOUNT_KEY={"type":"service_account","project_id":"..."}
# OR provide path to service account JSON file:
# FIREBASE_SERVICE_ACCOUNT_KEY=/path/to/serviceAccountKey.json

# JWT Configuration
JWT_SECRET_KEY=your-secret-jwt-key-change-this

# OpenAI Configuration
OPEN_AI_KEY=your-openai-api-key
OPEN_AI_BASE_URL=https://api.openai.com/v1

# Optional: Logging Endpoint
LOGGING_ENDPOINT=https://your-logging-endpoint.com
APP_ID=your-app-id
API_KEY=your-api-key

# Slack Integration (optional, for MCP)
SLACK_BOT_TOKEN=your-slack-bot-token
SLACK_TEAM_ID=your-slack-team-id
SLACK_MCP_ADD_MESSAGE_TOOL=true

# CORS Configuration (required for frontend access)
# Comma-separated list of allowed origins
# Development example:
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
# Production example:
# CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
# WARNING: Using '*' is only allowed in FLASK_ENV=development mode

# Rate Limiting uses in-memory storage by default (no configuration needed)
```


## 🏃 Running the Application

### Local Development

#### Option 1: Using Flask CLI

```bash
cd src
flask --app main.py run
```

#### Option 2: Using Python directly

```bash
cd src
python main.py
```

The server will start on `http://localhost:5000`

### Production with Gunicorn

#### Using the startup script:

```bash
cd back
bash gunicorn.sh
```

#### Manual Gunicorn:

```bash
cd back
gunicorn -c gunicorn.conf.py src.main:app
```

The server will start on `http://0.0.0.0:8000`

### Docker

#### Build the image:

```bash
docker build -t aiops-flask-backend .
```

#### Run the container:

```bash
docker run -p 8000:8000 \
  -e DB_HOST="your-db-host" \
  -e DB_PORT="5432" \
  -e DB_NAME="your-db-name" \
  -e DB_USER="your-db-user" \
  -e DB_PASSWORD="your-db-password" \
  -e DB_SSLMODE="require" \
  -e FIREBASE_SERVICE_ACCOUNT_KEY="..." \
  -e JWT_SECRET_KEY="..." \
  -e OPEN_AI_KEY="..." \
  -e OPEN_AI_BASE_URL="https://api.openai.com/v1" \
  aiops-flask-backend
```

## 📁 Project Structure

```
back/
├── src/
│   ├── main.py                 # Flask application entry point
│   ├── config/
│   │   ├── firebase.py         # Firebase auth & JWT configuration
│   │   └── postgre.py          # Database connection & pooling
│   ├── routes/
│   │   ├── chat.py             # Chat API with natural language SQL
│   │   ├── dashboard.py        # Dashboard metrics & charts API
│   │   ├── incidents.py       # Incident management API
│   │   ├── incidents_agent.py  # AI agent execution API
│   │   ├── login.py            # Authentication & user management
│   │   └── post_mortem.py      # Post-mortem generation API
│   ├── services/
│   │   ├── firebase.py         # Firebase authentication service
│   │   └── mcp_client_chat.py  # MCP client for chat
│   ├── sql/                     # Database migration files
│   └── requirements.txt
├── gunicorn.sh                  # Production startup script
├── gunicorn.conf.py             # Gunicorn configuration
└── Dockerfile
```

## 🔌 API Endpoints

### Authentication (`/auth`)

#### Core Authentication
- `POST /auth/login` - Authenticate with Firebase token, receive JWT
- `POST /auth/refresh` - Refresh JWT token
- `GET /auth/verify` - Verify token validity
- `GET /auth/profile` - Get user profile with roles
- `POST /auth/logout` - Logout user
- `GET /auth/health` - Health check for authentication service

#### User Management (Administrator Only)
- `GET /auth/users` - Get all users with their roles
- `POST /auth/users` - Create a new user
- `PUT /auth/users/<user_id>/role` - Update a user's role
- `DELETE /auth/users/<user_id>` - Delete a user
- `GET /auth/roles` - Get all available roles

### Dashboard (`/dashboard`)

- `GET /dashboard/main-metrics` - Get main dashboard metrics
- `GET /dashboard/anomalies-by-metric` - Get anomaly statistics
- `GET /dashboard/process-time` - Get process time metrics
- `GET /dashboard/active-incidents` - Get active incidents list
- `GET /dashboard/charts` - Get user's saved charts
- `POST /dashboard/charts` - Save AI-generated chart
- `DELETE /dashboard/charts/<id>` - Delete saved chart

### Incidents (`/incidents`)

- `GET /incidents/list` - Get paginated incidents with filters
- `GET /incidents/<id>` - Get incident details
- `GET /incidents/status-counts` - Get incident counts by status
- `PUT /incidents/<id>/status` - Update incident status
- `GET /incidents/health` - Health check endpoint
- `GET /incidents/test-connection` - Test database connection

### Incidents Agent (`/incidents_agent`)

- `POST /incidents_agent/run-agent` - Execute AI agent for incident resolution
- `GET /incidents_agent/executions/<incident_id>` - Get agent execution history

### Chat (`/chat`)

- `POST /chat/call-chat` - Natural language to SQL/Chart generation
- `POST /chat/conversations` - Create new conversation
- `GET /chat/conversations` - Get user's conversations
- `GET /chat/messages/<conversation_id>` - Get conversation messages
- `POST /chat/messages` - Save chat messages

### Post-Mortem (`/postmortem`)

- `GET /postmortem/closed-incidents` - Get closed incidents for post-mortem
- `GET /postmortem/check/<incident_id>` - Check if incident can have post-mortem
- `POST /postmortem/generate/<incident_id>` - Generate post-mortem draft
- `POST /postmortem/save` - Save post-mortem report
- `GET /postmortem/list` - List all post-mortems


## 🧪 Testing

### Run Tests

```bash
cd back
python -m pytest tests/ -v
```

### Run Specific Tests

```bash
# Run specific test file
python -m pytest tests/test_incidents.py -v

# Run with coverage
python -m pytest tests/ --cov=src --cov-report=html

# Run specific test class
python -m pytest tests/test_incidents.py::TestIncidentsHealth -v
```

### Test Structure

The test suite includes:

- **`test_main.py`** - Main application endpoints (root, health)
- **`test_incidents.py`** - Incident management endpoints
- **`test_auth.py`** - Authentication and user management endpoints
- **`test_dashboard.py`** - Dashboard metrics and charts endpoints
- **`test_incidents_agent.py`** - AI agent execution endpoints
- **`conftest.py`** - Shared fixtures and test configuration

## 🐳 Docker Deployment

### Build

```bash
docker build -t aiops-flask-backend .
```

### Run with Environment Variables

```bash
docker run -d -p 8000:8000 \
  --env-file .env \
  aiops-flask-backend
```

## 📊 Database Connection Pooling

The application uses `psycopg2.pool.ThreadedConnectionPool` for efficient database connection management:

- **Min Connections**: 2 (configurable via `DB_POOL_MIN`)
- **Max Connections**: 10 (configurable via `DB_POOL_MAX`)
- **Thread-Safe**: Suitable for Gunicorn multi-worker deployments

## 🔧 Configuration

### Gunicorn Configuration

Edit `gunicorn.conf.py`:

```python
bind = "0.0.0.0:8000"
workers = 2
timeout = 60
preload = True
```

### Connection Pool Settings

Set in `.env`:

```env
DB_POOL_MIN=2    # Minimum connections
DB_POOL_MAX=10   # Maximum connections
```


## 🛡️ Rate Limiting

The API implements rate limiting to prevent abuse and ensure fair usage:

### Default Limits
- **Global**: 200 requests per day, 50 requests per hour per IP address
- **Login endpoint**: 5 requests per minute (prevents brute force attacks)
- **Token refresh**: 10 requests per minute
- **Token verify**: 30 requests per minute
- **Chat/AI queries**: 20 requests per minute (prevents API abuse)
- **Agent execution**: 10 requests per minute (prevents resource exhaustion)

### Rate Limit Headers

Responses include rate limit headers:
- `X-RateLimit-Limit`: Maximum requests allowed
- `X-RateLimit-Remaining`: Remaining requests in current window
- `X-RateLimit-Reset`: Time when the rate limit resets

When rate limit is exceeded, the API returns `429 Too Many Requests` with a JSON error message.

## 📝 Development Notes

- **Async Operations**: Uses `asyncio` for MCP agent execution
- **Error Handling**: Comprehensive try/except blocks with proper error responses
- **Logging**: Uses print statements (consider migrating to Python logging module)
- **SQL Migrations**: All schema changes should be in `src/sql/` directory
- **Rate Limiting**: Configured to prevent abuse and ensure fair API usage

## 🔄 CI/CD

The project uses Azure DevOps pipelines:

- **Build**: Docker image build and push to ACR
- **Deploy**: Automated deployment to Azure Container Apps
- **Configuration**: Branch-based variable groups (dev/test/main)

See `azure-pipelines-deploy.yml` for pipeline configuration.

## 📚 Dependencies

Key dependencies:

- `flask==3.1.2` - Web framework
- `flask-cors==6.0.1` - CORS support
- `flask-limiter==3.5.0` - Rate limiting
- `psycopg2-binary==2.9.9` - PostgreSQL adapter
- `firebase-admin==6.5.0` - Firebase Admin SDK
- `langchain==0.3.27` - LLM framework
- `mcp-use==1.3.11` - Model Context Protocol
- `gunicorn==23.0.0` - WSGI HTTP server

See `src/requirements.txt` for complete list.
