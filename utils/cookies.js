export const authCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 1000 * 60 * 60 * 24,
});

export const clearCookieOptions = () => {
  const { maxAge, ...rest } = authCookieOptions();
  return rest;
};
