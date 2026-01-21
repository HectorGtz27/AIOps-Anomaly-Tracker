import { defineConfig } from 'cypress'

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    setupNodeEvents(on, config) {
      // implement node event listeners here
      // You can set environment variables here or via cypress.env.json
      // Example: config.env.API_URL = process.env.VITE_API_URL || 'http://127.0.0.1:5000'
      return config
    },
    supportFile: 'cypress/support/e2e.ts',
    specPattern: 'cypress/e2e/**/*.cy.{js,jsx,ts,tsx}',
    viewportWidth: 1280,
    viewportHeight: 720,
    video: true,
    screenshotOnRunFailure: true,
    defaultCommandTimeout: 300000, // 5 minutes for AI agent operations
    requestTimeout: 300000, // 5 minutes for API requests
    responseTimeout: 300000, // 5 minutes for API responses
    env: {
      // Default API URL - can be overridden via cypress.env.json or environment variables
      API_URL: 'http://127.0.0.1:5000'
    }
  },
})

