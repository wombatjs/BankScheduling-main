# BankScheduling

This repository contains a Vite React frontend and a Spring Boot backend for a bank appointment scheduler.

## Prerequisites

- Node.js 20+ and npm
- Java 17+
- Maven 3.9+

## Quick Start

### Windows shortcut

If Node, Java, and Maven are already installed and available on your `PATH`, this command starts the Spring Boot backend in a new PowerShell window and then launches the Vite frontend:

```powershell
npm run dev:windows
```

### Manual startup

1. Install frontend dependencies:

```powershell
npm ci
```

2. Start the Spring Boot backend on `http://localhost:8080`:

```powershell
npm run dev:backend
```

3. In a second terminal, start the frontend on `http://localhost:5173`:

```powershell
npm run dev:frontend
```

The Vite dev server proxies `/api` and `/h2-console` to the backend during local development.

## Useful Commands

```powershell
npm run check
npm run build
npm run build:backend
```

## Notes

- Creating or cancelling appointments requires the Spring Boot backend to be running.
- When the backend is unavailable, the frontend falls back to demo data for the read-only screens so you can still preview the UI.
- If your backend is hosted somewhere other than `http://localhost:8080`, copy [`.env.example`](/C:/Users/yeete/Downloads/BankScheduling-main/BankScheduling-main/.env.example) to `.env` and set `VITE_API_BASE_URL`.

Backend-specific details are in [`README-SPRING-BOOT.md`](/C:/Users/yeete/Downloads/BankScheduling-main/BankScheduling-main/README-SPRING-BOOT.md).
