// A hand-shaped octopus with eight curled arms, the same size as our other models.
import * as THREE from 'three';
import { finish, plain } from './materials.js';

export function octopus(kind) {
  const animal = new THREE.Group();
  const pink = plain('#F26381'),
    cream = plain('#FFF0CF'),
    ink = plain('#2F183F');
  const ball = new THREE.SphereGeometry(1, 24, 16);
  const oval = (color, x, y, z, w, h, d) => {
    const mesh = new THREE.Mesh(ball, color);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    animal.add(mesh);
  };
  oval(pink, 0, 0.46, 0, 0.345, 0.36, 0.32);
  for (let i = 0; i < 8; i++) {
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.28, 0.1),
      new THREE.Vector3(0, 0.09, 0.25),
      new THREE.Vector3(0.045, 0.075, 0.41),
      new THREE.Vector3(0.09, 0.15 + 0.05 * (i % 2), 0.45),
    ]);
    const tube = new THREE.TubeGeometry(path, 16, 0.074, 10);
    const arm = new THREE.Mesh(tube, pink);
    arm.name = 'arm';
    arm.rotation.y = ((i + 0.5) * Math.PI) / 4;
    animal.add(arm);
    const tip = path.getPoint(1).applyEuler(arm.rotation);
    oval(pink, tip.x, tip.y, tip.z, 0.074, 0.074, 0.074);
  }
  for (const side of [-1, 1]) {
    const x = 0.137 * side;
    oval(cream, x, 0.475, 0.29, 0.091, 0.108, 0.048);
    oval(ink, x, 0.47, 0.332, 0.052, 0.071, 0.027);
    oval(cream, x - 0.015, 0.5, 0.358, 0.018, 0.021, 0.009);
  }
  oval(ink, 0, 0.354, 0.303, 0.046, 0.032, 0.016);
  oval(cream, -0.09, 0.71, 0.213, 0.038, 0.034, 0.027);
  oval(cream, -0.16, 0.68, 0.207, 0.023, 0.022, 0.018);
  animal.userData = { height: 0.82, half: 0.54 };
  return finish(animal, kind);
}
