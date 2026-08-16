/**
 * Host loader entry for the browser-only cache-hit-precision plugin.
 *
 * The stats-line rewrite lives entirely in the browser half (`./client`);
 * the host half exists so the Loader entry has a Node-side module to
 * import. See the package README for the full mechanism.
 */

/** Provides no host-side behavior. */
export function apply(): void {}
