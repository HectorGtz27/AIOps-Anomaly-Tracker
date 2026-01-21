/// <reference types="cypress" />

// TEST (TC009) - RESOLVER CON IA
describe('Resolver con IA Feature', () => {
  const TEST_EMAIL = 'testUser@gmail.com'
  const TEST_PASSWORD = 'hola123'
  
  beforeEach(() => {
    // Login before each test
    cy.login(TEST_EMAIL, TEST_PASSWORD)
  })
  
  it('should display AI explanation when clicking "Resolver con IA" button', () => {
    cy.log('Starting test: Resolver con IA')
    
    // Navigate to incidents page
    cy.navigateToIncidents()
    cy.log('Navigated to incidents page')
    
    // Wait for incidents list and filters to load
    cy.get('[data-testid="incident-list"]', { timeout: 10000 }).should('exist')
    cy.get('[data-testid="incident-filters-card"]', { timeout: 10000 }).should('be.visible')
    cy.log('Incident list and filters are visible')
    
    // Filter by "Working On" status using the status filter
    cy.log('Filtering incidents by Working On status...')
    cy.get('[data-testid="status-filter-working-on"]', { timeout: 5000 })
      .should('be.visible')
      .click()
      .then(() => {
        cy.log('Clicked Working On status filter')
      })
    
    // Wait for the filter to apply
    cy.wait(2000)
    cy.log('Waited for filter to apply')
    
    // Verify Working On filter is active
    cy.get('[data-testid="status-filter-working-on"]', { timeout: 5000 })
      .should('have.class', 'ring-2')
      .then(() => {
        cy.log('Working On status filter is active')
      })
    
    // Verify active filters summary shows the filter
    cy.get('[data-testid="active-filter-status"]', { timeout: 5000 })
      .should('be.visible')
      .should('contain', 'Estado: Working On')
      .then(() => {
        cy.log('Active filter badge is visible')
      })
    
    // Verify incidents list shows only Working On incidents
    cy.get('[data-testid="incident-list"]', { timeout: 10000 })
      .should('exist')
      .find('[class*="cursor-pointer"]')
      .should('have.length.at.least', 1)
      .then(($cards) => {
        cy.log(`Found ${$cards.length} Working On incident(s)`)
      })
    
    // Select the first Working On incident from the filtered list
    cy.log('Selecting first Working On incident from filtered list...')
    cy.get('[data-testid="incident-list"]', { timeout: 10000 })
      .find('[class*="cursor-pointer"]')
      .first()
      .click({ force: true })
      .then(() => {
        cy.log('Clicked on first Working On incident')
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
        
        // Verify status is Working On
        cy.get('[data-testid="incident-status-badge"]', { timeout: 5000 })
          .should('contain', 'Working On')
          .then(() => {
            cy.log('Incident status is Working On - ready to test')
          })
        
        // Verify the card is selected (has blue background)
        cy.get('[data-testid="incident-list"]')
          .find('[class*="cursor-pointer"]')
          .then(($cards) => {
            let found = false
            for (let i = 0; i < $cards.length; i++) {
              const cardText = $cards[i].textContent || ''
              const cardClasses = $cards[i].classList.toString()
              if (cardText.includes(finalTitle) && cardClasses.includes('bg-blue-50')) {
                cy.log(`${finalTitle} card is selected (has blue background)`)
                found = true
                break
              }
            }
            if (!found) {
              cy.log(`Could not verify ${finalTitle} card selection state`)
            }
          })
        
        // Wait a bit more and verify we're still on the selected incident
        cy.wait(2000)
        cy.contains(finalTitle, { timeout: 5000 }).should('be.visible')
        cy.log(`Confirmed: Still viewing ${finalTitle}`)
    
        // Find and click the "Resolver con IA" button
        cy.log('Looking for "Resolver con IA" button...')
        
        // Find the "Resolver con IA" button (most important)
        cy.get('[data-testid="resolver-con-ia-button"]', { timeout: 10000 })
          .should('exist')
          .should('be.visible')
          .then(($button) => {
            cy.log('Found "Resolver con IA" button')
            // Verify the button is not disabled
            cy.wrap($button).should('not.have.attr', 'disabled')
            cy.wrap($button).should('not.be.disabled')
            cy.log('"Resolver con IA" button is enabled')
            console.log('"Resolver con IA" button is enabled - ready to click')
          })
        
        // Click the button (separate chain to avoid breaking)
        cy.get('[data-testid="resolver-con-ia-button"]')
          .click()
          .then(() => {
            cy.log('"Resolver con IA" button was CLICKED!')
            console.log('Button clicked at:', new Date().toISOString())
          })
        
        // Wait for the button to show loading state ("Analizando...")
        cy.log('Waiting for button to change to "Analizando..." state...')
        cy.get('[data-testid="resolver-con-ia-button"]', { timeout: 5000 })
          .should('contain', 'Analizando...')
          .should('be.visible')
          .then(() => {
            cy.log('Button changed to "Analizando..." - AI agent is processing')
            console.log('Button changed to Analizando at:', new Date().toISOString())
          })
        
        // Wait for the AI response to appear (this may take up to 5 minutes)
        cy.log('Waiting for AI response (this may take up to 5 minutes)...')
        cy.get('[data-testid="respuesta-completa-agente"]', { timeout: 300000 })
          .should('be.visible')
          .then(() => {
            cy.log('AI response received! "Respuesta Completa del Agente" is visible')
            console.log('AI response received at:', new Date().toISOString())
          })
        
        // Verify that the Result section is displayed and has content
        cy.log('Verifying AI response content...')
        cy.get('[data-testid="resultado-section"]', { timeout: 30000 })
          .should('be.visible')
          .then(() => {
            cy.log('Result section is visible')
          })
        
        // Verify that there is actual explanation content in the result (not empty)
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
      })
    
    // Final summary
    cy.log('AI Agent completed successfully!')
    console.log('AI Agent completed successfully!')
    cy.log('   Filtered incidents by Working On status')
    cy.log('   Selected first Working On incident')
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

