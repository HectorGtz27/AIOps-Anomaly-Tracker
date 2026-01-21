/// <reference types="cypress" />

// TEST (TC016) - ESCALAR INCIDENTE
describe('Escalar Incidente Feature', () => {
  const TEST_EMAIL = 'testUser@gmail.com'
  const TEST_PASSWORD = 'hola123'
  
  beforeEach(() => {
    // Login before each test
    cy.login(TEST_EMAIL, TEST_PASSWORD)
  })
  
  it('should escalate incident to Slack and display the output', () => {
    cy.log('Starting test: Escalar Incidente')
    
    // Navigate to incidents page
    cy.navigateToIncidents()
    cy.log('Navigated to incidents page')
    
    // Wait for incidents list and filters to load
    cy.get('[data-testid="incident-list"]', { timeout: 10000 }).should('exist')
    cy.get('[data-testid="incident-filters-card"]', { timeout: 10000 }).should('be.visible')
    cy.log('Incident list and filters are visible')
    
    // Filter by "Active" status using the status filter
    cy.log('Filtering incidents by Active status...')
    cy.get('[data-testid="status-filter-active"]', { timeout: 5000 })
      .should('be.visible')
      .click()
      .then(() => {
        cy.log('Clicked Active status filter')
      })
    
    // Wait for the filter to apply
    cy.wait(2000)
    cy.log('Waited for filter to apply')
    
    // Verify Active filter is active
    cy.get('[data-testid="status-filter-active"]', { timeout: 5000 })
      .should('have.class', 'ring-2')
      .then(() => {
        cy.log('Active status filter is active')
      })
    
    // Verify active filters summary shows the filter
    cy.get('[data-testid="active-filter-status"]', { timeout: 5000 })
      .should('be.visible')
      .should('contain', 'Estado: Active')
      .then(() => {
        cy.log('Active filter badge is visible')
      })
    
    // Verify incidents list shows only Active incidents
    cy.get('[data-testid="incident-list"]', { timeout: 10000 })
      .should('exist')
      .find('[class*="cursor-pointer"]')
      .should('have.length.at.least', 1)
      .then(($cards) => {
        cy.log(`Found ${$cards.length} Active incident(s)`)
      })
    
    // Select the first Active incident from the filtered list
    cy.log('Selecting first Active incident from filtered list...')
    cy.get('[data-testid="incident-list"]', { timeout: 10000 })
      .find('[class*="cursor-pointer"]')
      .first()
      .click({ force: true })
      .then(() => {
        cy.log('Clicked on first Active incident')
      })
    
    // Wait for incident details panel to load
    cy.wait(3000)
    cy.log('Waited 3 seconds for incident details to load')
    
    // Get the incident ID for verification
    cy.get('[data-testid="incident-status-badge"]')
      .parent()
      .parent()
      .find('h3, h2, .text-xl')
      .first()
      .invoke('text')
      .then((incidentTitle) => {
        const finalTitle = incidentTitle.trim()
        cy.log(`Selected incident: ${finalTitle}`)
        console.log(`Testing incident: ${finalTitle}`)
        
        // Verify incident is selected and visible in the details panel
        cy.contains(finalTitle, { timeout: 10000 }).should('be.visible')
        cy.log(`${finalTitle} is visible in the details panel`)
        
        // Verify status is Active
        cy.get('[data-testid="incident-status-badge"]', { timeout: 5000 })
          .should('contain', 'Active')
          .then(() => {
            cy.log('Incident status is Active - ready to test')
          })
    
        // Find and click the "Escalar Incidente" button
        cy.log('Looking for "Escalar Incidente" button...')
        
        // Find the "Escalar Incidente" button
        cy.get('[data-testid="escalar-incidente-button"]', { timeout: 10000 })
          .should('exist')
          .should('be.visible')
          .then(($button) => {
            cy.log('Found "Escalar Incidente" button')
            // Verify the button is not disabled
            cy.wrap($button).should('not.have.attr', 'disabled')
            cy.wrap($button).should('not.be.disabled')
            cy.log('"Escalar Incidente" button is enabled')
            console.log('"Escalar Incidente" button is enabled - ready to click')
          })
        
        // Click the button (separate chain to avoid breaking)
        cy.get('[data-testid="escalar-incidente-button"]')
          .click()
          .then(() => {
            cy.log('"Escalar Incidente" button was CLICKED!')
            console.log('Button clicked at:', new Date().toISOString())
          })
    
        // Wait for the button to show loading state ("Escalando...")
        cy.log('Waiting for button to change to "Escalando..." state...')
        cy.get('[data-testid="escalar-incidente-button"]', { timeout: 5000 })
          .should('contain', 'Escalando...')
          .should('be.visible')
          .then(() => {
            cy.log('Button changed to "Escalando..." - escalation is processing')
            console.log('Button changed to Escalando at:', new Date().toISOString())
          })
        
        // Wait for the escalation response/output to appear
        // The escalation shows an alert and also populates the agent response section
        cy.log('Waiting for escalation output (this may take a few seconds)...')
        
        // Handle the alert dialog that appears
        cy.window().then((win) => {
          // Wait a bit for the alert to appear
          cy.wait(2000)
          // The alert will be automatically dismissed by Cypress
        })
        
        // Wait for the agent response section to appear (escalation populates it like resolver con IA)
        cy.log('Waiting for agent response section to appear...')
        cy.get('[data-testid="respuesta-completa-agente"]', { timeout: 30000 })
          .should('be.visible')
          .then(() => {
            cy.log('Agent response section appeared after escalation')
            console.log('Agent response section appeared at:', new Date().toISOString())
          })
        
        // Verify that the Result section is displayed and has content
        cy.log('Verifying escalation response content...')
        cy.get('[data-testid="resultado-section"]', { timeout: 30000 })
          .should('be.visible')
          .then(() => {
            cy.log('Result section is visible')
          })
        
        // Verify that there is actual content in the result (not empty)
        cy.get('[data-testid="resultado-content"]')
          .should('exist')
          .should('be.visible')
          .invoke('text')
          .then((text) => {
            const trimmedText = text.trim()
            expect(trimmedText.length).to.be.greaterThan(0)
            cy.log(`Result content is not empty (${trimmedText.length} characters)`)
            console.log(`Result content length: ${trimmedText.length} characters`)
            console.log('Result content preview:', trimmedText.substring(0, 200))
          })
        
        // Verify execution information is displayed
        cy.get('[data-testid="informacion-ejecucion-section"]', { timeout: 10000 })
          .should('be.visible')
          .then(() => {
            cy.log('Execution information section is visible')
          })
        
        // Verify that execution info contains timestamps
        cy.get('[data-testid="informacion-ejecucion-section"]').within(() => {
          cy.contains('strong', 'Iniciado:').should('be.visible')
          cy.contains('strong', 'Finalizado:').should('be.visible')
        })
        
        // Verify that logs section is displayed
        cy.get('[data-testid="logs-ejecucion-section"]', { timeout: 10000 })
          .should('be.visible')
          .then(() => {
            cy.log('Logs section is visible')
          })
        
        // Verify the button is back to normal state (not loading)
        cy.get('[data-testid="escalar-incidente-button"]', { timeout: 10000 })
          .should('be.visible')
          .should('not.contain', 'Escalando...')
          .should('contain', 'Escalar Incidente')
          .then(() => {
            cy.log('Button returned to normal state')
          })
      })
    
    // Final summary
    cy.log('Escalation completed successfully!')
    console.log('Escalation completed successfully!')
    cy.log('   Filtered incidents by Active status')
    cy.log('   Selected first Active incident')
    cy.log('   Escalation button was clicked')
    cy.log('   Response section displayed')
    cy.log('   Result content is not empty')
    cy.log('   Execution information displayed')
    cy.log('   Logs section displayed')
  })
  
  afterEach(() => {
    // Logout after each test
    cy.logout()
  })
})

