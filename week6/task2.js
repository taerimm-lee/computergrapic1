/*
 * Thalassa material maps (Poly Haven, CC0):
 * rock_boulder_dry_Diffuse.jpg: subtle albedo detail for ocean, salt, and veins.
 * rock_boulder_dry_nor_gl.jpg: tangent-space normal map, sampled as linear data.
 * rock_boulder_dry_arm.png: R ambient occlusion, G roughness, B metallic.
 * studio_small_09_tonemapped.jpg: sRGB lat-long environment reflection.
 */
(() => {
  'use strict';

  const canvas = document.querySelector('#cv');
  const gl = D.context(canvas);
  if (!gl) return;

  const vertexShader = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUV;
uniform mat4 uVP;
uniform mat4 uModel;
out vec3 vLocal;
out vec3 vP;
out vec3 vN;
out vec2 vUV;
void main() {
  vec4 world = uModel * vec4(aPos, 1.0);
  vLocal = aPos;
  vP = world.xyz;
  vN = normalize(mat3(uModel) * aNormal);
  vUV = aUV;
  gl_Position = uVP * world;
}`;

  const fragmentShader = `#version 300 es
precision highp float;
const float PI = 3.14159265;
in vec3 vLocal;
in vec3 vP;
in vec3 vN;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uColor;
uniform sampler2D uNormal;
uniform sampler2D uARM;
uniform sampler2D uEnv;
uniform vec3 uEye;
uniform vec3 uLight;
uniform vec3 uSunColor;
uniform float uEvaporation;
uniform float uRiftCrack;
uniform float uSunPower;
uniform float uEnvPower;
uniform int uViewMode;
uniform bool uIsSun;

vec3 srgbToLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
}
vec3 linearToSrgb(vec3 c) {
  return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
vec3 fresnelSchlick(float vh, vec3 f0) {
  return f0 + (1.0 - f0) * pow(1.0 - vh, 5.0);
}
float distributionGGX(float nh, float rough) {
  float a = rough * rough;
  float a2 = a * a;
  float d = nh * nh * (a2 - 1.0) + 1.0;
  return a2 / max(PI * d * d, 1e-6);
}
float geometrySchlickGGX(float nDot, float rough) {
  float k = (rough + 1.0) * (rough + 1.0) / 8.0;
  return nDot / max(nDot * (1.0 - k) + k, 1e-5);
}
vec3 directPBR(vec3 n, vec3 v, vec3 l, vec3 base, float rough, float metal) {
  vec3 h = normalize(v + l);
  float nl = max(dot(n, l), 0.0);
  float nv = max(dot(n, v), 0.0);
  float nh = max(dot(n, h), 0.0);
  float vh = max(dot(v, h), 0.0);
  vec3 f0 = mix(vec3(0.04), base, metal);
  vec3 f = fresnelSchlick(vh, f0);
  float d = distributionGGX(nh, rough);
  float g = geometrySchlickGGX(nl, rough) * geometrySchlickGGX(nv, rough);
  vec3 kd = (1.0 - f) * (1.0 - metal);
  vec3 diffuse = kd * base / PI;
  vec3 specular = d * g * f / max(4.0 * nl * nv, 1e-4);
  return (diffuse + specular) * nl * 3.2 * uSunPower;
}

void main() {
  if (uIsSun) {
    outColor = vec4(uSunColor, 1.0);
    return;
  }

  vec3 geomN = normalize(vN);
  vec3 viewDir = normalize(uEye - vP);
  vec3 lightDir = normalize(uLight - vP);
  vec3 localDir = normalize(vLocal);
  float evaporation = clamp(uEvaporation / 100.0, 0.0, 1.0);
  float rift = uRiftCrack / 100.0;

  float longitudeNoise = sin(localDir.x * 17.0 + sin(localDir.z * 11.0))
                       * cos(localDir.z * 13.0 - localDir.y * 7.0);
  float latitude = abs(asin(clamp(localDir.y, -1.0, 1.0)));
  float latitudeReach = mix(0.16, 1.48, evaporation) + longitudeNoise * 0.045;
  float latitudeCoverage = 1.0 - smoothstep(latitudeReach - 0.06, latitudeReach + 0.06, latitude);
  float dayCoverage = smoothstep(-0.05, 0.34, dot(geomN, lightDir));
  float mask1 = latitudeCoverage * dayCoverage * evaporation;

  float frequency = mix(6.5, 25.0, rift);
  float phaseX = localDir.x * frequency + sin(localDir.y * frequency * 0.61 + localDir.z * frequency * 0.27) * 0.9;
  float phaseY = localDir.y * frequency * 1.08 + sin(localDir.z * frequency * 0.48 - localDir.x * frequency * 0.32) * 0.76;
  float phaseZ = localDir.z * frequency * 0.93 + sin(localDir.x * frequency * 0.57 + localDir.y * frequency * 0.38) * 0.82;
  float lineField = min(abs(sin(phaseX)), min(abs(sin(phaseY)), abs(sin(phaseZ))));
  float crackThreshold = mix(0.008, 0.082, rift);
  float crackFeather = mix(0.02, 0.04, rift);
  float mask2 = (1.0 - smoothstep(crackThreshold, crackThreshold + crackFeather, lineField)) * rift;

  if (uViewMode == 2) {
    outColor = vec4(vec3(mask1), 1.0);
    return;
  }
  if (uViewMode == 3) {
    outColor = vec4(vec3(mask2), 1.0);
    return;
  }

  vec3 mapColor = srgbToLinear(texture(uColor, vUV).rgb);
  vec3 ocean = vec3(0.012, 0.075, 0.12) * (0.76 + mapColor * 0.28);
  vec3 salt = vec3(0.73, 0.81, 0.80) * (0.90 + mapColor * 0.12);
  vec3 copper = vec3(0.48, 0.105, 0.035) * (0.84 + mapColor * 0.22);
  vec3 base = mix(ocean, salt, mask1);
  base = mix(base, copper, mask2);

  vec3 arm = texture(uARM, vUV).rgb;
  float ao = arm.r;
  float rough = mix(0.075 + arm.g * 0.045, 0.96, mask1);
  rough = mix(rough, 0.2 + arm.g * 0.08, mask2);
  float metal = mix(0.1 + arm.b * 0.08, 0.015, mask1);
  metal = mix(metal, 0.82, mask2);

  vec3 n = geomN;
  vec3 dp1 = dFdx(vP), dp2 = dFdy(vP);
  vec2 du1 = dFdx(vUV), du2 = dFdy(vUV);
  vec3 tangent = cross(dp2, geomN) * du1.x + cross(geomN, dp1) * du2.x;
  vec3 bitangent = cross(dp2, geomN) * du1.y + cross(geomN, dp1) * du2.y;
  float inv = inversesqrt(max(max(dot(tangent, tangent), dot(bitangent, bitangent)), 1e-8));
  vec3 mapN = texture(uNormal, vUV).xyz * 2.0 - 1.0;
  mapN.xy *= 0.24 + mask1 * 1.35 + mask2 * 2.4;
  n = normalize(mat3(tangent * inv, bitangent * inv, geomN) * normalize(mapN));

  if (uViewMode == 1) {
    base = ocean;
    rough = 0.11;
    metal = 0.12;
  }

  vec3 color = directPBR(n, viewDir, lightDir, base, rough, metal);
  vec3 f0 = mix(vec3(0.04), base, metal);
  color += 0.19 * ao * (base * (1.0 - metal) * (1.0 - f0) + f0);
  vec3 reflected = reflect(-viewDir, n);
  vec2 envUV = vec2(atan(reflected.z, reflected.x) / (2.0 * PI) + 0.5,
                    asin(clamp(reflected.y, -1.0, 1.0)) / PI + 0.5);
  vec3 envColor = srgbToLinear(textureLod(uEnv, envUV, rough * 7.0).rgb);
  color += uEnvPower * ao * envColor * f0;
  color = max(color, vec3(0.0));
  color = color / (1.0 + color);
  outColor = vec4(linearToSrgb(color), 1.0);
}`;

  const program = D.program(gl, vertexShader, fragmentShader);
  const uniforms = D.uniforms(gl, program, [
    'uVP', 'uModel', 'uEye', 'uLight', 'uSunColor', 'uEvaporation', 'uRiftCrack', 'uSunPower',
    'uEnvPower', 'uViewMode', 'uIsSun', 'uColor', 'uNormal', 'uARM', 'uEnv',
  ]);
  const sphere = D.upload(gl, D.revolution(D.profiles.sphere(1, 64), 128));
  const textureNames = [
    'rock_boulder_dry_Diffuse.jpg',
    'rock_boulder_dry_nor_gl.jpg',
    'rock_boulder_dry_arm.png',
    'studio_small_09_tonemapped.jpg',
  ];
  const textures = [];
  let failedTextures = false;
  const textureJobs = textureNames.map((name, index) => new Promise(resolve => {
    const texture = gl.createTexture();
    textures[index] = texture;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
      new Uint8Array(index === 1 ? [128, 128, 255, 255] : [90, 130, 140, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const image = new Image();
    image.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      resolve();
    };
    image.onerror = () => { failedTextures = true; resolve(); };
    image.src = 'assets/week06/' + name;
  }));
  Promise.all(textureJobs).then(() => {
    const status = document.querySelector('#status');
    status.textContent = failedTextures ? '텍스처 일부를 불러오지 못했습니다. 파일 경로를 확인하세요.' : '표면 맵과 환경광 준비 완료';
    if (failedTextures) status.classList.add('error');
  });

  const controls = {
    evaporation: document.querySelector('#evaporation'),
    rift: document.querySelector('#rift-crack'),
    mode: 0,
    paused: false,
  };
  const modeNames = ['PBR 재질', '기본 표면 비교 (조건 0)', '마스크 1 (흑백)', '마스크 2 (흑백)'];
  function updateReadout() {
    document.querySelector('#evaporation-value').textContent = controls.evaporation.value;
    document.querySelector('#rift-crack-value').textContent = controls.rift.value;
    document.querySelector('#readout').textContent = `${controls.paused ? '자전 일시 정지' : '자전 중'} · ${modeNames[controls.mode]}\n증발 ${controls.evaporation.value}%  /  균열 ${controls.rift.value}%`;
  }
  controls.evaporation.addEventListener('input', updateReadout);
  controls.rift.addEventListener('input', updateReadout);
  document.querySelectorAll('.quick-row').forEach(row => {
    row.addEventListener('click', event => {
      const button = event.target.closest('button[data-value]');
      if (!button) return;
      const input = document.getElementById(row.dataset.target);
      input.value = button.dataset.value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });
  document.querySelectorAll('[data-view]').forEach(button => {
    button.addEventListener('click', () => {
      controls.mode = Number(button.dataset.view);
      document.querySelectorAll('[data-view]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      updateReadout();
    });
  });
  document.querySelector('#pause').addEventListener('click', event => {
    controls.paused = !controls.paused;
    event.currentTarget.textContent = controls.paused ? '자전 재개' : '자전 일시 정지';
    updateReadout();
  });

  const sceneTarget = [-0.1, 0, 0];
  const camera = D.orbit(canvas, { dist: 6.8, yaw: 0, pitch: 0.05, min: 6.2, max: 14 });
  document.querySelector('#reset').addEventListener('click', () => {
    camera.dist = 6.8;
    camera.yaw = 0;
    camera.pitch = 0.05;
  });
  const view = D.M4.create();
  const projection = D.M4.create();
  const vp = D.M4.create();
  const planetModel = D.M4.create();
  const sunModel = D.M4.create();
  const sunPosition = [-1.1, 0.28, 1.8];
  const planetBasePosition = [0.9, 0, 0];
  const planetPosition = [...planetBasePosition];
  const sunOffset = sunPosition.map((component, index) => component - planetBasePosition[index]);
  const baseSunDistance = Math.hypot(...sunOffset);
  const directionToSun = sunOffset.map(component => component / baseSunDistance);
  const maxPlanetApproach = 0.36;
  const maxSunPower = (baseSunDistance / (baseSunDistance - maxPlanetApproach)) ** 2;
  let currentApproach = 0;
  let spinAngle = 0;
  let visible = true;
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }).observe(canvas);

  D.loop((time, delta) => {
    if (!visible || document.hidden) return;
    if (!controls.paused) spinAngle += delta * 0.18;
    D.fit(canvas);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.006, 0.017, 0.025, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(program);

    const eye = camera.eye(sceneTarget);
    D.M4.lookAt(view, eye, sceneTarget, [0, 1, 0]);
    D.M4.perspective(projection, Math.PI / 4, canvas.width / canvas.height, 0.1, 80);
    D.M4.multiply(vp, projection, view);
    gl.uniformMatrix4fv(uniforms.uVP, false, vp);
    gl.uniform3fv(uniforms.uEye, eye);
    const requestedHeat = controls.mode === 1 ? 0 : Number(controls.evaporation.value) / 100;
    const targetApproach = maxPlanetApproach * requestedHeat;
    currentApproach += (targetApproach - currentApproach) * (1 - Math.exp(-delta * 7.0));
    planetPosition.forEach((_, index) => {
      planetPosition[index] = planetBasePosition[index] + directionToSun[index] * currentApproach;
    });
    const sunDistance = Math.hypot(...sunPosition.map((component, index) => component - planetPosition[index]));
    const sunPower = (baseSunDistance / sunDistance) ** 2;
    const evaporation = Math.max(0, Math.min(1, (sunPower - 1) / (maxSunPower - 1)));
    gl.uniform3fv(uniforms.uLight, sunPosition);
    gl.uniform1f(uniforms.uEvaporation, evaporation * 100);
    gl.uniform1f(uniforms.uRiftCrack, controls.mode === 1 ? 0 : Number(controls.rift.value));
    gl.uniform1f(uniforms.uSunPower, sunPower);
    gl.uniform1f(uniforms.uEnvPower, 0.68);
    gl.uniform1i(uniforms.uViewMode, controls.mode);
    gl.uniform3f(uniforms.uSunColor, 1.0, 0.66, 0.32);
    textures.forEach((texture, index) => {
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(uniforms[['uColor', 'uNormal', 'uARM', 'uEnv'][index]], index);
    });
    gl.bindVertexArray(sphere.vao);

    D.M4.identity(planetModel);
    D.M4.translate(planetModel, planetModel, planetPosition);
    D.M4.rotateZ(planetModel, planetModel, 0.16);
    D.M4.rotateY(planetModel, planetModel, spinAngle);
    gl.uniformMatrix4fv(uniforms.uModel, false, planetModel);
    gl.uniform1i(uniforms.uIsSun, 0);
    gl.drawElements(gl.TRIANGLES, sphere.count, gl.UNSIGNED_SHORT, 0);

    D.M4.identity(sunModel);
    D.M4.translate(sunModel, sunModel, sunPosition);
    D.M4.scale(sunModel, sunModel, [0.28, 0.28, 0.28]);
    gl.uniformMatrix4fv(uniforms.uModel, false, sunModel);
    gl.uniform1i(uniforms.uIsSun, 1);
    gl.drawElements(gl.TRIANGLES, sphere.count, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
  });

  updateReadout();
})();