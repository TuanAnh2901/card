(function () {
  "use strict";

  const ROOT_SELECTOR = "[data-holo]";
  const TEXTURE_SRC = "./public/banner-holo.png";
  const SEGMENTS_X = 64;
  const SEGMENTS_Y = 24;
  const CAMERA = 1.7;
  const TILT = 0.17;
  const DENT = 0.15;
  const SIGMA = 0.55;
  const POINTER_LERP = 0.18;
  const PRESS_LERP = 0.16;
  const POINTER_EPSILON = 0.0005;
  const PRESS_EPSILON = 0.002;

  const VERTEX_SHADER = [
    "precision highp float;",
    "attribute vec2 a_position;",
    "uniform float u_aspect;",
    "uniform vec2 u_pointer;",
    "uniform float u_press;",
    "uniform float u_tilt;",
    "uniform float u_dent;",
    "uniform float u_sigma;",
    "uniform float u_camera;",
    "uniform vec2 u_uvScale;",
    "uniform vec2 u_uvOffset;",
    "varying vec2 v_uv;",
    "varying vec3 v_normal;",
    "varying float v_height;",
    "varying vec2 v_plane;",
    "",
    "float heightAt(vec2 q) {",
    "  vec2 nq = vec2(q.x / u_aspect, q.y);",
    "  vec2 np = vec2(u_pointer.x / u_aspect, u_pointer.y);",
    "  float tilt = 0.5 * dot(nq, np);",
    "  vec2 delta = q - u_pointer;",
    "  float dent = exp(-dot(delta, delta) / (2.0 * u_sigma * u_sigma));",
    "  return (-u_tilt * tilt - u_dent * dent) * u_press;",
    "}",
    "",
    "void main() {",
    "  vec2 q = vec2(a_position.x * u_aspect, a_position.y);",
    "  float h = heightAt(q);",
    "  float e = 0.018;",
    "  float hx = (heightAt(q + vec2(e, 0.0)) - heightAt(q - vec2(e, 0.0))) / (2.0 * e);",
    "  float hy = (heightAt(q + vec2(0.0, e)) - heightAt(q - vec2(0.0, e))) / (2.0 * e);",
    "  v_normal = normalize(vec3(-hx, -hy, 1.0));",
    "  v_height = h;",
    "  v_plane = q;",
    "  v_uv = u_uvOffset + (a_position * 0.5 + 0.5) * u_uvScale;",
    "",
    "  float clipW = max(0.001, u_camera - h);",
    "  gl_Position = vec4(",
    "    q.x * u_camera / u_aspect,",
    "    q.y * u_camera,",
    "    0.0,",
    "    clipW",
    "  );",
    "}",
  ].join("\n");

  const FRAGMENT_SHADER = [
    "precision highp float;",
    "uniform sampler2D u_texture;",
    "uniform vec2 u_pointer;",
    "uniform float u_press;",
    "uniform float u_sigma;",
    "varying vec2 v_uv;",
    "varying vec3 v_normal;",
    "varying float v_height;",
    "varying vec2 v_plane;",
    "",
    "void main() {",
    "  vec3 normal = normalize(v_normal);",
    "  vec2 warp = normal.xy * 0.022 * u_press;",
    "  vec4 tex = texture2D(u_texture, v_uv + warp);",
    "  vec3 light = normalize(vec3(-0.45, 0.65, 0.9));",
    "  vec3 view = vec3(0.0, 0.0, 1.0);",
    "  vec3 halfDir = normalize(light + view);",
    "  float diffuse = max(dot(normal, light), 0.0);",
    "  float specular = pow(max(dot(normal, halfDir), 0.0), 20.0);",
    "  float lift = clamp(v_height * 4.0, -1.0, 1.0);",
    "  float shade = 0.84 + diffuse * 0.22 + lift * 0.22;",
    "",
    "  vec2 delta = v_plane - u_pointer;",
    "  float contact = exp(-dot(delta, delta) / (2.0 * u_sigma * u_sigma)) * u_press;",
    "  float edgeLight = clamp(1.0 - normal.z, 0.0, 1.0);",
    "",
    "  vec3 color = tex.rgb * shade;",
    "  color += vec3(0.45, 0.86, 0.89) * specular * 0.3;",
    "  color += vec3(0.18, 0.58, 0.62) * edgeLight * 0.12 * u_press;",
    "  color *= 1.0 - contact * 0.28;",
    "  gl_FragColor = vec4(color, 1.0);",
    "}",
  ].join("\n");

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function pointerToPlane(rect, clientX, clientY) {
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    return {
      nx: clamp((clientX - rect.left) / width, 0, 1),
      ny: clamp((clientY - rect.top) / height, 0, 1),
    };
  }

  function heightAt(x, y, pointerX, pointerY, press, aspect) {
    const safeAspect = Math.max(0.001, aspect);
    const tilt =
      0.5 *
      ((x / safeAspect) * (pointerX / safeAspect) +
        y * pointerY);
    const dx = x - pointerX;
    const dy = y - pointerY;
    const dent = Math.exp(
      -(dx * dx + dy * dy) / (2 * SIGMA * SIGMA),
    );
    return (-TILT * tilt - DENT * dent) * press;
  }

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn("BannerHolo shader error:", gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createGrid() {
    const vertices = [];
    const indices = [];

    for (let y = 0; y <= SEGMENTS_Y; y += 1) {
      for (let x = 0; x <= SEGMENTS_X; x += 1) {
        vertices.push(
          (x / SEGMENTS_X) * 2 - 1,
          (y / SEGMENTS_Y) * 2 - 1,
        );
      }
    }

    for (let y = 0; y < SEGMENTS_Y; y += 1) {
      for (let x = 0; x < SEGMENTS_X; x += 1) {
        const a = y * (SEGMENTS_X + 1) + x;
        const b = a + 1;
        const c = a + SEGMENTS_X + 1;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    return {
      vertices: new Float32Array(vertices),
      indices: new Uint16Array(indices),
    };
  }

  function init(root = document.querySelector(ROOT_SELECTOR)) {
    const noop = { destroy() {} };
    if (!root) return noop;

    const banner = root.querySelector(".banner");
    const bannerImage = root.querySelector("#banner-image");
    if (!banner || !bannerImage) return noop;
    if (banner.querySelector(".banner-canvas")) return noop;

    const textureImage = new Image();
    textureImage.decoding = "async";
    textureImage.src = bannerImage.dataset.holoTexture || TEXTURE_SRC;

    const motionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const pointerQuery = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    );
    if (motionQuery.matches || !pointerQuery.matches) return noop;

    let destroyed = false;
    let ready = false;
    let canvas = null;
    let gl = null;
    let program = null;
    let vertexShader = null;
    let fragmentShader = null;
    let vertexBuffer = null;
    let indexBuffer = null;
    let texture = null;
    let indexCount = 0;
    let attributeLocation = -1;
    let uniformLocations = null;
    let frameId = 0;
    let width = 1;
    let height = 1;
    let aspect = 1;
    let imageAspect = 1;
    let uvScale = [1, 1];
    let uvOffset = [0, 0];
    let targetNx = 0.5;
    let targetNy = 0.5;
    let currentNx = 0.5;
    let currentNy = 0.5;
    let targetPress = 0;
    let press = 0;
    let hasPointer = false;
    let active = false;
    let resizeObserver = null;

    function schedule() {
      if (!frameId && ready && !destroyed) {
        frameId = window.requestAnimationFrame(frame);
      }
    }

    function stop() {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    }

    function frame() {
      frameId = 0;
      if (destroyed || !ready) return;

      currentNx += (targetNx - currentNx) * POINTER_LERP;
      currentNy += (targetNy - currentNy) * POINTER_LERP;
      press += (targetPress - press) * PRESS_LERP;

      const pointerSettled =
        Math.abs(targetNx - currentNx) < POINTER_EPSILON &&
        Math.abs(targetNy - currentNy) < POINTER_EPSILON;
      const pressSettled = Math.abs(targetPress - press) < PRESS_EPSILON;

      if (pointerSettled) {
        currentNx = targetNx;
        currentNy = targetNy;
      }
      if (pressSettled) press = targetPress;

      if (active || press > 0) {
        uploadTexture();
      }
      draw();

      if (pointerSettled && pressSettled && !active) {
        banner.classList.remove("is-banner-holo");
        return;
      }

      if (!pointerSettled || !pressSettled) schedule();
    }

    function updateCover() {
      const naturalWidth = textureImage.naturalWidth || 1;
      const naturalHeight = textureImage.naturalHeight || 1;
      imageAspect = naturalWidth / naturalHeight;

      let cropWidth = 1;
      let cropHeight = 1;
      if (aspect > imageAspect) {
        cropHeight = imageAspect / aspect;
      } else {
        cropWidth = aspect / imageAspect;
      }

      uvScale = [cropWidth, cropHeight];
      uvOffset = [
        (1 - cropWidth) / 2,
        (1 - cropHeight) / 2,
      ];
    }

    function resizeCanvas() {
      if (!canvas) return;
      const rect = banner.getBoundingClientRect();
      width = Math.max(1, banner.clientWidth || rect.width);
      height = Math.max(1, banner.clientHeight || rect.height);
      aspect = width / height;

      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      updateCover();
    }

    function draw() {
      if (!ready || !gl || !program) return;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);

      const pointerX = (currentNx * 2 - 1) * aspect;
      const pointerY = 1 - currentNy * 2;

      gl.uniform1f(uniformLocations.aspect, aspect);
      gl.uniform2f(uniformLocations.pointer, pointerX, pointerY);
      gl.uniform1f(uniformLocations.press, press);
      gl.uniform1f(uniformLocations.tilt, TILT);
      gl.uniform1f(uniformLocations.dent, DENT);
      gl.uniform1f(uniformLocations.sigma, SIGMA);
      gl.uniform1f(uniformLocations.camera, CAMERA);
      gl.uniform2f(
        uniformLocations.uvScale,
        uvScale[0],
        uvScale[1],
      );
      gl.uniform2f(
        uniformLocations.uvOffset,
        uvOffset[0],
        uvOffset[1],
      );

      gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
      gl.enableVertexAttribArray(attributeLocation);
      gl.vertexAttribPointer(
        attributeLocation,
        2,
        gl.FLOAT,
        false,
        0,
        0,
      );
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
      gl.drawElements(
        gl.TRIANGLES,
        indexCount,
        gl.UNSIGNED_SHORT,
        0,
      );
    }

    function uploadTexture() {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        textureImage,
      );
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR,
      );
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MAG_FILTER,
        gl.LINEAR,
      );
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_WRAP_S,
        gl.CLAMP_TO_EDGE,
      );
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_WRAP_T,
        gl.CLAMP_TO_EDGE,
      );
    }

    function cleanupGL() {
      if (!gl) return;
      if (program) gl.deleteProgram(program);
      if (vertexShader) gl.deleteShader(vertexShader);
      if (fragmentShader) gl.deleteShader(fragmentShader);
      if (vertexBuffer) gl.deleteBuffer(vertexBuffer);
      if (indexBuffer) gl.deleteBuffer(indexBuffer);
      if (texture) gl.deleteTexture(texture);
      program = null;
      vertexShader = null;
      fragmentShader = null;
      vertexBuffer = null;
      indexBuffer = null;
      texture = null;
    }

    function fail() {
      ready = false;
      stop();
      banner.classList.remove("is-banner-holo");
      cleanupGL();
      if (canvas) {
        canvas.remove();
        canvas = null;
      }
      gl = null;
    }

    function setup() {
      if (destroyed) return;

      canvas = document.createElement("canvas");
      canvas.className = "banner-canvas";
      canvas.setAttribute("aria-hidden", "true");
      bannerImage.insertAdjacentElement("afterend", canvas);

      gl = canvas.getContext("webgl", {
        alpha: true,
        antialias: true,
        depth: false,
        premultipliedAlpha: false,
        powerPreference: "low-power",
      });

      if (!gl) {
        fail();
        return;
      }

      vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      fragmentShader = compileShader(
        gl,
        gl.FRAGMENT_SHADER,
        FRAGMENT_SHADER,
      );
      if (!vertexShader || !fragmentShader) {
        fail();
        return;
      }

      program = gl.createProgram();
      if (!program) {
        fail();
        return;
      }
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.warn("BannerHolo link error:", gl.getProgramInfoLog(program));
        fail();
        return;
      }

      attributeLocation = gl.getAttribLocation(program, "a_position");
      uniformLocations = {
        aspect: gl.getUniformLocation(program, "u_aspect"),
        pointer: gl.getUniformLocation(program, "u_pointer"),
        press: gl.getUniformLocation(program, "u_press"),
        tilt: gl.getUniformLocation(program, "u_tilt"),
        dent: gl.getUniformLocation(program, "u_dent"),
        sigma: gl.getUniformLocation(program, "u_sigma"),
        camera: gl.getUniformLocation(program, "u_camera"),
        uvScale: gl.getUniformLocation(program, "u_uvScale"),
        uvOffset: gl.getUniformLocation(program, "u_uvOffset"),
      };

      if (attributeLocation < 0) {
        fail();
        return;
      }

      const grid = createGrid();
      indexCount = grid.indices.length;

      vertexBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, grid.vertices, gl.STATIC_DRAW);

      indexBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
      gl.bufferData(
        gl.ELEMENT_ARRAY_BUFFER,
        grid.indices,
        gl.STATIC_DRAW,
      );

      texture = gl.createTexture();
      uploadTexture();

      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.clearColor(0, 0, 0, 0);
      gl.useProgram(program);

      resizeCanvas();
      ready = true;
      draw();

      canvas.addEventListener("webglcontextlost", onContextLost);
    }

    function onImageReady() {
      if (destroyed || ready) return;
      imageAspect =
        (textureImage.naturalWidth || 1) /
        (textureImage.naturalHeight || 1);
      setup();
    }

    function onImageError() {
      fail();
    }

    function activate() {
      if (!ready) return;
      if (!banner.classList.contains("is-banner-holo")) {
        uploadTexture();
        banner.classList.add("is-banner-holo");
      }
    }

    function onPointerEnter(event) {
      if (!ready) return;
      const rect = banner.getBoundingClientRect();
      const point = pointerToPlane(rect, event.clientX, event.clientY);
      if (!hasPointer) {
        currentNx = point.nx;
        currentNy = point.ny;
        hasPointer = true;
      }
      targetNx = point.nx;
      targetNy = point.ny;
      targetPress = 1;
      active = true;
      activate();
      schedule();
    }

    function onPointerMove(event) {
      if (!ready) return;
      const rect = banner.getBoundingClientRect();
      const point = pointerToPlane(rect, event.clientX, event.clientY);
      if (!hasPointer) {
        currentNx = point.nx;
        currentNy = point.ny;
        hasPointer = true;
      }
      targetNx = point.nx;
      targetNy = point.ny;
      targetPress = 1;
      active = true;
      activate();
      schedule();
    }

    function onPointerLeave() {
      targetPress = 0;
      active = false;
      schedule();
    }

    function onVisibilityChange() {
      if (document.hidden) {
        targetPress = 0;
        active = false;
        stop();
      } else if (banner.classList.contains("is-banner-holo")) {
        schedule();
      }
    }

    function onWindowBlur() {
      targetPress = 0;
      active = false;
      schedule();
    }

    function onResize() {
      if (!ready) return;
      resizeCanvas();
      draw();
    }

    function onMotionChange(event) {
      if (event.matches) destroy();
    }

    function onContextLost(event) {
      event.preventDefault();
      ready = false;
      stop();
      banner.classList.remove("is-banner-holo");
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      ready = false;
      stop();
      banner.classList.remove("is-banner-holo");
      banner.removeEventListener("pointerenter", onPointerEnter);
      banner.removeEventListener("pointermove", onPointerMove);
      banner.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("blur", onWindowBlur);
      document.removeEventListener(
        "visibilitychange",
        onVisibilityChange,
      );
      motionQuery.removeEventListener("change", onMotionChange);
      textureImage.removeEventListener("load", onImageReady);
      textureImage.removeEventListener("error", onImageError);
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      if (canvas) {
        canvas.removeEventListener("webglcontextlost", onContextLost);
      }
      cleanupGL();
      if (canvas) {
        canvas.remove();
        canvas = null;
      }
      gl = null;
    }

    banner.addEventListener("pointerenter", onPointerEnter);
    banner.addEventListener("pointermove", onPointerMove);
    banner.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("resize", onResize);
    window.addEventListener("blur", onWindowBlur);
    document.addEventListener("visibilitychange", onVisibilityChange);
    motionQuery.addEventListener("change", onMotionChange);

    if (typeof ResizeObserver === "function") {
      resizeObserver = new ResizeObserver(onResize);
      resizeObserver.observe(banner);
    }

    if (textureImage.complete && textureImage.naturalWidth > 0) {
      onImageReady();
    } else {
      textureImage.addEventListener("load", onImageReady);
      textureImage.addEventListener("error", onImageError);
    }

    return { destroy };
  }

  window.BannerHolo = {
    init,
    pointerToPlane,
    heightAt,
    constants: Object.freeze({ CAMERA, TILT, DENT, SIGMA }),
  };

  function boot() {
    const root = document.querySelector(ROOT_SELECTOR);
    if (root) init(root);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
