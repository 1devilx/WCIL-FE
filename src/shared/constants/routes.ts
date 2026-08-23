export const ROUTES = {
  home: "/",
  quiz: "/quiz",
  results: "/results",
  compare: "/compare",
  howItWorks: "/how-it-works",
  about: "/about",
  area: (slug: string) => `/areas/${slug}`,
} as const;
