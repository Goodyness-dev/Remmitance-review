import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const violet = new THREE.Color('#a292ff');
const deep = new THREE.Color('#3f2b89');
const heat = new THREE.Color('#ff684e');
const tau = Math.PI * 2;

function spectrum() {
  const points = [];
  const colors = [];
  const color = new THREE.Color();
  const band = (u, v) => {
    const radial = 1.64 + .53 * Math.cos(v) + .12 * Math.cos(3 * u - 2 * v);
    return [radial * Math.cos(u), radial * Math.sin(u), .6 * Math.sin(v) + .21 * Math.sin(3 * u + v)];
  };
  for (let rib = 0; rib < 58; rib++) {
    const v = tau * rib / 58;
    for (let segment = 0; segment < 128; segment++) {
      const u = tau * segment / 128;
      points.push(...band(u, v + u * 2), ...band(u + tau / 128, v + (u + tau / 128) * 2));
      const glow = Math.max(0, .45 + .46 * Math.cos(u - .65) * Math.sin(v + u * 2));
      color.copy(deep).lerp(violet, glow);
      colors.push(color.r, color.g, color.b, color.r, color.g, color.b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: .33, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
}

function trace(path, color) {
  const curve = new THREE.CatmullRomCurve3(path.map(point => new THREE.Vector3(...point)));
  const ribbon = new THREE.Group();
  for (const [radius, opacity] of [[.012, .88], [.037, .16], [.072, .055]]) {
    ribbon.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 72, radius, 5), new THREE.MeshBasicMaterial({
      color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false,
    })));
  }
  const end = new THREE.Mesh(new THREE.IcosahedronGeometry(.14, 0), new THREE.MeshBasicMaterial({ color, wireframe: true }));
  end.position.copy(curve.getPoint(1));
  ribbon.add(end);
  return ribbon;
}

export function InterceptField({ held }) {
  const container = useRef(null);
  const state = useRef(held);
  state.current = held;
  useEffect(() => {
    const host = container.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return;
    }
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, .1, 30);
    camera.position.set(0, 0, 9);
    const ring = spectrum();
    ring.rotation.set(.52, -.48, .1);
    scene.add(ring);
    const normal = trace([[-3.5,-1.45,0],[-1.65,-.65,.7],[0,0,1],[1.7,.72,.65],[3.05,1.19,0]], violet);
    const diverted = trace([[0,0,1],[.91,-.08,.9],[1.56,-.33,.7],[2.14,-1.03,.5],[2.68,-1.48,0]], heat);
    scene.add(normal, diverted);
    const geometry = new THREE.BufferGeometry();
    const dust = [];
    for (let i = 0; i < 420; i++) {
      const angle = i * 2.39996;
      const radius = .22 + 3.75 * Math.sqrt((i + .5) / 420);
      dust.push(Math.cos(angle) * radius, Math.sin(angle) * radius, -.6 + .66 * Math.sin(i * .59));
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(dust, 3));
    scene.add(new THREE.Points(geometry, new THREE.PointsMaterial({
      color: '#b9aaff', size: .018, transparent: true, opacity: .38, depthWrite: false,
    })));
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    let visible = true;
    let previousState;
    renderer.domElement.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      host.classList.remove('intercept-rendered');
    });
    host.append(renderer.domElement);
    function draw(now, force = false) {
      if (visible && !document.hidden && (force || previousState !== state.current || !reduceMotion.matches)) {
        ring.rotation.z = reduceMotion.matches ? .28 : .28 + .15 * Math.sin(now / 4200);
        ring.rotation.x = reduceMotion.matches ? .52 : .52 + .12 * Math.sin(now / 5000);
        diverted.visible = state.current;
        previousState = state.current;
        renderer.render(scene, camera);
        host.classList.add('intercept-rendered');
      }
    }
    function animate(now) {
      draw(now);
      frame = requestAnimationFrame(animate);
    }
    const resize = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = host;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.position.z = width < 450 ? 10.5 : 9;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      renderer.setSize(width, height);
      draw(performance.now(), true);
    });
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    resize.observe(host);
    intersection.observe(host);
    frame = requestAnimationFrame(animate);
    return () => {
      resize.disconnect();
      intersection.disconnect();
      cancelAnimationFrame(frame);
      scene.traverse(object => { object.geometry?.dispose(); object.material?.dispose(); });
      renderer.dispose();
      renderer.domElement.remove();
      host.classList.remove('intercept-rendered');
    };
  }, []);

  return <div className="intercept-field" ref={container} />;
}
