// A small path tracer for one kind of scene: rounded slabs on a floor, lit by
// rectangular lights and a sky. Motion blur, depth of field and bounced light included.
// g++ -O3 -march=native -ffast-math -fopenmp -shared -fPIC slabs.cpp -o libslabs.so
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <vector>

struct V {
  float x, y, z;
};
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline V operator*(V a, float s) { return {a.x * s, a.y * s, a.z * s}; }
static inline V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) {
  return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}
static inline V norm(V a) { return a * (1.f / std::sqrt(dot(a, a))); }
static inline V mix(V a, V b, float t) { return a + (b - a) * t; }
static inline float fr(float x) { return x - std::floor(x); }
static inline V vec(const float* p) { return {p[0], p[1], p[2]}; }

// Linear light, straight alpha
struct Texture {
  int w, h;
  const float* rgba;
};
// How a slab looks. Where it is comes separately, for every slice of the exposure.
struct Slab {
  float w, h, t, r;  // width, height, thickness, radius of the corners
  float body[3];
  float rough;
  float front[4], back[4];  // u0 v0 u1 v1
  int32_t tex;
  float glow, spec, pad;
};
// A picture that lies on the floor: centre and half axes
struct Decal {
  float cx, cy, ax, ay, bx, by, opacity;
  int32_t tex;
};
// A rectangle that shines: centre, half axes, radiance
struct Light {
  float c[3], u[3], v[3], L[3];
};
struct Scene {
  int32_t slabs, slices, lights, textures, decals, pad;
  const float* xf;  // slices * slabs * 12: pivot, x, y, z axis
  const Slab* slab;
  const Light* light;
  const Texture* tex;
  const Decal* decal;
  const float* cam;  // slices * 16: eye, right, up, forward, tan(fov/2), aperture, focus, -
  float floor[3], floorRough, floorSpec, sky[3], skyTop[3], back[3], fogFrom, fogTo, bevel, bleed;
};

// The slabs are kept in a tree of boxes, 16 to a node, so that a ray is tested against 16 at a time
constexpr int B = 16;
struct Box16 {
  float lo[3][B], hi[3][B];
};
struct Tree {
  std::vector<int> order;
  std::vector<Box16> leaf, mid, top;
  int n;
};

static uint32_t hash(uint32_t x) {
  x ^= x >> 16;
  x *= 0x7feb352du;
  x ^= x >> 15;
  x *= 0x846ca68bu;
  x ^= x >> 16;
  return x;
}
static uint32_t spread(uint32_t v) {
  v &= 0xffff;
  v = (v | v << 8) & 0x00ff00ff;
  v = (v | v << 4) & 0x0f0f0f0f;
  v = (v | v << 2) & 0x33333333;
  v = (v | v << 1) & 0x55555555;
  return v;
}

static void put(Box16& b, int k, const float* lo, const float* hi) {
  for (int a = 0; a < 3; a++) {
    b.lo[a][k] = lo[a];
    b.hi[a][k] = hi[a];
  }
}
static void group(const std::vector<Box16>& in, int count, std::vector<Box16>& out) {
  out.resize((count + B - 1) / B);
  for (auto& b : out)
    for (int a = 0; a < 3; a++)
      for (int k = 0; k < B; k++) {
        b.lo[a][k] = 1e30f;
        b.hi[a][k] = -1e30f;
      }
  for (int i = 0; i < count; i++) {
    float lo[3], hi[3];
    for (int a = 0; a < 3; a++) {
      lo[a] = *std::min_element(in[i].lo[a], in[i].lo[a] + B);
      hi[a] = *std::max_element(in[i].hi[a], in[i].hi[a] + B);
    }
    put(out[i / B], i % B, lo, hi);
  }
}

static Tree build(const Scene& s) {
  Tree t;
  t.n = s.slabs;
  std::vector<float> lo(s.slabs * 3, 1e30f), hi(s.slabs * 3, -1e30f);
  for (int k = 0; k < s.slices; k++)
    for (int i = 0; i < s.slabs; i++) {
      const float* m = s.xf + (k * s.slabs + i) * 12;
      const Slab& q = s.slab[i];
      for (int c = 0; c < 8; c++) {
        float x = (c & 1 ? .5f : -.5f) * q.w, y = c & 2 ? 0 : -q.t, z = c & 4 ? q.h : 0;
        for (int a = 0; a < 3; a++) {
          float p = m[a] + x * m[3 + a] + y * m[6 + a] + z * m[9 + a];
          lo[i * 3 + a] = std::min(lo[i * 3 + a], p);
          hi[i * 3 + a] = std::max(hi[i * 3 + a], p);
        }
      }
    }
  float gl[2] = {1e30f, 1e30f}, gh[2] = {-1e30f, -1e30f};
  for (int i = 0; i < s.slabs; i++)
    for (int a = 0; a < 2; a++) {
      gl[a] = std::min(gl[a], lo[i * 3 + a]);
      gh[a] = std::max(gh[a], hi[i * 3 + a]);
    }
  float ext = std::max(1e-6f, std::max(gh[0] - gl[0], gh[1] - gl[1]));
  std::vector<std::pair<uint32_t, int>> key(s.slabs);
  for (int i = 0; i < s.slabs; i++) {
    auto q = [&](int a) {
      return (uint32_t)(65535 * std::min(1.f, ((lo[i * 3 + a] + hi[i * 3 + a]) * .5f - gl[a]) / ext));
    };
    key[i] = {spread(q(0)) | spread(q(1)) << 1, i};
  }
  std::sort(key.begin(), key.end());
  t.order.resize(s.slabs);
  t.leaf.resize((s.slabs + B - 1) / B);
  for (auto& b : t.leaf)
    for (int a = 0; a < 3; a++)
      for (int k = 0; k < B; k++) {
        b.lo[a][k] = 1e30f;
        b.hi[a][k] = -1e30f;
      }
  for (int i = 0; i < s.slabs; i++) {
    int j = key[i].second;
    t.order[i] = j;
    put(t.leaf[i / B], i % B, &lo[j * 3], &hi[j * 3]);
  }
  group(t.leaf, (int)t.leaf.size(), t.mid);
  group(t.mid, (int)t.mid.size(), t.top);
  return t;
}

// Which of the 16 boxes the ray meets before tmax, and where
static inline uint32_t boxes(const Box16& b, V o, V inv, float tmax, float* near) {
  float t0[B], t1[B];
#pragma omp simd
  for (int k = 0; k < B; k++) {
    float ax = (b.lo[0][k] - o.x) * inv.x, bx = (b.hi[0][k] - o.x) * inv.x, ay = (b.lo[1][k] - o.y) * inv.y,
          by = (b.hi[1][k] - o.y) * inv.y, az = (b.lo[2][k] - o.z) * inv.z, bz = (b.hi[2][k] - o.z) * inv.z;
    t0[k] = std::max(std::max(std::min(ax, bx), std::min(ay, by)), std::max(std::min(az, bz), 0.f));
    t1[k] = std::min(std::min(std::max(ax, bx), std::max(ay, by)), std::min(std::max(az, bz), tmax));
  }
  uint32_t m = 0;
  for (int k = 0; k < B; k++) {
    near[k] = t0[k];
    m |= (uint32_t)(b.lo[0][k] <= b.hi[0][k] && t0[k] <= t1[k]) << k;
  }
  return m;
}

struct Hit {
  float t;
  int id;
  V local, n;
  int face;  // 1 front, 2 back, 0 side
};

// A ray against one rounded slab in its own space
static inline bool meet(const Slab& q, V o, V d, float tmax, float& tHit, V& n, int& face) {
  float hx = q.w * .5f, iy = 1.f / (std::fabs(d.y) > 1e-9f ? d.y : 1e-9f),
        ix = 1.f / (std::fabs(d.x) > 1e-9f ? d.x : 1e-9f), iz = 1.f / (std::fabs(d.z) > 1e-9f ? d.z : 1e-9f);
  float ya = (-q.t - o.y) * iy, yb = (0 - o.y) * iy;
  if (ya > yb) std::swap(ya, yb);
  float xa = (-hx - o.x) * ix, xb = (hx - o.x) * ix;
  if (xa > xb) std::swap(xa, xb);
  float za = (0 - o.z) * iz, zb = (q.h - o.z) * iz;
  if (za > zb) std::swap(za, zb);
  float s0 = std::max(xa, za), s1 = std::min(xb, zb);
  if (s0 > s1 || std::max(ya, s0) > std::min(yb, s1)) return false;
  V sn = xa > za ? V{d.x > 0 ? -1.f : 1.f, 0, 0} : V{0, 0, d.z > 0 ? -1.f : 1.f};
  float r = q.r;
  auto corner = [&](float t, float& cx, float& cz) {
    float x = o.x + d.x * t, z = o.z + d.z * t;
    cx = x > hx - r ? hx - r : x < r - hx ? r - hx : x;
    cz = z > q.h - r ? q.h - r : z < r ? r : z;
    return cx != x && cz != z;
  };
  float cx, cz;
  if (corner(s0, cx, cz) || corner(s1, cx, cz)) {  // cuts through the square around a corner: do it exactly
    float a = 1e30f, b = -1e30f;
    V an{0, 0, 0};
    auto span = [&](float p, float e, V m) {
      if (p <= e) {
        if (p < a) {
          a = p;
          an = m;
        }
        b = std::max(b, e);
      }
    };
    {
      float u = (-(hx - r) - o.x) * ix, v = ((hx - r) - o.x) * ix;
      if (u > v) std::swap(u, v);
      span(std::max(u, za), std::min(v, zb),
           u > za ? V{d.x > 0 ? -1.f : 1.f, 0, 0} : V{0, 0, d.z > 0 ? -1.f : 1.f});
    }
    {
      float u = (r - o.z) * iz, v = (q.h - r - o.z) * iz;
      if (u > v) std::swap(u, v);
      span(std::max(xa, u), std::min(xb, v),
           xa > u ? V{d.x > 0 ? -1.f : 1.f, 0, 0} : V{0, 0, d.z > 0 ? -1.f : 1.f});
    }
    float A = d.x * d.x + d.z * d.z;
    if (A > 1e-12f)
      for (int k = 0; k < 4; k++) {
        float ox = o.x - (k & 1 ? hx - r : r - hx), oz = o.z - (k & 2 ? q.h - r : r),
              Bq = ox * d.x + oz * d.z, C = ox * ox + oz * oz - r * r, D = Bq * Bq - A * C;
        if (D <= 0) continue;
        float sq = std::sqrt(D), p = (-Bq - sq) / A, e = (-Bq + sq) / A;
        span(p, e, V{(ox + d.x * p) / r, 0, (oz + d.z * p) / r});
      }
    if (a > b) return false;
    s0 = a;
    s1 = b;
    sn = an;
  }
  float in = std::max(ya, s0), out = std::min(yb, s1);
  if (in > out || out < 1e-4f || in > tmax || in < 1e-4f) return false;
  tHit = in;
  if (ya >= s0) {
    face = d.y > 0 ? 2 : 1;
    n = {0, d.y > 0 ? -1.f : 1.f, 0};
  } else {
    face = 0;
    n = sn;
  }
  return true;
}

struct World {
  const Scene& s;
  const Tree& t;
  int slice;
};

template <bool ANY>
static bool trace(const World& w, V o, V d, float tmax, Hit& h) {
  V inv{1.f / (std::fabs(d.x) > 1e-9f ? d.x : 1e-9f), 1.f / (std::fabs(d.y) > 1e-9f ? d.y : 1e-9f),
        1.f / (std::fabs(d.z) > 1e-9f ? d.z : 1e-9f)};
  h.t = tmax;
  h.id = -1;
  const float* M = w.s.xf + (size_t)w.slice * w.s.slabs * 12;
  struct Item {
    float t;
    int level, index;
  } stack[3 * B * 3];
  int sp = 0;
  float near[B];
  auto open = [&](const Box16& b, int level, int base) {
    uint32_t m = boxes(b, o, inv, h.t, near);
    int from = sp;
    while (m) {
      int k = __builtin_ctz(m);
      m &= m - 1;
      Item it{near[k], level, base + k};
      int j = sp++;
      while (j > from && stack[j - 1].t < it.t) {
        stack[j] = stack[j - 1];
        j--;
      }
      stack[j] = it;
    }
  };
  for (size_t i = 0; i < w.t.top.size(); i++) open(w.t.top[i], 2, (int)i * B);
  while (sp) {
    Item it = stack[--sp];
    if (it.t > h.t) continue;
    if (it.level == 2)
      open(w.t.mid[it.index], 1, it.index * B);
    else if (it.level == 1)
      open(w.t.leaf[it.index], 0, it.index * B);
    else {
      int id = w.t.order[it.index];
      const float* m = M + id * 12;
      V rel = o - vec(m), X = vec(m + 3), Y = vec(m + 6), Z = vec(m + 9);
      V lo{dot(rel, X), dot(rel, Y), dot(rel, Z)}, ld{dot(d, X), dot(d, Y), dot(d, Z)};
      float t;
      V n;
      int face;
      if (meet(w.s.slab[id], lo, ld, h.t, t, n, face)) {
        if (ANY) return true;
        h.t = t;
        h.id = id;
        h.local = lo + ld * t;
        h.n = n;
        h.face = face;
      }
    }
  }
  return h.id >= 0;
}

static inline void sample(const Texture& t, float u, float v, float* c) {
  float x = u * t.w - .5f, y = (1 - v) * t.h - .5f;
  int x0 = (int)std::floor(x), y0 = (int)std::floor(y);
  float fx = x - x0, fy = y - y0;
  auto at = [&](int a, int b) {
    a = std::clamp(a, 0, t.w - 1);
    b = std::clamp(b, 0, t.h - 1);
    return t.rgba + (size_t)(b * t.w + a) * 4;
  };
  const float *p = at(x0, y0), *q = at(x0 + 1, y0), *r = at(x0, y0 + 1), *s = at(x0 + 1, y0 + 1);
  for (int k = 0; k < 4; k++)
    c[k] = (p[k] * (1 - fx) + q[k] * fx) * (1 - fy) + (r[k] * (1 - fx) + s[k] * fx) * fy;
}

struct Surface {
  V p, n, albedo;
  float rough, spec, glow;
  bool ground;
};

static bool find(const World& w, V o, V d, Surface& f, float& dist) {
  Hit h;
  const Scene& s = w.s;
  float tf = d.z < -1e-6f ? -o.z / d.z : 1e30f;
  bool hit = trace<false>(w, o, d, std::min(tf, 1e30f), h);
  if (!hit && tf > 1e29f) return false;
  if (hit) {
    const Slab& q = s.slab[h.id];
    const float* m = s.xf + ((size_t)w.slice * s.slabs + h.id) * 12;
    V c = vec(q.body), n = h.n;
    V l = h.local;
    float e = s.bevel;
    float qx = std::fabs(l.x) - (q.w * .5f - q.r), qz = std::fabs(l.z - q.h * .5f) - (q.h * .5f - q.r);
    if (h.face) {
      const float* uv = h.face == 1 ? q.front : q.back;
      float a = h.face == 1 ? .5f - l.x / q.w : .5f + l.x / q.w, b = l.z / q.h;
      if (q.tex >= 0 && uv[2] != uv[0]) {
        float t[4];
        sample(s.tex[q.tex], uv[0] + (uv[2] - uv[0]) * a, uv[1] + (uv[3] - uv[1]) * b, t);
        c = mix(c, vec(t), t[3]);
      }
      float mx = std::max(qx, 0.f), mz = std::max(qz, 0.f), len = std::sqrt(mx * mx + mz * mz),
            edge = q.r - (len + std::min(std::max(qx, qz), 0.f));
      if (edge < e) {  // a soft edge which catches the light
        V side = len > 1e-6f ? V{mx / len * (l.x > 0 ? 1 : -1), 0, mz / len * (l.z > q.h * .5f ? 1 : -1)}
                 : qx > qz   ? V{l.x > 0 ? 1.f : -1.f, 0, 0}
                             : V{0, 0, l.z > q.h * .5f ? 1.f : -1.f};
        float k = 1 - std::max(edge, 0.f) / e;
        n = norm(n + side * k);
      }
    } else {
      float a = -l.y, b = l.y + q.t, k = 1 - std::min(a, b) / e;
      if (k > 0) n = norm(n + V{0, a < b ? 1.f : -1.f, 0} * k);
    }
    f.p = o + d * h.t;
    f.n = vec(m + 3) * n.x + vec(m + 6) * n.y + vec(m + 9) * n.z;
    f.albedo = c;
    f.rough = q.rough;
    f.spec = q.spec;
    f.glow = q.glow;
    f.ground = false;
    dist = h.t;
    return true;
  }
  f.p = o + d * tf;
  f.p.z = 0;
  f.n = {0, 0, 1};
  f.albedo = vec(s.floor);
  f.rough = s.floorRough;
  f.spec = s.floorSpec;
  f.glow = 0;
  f.ground = true;
  dist = tf;
  for (int i = 0; i < s.decals; i++) {
    const Decal& c = s.decal[i];
    float x = f.p.x - c.cx, y = f.p.y - c.cy, u = (x * c.ax + y * c.ay) / (c.ax * c.ax + c.ay * c.ay),
          v = (x * c.bx + y * c.by) / (c.bx * c.bx + c.by * c.by);
    if (std::fabs(u) < 1 && std::fabs(v) < 1) {
      float t[4];
      sample(s.tex[c.tex], u * .5f + .5f, v * .5f + .5f, t);
      f.albedo = mix(f.albedo, vec(t), t[3] * c.opacity);
    }
  }
  return true;
}

static inline V sky(const Scene& s, V d) { return mix(vec(s.sky), vec(s.skyTop), std::clamp(d.z, 0.f, 1.f)); }

static inline float ggx(float nh, float a2) {
  float k = nh * nh * (a2 - 1) + 1;
  return a2 / (3.14159265f * k * k);
}

static V lit(const World& w, const Surface& f, V view, const Light& l, float u, float v) {
  V q = vec(l.c) + vec(l.u) * (2 * u - 1) + vec(l.v) * (2 * v - 1), to = q - f.p;
  float d2 = dot(to, to), d = std::sqrt(d2);
  to = to * (1 / d);
  V ln = cross(vec(l.u), vec(l.v));
  float area4 = std::sqrt(dot(ln, ln));
  float cs = dot(f.n, to), cl = std::fabs(dot(ln, to)) / area4;
  if (cs <= 0) return {0, 0, 0};
  Hit h;
  if (trace<true>(w, f.p + f.n * 2e-3f, to, d - 1e-2f, h)) return {0, 0, 0};
  V hv = norm(to + view);
  float a = f.rough * f.rough, nv = std::max(dot(f.n, view), .05f), vh = std::max(dot(view, hv), 0.f),
        F = f.spec + (1 - f.spec) * std::pow(1 - vh, 5.f);
  float k = a * .5f, G = 1 / ((nv * (1 - k) + k) * (cs * (1 - k) + k)),
        sp = ggx(std::max(dot(f.n, hv), 0.f), a * a) * F * G * .25f;
  return vec(l.L) * ((f.albedo * ((1 - F) / 3.14159265f) + V{sp, sp, sp}) * (cs * cl * area4 * 4 / d2));
}

static inline void frame(V n, V& a, V& b) {
  float s = n.z >= 0 ? 1.f : -1.f, k = -1 / (s + n.z), q = n.x * n.y * k;
  a = {1 + s * n.x * n.x * k, s * q, -s * n.x};
  b = {q, s + n.y * n.y * k, -n.y};
}

extern "C" void render(const Scene* scene, int W, int H, int spp, uint32_t seed, float* color, float* albedo,
                       float* normal) {
  const Scene& s = *scene;
  Tree tree = build(s);
  const float asp = (float)W / H;
  constexpr int DIM = 24;
  // pixel, lens, time, three lights, two bounces, two lights further on
  static const uint32_t gen[DIM] = {1,   19, 11, 209, 7, 5,  95, 13,  247, 27, 513, 9,
                                    171, 23, 29, 551, 3, 31, 17, 323, 25,  21, 399, 15};
#pragma omp parallel for schedule(dynamic, 4)
  for (int y = 0; y < H; y++)
    for (int x = 0; x < W; x++) {
      float off[DIM];
      uint32_t base = hash(seed * 7919u + (uint32_t)(y * W + x));
      for (int k = 0; k < DIM; k++) {
        base = hash(base + 0x9e3779b9u);
        off[k] = base * 2.3283064e-10f;
      }
      V sum{0, 0, 0}, alb{0, 0, 0}, nor{0, 0, 0};
      for (int i = 0; i < spp; i++) {
        auto u = [&](int k) { return fr(off[k] + (float)((i * gen[k]) % spp) / spp); };
        int slice = std::min(s.slices - 1, (int)(u(4) * s.slices));
        World w{s, tree, slice};
        const float* c = s.cam + slice * 16;
        float px = (2 * (x + u(0)) / W - 1) * asp * c[12], py = (1 - 2 * (y + u(1)) / H) * c[12];
        V o = vec(c), R = vec(c + 3), U = vec(c + 6), F = vec(c + 9);
        V d = R * px + U * py + F;
        if (c[13] > 0) {
          float r = std::sqrt(u(2)) * c[13], a = 6.2831853f * u(3);
          V to = o + d * c[14];
          o = o + R * (r * std::cos(a)) + U * (r * std::sin(a));
          d = to - o;
        }
        d = norm(d);
        V T{1, 1, 1}, L{0, 0, 0};
        int dim = 5;
        for (int depth = 0; depth < 3; depth++) {
          Surface f;
          float dist;
          if (!find(w, o, d, f, dist)) {
            V b = depth ? sky(s, d) : vec(s.back);
            L = L + T * b;
            if (!depth) alb = alb + V{1, 1, 1};
            break;
          }
          V view = d * -1.f;
          if (dot(f.n, view) < 0) f.n = norm(f.n + view * (1e-3f - dot(f.n, view)));
          if (!depth) {
            alb = alb + f.albedo;
            nor = nor + f.n;
          } else if (f.ground)
            f.albedo = f.albedo * s.bleed;  // how much of its colour the floor throws back at the slabs
          V direct = f.albedo * f.glow;
          if (depth == 0)
            for (int l = 0; l < s.lights; l++)
              direct = direct + lit(w, f, view, s.light[l], u(dim + 2 * l), u(dim + 2 * l + 1));
          else {
            int l = std::min(s.lights - 1, (int)(u(dim) * s.lights));
            direct = direct + lit(w, f, view, s.light[l], u(dim + 1), u(dim + 2)) * (float)s.lights;
          }
          float fog = depth == 0 && s.fogTo > 0
                          ? std::clamp((dist - s.fogFrom) / (s.fogTo - s.fogFrom), 0.f, 1.f)
                          : 0.f;
          fog = fog * fog * (3 - 2 * fog);
          if (fog > 0) {
            L = L + T * vec(s.back) * fog;
            T = T * (1 - fog);
          }
          V add = T * direct;
          if (depth) {
            float m = std::max(add.x, std::max(add.y, add.z));
            if (m > 3) add = add * (3 / m);
          }
          L = L + add;
          if (depth == 2) break;
          int b = depth == 0 ? 11 : 14;
          float r1 = u(b), r2 = u(b + 1), pick = u(b + 2);
          float nv = std::max(dot(f.n, view), 0.f),
                Fr = f.spec + (std::max(1 - f.rough, f.spec) - f.spec) * std::pow(1 - nv, 5.f),
                pS = depth == 0 ? std::clamp(Fr * 2, .08f, .6f) : 0.f;
          V a1, a2;
          float ph = 6.2831853f * r2;
          if (pick < pS) {
            float a = f.rough * f.rough, ct = std::sqrt((1 - r1) / (1 + (a * a - 1) * r1)),
                  st = std::sqrt(std::max(0.f, 1 - ct * ct));
            frame(f.n, a1, a2);
            V hv = a1 * (st * std::cos(ph)) + a2 * (st * std::sin(ph)) + f.n * ct;
            d = hv * (2 * dot(view, hv)) - view;
            if (dot(d, f.n) <= 0) break;
            T = T * (Fr / pS);
          } else {
            float r = std::sqrt(r1);
            frame(f.n, a1, a2);
            d = a1 * (r * std::cos(ph)) + a2 * (r * std::sin(ph)) + f.n * std::sqrt(std::max(0.f, 1 - r1));
            T = T * f.albedo * ((1 - Fr) / (1 - pS));
          }
          o = f.p + f.n * 2e-3f;
          d = norm(d);
          dim = depth ? 20 : 17;
        }
        sum = sum + L;
      }
      size_t k = (size_t)(y * W + x) * 3;
      float q = 1.f / spp;
      color[k] = sum.x * q;
      color[k + 1] = sum.y * q;
      color[k + 2] = sum.z * q;
      albedo[k] = std::min(1.f, alb.x * q);
      albedo[k + 1] = std::min(1.f, alb.y * q);
      albedo[k + 2] = std::min(1.f, alb.z * q);
      normal[k] = nor.x * q;
      normal[k + 1] = nor.y * q;
      normal[k + 2] = nor.z * q;
    }
}

// Khronos PBR Neutral, sRGB, a little dither
extern "C" void develop(const float* in, int n, float exposure, uint32_t seed, uint8_t* out) {
#pragma omp parallel for
  for (int i = 0; i < n; i++) {
    V c = vec(in + i * 3) * exposure;
    c = {std::max(c.x, 0.f), std::max(c.y, 0.f), std::max(c.z, 0.f)};
    float x = std::min(c.x, std::min(c.y, c.z)), o = x < .08f ? x - 6.25f * x * x : .04f;
    c = c - V{o, o, o};
    float peak = std::max(c.x, std::max(c.y, c.z));
    if (peak > .76f) {
      float d = .24f, np = 1 - d * d / (peak + d - .76f);
      c = c * (np / peak);
      float g = 1 - 1 / (.15f * (peak - np) + 1);
      c = mix(c, V{np, np, np}, g);
    }
    uint32_t h = hash(seed * 2654435761u + i);
    float dz[3] = {(h & 1023) / 1023.f - .5f, (h >> 10 & 1023) / 1023.f - .5f,
                   (h >> 20 & 1023) / 1023.f - .5f},
          v[3] = {c.x, c.y, c.z};
    for (int k = 0; k < 3; k++) {
      float a = std::clamp(v[k], 0.f, 1.f);
      a = a <= .0031308f ? 12.92f * a : 1.055f * std::pow(a, 1 / 2.4f) - .055f;
      out[i * 3 + k] = (uint8_t)std::clamp(a * 255 + dz[k] + .5f, 0.f, 255.f);
    }
  }
}
