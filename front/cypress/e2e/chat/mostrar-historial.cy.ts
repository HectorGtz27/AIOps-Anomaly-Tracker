/// <reference types="cypress" />

// TC-38
describe("Navegar y cargar una coversación en el historial", () => {
    const TEST_EMAIL = 'testUser@gmail.com'
    const TEST_PASSWORD = 'hola123'

    beforeEach(() => {
        // Login before each test
        cy.login(TEST_EMAIL, TEST_PASSWORD)
    })
  
    it("debe generar una tabla al solicitarlo", () => {
        cy.xpath('/html/body/div[1]/div/div/div[2]/div/div[1]/div/div[2]/ul/li[2]/a').click()
        cy.xpath('/html/body/div[1]/div/main/div/div/div/div[1]/div/button[2]').click()
        cy.xpath('/html/body/div[1]/div/main/div/div/div[3]/div[2]/div[1]').click()

        cy.wait(2000)

        cy.xpath('/html/body/div[1]/div/main/div/div/div/div[1]/h2').should('not.contain.text', 'Chat With AI')
    })

    afterEach(() => {
        // Logout after each test
        cy.logout()
    })
})