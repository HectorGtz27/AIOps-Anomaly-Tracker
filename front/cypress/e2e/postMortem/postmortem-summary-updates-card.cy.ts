/// <reference types="cypress" />

describe("Postmortem - Edited Summary appears in Post-Mortem card", () => {
  const TEST_EMAIL = "testUser@gmail.com";
  const TEST_PASSWORD = "hola123";

  beforeEach(() => {
    cy.login(TEST_EMAIL, TEST_PASSWORD);
    cy.navigateToPostmortem();
  });

  it("should show the edited Incident Summary in the newest Post-Mortem card", () => {

    cy.contains(/Generate a New Post-Mortem/i).should("be.visible");

    // Select incident
    cy.contains("button", /Select an Incident/i).click();
    cy.get("div[role='option'], li")
      .contains(/INC-\d{3}/)
      .first()
      .click();

    // Generate Postmortem
    cy.contains("button", /Generate Post-Mortem/i)
      .should("not.be.disabled")
      .click();

    // Verify edit page loaded
    cy.contains(/Create Post-Mortem/i).should("be.visible");

    // Custom summary text
    const TEST_SUMMARY = "SUMMARY TEST CASE";

    // Edit Incident Summary
    cy.contains("Incident Summary")
      .parent()
      .find("textarea")
      .clear()
      .type(TEST_SUMMARY)
      .should("have.value", TEST_SUMMARY);

    // Save
    cy.contains("button", /^Save$/i).click();

    // Redirect to right panel
    cy.url().should("include", "/post-mortem");
    //
    // SUMMARY TEST CASE appears on the right panel
    cy.contains(TEST_SUMMARY).should("be.visible");
  });

  afterEach(() => {
    cy.logout();
  });
});
