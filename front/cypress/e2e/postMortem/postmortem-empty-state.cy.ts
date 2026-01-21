/// <reference types="cypress" />

describe("Postmortem - Empty State UI", () => {
  const TEST_EMAIL = "testUser@gmail.com";
  const TEST_PASSWORD = "hola123";

  beforeEach(() => {
    cy.login(TEST_EMAIL, TEST_PASSWORD);
    cy.navigateToPostmortem();
  });

  it("should show the empty state message when there are no postmortems", () => {
    // Title is visible
    cy.contains("Post-Mortems").should("be.visible");

    // Should show the empty message (ONLY text selector)
    cy.contains("No Post-Mortems have being created yet.")
      .should("be.visible");

    // Should show the alert icon (<AlertTriangle>)
    cy.get("svg")
      .filter((index, el) => el.classList.contains("text-gray-400"))
      .should("exist");

    // NO postmortem cards should exist
    cy.contains(/^PM-\d{4}-\d{3}$/).should("not.exist");

    // NO skeleton loaders
    cy.get(".animate-pulse").should("not.exist");
  });

  afterEach(() => {
    cy.logout();
  });
});
