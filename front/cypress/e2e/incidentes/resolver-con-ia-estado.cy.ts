/// <reference types="cypress" />

// TEST (TC031) - RESOLVER CON IA Y CAMBIAR ESTADO A WORKING ON
describe('Resolver con IA y Cambiar Estado a Working On', () => {
  const TEST_EMAIL = 'testUser@gmail.com'
  const TEST_PASSWORD = 'hola123'
  
  beforeEach(() => {
    // Login before each test
    cy.login(TEST_EMAIL, TEST_PASSWORD)
  })
  
  it('should change incident status to Working On after clicking "Resolver con IA"', () => {
    cy.log('Starting test: Resolver con IA y Cambiar Estado a Working On')
    
    // Step 1: Navigate to incidents page
    cy.navigateToIncidents()
    cy.log('Navigated to incidents page')
    
    // Step 2: Wait for incidents list and filters to load
    cy.get('[data-testid="incident-list"]', { timeout: 10000 }).should('exist')
    cy.get('[data-testid="incident-filters-card"]', { timeout: 10000 }).should('be.visible')
    cy.log('Incident list and filters are visible')
    
    // Step 3: Filter by "Active" status using the status filter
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
    
    // Step 4: Verify Active filter is active
    cy.get('[data-testid="status-filter-active"]', { timeout: 5000 })
      .should('have.class', 'ring-2')
      .then(() => {
        cy.log('Active status filter is active')
      })
    
    // Step 5: Verify active filters summary shows the filter
    cy.get('[data-testid="active-filter-status"]', { timeout: 5000 })
      .should('be.visible')
      .should('contain', 'Estado: Active')
      .then(() => {
        cy.log('Active filter badge is visible')
      })
    
    // Step 6: Verify incidents list shows only Active incidents
    cy.get('[data-testid="incident-list"]', { timeout: 10000 })
      .should('exist')
      .find('[class*="cursor-pointer"]')
      .should('have.length.at.least', 1)
      .then(($cards) => {
        cy.log(`Found ${$cards.length} Active incident(s)`)
      })
    
    // Step 7: Select the first Active incident from the filtered list
    cy.log('Selecting first Active incident from filtered list...')
    cy.get('[data-testid="incident-list"]', { timeout: 10000 })
      .find('[class*="cursor-pointer"]')
      .first()
      .click({ force: true })
      .then(() => {
        cy.log('Clicked on first Active incident')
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
        
        // Step 10: Verify incident is selected and status is "Active"
        cy.get('[data-testid="incident-status-badge"]', { timeout: 10000 })
          .should('be.visible')
          .should('contain', 'Active')
          .then(() => {
            cy.log('Incident status is Active - ready to test')
          })
        
        // Step 11: Verify "Resolver con IA" button is visible and enabled
        cy.get('[data-testid="resolver-con-ia-button"]', { timeout: 5000 })
          .should('be.visible')
          .should('contain', 'Resolver con IA')
          .should('not.be.disabled')
          .then(() => {
            cy.log('Resolver con IA button is visible and enabled')
          })
        
        // Step 12: Click "Resolver con IA" button
        cy.log('Clicking Resolver con IA button...')
        cy.get('[data-testid="resolver-con-ia-button"]')
          .click()
          .then(() => {
            cy.log('Resolver con IA button was clicked')
            console.log('Button clicked at:', new Date().toISOString())
          })
            
        // Step 13: Wait for the button to show loading state ("Analizando...")
        cy.log('Waiting for button to change to "Analizando..." state...')
        cy.get('[data-testid="resolver-con-ia-button"]', { timeout: 5000 })
          .should('contain', 'Analizando...')
          .should('be.visible')
          .then(() => {
            cy.log('Button changed to "Analizando..." - AI agent is processing')
            console.log('Button changed to Analizando at:', new Date().toISOString())
          })
        
        // Step 14: Verify status badge changed to "Working On" immediately (status changes right when button is clicked)
        cy.log('Verifying status changed to Working On immediately...')
        cy.get('[data-testid="incident-status-badge"]', { timeout: 10000 })
          .should('be.visible')
          .should('contain', 'Working On')
          .then(() => {
            cy.log('Incident status badge now shows Working On')
            console.log('Status changed to Working On at:', new Date().toISOString())
          })
        
        // Step 15: Verify the incident card in the list also shows "Working On" status
        cy.get('[data-testid="incident-list"]', { timeout: 10000 }).within(() => {
          // Find the incident card that matches the incident title
          cy.contains(finalTitle).parents('[class*="cursor-pointer"]').within(() => {
            cy.contains('Working On', { timeout: 5000 })
              .should('be.visible')
              .then(() => {
                cy.log('Incident card in list also shows Working On status')
              })
          })
        })
        
        // Step 16: Verify that "Cerrar Incidente" button is visible but disabled (disabled while AI is processing)
        cy.get('[data-testid="cerrar-incidente-button"]', { timeout: 5000 })
          .should('be.visible')
          .should('be.disabled')
          .then(() => {
            cy.log('Cerrar Incidente button is visible but disabled (AI is processing - expected behavior)')
          })
        
        // Step 17: Verify that "Escalar Incidente" button is still enabled (not disabled by agentLoading, only by slackLoading or Closed status)
        cy.get('[data-testid="escalar-incidente-button"]', { timeout: 5000 })
          .should('be.visible')
          .should('not.be.disabled')
          .then(() => {
            cy.log('Escalar Incidente button is still enabled (status is Working On, not Closed)')
          })
      })
    
    // Final summary
    cy.log('Resolver con IA y Cambiar Estado test completed successfully!')
    console.log('Resolver con IA y Cambiar Estado test completed successfully!')
    cy.log('   Filtered incidents by Active status')
    cy.log('   Selected first Active incident')
    cy.log('   Clicked Resolver con IA button')
    cy.log('   Status changed to Working On immediately')
    cy.log('   Incident card updated in list')
    cy.log('   Cerrar Incidente button is disabled (AI processing)')
    cy.log('   Escalar Incidente button remains enabled')
  })
  
  afterEach(() => {
    // Logout after each test
    cy.logout()
  })
})

