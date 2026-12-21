// Without the trailing slash, so `${SITE_URL}/path` never doubles it (the env value may end in "/").
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.nousophia.com").replace(/\/+$/, "");
