/// <reference types="cypress" />

describe("Postmortem - Required Fields Validation", () => {
  const TEST_EMAIL = "testUser@gmail.com";
  const TEST_PASSWORD = "hola123";

  beforeEach(() => {
    cy.login(TEST_EMAIL, TEST_PASSWORD);
    cy.navigateToPostmortem();
  });

  it("should prevent saving when required fields are empty", () => {
    cy.contains(/Generate a New Post-Mortem/i).should("be.visible");

    cy.contains("button", /Select an Incident/i).click();
    cy.get("div[role='option'], li")
      .contains(/INC-\d{3}/)
      .first()
      .click();

    cy.contains("button", /Generate Post-Mortem/i)
      .should("not.be.disabled")
      .click();

    cy.contains(/Create Post-Mortem/i).should("be.visible");

    const requiredFields = [
      "Incident Summary",
      "Impact Summary",
      "Timeline",
      "Root Cause",
      "Resolution",
    ];

    // Clear all fields
    requiredFields.forEach((label) => {
      cy.contains(label)
        .parent()
        .find("textarea, input")
        .clear()
        .should("have.value", "");
    });

    // Try to save
    cy.contains("button", /^Save$/i).click();

    // Should not redirect
    cy.url().should("include", "/post-mortem/create");

    // Validate that all fields are marked invalid
    requiredFields.forEach((label) => {
      cy.contains(label)
        .parent()
        .find("textarea, input")
        .should("have.attr", "aria-invalid", "true"); // <-- PERFECT SELECTOR
    });
  });

  afterEach(() => {
    cy.logout();
  });
});
