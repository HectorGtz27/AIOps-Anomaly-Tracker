/// <reference types="cypress" />

describe("Postmortem - Verify all fields have information", () => {
  const TEST_EMAIL = "testUser@gmail.com";
  const TEST_PASSWORD = "hola123";

  beforeEach(() => {
    cy.login(TEST_EMAIL, TEST_PASSWORD);
    cy.navigateToPostmortem();
  });

  it("should verify that every form field in Create Post-Mortem contains information", () => {
    // STEP 1 — Page loaded
    cy.contains(/Generate a New Post-Mortem/i).should("be.visible");

    // STEP 2 — Open dropdown and pick first incident
    cy.contains("button", /Select an Incident/i).click();
    cy.get("div[role='option'], li")
      .contains(/INC-\d{3}/)
      .first()
      .click();

    // STEP 3 — Generate Post-Mortem
    cy.contains("button", /Generate Post-Mortem/i)
      .should("not.be.disabled")
      .click();

    // STEP 4 — Confirm Create Post-Mortem screen
    cy.contains(/Create Post-Mortem/i, { timeout: 10000 }).should("be.visible");

    // STEP 5 — Verify Incident ID has value
    cy.contains("Incident ID")
      .parent()
      .find("input")
      .invoke("val")
      .should("match", /INC-\d{3}/);

    // STEP 6 — Verify Created By has value (email)
    cy.contains("Created By")
      .parent()
      .find("input")
      .invoke("val")
      .should("match", /\S+@\S+\.\S+/); // any email format

    // STEP 7 — Verify Incident Summary textarea has value
    cy.contains("Incident Summary")
      .parent()
      .find("textarea, input")
      .invoke("val")
      .should("not.be.empty");

    // STEP 8 — Verify Impact Summary textarea has value
    cy.contains("Impact Summary")
      .parent()
      .find("textarea, input")
      .invoke("val")
      .should("not.be.empty");

    // STEP 9 — Verify Timeline textarea has value
    cy.contains("Timeline")
      .parent()
      .find("textarea, input")
      .invoke("val")
      .should("not.be.empty");

    // STEP 10 — Verify Root Cause textarea has value
    cy.contains("Root Cause")
      .parent()
      .find("textarea, input")
      .invoke("val")
      .should("not.be.empty");

    // STEP 11 — Verify Resolution textarea has value
    cy.contains("Resolution")
      .parent()
      .find("textarea, input")
      .invoke("val")
      .should("not.be.empty");
  });

  afterEach(() => {
    cy.logout();
  });
});
