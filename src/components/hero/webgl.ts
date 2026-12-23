let supported: boolean | null = null;

/** Checked once: browsers limit how many WebGL contexts a page may open. */
export function supportsWebGL() {
  if (supported === null) {
    try {
      const context = document.createElement("canvas").getContext("webgl2");
      supported = Boolean(context);
      context?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      supported = false;
    }
  }
  return supported;
}
