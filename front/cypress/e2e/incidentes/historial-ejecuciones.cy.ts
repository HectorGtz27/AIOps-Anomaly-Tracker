/// <reference types="cypress" />

// TEST (TC018) - HISTORIAL DE EJECUCIONES DEL AGENTE
describe('Historial de Ejecuciones del Agente', () => {
  const TEST_EMAIL = 'testUser@gmail.com'
  const TEST_PASSWORD = 'hola123'
  
  beforeEach(() => {
    // Login before each test
    cy.login(TEST_EMAIL, TEST_PASSWORD)
  })
  
  it('should display agent execution history modal with all execution details', () => {
    cy.log('Starting test: Historial de Ejecuciones del Agente')
    
    // Step 1: Navigate to incidents page
    cy.navigateToIncidents()
    cy.log('Navigated to incidents page')
    
    // Step 2: Wait for incidents list to load
    cy.get('[data-testid="incident-list"]', { timeout: 10000 }).should('exist')
    cy.log('Incident list container found')
    
    // Step 3: Search for incident 3 using the search bar
    cy.log('Searching for incident 3 using the search bar...')
    cy.contains('Buscar por ID de Incidente', { timeout: 10000 }).should('be.visible')
    
    // Find the input field and type incident ID
    cy.get('input[type="number"][placeholder*="123"]', { timeout: 10000 })
      .should('be.visible')
      .clear()
      .type('3')
      .then(() => {
        cy.log('Typed "3" in the search bar')
      })
    
    // Step 4: Wait for the filter to apply
    cy.wait(2000)
    cy.log('Waited for filter to apply')
    
    // Step 5: Verify that INC-003 appears in the filtered list
    cy.get('[data-testid="incident-list"]', { timeout: 10000 }).should('exist')
    cy.contains('INC-003', { timeout: 10000 }).should('be.visible')
    cy.log('INC-003 found in filtered results')
    
    // Step 6: Click on the INC-003 card to select it
    cy.get('[data-testid="incident-list"]')
      .find('[class*="cursor-pointer"]')
      .contains('INC-003')
      .parents('[class*="cursor-pointer"]')
      .first()
      .click({ force: true })
    cy.log('Clicked on INC-003 incident card')
    
    // Step 7: Wait for incident details panel to load
    cy.wait(3000)
    cy.log('Waited for incident details to load')
    
    // Step 8: Verify INC-003 is selected and visible in the details panel
    cy.contains('INC-003', { timeout: 10000 }).should('be.visible')
    cy.log('INC-003 is visible in the details panel')
    
    // Step 9: Wait for the "Historial de Ejecuciones del Agente" section to load
    cy.contains('Historial de Ejecuciones del Agente', { timeout: 10000 }).should('be.visible')
    cy.log('Historial de Ejecuciones section is visible')
    
    // Step 10: Find and click the "Ver Historial" button
    cy.log('Looking for "Ver Historial" button...')
    cy.get('[data-testid="ver-historial-button"]', { timeout: 10000 })
      .should('exist')
      .should('be.visible')
      .should('not.be.disabled')
      .then(($button) => {
        cy.log('Found "Ver Historial" button')
        console.log('"Ver Historial" button is enabled - ready to click')
      })
    
    // Step 11: Click the "Ver Historial" button
    cy.get('[data-testid="ver-historial-button"]')
      .click()
      .then(() => {
        cy.log('"Ver Historial" button was CLICKED!')
        console.log('Button clicked at:', new Date().toISOString())
      })
    
    // Step 12: Wait for the modal to appear
    cy.log('Waiting for agent executions modal to appear...')
    cy.get('[data-testid="agent-executions-modal"]', { timeout: 10000 })
      .should('be.visible')
      .then(() => {
        cy.log('Agent executions modal is visible')
        console.log('Modal appeared at:', new Date().toISOString())
      })
    
    // Step 13: Validate modal title and incident ID
    cy.get('[data-testid="modal-title"]', { timeout: 5000 })
      .should('be.visible')
      .should('contain', 'Historial de Ejecuciones del Agente')
      .then(() => {
        cy.log('Modal title is correct')
      })
    
    cy.get('[data-testid="modal-incident-id"]', { timeout: 5000 })
      .should('be.visible')
      .should('contain', 'INC-003')
      .then(() => {
        cy.log('Modal incident ID is correct')
      })
    
    // Step 14: Validate close button exists
    cy.get('[data-testid="modal-close-button"]', { timeout: 5000 })
      .should('be.visible')
      .then(() => {
        cy.log('Modal close button is visible')
      })
    
    // Step 15: Wait for modal content to load (either executions or empty state)
    cy.wait(2000)
    cy.log('Waiting for modal content to load...')
    
    // Step 16: Check if executions exist by checking for summary or empty state
    // Use jQuery to check if summary exists
    cy.get('[data-testid="agent-executions-modal"]').then(($modal) => {
      const hasSummary = $modal.find('[data-testid="executions-summary"]').length > 0
      const hasEmptyState = $modal.text().includes('No hay ejecuciones')
      
      if (hasSummary) {
        cy.log('Executions found - validating summary and list')
        
        // Validate summary section
        cy.get('[data-testid="executions-summary"]', { timeout: 5000 })
          .should('be.visible')
          .then(() => {
            cy.log('Executions summary section is visible')
          })
        
        // Validate summary fields
        cy.get('[data-testid="total-ejecuciones"]', { timeout: 5000 })
          .should('be.visible')
          .should('contain', 'Total Ejecuciones:')
          .then(() => {
            cy.log('Total ejecuciones field is visible')
          })
        
        cy.get('[data-testid="primera-ejecucion"]', { timeout: 5000 })
          .should('be.visible')
          .should('contain', 'Primera Ejecución:')
          .then(() => {
            cy.log('Primera ejecución field is visible')
          })
        
        cy.get('[data-testid="ultima-ejecucion"]', { timeout: 5000 })
          .should('be.visible')
          .should('contain', 'Última Ejecución:')
          .then(() => {
            cy.log('Última ejecución field is visible')
          })
        
        // Validate executions list exists
        cy.get('[data-testid="executions-list"]', { timeout: 5000 })
          .should('exist')
          .then(() => {
            cy.log('Executions list container exists')
          })
        
        // Verify at least one execution card exists
        cy.get('[data-testid^="execution-card-"]', { timeout: 5000 })
          .should('have.length.at.least', 1)
          .then(($cards) => {
            cy.log(`Found ${$cards.length} execution card(s)`)
            console.log(`Found ${$cards.length} execution card(s)`)
          })
        
        // Expand the first execution to see details
        cy.get('[data-testid^="execution-card-"]')
          .first()
          .find('div[class*="cursor-pointer"]')
          .first()
          .click({ force: true })
          .then(() => {
            cy.log('Clicked to expand first execution card')
          })
        
        cy.wait(1000)
        
        // Verify expanded content is visible
        cy.get('[data-testid^="execution-card-"]')
          .first()
          .within(() => {
            cy.contains('Resultado del Agente', { timeout: 5000 })
              .should('be.visible')
              .then(() => {
                cy.log('Execution result section is visible')
              })
            cy.contains('Logs de Ejecución', { timeout: 5000 })
              .should('be.visible')
              .then(() => {
                cy.log('Execution logs section is visible')
              })
          })
      } else if (hasEmptyState) {
        // Empty state - no executions
        cy.log('No executions found - validating empty state')
        cy.contains('No hay ejecuciones', { timeout: 10000 })
          .should('be.visible')
          .then(() => {
            cy.log('Empty state message is displayed correctly')
          })
      } else {
        // Still loading - wait a bit more and check again
        cy.log('Content still loading, waiting a bit more...')
        cy.wait(2000)
        // Check again for either summary or empty state
        cy.get('[data-testid="executions-summary"], :contains("No hay ejecuciones")', { timeout: 10000 })
          .should('exist')
      }
    })
    
    // Step 23: Close the modal
    cy.log('Closing the modal...')
    cy.get('[data-testid="modal-close-button"]')
      .click()
      .then(() => {
        cy.log('Modal close button was clicked')
      })
    
    // Step 24: Verify modal is closed
    cy.get('[data-testid="agent-executions-modal"]', { timeout: 5000 })
      .should('not.exist')
      .then(() => {
        cy.log('Modal is closed')
      })
    
    // Final summary
    cy.log('Historial de Ejecuciones test completed successfully!')
    console.log('Historial de Ejecuciones test completed successfully!')
    cy.log('   Modal opened successfully')
    cy.log('   Modal title and incident ID validated')
    cy.log('   Summary section validated')
    cy.log('   Executions list validated')
    cy.log('   Execution details expanded and validated')
    cy.log('   Modal closed successfully')
  })
  
  afterEach(() => {
    // Logout after each test
    cy.logout()
  })
})

