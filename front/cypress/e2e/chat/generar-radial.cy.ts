/// <reference types="cypress" />

// TC-36
describe("Generar gráfico radial en el chatbot", () => {
    const TEST_EMAIL = 'testUser@gmail.com'
    const TEST_PASSWORD = 'hola123'

    beforeEach(() => {
        // Login before each test
        cy.login(TEST_EMAIL, TEST_PASSWORD)
    })
  
    it("debe generar un gráfico radial al solicitarlo", () => {
        cy.xpath('/html/body/div[1]/div/div/div[2]/div/div[1]/div/div[2]/ul/li[2]/a').click()
        cy.xpath('/html/body/div[1]/div/main/div/div/div/div[3]/form/div/div[1]/div/textarea').type('What is the average value?')
        cy.xpath('/html/body/div[1]/div/main/div/div/div/div[3]/form/div/div[1]/div/textarea').type('{enter}')
        cy.wait(10000)
        cy.xpath('/html/body/div[1]/div/main/div/div/div/div[2]/div[2]/div/div[2]/div[1]/div[1]').should('contain.text', 'Radial Chart - Shape')
    })

    afterEach(() => {
        // Logout after each test
        cy.logout()
    })
})