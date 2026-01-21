/// <reference types="cypress" />

describe("Postmortem - Export PDF (React-PDF)", () => {
  const TEST_EMAIL = "testUser@gmail.com";
  const TEST_PASSWORD = "hola123";

  beforeEach(() => {
    cy.login(TEST_EMAIL, TEST_PASSWORD);
    cy.navigateToPostmortem();
  });

  it("should generate a PDF blob URL and download the PDF", () => {
    // Make sure right panel loaded
    cy.contains(/Post-Mortems/i).should("be.visible");

    // 1 — The Export PDF link should exist
    cy.contains("Export PDF")
      .first()
      .should("be.visible")
      .as("exportBtn");

    // 2 — Trigger rendering of the PDFDownloadLink (React-PDF generates a blob URL)
    cy.get("@exportBtn").trigger("mouseover");

    // 3 — Now check the link has an href (blob URL)
    cy.get("@exportBtn")
      .invoke("attr", "href")
      .should("match", /^blob:/);   // example: blob:http://localhost/8b9c...

    // 4 — Confirm the file name is correct (PM-xxxx-xxx.pdf)
    cy.get("@exportBtn")
      .invoke("attr", "download")
      .should("match", /^PM-\d{4}-\d{3}\.pdf$/);

    // 5 — Click the button to trigger the actual download
    cy.get("@exportBtn").click();

    // Optional: Validate Chrome download happened (if downloads folder enabled)
    // Requires Cypress Download Plugin
  });

  afterEach(() => {
    cy.logout();
  });
});
