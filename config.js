/* Page settings. Empty string = placeholder stays visible / feature off. */
window.PB_CONFIG = {
  // Calendly event-type link for the brand call (Aiden's), e.g. https://calendly.com/USERNAME/whitelist-wealth-brand-call
  // Empty = the qualified screen shows the "[CALENDLY: Aiden]" placeholder box.
  CALENDLY_URL: "https://calendly.com/aiden-maselli/whitelist-wealth-x-brand-partnership",

  // VSL embed URL (YouTube / Vimeo / Wistia / Loom *embed* URL). Empty = "[VSL]" placeholder box.
  VSL_EMBED_URL: "",

  // Thank-you page video embed URL. Empty = "[THANK-YOU VSL]" placeholder box.
  THANKYOU_VSL_URL: "",

  // Plain Trybe link, no referral code.
  TRYBE_URL: "https://jointrybe.com",

  CONTACT_EMAIL: "Austin@inspiredwithaustin.net",

  TERMS_URL: "/terms",
  PRIVACY_URL: "/privacy",

  // true = borderline applicants see the calendar too.
  REVIEW_GOES_TO_CALENDAR: true,

  // Application capture (Apps Script web app URL ending /exec). Empty = capture off.
  // The page text says applications are saved: CAPTURE_URL and the v3 consent text must go live together.
  CAPTURE_URL: "https://script.google.com/macros/s/AKfycbydY0cW09s6H7L0o8I5Eo1H4s6Dqlem6rOfphZzPtLckYbmyQ37pjud2086KUVgt9QG/exec",
  // Same value as PUBLIC_TOKEN in Code.gs. Public by design; it only stops drive-by posts.
  CAPTURE_TOKEN: "w48dijFrpqBDNSPgqGWyIQ2lKQ0gjyZS",

  // Bump CONSENT_VERSION whenever the consent sentence changes; PRIVACY_VERSION / TERMS_VERSION = "Last updated" date on those pages.
  CONSENT_VERSION: "consent-brands-ww-v3",
  PRIVACY_VERSION: "2026-12-05",
  TERMS_VERSION: "2026-12-05",

  THANK_YOU_PATH: "/thank-you"
};
