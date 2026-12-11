import * as THREE from "three";
import { RADIUS_AU } from "../ephemeris/math";

const AU = 1;
const CYCLE_S = 600;
const FOLLOW_END = 420;
const WANDER_END = 540;

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  private scratch = new THREE.Vector3();
  private target = new THREE.Vector3();
  private sunDir = new THREE.Vector3();

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(42, aspect, RADIUS_AU.sun * 0.02, AU * 80);
  }

  resize(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  update(elapsedS: number, earthPos: THREE.Vector3) {
    const t = elapsedS % CYCLE_S;
    const earthR = RADIUS_AU.earth ?? 4e-5;

    let chase = 1;
    let pullBack = 0;
    if (t < FOLLOW_END) {
      chase = 1;
      pullBack = 0;
    } else if (t < WANDER_END) {
      const u = (t - FOLLOW_END) / (WANDER_END - FOLLOW_END);
      chase = 1 - u * 0.35;
      pullBack = u * 0.25;
    } else {
      const u = (t - WANDER_END) / (CYCLE_S - WANDER_END);
      chase = 0.55 - u * 0.35;
      pullBack = 0.25 + u * 0.75;
    }

    const wanderA = elapsedS * 0.07;
    const wanderB = elapsedS * 0.05;

    this.sunDir.copy(earthPos).normalize();
    if (this.sunDir.lengthSq() < 1e-12) this.sunDir.set(1, 0, 0);

    const tangent = new THREE.Vector3(-this.sunDir.z, 0, this.sunDir.x).normalize();
    const bitangent = new THREE.Vector3().crossVectors(this.sunDir, tangent);

    const nearDist = earthR * 14;
    const nearOffset = new THREE.Vector3()
      .addScaledVector(tangent, Math.sin(wanderA) * earthR * 6)
      .addScaledVector(bitangent, Math.cos(wanderB) * earthR * 5)
      .addScaledVector(this.sunDir, earthR * 8);

    const nearPos = new THREE.Vector3().copy(earthPos).add(nearOffset);
    nearPos.addScaledVector(
      new THREE.Vector3(0, 1, 0),
      nearDist * (0.25 + 0.15 * Math.sin(wanderA * 0.5)),
    );

    const orbitViewDist = AU * (1.8 + pullBack * 1.4);
    const farPos = new THREE.Vector3(
      Math.sin(wanderA * 0.25) * orbitViewDist * 0.15,
      orbitViewDist * 0.12,
      orbitViewDist,
    );

    this.scratch.copy(nearPos).multiplyScalar(chase).addScaledVector(farPos, 1 - chase);

    const smooth = 1 - Math.exp(-2.5 * (1 / 60));
    this.camera.position.lerp(this.scratch, smooth);

    this.target.copy(earthPos).lerp(new THREE.Vector3(0, 0, 0), pullBack * 0.35);
    this.camera.lookAt(this.target);

    const sunNdc = new THREE.Vector3(0, 0, 0).project(this.camera);
    if (sunNdc.z > 1 || Math.hypot(sunNdc.x, sunNdc.y) > 1.2) {
      this.camera.position.addScaledVector(this.sunDir, earthR * 20);
      this.camera.lookAt(this.target);
    }
  }
}