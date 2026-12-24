/** Bytes per number and numbers per item, as glTF names them. */
export const WIDTH: Record<number, number> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2 };
export const SIZE: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

type Numbers = Uint8Array | Uint16Array;
type Accessor = { bufferView?: number; componentType: number; type: string; count: number };
type Document = {
  asset: { extras?: { packed?: [string, number][] } };
  accessors: Accessor[];
  bufferViews: { buffer: number; byteOffset: number; byteLength: number; byteStride?: number; target: number }[];
  buffers: { byteLength: number }[];
  meshes: { primitives: { attributes: Record<string, number>; indices: number }[] }[];
};

/**
 * What a new vertex probably looks like, judging by the ones before it: the
 * fourth corner of a parallelogram for places, a neighbour for the rest.
 */
export function guesses(triangles: Uint16Array, count: number) {
  // For each vertex: two neighbours, and the corner across the edge they share.
  const [first, second, across] = [new Int32Array(count).fill(-1), new Int32Array(count), new Int32Array(count)];
  let top = 0;
  for (let t = 0; t < triangles.length; t += 3) {
    for (let k = 0; k < 3; k += 1) {
      const v = triangles[t + k];
      if (v !== top) continue;
      top += 1;
      const p = triangles[t + (k + 1) % 3];
      const q = triangles[t + (k + 2) % 3];
      const one = p < v ? p : q < v ? q : v - 1;
      let [two, far] = [one, one];
      if (t && p < v && q < v) {
        // Only the triangle just before can share the edge; that is the usual case.
        const [a, b, c] = [triangles[t - 3], triangles[t - 2], triangles[t - 1]];
        const other = a !== p && a !== q ? a : b !== p && b !== q ? b : c;
        if ((a === p || b === p || c === p) && (a === q || b === q || c === q)) [two, far] = [q, other];
      }
      first[v] = one;
      second[v] = two;
      across[v] = far;
    }
  }
  return (values: Numbers, size: number, v: number, k: number, kind: string) => {
    const x = first[v];
    if (x < 0) return 0;
    const beside = values[x * size + k];
    if (kind === "POSITION") return beside + values[second[v] * size + k] - values[across[v] * size + k];
    // Shade changes all three colours alike, so follow what red just did.
    if (kind === "COLOR_0" && k > 0 && k < 3 && values[x * size]) return Math.min(255, Math.round(beside * values[v * size] / values[x * size]));
    return beside;
  };
}

/** Turns a model packed by tools/pack.mjs back into a plain GLB. */
export function unpack(file: ArrayBuffer): ArrayBuffer {
  const view = new DataView(file);
  const jsonLength = view.getUint32(12, true);
  const json: Document = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, jsonLength)));
  const packed = json.asset.extras?.packed;
  if (!packed) return file;

  const streams = new Map<string, { bytes: Uint8Array; at: number }>();
  let offset = 28 + jsonLength;
  for (const [name, length] of packed) {
    streams.set(name, { bytes: new Uint8Array(file, offset, length), at: 0 });
    offset += length;
  }
  const take = (name: string, length: number) => {
    const stream = streams.get(name)!;
    stream.at += length;
    return stream.bytes.subarray(stream.at - length, stream.at);
  };

  const parts: { data: Numbers; stride: number }[] = [];
  json.bufferViews = [];
  let total = 0;
  const keep = (accessor: Accessor, data: Numbers, stride: number) => {
    accessor.bufferView = json.bufferViews.length;
    json.bufferViews.push({ buffer: 0, byteOffset: total, byteLength: data.byteLength, ...(stride ? { byteStride: stride } : {}), target: stride ? 34962 : 34963 });
    parts.push({ data, stride });
    total += Math.ceil(data.byteLength / 4) * 4;
  };

  for (const { primitives } of json.meshes) for (const { attributes, indices } of primitives) {
    const list = json.accessors[indices];
    const [low, high] = [take("i0", list.count), take("i1", list.count)];
    const triangles = new Uint16Array(list.count);
    let top = 0;
    for (let i = 0; i < triangles.length; i += 1) {
      triangles[i] = top - (low[i] | high[i] << 8);
      if (triangles[i] === top) top += 1;
    }
    keep(list, triangles, 0);
    const guess = guesses(triangles, top);
    for (const [name, index] of Object.entries(attributes)) {
      const accessor = json.accessors[index];
      const [width, size] = [WIDTH[accessor.componentType], SIZE[accessor.type]];
      // glTF wants every vertex to start on a multiple of four bytes.
      const row = Math.ceil(width * size / 4) * 4 / width;
      const values = new (width === 1 ? Uint8Array : Uint16Array)(top * row);
      for (let k = 0; k < size; k += 1) {
        const [small, large] = [take(`${name}${k}0`, top), width === 2 ? take(`${name}${k}1`, top) : null];
        for (let v = 0; v < top; v += 1) {
          const step = small[v] | (large ? large[v] << 8 : 0);
          values[v * row + k] = guess(values, row, v, k, name) + ((step >>> 1) ^ -(step & 1));
        }
      }
      keep(accessor, values, row * width);
    }
  }

  json.buffers = [{ byteLength: total }];
  delete json.asset.extras;
  const text = new TextEncoder().encode(JSON.stringify(json));
  const textLength = Math.ceil(text.length / 4) * 4;
  const out = new ArrayBuffer(28 + textLength + total);
  const head = new DataView(out);
  [0x46546c67, 2, out.byteLength, textLength, 0x4e4f534a].forEach((value, i) => head.setUint32(i * 4, value, true));
  const bytes = new Uint8Array(out);
  bytes.fill(32, 20, 20 + textLength);
  bytes.set(text, 20);
  head.setUint32(20 + textLength, total, true);
  head.setUint32(24 + textLength, 0x004e4942, true);
  parts.forEach(({ data }, i) => bytes.set(new Uint8Array(data.buffer), 28 + textLength + json.bufferViews[i].byteOffset));
  return out;
}
