/// <reference types="cypress" />

// TEST (TC008) -LIST OF INCIDENTS 
describe('Incidents List Validation', () => {
  const TEST_EMAIL = 'testUser@gmail.com'
  const TEST_PASSWORD = 'hola123'
  
  beforeEach(() => {
    // Step 1: Login before each test using custom command
    cy.login(TEST_EMAIL, TEST_PASSWORD)
  })  
  
  // Step 2: Validate the list of incidents is displayed correctly
  it('should validate the list of incidents is displayed correctly', () => {
    // Step 3: Navigate to incidents page using custom command
    cy.navigateToIncidents()
    
    // Step 4: Wait for the page to load and real API calls to complete
    // The app will make real API calls to the backend
    cy.contains('h1', 'Incidentes', { timeout: 10000 }).should('be.visible')
    cy.contains('h2', 'Todos los Incidentes', { timeout: 10000 }).should('be.visible')
    
    // Step 5: Verify incidents list container exists
    cy.contains('h2', 'Todos los Incidentes').parent().within(() => {
      // Step 6: Verify at least one incident card is displayed
      cy.get('div[class*="space-y-3"]', { timeout: 10000 }).should('exist')
      
      // Step 7: Verify incident cards contain required information
      // Check for incident ID format (INC-001, INC-002, etc.)
      cy.contains(/INC-\d{3}/).should('be.visible')
      
      // Step 8: Check for status badges (Active, Working On, Closed)
      cy.contains(/Active|Working On|Closed/).should('be.visible')
      
      // Step 9: Check for importance level badges (Critical, Moderate, Low)
      cy.contains(/Critical|Moderate|Low/).should('be.visible')
      
      // Step 10: Check for metric names (any metric name should be visible)
      cy.get('p[class*="text-lg font-bold"]').should('be.visible')
      
      // Step 11: Verify at least one incident card is displayed
      cy.get('div[class*="space-y-3"] > div').should('have.length.at.least', 1)
    })
  })
  
  afterEach(() => {
    // Step 12: Logout after each test using custom command
    cy.logout()
  })
})
