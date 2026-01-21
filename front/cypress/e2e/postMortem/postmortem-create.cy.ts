/// <reference types="cypress" />

describe("Postmortem - Full Creation Flow", () => {
  const TEST_EMAIL = "testUser@gmail.com";
  const TEST_PASSWORD = "hola123";

  beforeEach(() => {
    cy.login(TEST_EMAIL, TEST_PASSWORD);
    cy.navigateToPostmortem();
  });

  it("should select the first incident, generate a Post-Mortem, load the form, and save it successfully", () => {
    // 1) Página de Generate Post-Mortem cargada
    cy.contains(/Generate a New Post-Mortem/i).should("be.visible");

    // 2) Abrir dropdown
    cy.contains("button", /Select an Incident/i)
      .should("be.visible")
      .click();

    // 3) Seleccionar el primer incidente (INC-###)
    cy.get("div[role='option'], li")
      .contains(/INC-\d{3}/)
      .first()
      .click();

    // 4) Generar Post-Mortem
    cy.contains("button", /Generate Post-Mortem/i)
      .should("not.be.disabled")
      .click();

    // 5) Llega a Create Post-Mortem
    cy.contains(/Create Post-Mortem/i, { timeout: 10000 })
      .should("be.visible");

    // 6) Incident ID está prellenado
    cy.contains("Incident ID")
      .parent()
      .find("input")
      .should("exist")
      .invoke("val")
      .should("match", /INC-\d{3}/);

    // 7) Other fields exist
    cy.contains("Incident Summary").should("be.visible");
    cy.contains("Impact Summary").should("be.visible");
    cy.contains("Timeline").should("be.visible");
    cy.contains("Root Cause").should("be.visible");
    cy.contains("Resolution").should("be.visible");

    // 8) Save postmortem
    cy.contains("button", /^Save$/i)
      .should("be.visible")
      .click();

    // 9) Check redirect
    cy.url().should("include", "/post-mortem");

    // Verify screen reset
    cy.contains(/Generate a New Post-Mortem/i)
      .should("be.visible");
  });

  afterEach(() => {
    cy.logout();   
  });
});
