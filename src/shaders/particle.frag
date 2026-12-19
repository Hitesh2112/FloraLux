varying vec3 vColor;
varying float vAlpha;
varying float vRole;

void main() {
  if (vAlpha < 0.02) discard;

  vec2 uv = gl_PointCoord - vec2(0.5);
  float d = length(uv);
  if (d > 0.5) discard;

  float core = smoothstep(0.5, 0.14, d);
  float alpha = core * vAlpha;
  if (alpha < 0.08) discard;

  float centerLift = exp(-d * d * 8.0);
  vec3 col = vColor * (0.92 + centerLift * 0.15);

  if (vRole > 2.5 && vRole < 3.5) {
    // Dewdrop specular highlight
    col = mix(col, vec3(1.15, 1.25, 1.35), centerLift * 0.65);
  }

  gl_FragColor = vec4(col, alpha);
}
