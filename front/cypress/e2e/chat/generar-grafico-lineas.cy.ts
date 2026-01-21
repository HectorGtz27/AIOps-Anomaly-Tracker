/// <reference types="cypress" />

// TC-34
describe("Generar gráfico de línea en el chatbot", () => {
    const TEST_EMAIL = 'testUser@gmail.com'
    const TEST_PASSWORD = 'hola123'

    beforeEach(() => {
        // Login before each test
        cy.login(TEST_EMAIL, TEST_PASSWORD)
    })
  
    it("debe generar un gráfico de lineas al solicitarlo", () => {
        cy.xpath('/html/body/div[1]/div/div/div[2]/div/div[1]/div/div[2]/ul/li[2]/a').click()
        cy.xpath('/html/body/div[1]/div/main/div/div/div/div[3]/form/div/div[1]/div/textarea').type('Generate a line chart that shows the values over time for the PROCESS_Time metric')
        cy.xpath('/html/body/div[1]/div/main/div/div/div/div[3]/form/div/div[1]/div/textarea').type('{enter}')
        cy.wait(10000)
        cy.xpath('/html/body/div[1]/div/main/div/div/div/div[2]/div[2]/div/div[2]/div[1]/div[1]').should('contain.text', 'Line Chart')
    })

    afterEach(() => {
        // Logout after each test
        cy.logout()
    })
})