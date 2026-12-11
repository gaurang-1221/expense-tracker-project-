const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

export const validateEmailField = (email) => {
  const trimmed = email.trim();
  if (!trimmed) return 'Email is required';
  if (!EMAIL_REGEX.test(trimmed)) return 'Please enter a valid email address';
  return '';
};

export const validatePasswordField = (password) => {
  if (!password) return 'Password is required';
  if (password.length < 6) return 'Password must be at least 6 characters';
  return '';
};
