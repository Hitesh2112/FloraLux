attribute vec2 aRefUv;
attribute vec3 aColorPrev;
attribute vec3 aColorNext;
attribute vec3 aNormalPrev;
attribute vec3 aNormalNext;
attribute float aSize;
attribute float aRole;
attribute float aDelay;

uniform sampler2D uTexPosition;
uniform sampler2D uTexVelocity;
uniform float uMorph;
uniform float uBloom;
uniform float uPointSize;
uniform float uPixelRatio;
uniform vec3 uLightDir;
uniform float uGlowIntensity;

varying vec3 vColor;
varying float vAlpha;
varying float vRole;

void main() {
  vec3 simPos = texture2D(uTexPosition, aRefUv).xyz;
  vec3 simVel = texture2D(uTexVelocity, aRefUv).xyz;

  float localMorph = smoothstep(aDelay * 0.28, 0.72 + aDelay * 0.28, uMorph);
  float morphBell = sin(localMorph * 3.14159265);

  vec3 baseCol = mix(aColorPrev, aColorNext, localMorph);
  vec3 norm = normalize(mix(aNormalPrev, aNormalNext, localMorph));
  vRole = aRole;

  float speed = length(simVel);

  // Start from nothing at 0% -> stem (1-18%) -> leaves (14-30%) -> sepal-wrapped bud (20-34%) -> stamens (60-85%)
  float visibility = 0.0;
  if (aRole < 0.5) {
    visibility = smoothstep(0.0, 0.10, uBloom);
  } else if (aRole > 4.5 && aRole < 5.5) {
    visibility = smoothstep(0.14, 0.28, uBloom);
  } else if (aRole > 5.5) {
    visibility = smoothstep(0.20, 0.34, uBloom);
  } else if (aRole > 1.5 && aRole < 2.5) {
    visibility = smoothstep(0.58, 0.84, uBloom);
  } else {
    visibility = smoothstep(0.22, 0.38, uBloom);
  }

  // Crisp 3D directional lighting + velvety inner shadow
  vec3 keyLight = normalize(uLightDir);
  float diffuse = 0.82 + 0.28 * max(0.0, dot(norm, keyLight));
  float radialDepth = smoothstep(0.12, 2.2, length(simPos.xz));
  float vertShade = mix(0.80, 1.10, smoothstep(-3.5, 2.8, simPos.y));

  vec4 mvPosition = modelViewMatrix * vec4(simPos, 1.0);
  vec3 viewDir = normalize(-mvPosition.xyz);
  vec3 viewNorm = normalize((modelViewMatrix * vec4(norm, 0.0)).xyz);
  float rim = pow(clamp(1.0 - abs(dot(viewDir, viewNorm)), 0.0, 1.0), 2.5);

  float bloomMaturation = mix(0.84, 1.0, smoothstep(0.45, 0.90, uBloom));
  vec3 litCol = baseCol * bloomMaturation * diffuse * mix(0.75, 1.12, radialDepth) * vertShade;
  litCol += baseCol * rim * 0.14 * uGlowIntensity;

  // Bioluminescent aurora shimmer during flower-to-flower transition
  vec3 aurora = mix(
    mix(vec3(0.30, 0.95, 0.85), vec3(1.0, 0.78, 0.38), fract(aDelay * 4.3)),
    vec3(0.95, 0.45, 0.85),
    sin(aDelay * 6.28318 + localMorph * 3.14159) * 0.5 + 0.5
  );
  litCol = mix(litCol, litCol * 1.2 + aurora * 0.55, morphBell * 0.78);
  litCol += vec3(0.08, 0.12, 0.16) * clamp(speed * 0.04, 0.0, 0.28);

  if (aRole > 1.5 && aRole < 3.5) {
    litCol *= 1.15 * uGlowIntensity;
  }

  vColor = litCol;
  vAlpha = visibility * 0.96;

  float sizeAtten = 36.0 / max(1.0, -mvPosition.z);
  float morphLift = 1.0 + morphBell * 0.55;
  gl_PointSize = clamp(aSize * uPointSize * uPixelRatio * sizeAtten * morphLift * (0.45 + 0.55 * visibility), 1.15, 13.5);
  gl_Position = projectionMatrix * mvPosition;
}
