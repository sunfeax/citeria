export const routePaths = {
  home: '/',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  profile: '/profile',
  offerings: '/offerings',
  specialists: '/specialists',
  help: '/help',
  bookings: '/bookings',
  myServices: '/my-services',
};

export const publicRoutePaths: readonly string[] = [
  routePaths.home,
  routePaths.login,
  routePaths.register,
  routePaths.forgotPassword,
  routePaths.offerings,
  routePaths.help,
];
