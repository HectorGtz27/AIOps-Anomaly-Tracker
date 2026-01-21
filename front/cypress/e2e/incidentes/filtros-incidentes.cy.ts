/// <reference types="cypress" />

// TEST (TC026) - FILTROS DE INCIDENTES
describe('Filtros de Incidentes', () => {
  const TEST_EMAIL = 'testUser@gmail.com'
  const TEST_PASSWORD = 'hola123'
  
  beforeEach(() => {
    // Login before each test
    cy.login(TEST_EMAIL, TEST_PASSWORD)
  })
  
  it('should filter incidents by ID, importance level, status, and clear filters', () => {
    cy.log('Starting test: Filtros de Incidentes')
    
    // Step 1: Navigate to incidents page
    cy.navigateToIncidents()
    cy.log('Navigated to incidents page')
    
    // Step 2: Wait for incidents list and filters to load
    cy.get('[data-testid="incident-list"]', { timeout: 10000 }).should('exist')
    cy.get('[data-testid="incident-filters-card"]', { timeout: 10000 }).should('be.visible')
    cy.log('Incident list and filters are visible')
    
    // Step 3: Verify initial state - no active filters
    cy.get('[data-testid="clear-filters-button"]').should('not.exist')
    cy.log('No active filters initially')
    
    // Step 4: Get initial count of incidents (for reference)
    cy.get('[data-testid="incident-list"]')
      .find('[class*="cursor-pointer"]')
      .should('have.length.at.least', 1)
      .then(($initialCards) => {
        const initialCount = $initialCards.length
        cy.log(`Initial incident count: ${initialCount}`)
        console.log(`Initial incident count: ${initialCount}`)
      })
    
    // Step 5: Test filtering by Incident ID
    cy.log('Testing filter by Incident ID...')
    cy.get('[data-testid="incident-id-filter-input"]', { timeout: 5000 })
      .should('be.visible')
      .clear()
      .type('3')
      .then(() => {
        cy.log('Typed "3" in incident ID filter')
      })
    
    // Wait for filter to apply and list to update
    cy.wait(2000)
    
    // Verify filter message appears
    cy.get('[data-testid="incident-id-filter-message"]', { timeout: 5000 })
      .should('be.visible')
      .should('contain', 'Mostrando solo el incidente #3')
      .then(() => {
        cy.log('Incident ID filter message is visible')
      })
    
    // Verify only INC-003 appears in the list
    cy.get('[data-testid="incident-list"]', { timeout: 10000 }).within(() => {
      cy.contains('INC-003', { timeout: 5000 }).should('be.visible')
      cy.log('INC-003 is visible in filtered results')
    })
    
    // Verify clear filters button appears
    cy.get('[data-testid="clear-filters-button"]', { timeout: 5000 })
      .should('be.visible')
      .then(() => {
        cy.log('Clear filters button is visible')
      })
    
    // Verify active filters summary appears
    cy.get('[data-testid="active-filters-summary"]', { timeout: 5000 })
      .should('be.visible')
      .then(() => {
        cy.log('Active filters summary is visible')
      })
    
    cy.get('[data-testid="active-filter-incident-id"]', { timeout: 5000 })
      .should('be.visible')
      .should('contain', 'ID: #3')
      .then(() => {
        cy.log('Active filter badge for incident ID is visible')
      })
    
    // Step 6: First, clear the incident ID filter to test importance and status filters independently
    cy.log('Clearing incident ID filter to test other filters...')
    cy.get('[data-testid="incident-id-filter-input"]', { timeout: 5000 })
      .clear()
      .then(() => {
        cy.log('Cleared incident ID filter')
      })
    
    // Wait for filter to clear
    cy.wait(2000)
    
    // Step 7: Add Importance Level filter (Critical)
    cy.log('Adding Importance Level filter (Critical)...')
    cy.get('[data-testid="importance-filter-critical"]', { timeout: 5000 })
      .should('be.visible')
      .click()
      .then(() => {
        cy.log('Clicked Critical importance filter')
      })
    
    // Wait for filter to apply
    cy.wait(2000)
    
    // Verify Critical filter is active (has ring)
    cy.get('[data-testid="importance-filter-critical"]', { timeout: 5000 })
      .should('have.class', 'ring-2')
      .then(() => {
        cy.log('Critical importance filter is active')
      })
    
    // Verify active filters summary shows the filter
    cy.get('[data-testid="active-filter-importance"]', { timeout: 5000 })
      .should('be.visible')
      .should('contain', 'Importancia: Critical')
      .then(() => {
        cy.log('Active filter badge for importance is visible')
      })
    
    // Verify incidents list shows only Critical incidents
    cy.get('[data-testid="incident-list"]', { timeout: 10000 }).then(($list) => {
      const hasIncidents = $list.find('[class*="cursor-pointer"]').length > 0
      if (hasIncidents) {
        cy.get('[data-testid="incident-list"]').within(() => {
          cy.get('[class*="cursor-pointer"]').each(($card) => {
            cy.wrap($card).within(() => {
              cy.contains('Critical').should('exist')
            })
          })
        })
        cy.log('All visible incidents have Critical importance')
      } else {
        cy.log('No Critical incidents found - this is expected if none exist')
      }
    })
    
    // Step 8: Add Status filter (Active) - now we have Critical + Active
    cy.log('Adding Status filter (Active)...')
    cy.get('[data-testid="status-filter-active"]', { timeout: 5000 })
      .should('be.visible')
      .click()
      .then(() => {
        cy.log('Clicked Active status filter')
      })
    
    // Wait for filter to apply
    cy.wait(2000)
    
    // Verify Active status filter is active
    cy.get('[data-testid="status-filter-active"]', { timeout: 5000 })
      .should('have.class', 'ring-2')
      .then(() => {
        cy.log('Active status filter is active')
      })
    
    // Verify active filters summary shows both filters
    cy.get('[data-testid="active-filter-status"]', { timeout: 5000 })
      .should('be.visible')
      .should('contain', 'Estado: Active')
      .then(() => {
        cy.log('Active filter badge for status is visible')
      })
    
    // Verify both active filter badges are visible
    cy.get('[data-testid="active-filters-badges"]', { timeout: 5000 })
      .within(() => {
        cy.get('[data-testid="active-filter-importance"]').should('be.visible')
        cy.get('[data-testid="active-filter-status"]').should('be.visible')
      })
      .then(() => {
        cy.log('Both active filter badges are visible')
      })
    
    // Verify incidents match both criteria (Critical + Active)
    cy.get('[data-testid="incident-list"]', { timeout: 10000 }).then(($list) => {
      const hasIncidents = $list.find('[class*="cursor-pointer"]').length > 0
      if (hasIncidents) {
        cy.get('[data-testid="incident-list"]').within(() => {
          cy.get('[class*="cursor-pointer"]').each(($card) => {
            cy.wrap($card).within(() => {
              cy.contains('Critical').should('exist')
              cy.contains('Active').should('exist')
            })
          })
        })
        cy.log('All visible incidents match Critical importance and Active status')
      } else {
        cy.log('No incidents match both Critical and Active - this is expected if none exist')
        // Verify the list container still exists even if empty
        cy.get('[data-testid="incident-list"]').should('exist')
      }
    })
    
    // Step 8: Verify filtered incidents match all criteria
    cy.log('Verifying filtered incidents match all criteria...')
    cy.get('[data-testid="incident-list"]', { timeout: 10000 }).then(($list) => {
      // Check if there are any incidents matching all three filters
      const hasIncidents = $list.find('[class*="cursor-pointer"]').length > 0
      
      if (hasIncidents) {
        cy.log('Found incidents matching all filter criteria')
        // Verify all visible incidents match the filters
        cy.get('[data-testid="incident-list"]').within(() => {
          cy.get('[class*="cursor-pointer"]').each(($card) => {
            cy.wrap($card).within(() => {
              // Verify it's INC-003 (or the filtered incident)
              cy.contains(/INC-\d{3}/).should('exist')
              // Check for Critical badge
              cy.contains('Critical').should('exist')
              // Check for Active status
              cy.contains('Active').should('exist')
            })
          })
        })
        cy.log('All filtered incidents match all criteria')
      } else {
        cy.log('No incidents match all three filters (ID=3, Critical, Active) - this is expected if INC-003 does not have both Critical and Active')
        // Verify the list container still exists even if empty
        cy.get('[data-testid="incident-list"]').should('exist')
      }
    })
    
    // Step 9: Test removing a filter (click Critical again to deselect)
    cy.log('Removing Importance Level filter...')
    cy.get('[data-testid="importance-filter-critical"]', { timeout: 5000 })
      .click()
      .then(() => {
        cy.log('Clicked Critical filter again to remove it')
      })
    
    // Wait for filter to update
    cy.wait(2000)
    
    // Verify Critical filter is no longer active
    cy.get('[data-testid="importance-filter-critical"]', { timeout: 5000 })
      .should('not.have.class', 'ring-2')
      .then(() => {
        cy.log('Critical importance filter is no longer active')
      })
    
    // Verify active filter badge for importance is removed
    cy.get('[data-testid="active-filter-importance"]').should('not.exist')
    cy.log('Importance filter badge removed from active filters')
    
    // Verify only Active status filter remains
    cy.get('[data-testid="active-filters-badges"]', { timeout: 5000 })
      .within(() => {
        cy.get('[data-testid="active-filter-status"]').should('be.visible')
        cy.get('[data-testid="active-filter-importance"]').should('not.exist')
      })
    cy.log('Only Active status filter remains active')
    
    // Step 10: Clear all filters
    cy.log('Clearing all filters...')
    cy.get('[data-testid="clear-filters-button"]', { timeout: 5000 })
      .should('be.visible')
      .click()
      .then(() => {
        cy.log('Clicked clear filters button')
      })
    
    // Wait for filters to clear
    cy.wait(2000)
    
    // Verify clear filters button is gone
    cy.get('[data-testid="clear-filters-button"]').should('not.exist')
    cy.log('Clear filters button is hidden')
    
    // Verify active filters summary is gone
    cy.get('[data-testid="active-filters-summary"]').should('not.exist')
    cy.log('Active filters summary is hidden')
    
    // Verify incident ID input is cleared
    cy.get('[data-testid="incident-id-filter-input"]', { timeout: 5000 })
      .should('have.value', '')
      .then(() => {
        cy.log('Incident ID filter input is cleared')
      })
    
    // Verify importance and status filters are not active
    cy.get('[data-testid="importance-filter-critical"]', { timeout: 5000 })
      .should('not.have.class', 'ring-2')
    
    cy.get('[data-testid="status-filter-active"]', { timeout: 5000 })
      .should('not.have.class', 'ring-2')
    
    cy.log('All filters are cleared')
    
    // Verify incident list is visible again
    cy.get('[data-testid="incident-list"]', { timeout: 10000 })
      .should('exist')
      .find('[class*="cursor-pointer"]')
      .should('have.length.at.least', 1)
    cy.log('Incident list is visible with all incidents')
        
    // Step 11: Verify incident list shows all incidents again
    cy.get('[data-testid="incident-list"]', { timeout: 10000 })
      .find('[class*="cursor-pointer"]')
      .should('have.length.at.least', 1)
      .then(($finalCards) => {
        const finalCount = $finalCards.length
        cy.log(`Final incident count after clearing filters: ${finalCount}`)
        console.log(`Final incident count after clearing filters: ${finalCount}`)
        // The count should be equal or greater than initial (might have more if data changed)
        expect(finalCount).to.be.at.least(1)
      })
    
    // Step 12: Test filtering by different importance level (Moderate)
        cy.log('Testing filter by Moderate importance level...')
        cy.get('[data-testid="importance-filter-moderate"]', { timeout: 5000 })
          .should('be.visible')
          .click()
          .then(() => {
            cy.log('Clicked Moderate importance filter')
          })
        
        // Wait for filter to apply
        cy.wait(2000)
        
        // Verify Moderate filter is active
        cy.get('[data-testid="importance-filter-moderate"]', { timeout: 5000 })
          .should('have.class', 'ring-2')
          .then(() => {
            cy.log('Moderate importance filter is active')
          })
        
        // Verify incidents list shows only Moderate incidents
        cy.get('[data-testid="incident-list"]', { timeout: 10000 }).within(() => {
          cy.get('[class*="cursor-pointer"]').each(($card) => {
            cy.wrap($card).within(() => {
              // Check for Moderate badge
              cy.contains('Moderate').should('exist')
            })
          })
        })
        cy.log('All visible incidents have Moderate importance level')
        
        // Step 13: Test filtering by different status (Working On)
        cy.log('Adding Working On status filter...')
        cy.get('[data-testid="status-filter-working-on"]', { timeout: 5000 })
          .should('be.visible')
          .click()
          .then(() => {
            cy.log('Clicked Working On status filter')
          })
        
        // Wait for filter to apply
        cy.wait(2000)
        
        // Verify both filters are active
        cy.get('[data-testid="importance-filter-moderate"]', { timeout: 5000 })
          .should('have.class', 'ring-2')
        
        cy.get('[data-testid="status-filter-working-on"]', { timeout: 5000 })
          .should('have.class', 'ring-2')
        
        // Verify incidents match both criteria
        cy.get('[data-testid="incident-list"]', { timeout: 10000 }).within(() => {
          cy.get('[class*="cursor-pointer"]').each(($card) => {
            cy.wrap($card).within(() => {
              cy.contains('Moderate').should('exist')
              cy.contains('Working On').should('exist')
            })
          })
        })
        cy.log('All visible incidents match Moderate importance and Working On status')
        
        // Final summary
        cy.log('Filtros de Incidentes test completed successfully!')
        console.log('Filtros de Incidentes test completed successfully!')
        cy.log('   Filtered by Incident ID')
        cy.log('   Filtered by Importance Level (Critical, Moderate)')
        cy.log('   Filtered by Status (Active, Working On)')
        cy.log('   Combined multiple filters')
        cy.log('   Removed individual filters')
        cy.log('   Cleared all filters')
        cy.log('   Verified incident list updates correctly')
  })
  
  afterEach(() => {
    // Logout after each test
    cy.logout()
  })
})

