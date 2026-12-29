import Sinon from 'sinon';
import { beforeEach, describe, it } from 'twd-js/runner';
import { expect, screenDom, twd, userEvent } from 'twd-js';
import { dropDraft } from '../lib/profileDraft';
import { mockAccount, mockSessions, signedIn, unauthorized } from './authUtils';
import sessionsMock from './mocks/sessions.json';
import userMock from './mocks/user.json';

const { getByRole, findByRole, findByLabelText } = screenDom;

describe('Account', () => {
  beforeEach(() => {
    Sinon.restore();
    twd.clearRequestMockRules();
    dropDraft(userMock.sub);
  });

  it('should preview the profile while typing and save it', async () => {
    const profile = { displayName: 'Marta Vidal', jobTitle: 'Head of Design', website: 'https://marta.example.com' };
    signedIn();
    await mockAccount();
    await twd.mockRequest('saveProfile', { url: '/api/account', method: 'PUT', status: 200, response: { profile } });
    await twd.visit('/account');

    const jobTitle = await findByLabelText('Job title (optional)');
    await userEvent.clear(jobTitle);
    await userEvent.type(jobTitle, profile.jobTitle);
    await userEvent.type(getByRole('textbox', { name: 'Website (optional)' }), profile.website);
    const preview = getByRole('region', { name: 'Preview' });
    twd.should(preview, 'contain.text', 'Head of Design');
    twd.should(preview, 'contain.text', 'marta.example.com');

    await userEvent.click(getByRole('button', { name: 'Save profile' }));
    const rule = await twd.waitForRequest('saveProfile');
    expect(rule.request).to.deep.equal(profile);
    twd.should(await screenDom.findByText('Profile saved'), 'be.visible');
  });

  it('should explain what to fix before saving the profile', async () => {
    const profile = { displayName: 'Marta V.', jobTitle: 'Designer', website: 'https://marta.example.com' };
    signedIn();
    await mockAccount();
    await twd.mockRequest('saveProfile', { url: '/api/account', method: 'PUT', status: 200, response: { profile } });
    await twd.visit('/account');

    const name = await findByLabelText('Display name');
    const website = await findByLabelText('Website (optional)');
    await userEvent.clear(name);
    await userEvent.type(website, 'marta.example.com');
    await userEvent.click(getByRole('button', { name: 'Save profile' }));

    twd.should(await screenDom.findByText('Write the name other people will see.'), 'be.visible');
    twd.should(await screenDom.findByText('Use a full address that starts with https://'), 'be.visible');
    twd.should(name, 'be.focused');
    expect(twd.getRequestCount('saveProfile')).to.equal(0);

    await userEvent.type(name, profile.displayName);
    await userEvent.clear(website);
    await userEvent.type(website, profile.website);
    await userEvent.click(getByRole('button', { name: 'Save profile' }));
    const rule = await twd.waitForRequest('saveProfile');
    expect(rule.request).to.deep.equal(profile);
    twd.should(await screenDom.findByText('Profile saved'), 'be.visible');
  });

  it('should revoke a session after confirming it', async () => {
    signedIn();
    await mockAccount();
    await twd.mockRequest('revokeSession', { url: '/api/account/sessions/3', method: 'DELETE', status: 204, response: null });
    await twd.visit('/account');
    await userEvent.click(await findByRole('tab', { name: 'Security' }));
    // By role: the panels stay mounted, and findByText would find the text before the tab opens
    twd.should(await findByRole('tabpanel', { name: 'Security' }), 'contain.text', 'Email and password');
    await userEvent.click(getByRole('tab', { name: 'Sessions' }));
    await userEvent.click(await findByRole('button', { name: 'Revoke Firefox on Windows' }));
    twd.should(await findByRole('dialog', { name: 'Revoke Firefox on Windows?' }), 'be.visible');
    expect(twd.getRequestCount('revokeSession')).to.equal(0);

    // The app loads the list again after revoking
    await mockSessions({ sessions: sessionsMock.sessions.filter(({ id }) => id !== 3) });
    await userEvent.click(getByRole('button', { name: 'Revoke access' }));
    await twd.waitForRequest('revokeSession');
    twd.should(await screenDom.findByText('Firefox on Windows no longer has access.'), 'be.visible');
    await twd.waitFor(() => expect(screenDom.queryByRole('rowheader', { name: /Firefox/ })).to.equal(null));
    twd.should(getByRole('rowheader', { name: /Safari/ }), 'be.visible');
  });

  it('should keep the changes when the session expires on save', async () => {
    signedIn();
    await mockAccount();
    await twd.mockRequest('saveProfile', { url: '/api/account', method: 'PUT', ...unauthorized });
    await twd.visit('/account');
    const jobTitle = await findByLabelText('Job title (optional)');
    await userEvent.clear(jobTitle);
    await userEvent.type(jobTitle, 'Head of Design');
    await userEvent.click(getByRole('button', { name: 'Save profile' }));

    twd.should(await findByRole('alert'), 'contain.text', 'Your session expired before we could save your profile.');
    await twd.url().should('contain.url', '/login');

    // Auth0 brings the user back, signed in again
    await userEvent.click(getByRole('button', { name: 'Log In' }));
    await twd.visit('/account');
    twd.should(await screenDom.findByText(/We kept the changes you made/), 'be.visible');
    twd.should(await findByLabelText('Job title (optional)'), 'have.value', 'Head of Design');
  });
});
