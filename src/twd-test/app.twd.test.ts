import Sinon from 'sinon';
import { beforeEach, describe, it } from 'twd-js/runner';
import { expect, screenDom, twd, userEvent } from 'twd-js';
import { api } from '../api/client';
import { mockNotes, signedIn, signedInWithoutToken, unauthorized } from './authUtils';
import noteCreatedMock from './mocks/noteCreated.json';
import notesMock from './mocks/notes.json';

describe('Notes', () => {
  beforeEach(() => {
    Sinon.restore();
    twd.clearRequestMockRules();
  });

  it('should show the user and an empty list', async () => {
    signedIn();
    await mockNotes();
    await twd.visit('/');
    twd.should(await screenDom.findByRole('heading', { name: 'Your notes', level: 1 }), 'be.visible');
    twd.should(await screenDom.findByText('Marta Vidal'), 'be.visible');
    twd.should(await screenDom.findByText('marta@example.com'), 'be.visible');
    twd.should(await screenDom.findByText('No notes yet. Add your first one.'), 'be.visible');
  });

  it('should send the access token to the API', async () => {
    const get = Sinon.spy(api, 'get');
    signedIn();
    await mockNotes(notesMock);
    await twd.visit('/');
    twd.should(await screenDom.findByRole('heading', { name: 'Renew the TLS certificate' }), 'be.visible');
    expect(get.firstCall.args[1]?.headers).to.deep.equal({ Authorization: 'Bearer fake-token' });
  });

  it('should add a note', async () => {
    signedIn();
    await mockNotes(notesMock);
    await twd.mockRequest('createNote', {
      url: '/api/notes',
      method: 'POST',
      status: 201,
      response: noteCreatedMock,
    });
    await twd.visit('/');
    await screenDom.findByRole('heading', { name: 'Renew the TLS certificate' });

    // The app loads the list again after saving
    await mockNotes({ notes: [noteCreatedMock.note, ...notesMock.notes] });
    await userEvent.type(await screenDom.findByLabelText('Title'), 'Rotate the API keys');
    await userEvent.type(await screenDom.findByLabelText('Content (optional)'), 'Staging first.');
    await userEvent.click(await screenDom.findByRole('button', { name: 'Add note' }));

    const rule = await twd.waitForRequest('createNote');
    expect(rule.request).to.deep.equal({ title: 'Rotate the API keys', content: 'Staging first.' });
    twd.should(await screenDom.findByRole('heading', { name: 'Rotate the API keys' }), 'be.visible');
    twd.should(await screenDom.findByLabelText('Title'), 'have.value', '');
  });

  it('should keep the text when a note cannot be saved', async () => {
    signedIn();
    await mockNotes();
    await twd.mockRequest('createNote', {
      url: '/api/notes',
      method: 'POST',
      status: 500,
      response: '<!DOCTYPE html><html lang="en"><body><pre>Internal Server Error</pre></body></html>',
      responseHeaders: { 'Content-Type': 'text/html' },
    });
    await twd.visit('/');
    await userEvent.type(await screenDom.findByLabelText('Title'), 'Rotate the API keys');
    await userEvent.click(await screenDom.findByRole('button', { name: 'Add note' }));
    twd.should(await screenDom.findByRole('alert'), 'contain.text', 'We could not save the note');
    twd.should(await screenDom.findByLabelText('Title'), 'have.value', 'Rotate the API keys');
  });

  it('should load the notes again after an error', async () => {
    signedIn();
    await twd.mockRequest('getNotes', {
      url: '/api/notes',
      method: 'GET',
      status: 500,
      response: '<!DOCTYPE html><html lang="en"><body><pre>Internal Server Error</pre></body></html>',
      responseHeaders: { 'Content-Type': 'text/html' },
    });
    await twd.visit('/');
    twd.should(await screenDom.findByRole('alert'), 'contain.text', 'We could not load your notes.');

    await mockNotes(notesMock);
    await userEvent.click(await screenDom.findByRole('button', { name: 'Try again' }));
    twd.should(await screenDom.findByRole('heading', { name: 'Renew the TLS certificate' }), 'be.visible');
  });

  it('should go back to login when the API refuses the token', async () => {
    signedIn();
    await twd.mockRequest('getNotes', { url: '/api/notes', method: 'GET', ...unauthorized });
    await twd.visit('/');
    twd.should(await screenDom.findByRole('alert'), 'contain.text', 'Your session has expired');
    await twd.url().should('contain.url', '/login');
  });

  it('should go back to login when Auth0 does not renew the token', async () => {
    signedInWithoutToken();
    await mockNotes(notesMock);
    await twd.visit('/');
    twd.should(await screenDom.findByRole('alert'), 'contain.text', 'Your session has expired');
    expect(twd.getRequestCount('getNotes')).to.equal(0);
  });
});
