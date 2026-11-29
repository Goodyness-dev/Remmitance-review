import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function buildRoad(scene) {
  const road = new THREE.Group();
  const approved = new THREE.Group();
  const outgoing = new THREE.Group();
  scene.add(road, approved, outgoing);
  const material = color => new THREE.MeshStandardMaterial({ color, roughness: .77 });
  const asphalt = material('#353a38');
  const concrete = material('#b8b6a5');
  const gravel = material('#7d7664');
  const chalk = material('#f7f0d7');
  const blue = material('#234bc5');
  const red = material('#ac341f');

  function box(group, w, h, d, x, y, z, finish) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), finish);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }

  box(road, 10, .37, 3.6, 0, 0, 0, gravel);
  box(road, 10, .14, 2.82, 0, .25, -.32, asphalt);
  box(road, 10, .1, .18, 0, .28, 1.18, concrete);
  box(road, 10, .08, .16, 0, .24, 1.68, concrete);
  box(road, 10, .05, .28, 0, .16, 1.43, asphalt);
  for (let index = 0; index < 13; index++) {
    const x = index * .76 - 4.56;
    box(road, .39, .012, .035, x, .327, -.32, chalk);
    box(road, .028, .019, .30, x, .188, 1.43, concrete);
  }
  for (let index = 0; index < 60; index++) {
    const x = (index * 1.717) % 9.85 - 4.92;
    const h = .024 + (index % 4) * .009;
    box(road, h * 1.8, h, .012, x, ((index * .079) % .29) - .145, 1.802, index % 3 ? concrete : asphalt);
  }

  const plate = box(outgoing, 10, .13, 3.14, 0, 0, 0, blue);
  box(approved, 10, .13, 3.14, 0, 0, 0, blue);
  for (const group of [approved, outgoing]) {
    for (let index = -12; index <= 12; index++) {
      box(group, .026, index % 4 === 0 ? .09 : .045, .02, index * .37, 0, 1.58, chalk);
    }
  }
  const markers = [-3.18, 0, 3.18].map(x => {
    const head = box(road, .23, .23, .23, x, .61, .91, blue);
    head.rotation.y = Math.PI / 4;
    box(road, .024, .24, .024, x, .40, .91, concrete);
    return head;
  });
  return { road, approved, outgoing, plate, markers, blue, red, chalk };
}

export default function RoadSection({ selected, section, mismatch }) {
  const host = useRef(null);
  const render = useRef(null);
  const inputs = useRef({ selected, section, mismatch });
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    inputs.current = { selected, section, mismatch };
    render.current?.(true);
  }, [selected, section, mismatch]);

  useEffect(() => {
    const node = host.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return;
    }
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera();
    const lights = new THREE.DirectionalLight('#fff1d3', 3.2);
    lights.position.set(-4, 5, 4);
    scene.add(lights, new THREE.HemisphereLight('#edf2ff', '#6b6657', 2.1));
    const model = buildRoad(scene);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let started = 0;
    let progress = inputs.current.section ? 1 : 0;
    let offset = inputs.current.mismatch ? 1 : 0;
    let from = [progress, offset];
    let lost = false;

    function draw(now) {
      frame = 0;
      if (lost || document.hidden) return;
      const { section, mismatch, selected } = inputs.current;
      const t = reduced.matches || !started ? 1 : Math.min(1, (now - started) / 450);
      const eased = 1 - (1 - t) ** 3;
      progress = THREE.MathUtils.lerp(from[0], Number(section), eased);
      offset = THREE.MathUtils.lerp(from[1], Number(mismatch), eased);
      model.road.position.y = .12 + progress * .51;
      model.approved.position.y = -.28 - progress * .20;
      model.outgoing.position.set(offset * progress * .88, -.46 - progress * .62, offset * progress * .72);
      model.plate.material = mismatch ? model.red : model.blue;
      model.markers.forEach((marker, index) => {
        marker.material = index === selected ? (mismatch ? model.red : model.blue) : model.chalk;
        marker.scale.setScalar(index === selected ? 1.55 : 1);
      });
      camera.position.set(6.8 - progress * 4.3, 6.1 - progress * 2.5, 10);
      camera.lookAt(.1, -.1, 0);
      renderer.render(scene, camera);
      if (t < 1) frame = requestAnimationFrame(draw);
    }

    function invalidate(animate = false) {
      if (animate === true) {
        from = [progress, offset];
        started = performance.now();
      }
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function resize() {
      const { clientWidth: width, clientHeight: height } = node;
      if (!width || !height) return;
      const aspect = width / height;
      const halfWidth = Math.max(6.0, 2.65 * aspect);
      Object.assign(camera, {
        left: -halfWidth, right: halfWidth, top: halfWidth / aspect,
        bottom: -halfWidth / aspect, near: .1, far: 50,
      });
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setSize(width, height, false);
      invalidate();
    }

    function onLost(event) {
      event.preventDefault();
      lost = true;
      setVisible(false);
    }
    function onRestored() {
      lost = false;
      invalidate();
      setVisible(true);
    }
    const observer = new ResizeObserver(resize);
    const canvas = renderer.domElement;
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    document.addEventListener('visibilitychange', invalidate);
    observer.observe(node);
    node.append(canvas);
    render.current = invalidate;
    resize();
    setVisible(true);

    return () => {
      render.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener('visibilitychange', invalidate);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      const materials = new Set([model.blue, model.red, model.chalk]);
      scene.traverse(object => {
        object.geometry?.dispose();
        if (object.material) materials.add(object.material);
      });
      materials.forEach(material => material.dispose());
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return <div ref={host} className={visible ? 'road-canvas road-rendered' : 'road-canvas'} />;
}
