import type { Auth0ContextInterface } from '@auth0/auth0-react';
import Sinon from 'sinon';
import { twd } from 'twd-js';
import authSession from '../hooks/useAuth';
import accountMock from './mocks/account.json';
import sessionsMock from './mocks/sessions.json';
import userMock from './mocks/user.json';

const stubAuth = (state: Pick<Partial<Auth0ContextInterface>, 'isAuthenticated' | 'isLoading' | 'user'>) => {
  const auth = {
    isAuthenticated: false,
    isLoading: false,
    user: undefined,
    getAccessTokenSilently: Sinon.stub().resolves('fake-token'),
    loginWithRedirect: Sinon.stub().resolves(),
    logout: Sinon.stub().resolves(),
    ...state,
  };
  Sinon.stub(authSession, 'useAuth').returns(auth as unknown as Auth0ContextInterface);
  return auth;
};

/** What the Auth0 SDK gives the app once the PKCE login has finished. */
export const signedIn = () => stubAuth({ isAuthenticated: true, user: userMock });

export const signedOut = () => stubAuth({});

/** The SDK is still finding out whether there is a session. */
export const checkingSession = () => stubAuth({ isLoading: true });

/** Signed in, but Auth0 refuses to renew the access token without a new login. */
export const signedInWithoutToken = () => {
  const auth = signedIn();
  auth.getAccessTokenSilently.rejects(Object.assign(new Error('Login required'), { error: 'login_required' }));
  return auth;
};

/** The API refuses the token. Express answers with an HTML page, not JSON. */
export const unauthorized = {
  status: 401,
  response: '<!DOCTYPE html><html lang="en"><body><pre>UnauthorizedError: Unauthorized</pre></body></html>',
  responseHeaders: { 'Content-Type': 'text/html' },
};

export const mockNotes = (response: unknown = { notes: [] }) =>
  twd.mockRequest('getNotes', {
    url: '/api/notes',
    method: 'GET',
    status: 200,
    response,
  });

export const mockAccount = async () => {
  await twd.mockRequest('getProfile', { url: '/api/account', method: 'GET', status: 200, response: accountMock });
  await mockSessions();
};

export const mockSessions = (response: unknown = sessionsMock) =>
  twd.mockRequest('getSessions', { url: '/api/account/sessions', method: 'GET', status: 200, response });
