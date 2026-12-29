import Sinon from 'sinon';
import { beforeEach, describe, it } from 'twd-js/runner';
import { expect, screenDom, twd, userEvent } from 'twd-js';
import { checkingSession, mockNotes, signedIn, signedOut } from './authUtils';

describe('Session', () => {
  beforeEach(() => {
    Sinon.restore();
    twd.clearRequestMockRules();
  });

  it('should send a signed-out user to login', async () => {
    signedOut();
    await twd.visit('/');
    twd.should(await screenDom.findByRole('heading', { name: 'Sign in to continue' }), 'be.visible');
    await twd.url().should('contain.url', '/login');
  });

  it('should start the Auth0 login from the button', async () => {
    const auth = signedOut();
    await twd.visit('/login');
    await userEvent.click(await screenDom.findByRole('button', { name: 'Log In' }));
    expect(auth.loginWithRedirect.callCount).to.equal(1);
  });

  it('should wait while Auth0 checks the session', async () => {
    checkingSession();
    await twd.visit('/');
    twd.should(await screenDom.findByRole('status'), 'have.text', 'Loading your session...');
    await twd.url().should('not.contain.url', '/login');
  });

  it('should log out and come back to the app', async () => {
    const auth = signedIn();
    await mockNotes();
    await twd.visit('/');
    await userEvent.click(await screenDom.findByRole('button', { name: 'Log Out' }));
    expect(auth.logout.firstCall.args).to.deep.equal([{ logoutParams: { returnTo: window.location.origin } }]);
  });
});
