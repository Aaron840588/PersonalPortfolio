/**
 * Rearranges a GLB so that ordinary web compression works well on it. Nothing
 * is lost: src/components/hero/unpack.ts turns it back into a plain GLB.
 *
 *   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tools/pack.mjs IN.glb OUT.glb
 *
 * Vertices are put in the order the triangles use them. Each number is then
 * stored as its difference from a guess, one byte plane at a time, so the file
 * is mostly long runs of very small values.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { brotliCompressSync, constants } from "node:zlib";
import { guesses, unpack, WIDTH, SIZE } from "../src/components/hero/unpack.ts";

const [input, output] = process.argv.slice(2);
const file = readFileSync(input);
const jsonLength = file.readUInt32LE(12);
const json = JSON.parse(file.subarray(20, 20 + jsonLength));
const bin = file.subarray(28 + jsonLength);
if (json.asset.extras?.packed) throw new Error(`${input} is packed already`);

function read(index) {
  const { bufferView, byteOffset = 0, componentType, type, count } = json.accessors[index];
  const view = json.bufferViews[bufferView];
  const [width, size] = [WIDTH[componentType], SIZE[type]];
  if (!(width <= 2)) throw new Error("Only 8 and 16 bit data can be packed");
  const stride = view.byteStride ?? width * size;
  const values = new Uint16Array(count * size);
  for (let i = 0; i < values.length; i += 1) {
    const at = (view.byteOffset ?? 0) + byteOffset + Math.floor(i / size) * stride + (i % size) * width;
    values[i] = width === 1 ? bin[at] : bin.readUInt16LE(at);
  }
  return { values, width, size, count };
}

const planes = new Map();
const put = (name, bytes) => planes.set(name, [...(planes.get(name) ?? []), bytes]);
const accessors = [];
for (const { primitives } of json.meshes) for (const primitive of primitives) {
  const source = read(primitive.indices).values;
  // Number the vertices by first use, then store how far back each one is.
  const order = new Map();
  const triangles = source.map((v) => order.get(v) ?? (order.set(v, order.size), order.size - 1));
  const count = order.size;
  let top = 0;
  const back = triangles.map((v) => { const far = top - v; if (v === top) top += 1; return far; });
  put("i0", Uint8Array.from(back, (v) => v & 255));
  put("i1", Uint8Array.from(back, (v) => v >> 8));
  accessors.push({ ...json.accessors[primitive.indices], bufferView: undefined, byteOffset: undefined });
  const indices = accessors.length - 1;
  const guess = guesses(triangles, count);
  for (const [name, index] of Object.entries(primitive.attributes)) {
    const { values, width, size } = read(index);
    const sorted = new Uint16Array(count * size);
    for (const [from, to] of order) for (let k = 0; k < size; k += 1) sorted[to * size + k] = values[from * size + k];
    const mask = width === 1 ? 255 : 65535;
    for (let k = 0; k < size; k += 1) {
      const step = new Uint16Array(count);
      for (let v = 0; v < count; v += 1) {
        const expected = guess(sorted, size, v, k, name);
        const apart = ((sorted[v * size + k] - expected) << (32 - width * 8)) >> (32 - width * 8);
        step[v] = ((apart << 1) ^ (apart >> 31)) & mask;
      }
      put(`${name}${k}0`, Uint8Array.from(step, (v) => v & 255));
      if (width === 2) put(`${name}${k}1`, Uint8Array.from(step, (v) => v >> 8));
    }
    accessors.push({ ...json.accessors[index], bufferView: undefined, byteOffset: undefined, count });
    primitive.attributes[name] = accessors.length - 1;
  }
  primitive.indices = indices;
}

const body = Buffer.concat([...planes.values()].flat());
json.accessors = accessors;
json.asset.extras = { packed: [...planes].map(([name, parts]) => [name, parts.reduce((sum, part) => sum + part.length, 0)]) };
delete json.bufferViews;
delete json.buffers;
const chunk = (type, data, fill) => {
  const padded = Buffer.concat([data, Buffer.alloc((4 - data.length % 4) % 4, fill)]);
  const head = Buffer.alloc(8);
  head.writeUInt32LE(padded.length, 0);
  head.writeUInt32LE(type, 4);
  return Buffer.concat([head, padded]);
};
const chunks = Buffer.concat([chunk(0x4e4f534a, Buffer.from(JSON.stringify(json)), 32), chunk(0x004e4942, body, 0)]);
const head = Buffer.alloc(12);
head.write("glTF");
head.writeUInt32LE(2, 4);
head.writeUInt32LE(12 + chunks.length, 8);
const packed = Buffer.concat([head, chunks]);

// Prove that every triangle comes back exactly before writing anything.
const plain = Buffer.from(unpack(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.length)));
const corners = (data) => {
  const length = data.readUInt32LE(12);
  const doc = JSON.parse(data.subarray(20, 20 + length));
  const all = data.subarray(28 + length);
  return doc.meshes.flatMap(({ primitives }) => primitives.map(({ indices, attributes }) => {
    const get = (index) => {
      const { bufferView, byteOffset = 0, componentType, type } = doc.accessors[index];
      const view = doc.bufferViews[bufferView];
      const bytes = WIDTH[componentType] * SIZE[type];
      return (i) => all.subarray((view.byteOffset ?? 0) + byteOffset + i * (view.byteStride ?? bytes)).subarray(0, bytes).toString("hex");
    };
    const at = get(indices);
    return Array.from({ length: doc.accessors[indices].count }, (_, i) => {
      const v = Buffer.from(at(i), "hex").readUInt16LE(0);
      return Object.keys(attributes).sort().map((name) => get(attributes[name])(v)).join();
    }).join("\n");
  }));
};
if (JSON.stringify(corners(file)) !== JSON.stringify(corners(plain))) throw new Error("The packed model differs from the original");
writeFileSync(output, packed);
const sent = (data) => `${Math.round(brotliCompressSync(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } }).length / 1024)} KB`;
console.log(`${input}: ${sent(file)} -> ${sent(packed)} once compressed, checked`);
