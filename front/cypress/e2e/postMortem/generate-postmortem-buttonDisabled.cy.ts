/// <reference types="cypress" />

describe("Postmortem - Cannot generate without selecting incident", () => {
  const TEST_EMAIL = "testUser@gmail.com";
  const TEST_PASSWORD = "hola123";

  beforeEach(() => {
    cy.login(TEST_EMAIL, TEST_PASSWORD);
    cy.navigateToPostmortem();
  });

  it("should not allow clicking Generate Post-Mortem when no incident is selected", () => {
    // Confirm page loaded
    cy.contains(/Generate a New Post-Mortem/i).should("exist");

    // Get the button
    const btn = cy.contains("button", /Generate Post-Mortem/i);

    // Step 1 — Button must be disabled
    btn.should("be.disabled");

    // Step 2 — Try to click (force)
    btn.click({ force: true });

    // Step 3 — After clicking, button should STILL be disabled
    btn.should("be.disabled");

    // Step 4 — The Select Incident dropdown must still remain untouched
    cy.contains("button", /Select an Incident/i).should("exist");

    // Step 5 — The layout must remain the same (no navigation)
    cy.url().should("include", "/post-mortem");
  });

  afterEach(() => {
    cy.logout();  
  });

});
