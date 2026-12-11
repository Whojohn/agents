// Source: lightningcss v1.33.0 src/css_modules.rs (CssModule::new + fn hash), read at
// https://raw.githubusercontent.com/parcel-bundler/lightningcss/v1.33.0/src/css_modules.rs
// Re-implementation of lightningcss css_modules::hash (Rust DefaultHasher = SipHash-1-3, keys 0,0;
// str::hash writes bytes + 0xff; finish() as u32; custom base64 alphabet, no padding).
const M = (1n << 64n) - 1n;
const rotl = (x, b) => ((x << BigInt(b)) | (x >> BigInt(64 - b))) & M;
function sip13(bytes) {
  let v0 = 0x736f6d6570736575n, v1 = 0x646f72616e646f6dn, v2 = 0x6c7967656e657261n, v3 = 0x7465646279746573n;
  const round = () => {
    v0 = (v0 + v1) & M; v1 = rotl(v1, 13); v1 ^= v0; v0 = rotl(v0, 32);
    v2 = (v2 + v3) & M; v3 = rotl(v3, 16); v3 ^= v2;
    v0 = (v0 + v3) & M; v3 = rotl(v3, 21); v3 ^= v0;
    v2 = (v2 + v1) & M; v1 = rotl(v1, 17); v1 ^= v2; v2 = rotl(v2, 32);
  };
  const len = bytes.length;
  let i = 0;
  for (; i + 8 <= len; i += 8) {
    let m = 0n;
    for (let j = 7; j >= 0; j--) m = (m << 8n) | BigInt(bytes[i + j]);
    v3 ^= m; round(); v0 ^= m;
  }
  let b = BigInt(len & 0xff) << 56n;
  for (let j = len - i - 1; j >= 0; j--) b |= BigInt(bytes[i + j]) << BigInt(8 * j);
  v3 ^= b; round(); v0 ^= b;
  v2 ^= 0xffn; round(); round(); round();
  return (v0 ^ v1 ^ v2 ^ v3) & M;
}
const ALPHA = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890_-';
function b64(bytes) {
  let out = '', bits = 0, acc = 0;
  for (const by of bytes) { acc = (acc << 8) | by; bits += 8; while (bits >= 6) { bits -= 6; out += ALPHA[(acc >> bits) & 63]; } }
  if (bits > 0) out += ALPHA[(acc << (6 - bits)) & 63];
  return out;
}
export function lcssHash(s) {
  const bytes = [...Buffer.from(s, 'utf8'), 0xff];
  const h = Number(sip13(bytes) & 0xffffffffn);
  const le = [h & 255, (h >>> 8) & 255, (h >>> 16) & 255, (h >>> 24) & 255];
  return b64(le);
}
