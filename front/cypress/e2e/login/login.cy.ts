describe('Login Page', () => {
  const baseUrl = 'http://localhost:5173';

  beforeEach(() => {
    // Limpiar todo antes de cada test
    cy.clearCookies();
    cy.clearLocalStorage();
    
    // Limpiar IndexedDB (donde Firebase guarda la sesión)
    indexedDB.databases().then((databases) => {
      databases.forEach((db) => {
        indexedDB.deleteDatabase(db.name!);
      });
    });

    cy.visit(baseUrl, { timeout: 15000 });
    
    // Esperar a que cargue el formulario de login
    cy.get('#email', { timeout: 15000 }).should('be.visible');
  });

  describe('UI Elements', () => {
    it('should display login form with all required elements', () => {
      cy.contains('h2', 'Sign In').should('be.visible');
      cy.contains('Welcome back to AIOps Dashboard').should('be.visible');
      cy.get('#email').should('be.visible');
      cy.get('#password').should('be.visible');
      cy.get('button[type="submit"]').contains('Sign In').should('be.visible');
      cy.contains('Forgot password?').should('be.visible');
    });
  });

  describe('Form Validation', () => {
    it('should show error when submitting empty form', () => {
      cy.get('button[type="submit"]').click();
      cy.get('#email:invalid').should('exist');
    });

    it('should show error when submitting with only email', () => {
      cy.get('#email').type('test@example.com');
      cy.get('button[type="submit"]').click();
      cy.get('#password:invalid').should('exist');
    });

    it('should show error for invalid credentials', () => {
      cy.get('#email').type('wrong@email.com');
      cy.get('#password').type('wrongpassword');
      cy.get('button[type="submit"]').click();
      
      cy.get('[data-testid="login-error"]', { timeout: 10000 }).should('be.visible');
      cy.get('[data-testid="login-error"]').should('contain.text', 'Invalid email or password');
    });
  });

  describe('Forgot Password Flow', () => {
    it('should navigate to forgot password form', () => {
      cy.contains('Forgot password?').click();
      cy.contains('h2', 'Reset Password').should('be.visible');
      cy.contains('Enter your email address').should('be.visible');
      cy.get('#email').should('be.visible');
      cy.contains('Send Reset Link').should('be.visible');
    });

    it('should navigate back to login from forgot password', () => {
      cy.contains('Forgot password?').click();
      cy.contains('Back to Sign In').click();
      cy.contains('h2', 'Sign In').should('be.visible');
    });
  });

  describe('Successful Login', () => {
    it('should login successfully with valid credentials', () => {
      const testEmail = 'a01251953@tec.mx';
      const testPassword = 'liam123';

      cy.get('#email').type(testEmail);
      cy.get('#password').type(testPassword);
      cy.get('button[type="submit"]').click();

      // Verificar que el login fue exitoso viendo el contenido del dashboard
      cy.contains('Dashboard', { timeout: 15000 }).should('be.visible');
      cy.contains('Sign Out').should('be.visible');
    });
  });

  describe('Button States', () => {
    it('should disable button while submitting', () => {
      cy.get('#email').type('test@example.com');
      cy.get('#password').type('password123');
      cy.get('button[type="submit"]').click();
      
      cy.get('button[type="submit"]').should('contain.text', 'Signing In...');
    });
  });
});