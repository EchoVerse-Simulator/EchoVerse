import { describe, it, expect } from 'vitest';
import { releaseConfigErrors } from '../releaseConfig';

const good = { VITE_REGISTRATION_URL: 'https://echoverse-registration.example.workers.dev/v1/registrations', VITE_CONTROLLER_NAME: 'Example Organisation', VITE_PRIVACY_CONTACT: 'privacy@example.org' };
describe('release configuration guard', () => {
  it('accepts a complete release configuration', () => expect(releaseConfigErrors(good, 'production')).toEqual([]));
  it('accepts a web link as the privacy contact', () => expect(releaseConfigErrors({ ...good, VITE_PRIVACY_CONTACT: 'https://example.org/privacy' }, 'production')).toEqual([]));
  it('does not check development or test builds', () => { expect(releaseConfigErrors({}, 'development')).toEqual([]); expect(releaseConfigErrors({}, 'test')).toEqual([]); });
  it('refuses a release with anything missing, naming exactly what to fix', () => {
    expect(releaseConfigErrors({}, 'production')).toHaveLength(3);
    expect(releaseConfigErrors({ ...good, VITE_CONTROLLER_NAME: ' ' }, 'production').join()).toMatch(/VITE_CONTROLLER_NAME/);
    expect(releaseConfigErrors({ ...good, VITE_PRIVACY_CONTACT: 'call me' }, 'production').join()).toMatch(/VITE_PRIVACY_CONTACT/);
    expect(releaseConfigErrors({ ...good, VITE_REGISTRATION_URL: 'http://reg.example.org/x' }, 'production').join()).toMatch(/https/);
    expect(releaseConfigErrors({ ...good, VITE_REGISTRATION_URL: 'not a url' }, 'production').join()).toMatch(/not a valid/);
  });
});
