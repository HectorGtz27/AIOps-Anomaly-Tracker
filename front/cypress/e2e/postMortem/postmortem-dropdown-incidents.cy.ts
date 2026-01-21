/// <reference types="cypress" />

describe("Postmortem - Incident Dropdown List", () => {
  const TEST_EMAIL = "testUser@gmail.com";
  const TEST_PASSWORD = "hola123";

  beforeEach(() => {
    cy.login(TEST_EMAIL, TEST_PASSWORD);
    cy.navigateToPostmortem();
  });

  it("should display a list of incidents when opening the dropdown", () => {
    // Confirm page loaded
    cy.contains(/Generate a New Post-Mortem/i, { timeout: 10000 })
      .should("be.visible");

    // Open dropdown
    cy.contains("button", /Select an Incident/i)
      .should("be.visible")
      .click();

    // Validate dropdown container exists
    cy.get("div[role='listbox'], div[role='menu'], ul", { timeout: 10000 })
      .should("be.visible");

    // Validate list has items
    cy.get("div[role='option'], li", { timeout: 10000 })
      .should("have.length.at.least", 1);

    // Validate incidents have correct format
    cy.contains(/INC-\d{3}/, { timeout: 10000 })
      .should("be.visible");
  });

  afterEach(() => {
    cy.logout();
  });
});
