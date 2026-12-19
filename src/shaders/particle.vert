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

  vec3 baseCol = mix(aColorPrev, aColorNext, uMorph);
  vec3 norm = normalize(mix(aNormalPrev, aNormalNext, uMorph));
  vRole = aRole;

  float speed = length(simVel);

  // Visibility follows real growth stages: stem/leaves appear early, bud/petals appear from 18%+
  float visibility = 1.0;
  if (aRole < 0.5) {
    visibility = smoothstep(0.0, 0.14, uBloom);
  } else {
    visibility = smoothstep(0.14 + aDelay * 0.2, 0.34 + aDelay * 0.2, uBloom);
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

  vec3 litCol = baseCol * diffuse * mix(0.75, 1.12, radialDepth) * vertShade;
  litCol += baseCol * rim * 0.14 * uGlowIntensity;
  litCol += vec3(0.06, 0.08, 0.10) * clamp(speed * 0.04, 0.0, 0.2);

  if (aRole > 1.5 && aRole < 3.5) {
    litCol *= 1.15 * uGlowIntensity;
  }

  vColor = litCol;
  vAlpha = visibility * 0.96;

  float sizeAtten = 36.0 / max(1.0, -mvPosition.z);
  gl_PointSize = clamp(aSize * uPointSize * uPixelRatio * sizeAtten * (0.5 + 0.5 * visibility), 1.15, 11.5);
  gl_Position = projectionMatrix * mvPosition;
}
