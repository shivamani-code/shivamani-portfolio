const wakeLength = 8;
const textCrestRadius = 0.34;
const textRefraction = 0.10;

const vertexSource = `
  attribute vec2 aPosition;
  void main() {
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const fragmentSource = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif

  uniform vec2 uSize;
  uniform vec2 uWake[${wakeLength}];
  uniform float uPixelRatio;
  uniform float uTime;
  uniform float uStrength;
  uniform float uContact;

  vec4 tint(vec4 surface, vec3 color, float alpha) {
    return vec4(mix(surface.rgb, color, alpha), mix(surface.a, 1.0, alpha));
  }

  float grain(vec2 point) {
    return fract(sin(dot(point, vec2(33.17, 71.93))) * 1987.31);
  }

  float noise(vec2 point) {
    vec2 cell = floor(point);
    vec2 local = fract(point);
    local = local * local * (3.0 - 2.0 * local);
    return mix(
      mix(grain(cell), grain(cell + vec2(1.0, 0.0)), local.x),
      mix(grain(cell + vec2(0.0, 1.0)), grain(cell + vec2(1.0)), local.x),
      local.y
    );
  }

  vec2 wake(vec2 point) {
    // Use the same trail for the bright crest and the wider light beneath it.
    vec2 glow = vec2(0.0);
    vec2 start = uWake[0];
    for (int i = 1; i < ${wakeLength}; i++) {
      vec2 end = uWake[i];
      vec2 segment = end - start;
      float position = clamp(dot(point - start, segment) / max(dot(segment, segment), 0.00001), 0.0, 1.0);
      vec2 difference = point - mix(start, end, position);
      float age = (float(i - 1) + position) / float(${wakeLength - 1});
      float radius = mix(0.093, 0.057, age);
      float falloff = exp(-dot(difference, difference) / (radius * radius));
      glow = max(glow, vec2(falloff * falloff, falloff) * (1.0 - age * 0.7));
      start = end;
    }
    return glow;
  }

  void main() {
    vec2 pixel = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
    float unit = min(uSize.x, uSize.y);
    vec2 span = uSize / unit;
    vec2 point = pixel / unit;
    vec4 color = vec4(0.0);
    float light = 0.0;
    float haze = 0.0;
    vec2 gridPoint = pixel;

    if (uStrength > 0.0) {
      vec2 fromHead = point - uWake[0];
      vec2 drift = uWake[0] - uWake[4];
      float speed = min(length(drift) * 4.0, 1.0);
      vec2 swirl = vec2(
        noise(point * 12.0 + vec2(uTime * -0.41, 2.0)),
        noise(point * 15.0 + vec2(5.0, uTime * 0.51))
      ) - 0.5;
      vec2 trail = wake(point + swirl * (0.12 + speed * 0.055));
      float core = exp(-dot(fromHead, fromHead) * 110.0);
      light = uStrength * clamp(core * 0.21 + trail.x * 0.9, 0.0, 1.0);
      haze = trail.y * uStrength;

      // Refract the grid around the moving crest and let the trailing water pull it back.
      vec2 fromCrest = point - uWake[1];
      vec2 fromTail = point - uWake[4];
      float crest = exp(-dot(fromCrest, fromCrest) * 32.0);
      float tail = exp(-dot(fromTail, fromTail) * 49.0);
      float ripple = sin(length(fromCrest) * 31.0 - uTime * 8.0);
      vec2 curl = vec2(-fromCrest.y, fromCrest.x);
      vec2 bend = (fromCrest * (0.25 + ripple * 0.12) + curl * (0.12 + speed * 0.10)) * crest;
      vec2 drag = (drift / (1.0 + length(drift) * 4.0) * 0.16 - fromTail * 0.23) * tail;
      gridPoint += unit * ((bend + drag) * uStrength + swirl * haze * 0.044);

      float halo = smoothstep(0.018, 0.82, haze);
      float glowStrength = mix(1.0, 0.62, uContact);
      color = tint(color, vec3(0.46, 0.54, 0.30), halo * 0.33 * glowStrength);
      color = tint(color, vec3(0.83, 0.89, 0.53), haze * 0.49 * glowStrength);
      color = tint(color, vec3(1.0, 1.0, 0.83), light * 0.86 * glowStrength);
    }

    // The grid sits on the back wall, so the wake lights it before the bands cover it.
    float spacing = clamp(unit / uPixelRatio * 0.048, 18.0, 28.0) * uPixelRatio;
    vec2 cell = mod(gridPoint + spacing * 0.76, spacing) - spacing * 0.5;
    float distanceToDot = length(cell);
    float reflection = clamp(light * 1.25 + haze * 0.35, 0.0, 1.0);
    float radius = (0.84 + reflection * 1.18) * uPixelRatio;
    float dotMask = 1.0 - smoothstep(radius - 0.43, radius + 0.43, distanceToDot);
    float pinLight = 1.0 - smoothstep(radius * 0.26, radius * 0.71, distanceToDot);
    vec3 dotColor = mix(vec3(0.34, 0.40, 0.32), vec3(0.96, 0.98, 0.93), uContact);
    color = tint(color, dotColor, dotMask * (mix(0.26, 0.30, uContact) + reflection * 0.36));
    color = tint(color, vec3(1.0, 1.0, 0.82), pinLight * reflection);

    float horizontal = pixel.x / uSize.x;
    float curveWidth = mix(1.36, 0.88, uContact);
    float along = clamp((horizontal + mix(0.18, -0.24, uContact)) / curveWidth, 0.0, 1.0);
    float remaining = 1.0 - along;
    float turnProgress = clamp((along - 0.50) / 0.49, 0.0, 1.0);
    float turn = turnProgress * turnProgress * (3.0 - 2.0 * turnProgress);
    float curve = 0.99 * remaining * remaining * remaining
      + 3.21 * remaining * remaining * along
      - 0.57 * remaining * along * along
      + 0.19 * along * along * along + turn * turn * 0.16;
    float arch = sin(along * 3.14159);
    float archSlope = 3.0 * (0.08 * remaining * remaining - 2.52 * remaining * along + 0.38 * along * along);
    float turnSlope = 0.32 * turn * 6.0 * turnProgress * (1.0 - turnProgress) / 0.49;
    float slope = (archSlope + turnSlope) * span.y / (span.x * curveWidth);
    vec2 tangent = normalize(vec2(1.0, slope));
    vec2 normal = vec2(-tangent.y, tangent.x);
    float visibility = smoothstep(0.16, 0.68, along) * mix(1.0, 0.66, uContact);
    float edge = 1.2 / unit;
    vec3 underside = mix(vec3(0.32, 0.39, 0.30), vec3(0.13, 0.17, 0.12), uContact);
    vec3 pearl = mix(vec3(0.99, 1.0, 0.93), vec3(0.74, 0.81, 0.70), uContact);
    vec3 bandFace = mix(vec3(0.68, 0.73, 0.60), vec3(0.40, 0.49, 0.34), uContact);

    for (int i = 0; i < 5; i++) {
      float layer = float(i) - 2.0;
      float depth = float(i) / 4.0;
      float rest = span.y * (curve + (layer * 0.102 - 0.018) * (0.87 + 0.20 * arch + turn * 0.16));
      float distance = (point.y - rest) * normal.y;
      if (distance < -0.12 || distance > 0.19) continue;

      float bank = 0.0;
      float lift = 0.0;
      if (uStrength > 0.0) {
        vec2 center = vec2(point.x, rest);
        vec2 contact = mix(uWake[3], uWake[1], depth);
        vec2 toCrest = contact - center;
        vec2 axis = vec2(dot(toCrest, tangent), dot(toCrest, normal));
        vec2 tail = uWake[5] - center;
        float press = exp(-dot(axis * axis, vec2(11.0, 58.0))) * uStrength;
        float rebound = exp(-dot(tail, tail) * 35.0) * uStrength;
        float response = mix(0.43, 1.0, depth);
        bank = press * response;
        // The front lip rises first, revealing the underside before the wake releases it.
        lift = bank * (0.032 + 0.044 * depth - clamp(axis.y, -0.15, 0.15) * 0.24)
          - rebound * response * 0.019;
      }

      float thickness = mix(0.021, 0.032, depth) * (0.69 + 0.46 * arch) + bank * (0.016 + depth * 0.027);
      float across = distance + lift * normal.y;
      float shadeReach = 0.035 + bank * 0.028;
      if (across < -edge || across > thickness + shadeReach) continue;

      float face = clamp(across / thickness, 0.0, 1.0);
      float fill = smoothstep(-edge, edge, across)
        * (1.0 - smoothstep(thickness - edge, thickness + edge, across));
      float shadow = smoothstep(thickness * 0.64, thickness, across)
        * (1.0 - smoothstep(thickness, thickness + shadeReach, across));
      float rim = 1.0 - smoothstep(0.025, 0.22, abs(face - mix(0.13, 0.075, bank)));
      float gloss = clamp(light * 0.76 + haze * 0.32, 0.0, 1.0);
      vec3 faceColor = mix(bandFace, underside, smoothstep(0.03, 1.0, face) * (0.78 + bank * 0.16));
      faceColor = mix(faceColor, vec3(0.61, 0.69, 0.37), bank * 0.40 + gloss * 0.16);
      faceColor = mix(faceColor, vec3(0.86, 0.92, 0.57), gloss * (0.38 + bank * 0.22) * (1.0 - face * 0.56));
      faceColor = mix(faceColor, pearl, rim * (0.74 + gloss * 0.23));

      color = tint(color, underside, shadow * visibility * (0.10 + bank * 0.24));
      color = tint(color, faceColor, fill * visibility * (0.57 + depth * 0.10 + rim * 0.14 + bank * 0.17));
    }

    gl_FragColor = color;
  }
`;

function createSurface(canvas: HTMLCanvasElement, isContact: boolean) {
  const gl = canvas.getContext('webgl', { antialias: false, depth: false });
  if (!gl) return;

  const program = gl.createProgram();
  const vertices = gl.createBuffer();
  if (!program || !vertices) return;

  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteBuffer(vertices);
    return;
  }

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'aPosition');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const size = gl.getUniformLocation(program, 'uSize');
  const wake = gl.getUniformLocation(program, 'uWake[0]');
  const pixelRatio = gl.getUniformLocation(program, 'uPixelRatio');
  const time = gl.getUniformLocation(program, 'uTime');
  const strength = gl.getUniformLocation(program, 'uStrength');
  gl.uniform1f(gl.getUniformLocation(program, 'uContact'), Number(isContact));

  return {
    draw(points: Float32Array, seconds: number, energy: number, ratio: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform2fv(wake, points);
      gl.uniform1f(pixelRatio, ratio);
      gl.uniform1f(time, seconds);
      gl.uniform1f(strength, energy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteBuffer(vertices);
      gl.deleteProgram(program);
    },
  };
}

function makeTextCrest() {
  const canvas = document.createElement('canvas');
  const size = 96;
  canvas.width = canvas.height = size;
  const paint = canvas.getContext('2d');
  if (!paint) return;

  // The red and green channels describe horizontal and vertical refraction around the crest.
  const field = paint.createImageData(size, size);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const x = ((column + 0.5) / size * 2 - 1) * textCrestRadius;
      const y = ((row + 0.5) / size * 2 - 1) * textCrestRadius;
      const distance = Math.hypot(x, y);
      const taper = Math.max(0, 1 - (distance / textCrestRadius) ** 4);
      const crest = Math.exp(-distance * distance * 32) * taper;
      const radial = 0.25 + Math.sin(distance * 31 - 1.5) * 0.12;
      const index = (row * size + column) * 4;
      field.data[index] = 128 + 255 * (x * radial - y * 0.15) * crest;
      field.data[index + 1] = 128 + 255 * (y * radial + x * 0.15) * crest;
      field.data[index + 2] = 128;
      field.data[index + 3] = 255;
    }
  }
  paint.putImageData(field, 0, 0);
  return canvas.toDataURL();
}

export function bindInteractiveSurface(section: HTMLElement, preference: MediaQueryList, scene: 'hero' | 'contact') {
  const canvas = section.querySelector<HTMLCanvasElement>(`.${scene}-water-surface`);
  const reflection = section.querySelector<HTMLElement>(`.${scene}-reflection`);
  if (!canvas || !reflection) return;

  const isContact = scene === 'contact';
  const root = document.documentElement;
  const wake = new Float32Array(wakeLength * 2);
  const target = { x: 0, y: 0 };
  const crestImage = makeTextCrest();
  const textLayers = isContact ? [['title', '#contact-title']] : [
    ['title', '.hero-lettering'],
    ['greeting', '.hero-greeting'],
    ['role', '.hero-role'],
  ];
  const textRipples = textLayers.flatMap(([name, selector]) => {
    const layers = [...section.querySelectorAll<HTMLElement>(selector)];
    const filter = section.querySelector<SVGFilterElement>(`#${scene}-ripple-${name}`);
    const image = filter?.querySelector('feImage');
    const displacement = filter?.querySelector('feDisplacementMap');
    if (!layers.length || !filter || !image || !displacement || !crestImage) return [];
    image.setAttribute('href', crestImage);
    return [{ layers, filter: `url(#${filter.id})`, image, displacement, bounds: undefined as DOMRect | undefined }];
  });
  let surface = createSurface(canvas, isContact);
  canvas.toggleAttribute('data-rendering', Boolean(surface));
  let surfaceBox: DOMRect | undefined;
  let needsTextLayout = true;
  let unit = 1;
  let pixelRatio = 1;
  let frame = 0;
  let strength = 0;
  let startedAt = 0;
  let lastMove = 0;
  let previousFrame = 0;

  function invalidateBounds() {
    surfaceBox = undefined;
    needsTextLayout = true;
  }

  function carryRippleIntoText() {
    if (!canvas || !textRipples.length) return;
    const origin = surfaceBox ??= canvas.getBoundingClientRect();
    const radius = unit * textCrestRadius;
    if (needsTextLayout) {
      needsTextLayout = false;
      for (const text of textRipples) {
        text.bounds = text.layers[0].getBoundingClientRect();
        text.image.width.baseVal.value = radius * 2;
        text.image.height.baseVal.value = radius * 2;
      }
    }

    const x = origin.left + wake[2] * unit;
    const y = origin.top + wake[3] * unit;
    const scale = Math.round(unit * textRefraction * strength * (isContact ? 0.64 : 1) * 4) / 4;

    for (const text of textRipples) {
      const box = text.bounds;
      if (!box) continue;
      const dx = Math.max(0, box.left - x, x - box.right);
      const dy = Math.max(0, box.top - y, y - box.bottom);
      const active = Math.hypot(dx, dy) < radius && strength > 0.025;
      if (active) {
        const localX = Math.round((x - box.left - radius) * 4) / 4;
        const localY = Math.round((y - box.top - radius) * 4) / 4;
        if (text.image.x.baseVal.value !== localX) text.image.x.baseVal.value = localX;
        if (text.image.y.baseVal.value !== localY) text.image.y.baseVal.value = localY;
        if (text.displacement.scale.baseVal !== scale) text.displacement.scale.baseVal = scale;
      }
      // Apply the same displacement field to the title on both sides of the portrait.
      for (const layer of text.layers) {
        if (active !== !!layer.style.filter) layer.style.filter = active ? text.filter : '';
      }
    }
  }

  function settle() {
    cancelAnimationFrame(frame);
    frame = 0;
    strength = 0;
    invalidateBounds();
    for (const text of textRipples) {
      for (const layer of text.layers) layer.style.filter = '';
    }
    reflection?.style.setProperty('--reflection-strength', '0');
    surface?.draw(wake, 0, 0, pixelRatio);
  }

  function resize() {
    if (!canvas) return;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    unit = Math.min(width, height);
    pixelRatio = Math.min(1, Math.sqrt((isContact ? 540000 : 820000) / (width * height)));
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    settle();
  }

  function animate(now: number) {
    const elapsed = Math.min(50, Math.max(0, now - previousFrame));
    previousFrame = now;
    const headFollow = 1 - Math.exp(-elapsed / 44);
    const tailFollow = 1 - Math.exp(-elapsed / 46);
    const idle = Math.min(1, Math.max(0, (now - lastMove - 60) / 750));
    const energy = 1 - idle * idle * (3 - 2 * idle);
    strength += (energy - strength) * (1 - Math.exp(-elapsed / 68));
    for (let index = wake.length - 1; index >= 2; index--) {
      wake[index] += (wake[index - 2] - wake[index]) * tailFollow;
    }
    wake[0] += (target.x - wake[0]) * headFollow;
    wake[1] += (target.y - wake[1]) * headFollow;

    if (idle === 1 && strength < 0.009) {
      settle();
      return;
    }

    carryRippleIntoText();
    surface?.draw(wake, Math.max(0, now - startedAt) / 1000, strength, pixelRatio);
    reflection?.style.setProperty('--reflection-x', `${wake[2] * unit}px`);
    reflection?.style.setProperty('--reflection-y', `${wake[3] * unit}px`);
    reflection?.style.setProperty('--reflection-tail-x', `${wake[8] * unit}px`);
    reflection?.style.setProperty('--reflection-tail-y', `${wake[9] * unit}px`);
    reflection?.style.setProperty('--reflection-strength', String(strength));
    frame = requestAnimationFrame(animate);
  }

  function startWake(event: PointerEvent) {
    if (!canvas || preference.matches || root.dataset.startup) return;
    const box = surfaceBox ??= canvas.getBoundingClientRect();
    target.x = (event.clientX - box.left) / unit;
    target.y = (event.clientY - box.top) / unit;
    lastMove = performance.now();
    if (frame) return;

    for (let index = 0; index < wake.length; index += 2) {
      wake[index] = target.x;
      wake[index + 1] = target.y;
    }
    startedAt = previousFrame = lastMove;
    frame = requestAnimationFrame(animate);
  }

  function onMove(event: PointerEvent) {
    if (event.pointerType === 'mouse') startWake(event);
  }

  function onPress(event: PointerEvent) {
    if (event.pointerType === 'mouse' || (event.target instanceof Element && event.target.closest('a, button'))) return;
    startWake(event);
  }

  function onContextLost(event: Event) {
    event.preventDefault();
    surface = undefined;
    canvas?.removeAttribute('data-rendering');
  }

  function onContextRestored() {
    if (!canvas) return;
    surface = createSurface(canvas, isContact);
    canvas.toggleAttribute('data-rendering', Boolean(surface));
    settle();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  section.addEventListener('pointermove', onMove, { passive: true });
  if (isContact) section.addEventListener('pointerdown', onPress, { passive: true });
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  preference.addEventListener('change', settle);
  window.addEventListener('scroll', invalidateBounds, { passive: true });
  window.addEventListener('pagehide', settle);

  return () => {
    settle();
    surface?.dispose();
    observer.disconnect();
    section.removeEventListener('pointermove', onMove);
    if (isContact) section.removeEventListener('pointerdown', onPress);
    canvas.removeAttribute('data-rendering');
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    preference.removeEventListener('change', settle);
    window.removeEventListener('scroll', invalidateBounds);
    window.removeEventListener('pagehide', settle);
  };
}
