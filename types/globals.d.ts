export {};

export type Roles = "admin";

declare global {
  /**
   * Requires the Clerk session token to include the user's public metadata:
   * Clerk Dashboard → Sessions → Customize session token →
   *   { "metadata": "{{user.public_metadata}}" }
   */
  interface CustomJwtSessionClaims {
    metadata?: {
      role?: Roles;
    };
  }
}
