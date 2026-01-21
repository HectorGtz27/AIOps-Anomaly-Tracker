/// <reference types="cypress" />

describe("Postmortem - Back Button Flow", () => {
  const TEST_EMAIL = "testUser@gmail.com";
  const TEST_PASSWORD = "hola123";

  beforeEach(() => {
    cy.login(TEST_EMAIL, TEST_PASSWORD);
    cy.navigateToPostmortem();
  });

  it("should go back to the postmortem generator page when clicking Back", () => {

    // STEP 1 — Page loaded
    cy.contains(/Generate a New Post-Mortem/i).should("be.visible");

    // STEP 2 — Open dropdown
    cy.contains("button", /Select an Incident/i)
      .should("be.visible")
      .click();

    // STEP 3 — Select first incident (INC-###)
    cy.get("div[role='option'], li")
      .contains(/INC-\d{3}/)
      .first()
      .click();

    // STEP 4 — Click Generate Post-Mortem
    cy.contains("button", /Generate Post-Mortem/i)
      .should("not.be.disabled")
      .click();

    // STEP 5 — Confirm Create Post-Mortem page loaded
    cy.contains(/Create Post-Mortem/i, { timeout: 10000 })
      .should("be.visible");

    // STEP 6 — Click Back button
    cy.contains("button", /Back/i)
      .should("be.visible")
      .click();

    // STEP 7 — Validate redirect back to generator page
    cy.url().should("include", "/post-mortem");

    // Also confirm the main title appears
    cy.contains(/Generate a New Post-Mortem/i)
      .should("be.visible");
  });

  afterEach(() => {
    cy.logout();   // ← Log out after each test
  });

});
