#include ./noise.glsl

uniform sampler2D uTargetPrev;
uniform sampler2D uTargetNext;
uniform float uMorph;
uniform float uBloom;
uniform float uTime;
uniform float uDelta;
uniform float uWindStrength;

void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 posData = texture2D(texturePosition, uv);
  vec4 velData = texture2D(textureVelocity, uv);

  vec3 pos = posData.xyz;
  vec3 vel = velData.xyz;

  vec4 prevSample = texture2D(uTargetPrev, uv);
  vec4 nextSample = texture2D(uTargetNext, uv);

  float role = floor(nextSample.w + 0.01);
  float delay = fract(nextSample.w) * 10.0;

  float budDip = sin(uMorph * 3.14159265);
  vec3 baseTarget = mix(prevSample.xyz, nextSample.xyz, uMorph);

  // Realistic 3-stage botanical growth (0% -> 100%):
  // Stage 1 (0.00 - 0.32): Stem & leaves sprout upward from the base
  // Stage 2 (0.25 - 0.55): Closed bud forms at the crown
  // Stage 3 (0.45 - 1.00): Petals & stamens unfurl outward layer by layer
  vec3 target = baseTarget;
  float stemBaseY = -3.8;
  float crownY = 1.4;

  if (role < 0.5) {
    // Stem & leaves: grow upward from base
    float stemGrow = smoothstep(delay * 0.4, delay * 0.4 + 0.32, uBloom);
    target = vec3(
      baseTarget.x * mix(0.25, 1.0, stemGrow),
      mix(stemBaseY, baseTarget.y, stemGrow),
      baseTarget.z * mix(0.25, 1.0, stemGrow)
    );
  } else {
    // Petals, stamens, dewdrops: rise to crown as a tight closed bud, then unfurl outward
    float rise = smoothstep(0.12, 0.48, uBloom);
    float unfurl = smoothstep(0.42 + delay * 0.45, 0.88 + delay * 0.12, uBloom);
    unfurl = unfurl * (1.0 - budDip * 0.45);

    // Closed bud shape: pulled inward radially and lifted vertically like a real folded bud
    float radialDist = length(baseTarget.xz);
    vec3 budPos = vec3(
      baseTarget.x * 0.18,
      mix(stemBaseY, crownY + radialDist * 0.42 + max(0.0, baseTarget.y - crownY) * 0.55, rise),
      baseTarget.z * 0.18
    );

    target = mix(budPos, baseTarget, unfurl);
  }

  // Crisp spring-damper constants so petals & leaves remain razor-sharp
  float springK = 36.0;
  float damping = 8.6;
  float windWeight = 0.12;

  if (role < 0.5) {
    springK = 46.0;
    damping = 9.8;
    windWeight = 0.05;
  } else if (role > 1.5 && role < 2.5) {
    springK = 40.0;
    damping = 9.0;
    windWeight = 0.08;
  }

  vec3 springForce = (target - pos) * springK - vel * damping;

  // Gentle divergence-free curl noise breeze
  vec3 noiseCoord = pos * 0.28 + vec3(uTime * 0.22, uTime * 0.14, uTime * 0.18);
  vec3 windForce = curlNoise(noiseCoord) * uWindStrength * windWeight * 1.4;

  vec3 acc = springForce + windForce;
  vel += acc * uDelta;

  float speed = length(vel);
  if (speed > 20.0) {
    vel = (vel / speed) * 20.0;
  }

  gl_FragColor = vec4(vel, 1.0);
}
