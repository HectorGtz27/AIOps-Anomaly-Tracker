/// <reference types="cypress" />

describe("Postmortem - Verify Disabled Fields", () => {
  const TEST_EMAIL = "testUser@gmail.com";
  const TEST_PASSWORD = "hola123";

  beforeEach(() => {
    cy.login(TEST_EMAIL, TEST_PASSWORD);
    cy.navigateToPostmortem();
  });

  it("should load the Create Post-Mortem page with Incident ID and Created By fields disabled", () => {
    
    // STEP 1 — Page loaded
    cy.contains(/Generate a New Post-Mortem/i).should("be.visible");

    // STEP 2 — Open dropdown
    cy.contains("button", /Select an Incident/i)
      .should("be.visible")
      .click();

    // STEP 3 — Select the first incident
    cy.get("div[role='option'], li")
      .contains(/INC-\d{3}/)
      .first()
      .click();

    // STEP 4 — Generate Post-Mortem
    cy.contains("button", /Generate Post-Mortem/i)
      .should("not.be.disabled")
      .click();

    // STEP 5 — Confirm Create Post-Mortem screen
    cy.contains(/Create Post-Mortem/i, { timeout: 10000 })
      .should("be.visible");

    // STEP 6 — Verify Incident ID field is disabled
    cy.contains("Incident ID")
      .parent()
      .find("input")
      .should("exist")
      .and("be.disabled");

    // STEP 7 — Verify Created By field is disabled
    cy.contains("Created By")
      .parent()
      .find("input")
      .should("exist")
      .and("be.disabled");
  });

  afterEach(() => {
    cy.logout();   // ← LOGOUT ADDED HERE
  });
});
