import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { unpack } from "./unpack";

/** Loads the models as tools/pack.mjs stores them, at about half the download. */
export class ModelLoader extends GLTFLoader {
  parse(...[data, ...rest]: Parameters<GLTFLoader["parse"]>) {
    super.parse(data instanceof ArrayBuffer ? unpack(data) : data, ...rest);
  }
}
