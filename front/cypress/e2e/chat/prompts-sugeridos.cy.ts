/// <reference types="cypress" />

// TC-39
describe("Generar el gráfico de botón de prompt sugerido", () => {
    const TEST_EMAIL = 'testUser@gmail.com'
    const TEST_PASSWORD = 'hola123'

    beforeEach(() => {
        // Login before each test
        cy.login(TEST_EMAIL, TEST_PASSWORD)
    })
    
    it("debe generar un gráfico de barras al solicitarlo con el prompt sugerido", () => {
        cy.xpath('/html/body/div[1]/div/div/div[2]/div/div[1]/div/div[2]/ul/li[2]/a').click()
        cy.xpath('/html/body/div[1]/div/main/div/div/div/div[2]/div[2]/button[1]').click()

        cy.wait(10000)
        cy.xpath('/html/body/div[1]/div/main/div/div/div/div[2]/div[2]/div/div[2]/div[1]/div[1]').should('contain.text', 'Bar Chart')
    })

    afterEach(() => {
        // Logout after each test
        cy.logout()
    })
})