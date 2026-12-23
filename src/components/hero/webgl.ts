let supported: boolean | null = null;
let software = false;

/** Checked once: browsers limit how many WebGL contexts a page may open. */
export function supportsWebGL() {
  if (supported === null) {
    try {
      const context = document.createElement("canvas").getContext("webgl2");
      supported = Boolean(context);
      const info = context?.getExtension("WEBGL_debug_renderer_info");
      const name = info ? String(context!.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
      software = /swiftshader|llvmpipe|basic render|software/i.test(name);
      context?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      supported = false;
    }
  }
  return supported;
}

/** Without a graphics card, edge smoothing alone doubles the time per frame. */
export const smoothEdges = () => supportsWebGL() && !software;
