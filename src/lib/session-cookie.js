// `__Host-` cookies require HTTPS; local development over http uses an unprefixed name.
export const SESSION_COOKIE = process.env.NODE_ENV === 'production' ? '__Host-mr_session' : 'mr_session';
export const MFA_COOKIE = process.env.NODE_ENV === 'production' ? '__Host-mr_mfa' : 'mr_mfa';
