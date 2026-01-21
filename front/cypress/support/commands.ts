/// <reference types="cypress" />

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Custom command to login via Firebase authentication
       * @example cy.login('user@example.com', 'password123')
       */
      login(email: string, password: string): Chainable<void>
      
      /**
       * Custom command to wait for incidents list to load
       * @example cy.waitForIncidentsList()
       */
      waitForIncidentsList(): Chainable<void>
      
      /**
       * Custom command to navigate to incidents page
       * @example cy.navigateToIncidents()
       */
      navigateToIncidents(): Chainable<void>
      
      /**
       * Custom command to logout user
       * @example cy.logout()
       */
      logout(): Chainable<void>

      /** POST-MORTEM */
      /**
       * Navigate to Postmortem page
       * @example cy.navigateToPostmortem()
       */
      navigateToPostmortem(): Chainable<void>;
    }
  }
}

// Login command - handles Firebase authentication
Cypress.Commands.add('login', (email: string, password: string) => {
  cy.visit('/')
  
  // Wait for login form to appear
  cy.get('input[type="email"]', { timeout: 10000 }).should('be.visible')
  
  // Fill in credentials
  cy.get('input[type="email"]').type(email)
  cy.get('input[type="password"]').type(password)
  
  // Submit form
  cy.get('button[type="submit"]').click()
  
  // Wait for navigation to dashboard or main app
  cy.url({ timeout: 15000 }).should('not.include', '/login')
  
  // Wait for auth token to be set in localStorage
  cy.window().its('localStorage').should('have.property', 'aiops_jwt_token')
})



// Wait for incidents list to load
Cypress.Commands.add('waitForIncidentsList', () => {
  // Wait for loading skeleton to disappear or incidents to appear
  cy.get('[data-testid="incident-list"]', { timeout: 10000 }).should('exist')
  // Wait a bit more for any animations
  cy.wait(500)
})

// Navigate to incidents page
Cypress.Commands.add('navigateToIncidents', () => {
  cy.visit('/incidents')
  cy.waitForIncidentsList()
})

// Navigate to Postmortem
Cypress.Commands.add("navigateToPostmortem", () => {
  cy.visit("/post-mortem");

  cy.contains(/Generate a New Post-Mortem/i, { timeout: 10000 }).should("be.visible");

  cy.contains("button", /Select an Incident|Selecciona un incidente/i, {
    timeout: 10000,
  }).should("be.visible");

  cy.wait(300);
});

// Logout command - handles user logout
Cypress.Commands.add('logout', () => {
  // Click on the logout button in the sidebar
  cy.contains('button', 'Sign Out', { timeout: 5000 }).click()
  
  // Wait for logout to complete and redirect to login page
  cy.url({ timeout: 10000 }).should('include', '/')
  
  // Verify JWT token is removed from localStorage
  cy.window().its('localStorage').should('not.have.property', 'aiops_jwt_token')
})

export {}

