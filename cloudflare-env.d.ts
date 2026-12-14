declare namespace Cloudflare {
  interface Env {
    GT_OWNER_SHA256?: string;
    DB?: D1Database;
    GT_AUTH_URL?: string;
    GT_AUTH_PUBLISHABLE_KEY?: string;
    BUCKET?: R2Bucket;
  }
}
