# AIOps Anomaly Tracker

A comprehensive solution for monitoring and remediating anomalies and incidents in cloud-hosted servers using AI agents and Large Language Models (LLMs).

## 📋 Overview

AIOps Anomaly Tracker is an application that combines real-time monitoring, AI-powered incident resolution, and intelligent analytics to help teams proactively manage and resolve infrastructure issues. The platform leverages OpenAI's GPT models, LangChain, and Model Context Protocol (MCP) to provide natural language interactions with your data and automated incident remediation.

## 🏗️ Architecture

The project consists of two main components:

- **Backend** (`/back`): Flask REST API with PostgreSQL, Firebase authentication, and AI agent integration
- **Frontend** (`/front`): React 19 + TypeScript SPA with modern UI components and real-time dashboards

```
┌─────────────────┐
│   React Frontend │  ← User Interface
│   (TypeScript)   │
└────────┬────────┘
         │ HTTP/REST
┌────────▼────────┐
│  Flask Backend  │  ← API & Business Logic
│   (Python)      │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
┌───▼───┐ ┌──▼──────┐
│PostgreSQL│ │ Firebase │
│Database  │ │   Auth   │
└─────────┘ └──────────┘
```

## 📁 Project Structure

```
├── back/                    # Backend Flask API
│   ├── src/
│   │   ├── main.py         # Flask application entry point
│   │   ├── config/         # Configuration (Firebase, PostgreSQL)
│   │   ├── routes/         # API endpoints
│   │   ├── services/       # Business logic services
│   │   └── sql/            # Database migrations
│   ├── tests/              # Backend test suite
│   ├── gunicorn.sh         # Production startup script
│   └── Dockerfile          # Backend container
│
├── front/                   # Frontend React Application
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/          # Page components
│   │   ├── api/            # API client functions
│   │   ├── contexts/       # React contexts
│   │   └── hooks/         # Custom React hooks
│   ├── cypress/            # E2E tests
│   └── Dockerfile          # Frontend container
│
├── azure-pipelines-deploy.yml  # CI/CD deployment pipeline
├── azure-pipelines-pr.yml      # CI/CD PR pipeline
└── README.md                   # This file
```

## 📚 Documentation

- **[Backend README](back/README.md)**: Detailed backend documentation including API endpoints, database setup, and configuration
- **[Frontend README](front/README.md)**: Frontend documentation including component structure, testing, and deployment
