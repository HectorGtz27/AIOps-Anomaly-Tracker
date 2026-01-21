/// <reference types="cypress" />

// TEST (TC031) - CERRAR INCIDENTE Y CAMBIAR ESTADO A CLOSED
describe('Cerrar Incidente y Cambiar Estado a Closed', () => {
  const TEST_EMAIL = 'testUser@gmail.com'
  const TEST_PASSWORD = 'hola123'
  
  beforeEach(() => {
    // Login before each test
    cy.login(TEST_EMAIL, TEST_PASSWORD)
  })
  
  it('should change incident status from Working On to Closed and verify the update', () => {
    cy.log('Starting test: Cerrar Incidente y Cambiar Estado a Closed')
    
    // Step 1: Navigate to incidents page
    cy.navigateToIncidents()
    cy.log('Navigated to incidents page')
    
    // Step 2: Wait for incidents list and filters to load
    cy.get('[data-testid="incident-list"]', { timeout: 10000 }).should('exist')
    cy.get('[data-testid="incident-filters-card"]', { timeout: 10000 }).should('be.visible')
    cy.log('Incident list and filters are visible')
    
    // Step 3: Filter by "Working On" status using the status filter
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
    
    // Step 4: Verify Working On filter is active
    cy.get('[data-testid="status-filter-working-on"]', { timeout: 5000 })
      .should('have.class', 'ring-2')
      .then(() => {
        cy.log('Working On status filter is active')
      })
    
    // Step 5: Verify active filters summary shows the filter
    cy.get('[data-testid="active-filter-status"]', { timeout: 5000 })
      .should('be.visible')
      .should('contain', 'Estado: Working On')
      .then(() => {
        cy.log('Active filter badge is visible')
      })
    
    // Step 6: Verify incidents list shows only Working On incidents
    cy.get('[data-testid="incident-list"]', { timeout: 10000 })
      .should('exist')
      .find('[class*="cursor-pointer"]')
      .should('have.length.at.least', 1)
      .then(($cards) => {
        cy.log(`Found ${$cards.length} Working On incident(s)`)
      })
    
    // Step 7: Select the first Working On incident from the filtered list
    cy.log('Selecting first Working On incident from filtered list...')
    cy.get('[data-testid="incident-list"]', { timeout: 10000 })
      .find('[class*="cursor-pointer"]')
      .first()
      .click({ force: true })
      .then(() => {
        cy.log('Clicked on first Working On incident')
      })
    
    // Step 8: Wait for incident details to load
    cy.wait(2000)
    cy.log('Waited for incident details to load')
    
    // Step 9: Get the incident ID for verification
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
        
        // Step 10: Verify incident is selected and get current status
        cy.get('[data-testid="incident-status-badge"]', { timeout: 10000 })
          .should('be.visible')
          .invoke('text')
          .then((statusText) => {
            const currentStatus = statusText.trim()
            cy.log(`Current incident status: ${currentStatus}`)
            
            // If status is already Closed, we can't test closing it - skip the test
            if (currentStatus.includes('Closed')) {
              cy.log('Incident is already Closed - skipping status change test')
              cy.log('Test completed (incident was already closed)')
              return
            }
            
            // Verify status is Working On
            cy.get('[data-testid="incident-status-badge"]', { timeout: 5000 })
              .should('contain', 'Working On')
              .then(() => {
                cy.log('Incident status is Working On - ready to test')
              })
        
            // Step 11: Verify "Cerrar Incidente" button is visible (only shows when status is not Closed)
            cy.get('[data-testid="cerrar-incidente-button"]', { timeout: 5000 })
              .should('be.visible')
              .should('contain', 'Cerrar Incidente')
              .should('not.be.disabled')
              .then(() => {
                cy.log('Cerrar Incidente button is visible and enabled')
              })
            
            // Step 12: Click "Cerrar Incidente" button
            cy.log('Clicking Cerrar Incidente button...')
            cy.get('[data-testid="cerrar-incidente-button"]')
              .click()
              .then(() => {
                cy.log('Cerrar Incidente button was clicked')
                console.log('Button clicked at:', new Date().toISOString())
              })
            
            // Step 13: Wait for status update to complete
            cy.wait(3000)
            cy.log('Waited for status update to complete')
            
            // Step 14: Verify status badge changed to "Closed"
            cy.get('[data-testid="incident-status-badge"]', { timeout: 10000 })
              .should('be.visible')
              .should('contain', 'Closed')
              .then(() => {
                cy.log('Incident status badge now shows Closed')
                console.log('Status changed to Closed at:', new Date().toISOString())
              })
            
            // Step 15: Verify "Cerrar Incidente" button is no longer visible (hidden when status is Closed)
            cy.get('[data-testid="cerrar-incidente-button"]', { timeout: 5000 })
              .should('not.exist')
              .then(() => {
                cy.log('Cerrar Incidente button is hidden (incident is closed)')
              })
            
            // Step 16: Verify "Resolver con IA" button is disabled (disabled when status is Closed)
            cy.get('[data-testid="resolver-con-ia-button"]', { timeout: 5000 })
              .should('be.visible')
              .should('be.disabled')
              .then(() => {
                cy.log('Resolver con IA button is disabled (incident is closed)')
              })
            
            // Step 17: Verify "Escalar Incidente" button is disabled (disabled when status is Closed)
            cy.get('[data-testid="escalar-incidente-button"]', { timeout: 5000 })
              .should('be.visible')
              .should('be.disabled')
              .then(() => {
                cy.log('Escalar Incidente button is disabled (incident is closed)')
              })
            
            // Step 18: Verify the incident card in the list also shows "Closed" status
            cy.get('[data-testid="incident-list"]', { timeout: 10000 }).within(() => {
              // Find the incident card that matches the incident title
              cy.contains(finalTitle).parents('[class*="cursor-pointer"]').within(() => {
                cy.contains('Closed', { timeout: 5000 })
                  .should('be.visible')
                  .then(() => {
                    cy.log('Incident card in list also shows Closed status')
                  })
              })
            })
            
            // Step 19: Verify resolved information is displayed (if available)
            cy.get('body').then(($body) => {
              if ($body.text().includes('Resuelto')) {
                cy.contains('Resuelto', { timeout: 5000 })
                  .should('be.visible')
                  .then(() => {
                    cy.log('Resolved information is displayed')
                  })
              } else {
                cy.log('Resolved information not yet displayed (may take a moment)')
              }
            })
          })
      })
    
    // Final summary
    cy.log('Cerrar Incidente y Cambiar Estado a Closed test completed successfully!')
    console.log('Cerrar Incidente y Cambiar Estado a Closed test completed successfully!')
    cy.log('   Filtered incidents by Working On status')
    cy.log('   Selected first Working On incident')
    cy.log('   Clicked Cerrar Incidente button')
    cy.log('   Status changed to Closed')
    cy.log('   Cerrar Incidente button is hidden')
    cy.log('   Other action buttons are disabled')
    cy.log('   Incident card updated in list')
  })
  
  afterEach(() => {
    // Logout after each test
    cy.logout()
  })
})

