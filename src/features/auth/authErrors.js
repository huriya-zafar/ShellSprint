const MESSAGES = {
  'auth/email-already-in-use': 'An account with this email already exists. Try logging in.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/weak-password': 'Choose a stronger password.',
  'auth/password-does-not-meet-requirements': 'This password does not meet the password rules.',
  'auth/too-many-requests': 'Too many attempts. Wait a little and try again.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
  'auth/operation-not-allowed': 'Email sign-in is not enabled for this project.',
  'auth/user-disabled': 'This account has been disabled.',
};
export const messageFor = (error) => MESSAGES[error?.code] ?? 'Something went wrong. Please try again.';

export function validate({ name, email, password, confirm }, registering) {
  if (registering && !name.trim()) return 'Enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter a valid email address.';
  if (!password) return 'Enter your password.';
  if (registering && password.length < 6) return 'Use at least 6 characters for the password.';
  if (registering && password !== confirm) return 'The passwords do not match.';
  return '';
}
