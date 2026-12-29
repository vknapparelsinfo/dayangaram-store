import { SIZES } from '../config';

export const ROUTES = {
  home: '/',
  drop: '/drop',
  product: (slug: string) => `/products/${slug}`,
  film: '/film',
  gallery: '/gallery',
  cart: '/cart',
  checkout: '/checkout',
  waitingRoom: '/waiting-room',
  payment: (orderId: string) => `/payment/${encodeURIComponent(orderId)}`,
  confirmation: (orderId: string) => `/confirmation/${encodeURIComponent(orderId)}`,
  track: '/track',
  order: (orderId: string) => `/orders/${encodeURIComponent(orderId)}`,
  verify: (code?: string) => (code ? `/verify/${encodeURIComponent(code)}` : '/verify'),
  policies: (slug: string) => `/policies/${slug}`,
  contact: '/contact',
  staffLogin: '/staff/login',
  staffMfa: '/staff/mfa',
  staffOperations: '/staff/operations',
  staffFinance: '/staff/finance',
  staffFilm: '/staff/film',
  staffFactory: '/staff/factory',
} as const;

export const FOOTER_NAV = [
  { to: ROUTES.home, label: 'Home' },
  { to: ROUTES.drop, label: 'Shop the drop' },
  { to: ROUTES.film, label: 'The film' },
  { to: ROUTES.gallery, label: 'Gallery' },
  { to: ROUTES.track, label: 'Track order' },
  { to: ROUTES.verify(), label: 'Verify a tee' },
  { to: ROUTES.policies('terms'), label: 'Help & policies' },
] as const;

export const RETURN_BAR_LINKS = [
  { to: ROUTES.drop, label: 'Shop Drop', mobileLabel: 'Shop', mobileKeep: true },
  { to: ROUTES.product('limited-edition'), label: 'Limited Tee', mobileLabel: 'Limited', mobileKeep: false },
  { to: ROUTES.track, label: 'Track Order', mobileLabel: 'Track', mobileKeep: false },
  { to: ROUTES.verify(), label: 'Verify Tee', mobileLabel: 'Verify', mobileKeep: false },
] as const;

export const POLICY_NAV = [
  { to: ROUTES.policies('terms'), label: 'Terms' },
  { to: ROUTES.policies('shipping'), label: 'Shipping' },
  { to: ROUTES.policies('refund'), label: 'Refunds & Exchange' },
  { to: ROUTES.policies('privacy'), label: 'Privacy' },
  { to: ROUTES.contact, label: 'Contact (Tresora)' },
] as const;

export const STAFF_ADMIN_NAV = [
  { to: ROUTES.staffOperations, label: 'Operations' },
  { to: ROUTES.staffFinance, label: 'Finance' },
  { to: ROUTES.staffFilm, label: 'Film Partner' },
  { to: ROUTES.staffFactory, label: 'Factory' },
] as const;

export const SIZE_GUIDE_ROWS = SIZES.map((size, i) => ({
  size,
  chestInches: 38 + i * 2,
  lengthInches: 27 + i,
}));

export const PHASE_NOTICE = {
  COMING_SOON: 'Pre-booking opens soon. You can browse both tees and check sizing now.',
  CLOSED: 'Pre-booking is now closed. Order tracking and certificate verification remain available.',
  ALL_SOLD_OUT:
    'Both tees are currently sold out. Order tracking and certificate verification remain available.',
} as const;

export const PEEK_FOOTER_QUIPS: ReadonlyArray<{
  text: string;
  ctaLabel?: string;
  to?: string;
}> = [
  { text: 'Seen the Limited Edition?', ctaLabel: 'Check it', to: ROUTES.product('limited-edition') },
  { text: 'Only 1,000 numbered pieces!' },
  { text: 'Adavadi gang forever.' },
  { text: 'Don’t leave without the tee!', ctaLabel: 'Shop drop', to: ROUTES.drop },
  { text: 'Tap the watch for luck.' },
];

export const PEEK_FOOTER_COPY = {
  shakaFlash: 'Adavadi mode: ON · Grab your tee before the drop closes!',
  copyright: '© Dayangaram · Official Film Merchandise',
  seller: 'Sold by Tresora · Operated by VKN Apparels',
  creditPrefix: 'Website by VKN Nextgen · ',
  staffLabel: 'Staff Portal',
  backToTopLabel: 'Top',
  vjAriaLabel: 'VJ Siddhu peeking from behind the Dayangaram footer — click for a message',
  shakaAriaLabel: 'Flash the Adavadi shaka wave',
} as const;
