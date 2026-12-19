#include ./noise.glsl

uniform sampler2D uTargetPrev;
uniform sampler2D uTargetNext;
uniform sampler2D uAnchorPrev;
uniform sampler2D uAnchorNext;
uniform float uMorph;
uniform float uBloom;
uniform float uTime;
uniform float uDelta;
uniform float uWindStrength;

mat2 rot2D(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 posData = texture2D(texturePosition, uv);
  vec4 velData = texture2D(textureVelocity, uv);

  vec3 pos = posData.xyz;
  vec3 vel = velData.xyz;

  vec4 prevSample = texture2D(uTargetPrev, uv);
  vec4 nextSample = texture2D(uTargetNext, uv);
  vec3 prevAnchor = texture2D(uAnchorPrev, uv).xyz;
  vec3 nextAnchor = texture2D(uAnchorNext, uv).xyz;

  float role = floor(nextSample.w + 0.01);
  float delay = fract(nextSample.w) * 10.0;

  // Next-level silky 3D helical ribbon morph between flowers
  float localMorph = smoothstep(delay * 0.28, 0.72 + delay * 0.28, uMorph);
  float morphBell = sin(localMorph * 3.14159265);
  vec3 baseTarget = mix(prevSample.xyz, nextSample.xyz, localMorph);
  vec3 anchor = mix(prevAnchor, nextAnchor, localMorph);

  if (morphBell > 0.004) {
    // Graceful 3D spiral ribbon + upward lift + divergence-free curl stream
    float rDist = length(baseTarget.xz);
    float swirlAngle = morphBell * (3.6 - clamp(rDist * 0.35, 0.0, 1.4));
    baseTarget.xz = rot2D(swirlAngle) * baseTarget.xz;
    baseTarget.xz *= 1.0 + morphBell * 0.42;
    baseTarget.y += morphBell * 0.85 * sin(rDist * 0.6 + localMorph * 3.14159265);
    vec3 morphCurl = curlNoise(baseTarget * 0.35 + vec3(uTime * 0.55)) * morphBell * 1.45;
    baseTarget += morphCurl;
  }

  // Realistic 0% -> 100% Growth Attached Directly to Exact Stem/Branch Anchors:
  //   0%      : Nothing
  //   0% - 25%: Stem grows upward from base; leaves sprout from stem nodes
  //  22% - 40%: Small closed buds appear at each stem/branch tip, covered inside sepals
  //  38% - 56%: Buds swell in size (0.28x -> 1.0x)
  //  54% - 72%: Sepals peel open
  //  60% - 100%: Petals unfold & stamens/seeds reveal into full bloom
  vec3 target = baseTarget;

  if (role < 0.5) {
    // STEM (role 0): grows from anchor (stem base / twig origin) to final position
    float stemGrow = smoothstep(0.01 + delay * 0.15, 0.24 + delay * 0.15, uBloom);
    target = mix(anchor, baseTarget, stemGrow);
  } else if (role > 4.5 && role < 5.5) {
    // LEAF (role 5): sprouts from its exact stem attachment anchor
    float leafGrow = smoothstep(0.14 + delay * 0.16, 0.38 + delay * 0.16, uBloom);
    target = mix(anchor, baseTarget, leafGrow);
  } else {
    // Flower head (SEPAL, PETAL, STAMEN, DEWDROP) anchored at exact branch/stem tip `anchor`
    vec3 rel = baseTarget - anchor;
    float dist = length(rel);
    float normDist = clamp(dist / 3.2, 0.0, 1.0);
    vec2 xzDir = length(rel.xz) > 0.001 ? normalize(rel.xz) : vec2(1.0, 0.0);

    // Bud appears (22% - 36%) and swells in size (36% - 56%)
    float budAppear = smoothstep(0.20, 0.34, uBloom);
    float budSwell = mix(0.26, 1.0, smoothstep(0.34, 0.56, uBloom)) * budAppear;

    // Closed teardrop bud sitting right on `anchor`
    float petalBudR = sin(normDist * 3.14159265) * 0.44 * budSwell;
    float petalBudY = (0.05 + normDist * 1.45) * budSwell;
    vec3 petalBudPos = anchor + vec3(xzDir.x * petalBudR, petalBudY, xzDir.y * petalBudR);

    if (role > 5.5) {
      // SEPAL (role 6): wraps & completely covers the outside of the bud, then peels open (54% - 74%)
      float sepalR = sin(normDist * 3.14159265) * 0.52 * budSwell;
      float sepalY = (0.02 + normDist * 1.56) * budSwell;
      vec3 sealedSepal = anchor + vec3(xzDir.x * sepalR, sepalY, xzDir.y * sepalR);

      float sepalOpen = smoothstep(0.52, 0.72, uBloom);
      float arc = sin(sepalOpen * 3.14159265) * 0.22;
      target = mix(sealedSepal, baseTarget, sepalOpen) + vec3(xzDir.x * arc, -arc * 0.25, xzDir.y * arc);
    } else if (role > 1.5 && role < 2.5) {
      // STAMEN / SEEDS (role 2): tucked deep inside the bud, revealed as petals open (64% - 95%)
      vec3 coreBud = anchor + vec3(rel.x * 0.16 * budSwell, (0.12 + normDist * 0.75) * budSwell, rel.z * 0.16 * budSwell);
      float stamenOpen = smoothstep(0.64 + delay * 0.12, 0.94 + delay * 0.06, uBloom);
      target = mix(coreBud, baseTarget, stamenOpen);
    } else {
      // PETAL & DEWDROP (role 1 & 3): open from inside the bud after sepals peel (58% - 100%)
      float petalOpen = smoothstep(0.58 + delay * 0.34, 0.88 + delay * 0.12, uBloom);
      float diffArc = sin(petalOpen * 3.14159265) * 0.34 * normDist;
      vec3 hinged = mix(petalBudPos, baseTarget, petalOpen * (1.0 - morphBell * 0.15));
      hinged.xz += xzDir * diffArc;
      hinged.y += diffArc * 0.38;
      target = hinged;
    }
  }

  float springK = mix(36.0, 20.0, morphBell);
  float damping = mix(8.6, 5.4, morphBell);
  float windWeight = 0.12;

  if (role < 0.5) {
    springK = mix(46.0, 22.0, morphBell);
    damping = mix(9.8, 5.8, morphBell);
    windWeight = 0.05;
  } else if (role > 4.5 || (role > 1.5 && role < 2.5)) {
    springK = mix(40.0, 21.0, morphBell);
    damping = mix(9.0, 5.6, morphBell);
    windWeight = 0.08;
  }

  vec3 springForce = (target - pos) * springK - vel * damping;

  vec3 noiseCoord = pos * 0.28 + vec3(uTime * 0.22, uTime * 0.14, uTime * 0.18);
  vec3 windForce = curlNoise(noiseCoord) * uWindStrength * windWeight * 1.4;

  vec3 acc = springForce + windForce;
  vel += acc * uDelta;

  float speed = length(vel);
  if (speed > 26.0) {
    vel = (vel / speed) * 26.0;
  }

  gl_FragColor = vec4(vel, 1.0);
}
