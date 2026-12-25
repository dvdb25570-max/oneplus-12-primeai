import * as THREE from 'three';

/**
 * Dedicated enlarged internal macro scene used during the 43–57%
 * "circle-in-circle-in-circle" optical portal transition.
 *
 * Features multi-element AR-coated lenses, a folded periscope prism,
 * concentric copper/vapor rings, and the Snapdragon 8 Gen 3 / Dual Cryo-velocity VC motif.
 */
export class MacroPortalScene {
  public readonly scene = new THREE.Scene();
  public readonly camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 80);

  private lensGroup = new THREE.Group();
  private prismGroup = new THREE.Group();
  private chipGroup = new THREE.Group();

  constructor() {
    this.scene.background = new THREE.Color(0x040709);

    // Subtle atmospheric depth fog
    this.scene.fog = new THREE.FogExp2(0x040709, 0.055);

    const key = new THREE.DirectionalLight(0xd9f2ff, 2.2);
    key.position.set(4, 6, 8);
    this.scene.add(key);

    const emeraldRim = new THREE.PointLight(0x3ad19e, 14, 24, 1.4);
    emeraldRim.position.set(-4, 2, -2);
    this.scene.add(emeraldRim);

    const warmCopper = new THREE.PointLight(0xf09250, 12, 22, 1.4);
    warmCopper.position.set(4, -3, -6);
    this.scene.add(warmCopper);

    const amb = new THREE.AmbientLight(0x162428, 0.85);
    this.scene.add(amb);

    this.buildOpticalTunnel();
    this.buildPeriscopePrism();
    this.buildInternalCore();

    this.scene.add(this.lensGroup, this.prismGroup, this.chipGroup);
    this.camera.position.set(0, 0, 7.5);
    this.camera.lookAt(0, 0, -4);
  }

  private buildOpticalTunnel(): void {
    // 5 concentric coated optical rings framing the journey inside the lens
    const ringColors = [0x9ec4d4, 0x3b8f9c, 0x2b6e68, 0xb88454, 0x5ea88e];
    for (let i = 0; i < 5; i++) {
      const z = 3.2 - i * 1.45;
      const r = 3.4 - i * 0.34;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.065 + i * 0.008, 20, 72),
        new THREE.MeshStandardMaterial({
          color: ringColors[i],
          metalness: 0.92,
          roughness: 0.2,
          emissive: new THREE.Color(ringColors[i]),
          emissiveIntensity: 0.14
        })
      );
      ring.position.z = z;
      this.lensGroup.add(ring);

      // Subtle AR-coated optical glass disc with low opacity for realistic glare parallax
      if (i < 3) {
        const glass = new THREE.Mesh(
          new THREE.CircleGeometry(r - 0.05, 64),
          new THREE.MeshPhysicalMaterial({
            color: i % 2 === 0 ? 0x1e5c6b : 0x164a3e,
            transparent: true,
            opacity: 0.16,
            roughness: 0.04,
            metalness: 0.15,
            clearcoat: 1.0,
            side: THREE.DoubleSide
          })
        );
        glass.position.z = z;
        this.lensGroup.add(glass);
      }
    }
  }

  private buildPeriscopePrism(): void {
    // Enlarged folded optical prism & angled light path framing
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e262c, metalness: 0.85, roughness: 0.28 });
    const prism = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.45, 2.2, 3),
      new THREE.MeshPhysicalMaterial({
        color: 0x2d7e96,
        emissive: 0x0d2d3a,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.72,
        roughness: 0.05,
        metalness: 0.2,
        clearcoat: 1.0
      })
    );
    prism.rotation.z = Math.PI / 2;
    prism.rotation.x = Math.PI / 6;
    prism.position.set(0, 0, -3.4);
    this.prismGroup.add(prism);

    const railTop = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 1.8), frameMat);
    railTop.position.set(0, 1.35, -3.4);
    this.prismGroup.add(railTop);

    const railBottom = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 1.8), frameMat);
    railBottom.position.set(0, -1.35, -3.4);
    this.prismGroup.add(railBottom);
  }

  private buildInternalCore(): void {
    // Circular optical-to-VC transition motif centered on the same optical axis
    const vcRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.18, 24, 72),
      new THREE.MeshStandardMaterial({
        color: 0x9c6642,
        metalness: 0.9,
        roughness: 0.24,
        emissive: 0x452010,
        emissiveIntensity: 0.35
      })
    );
    vcRing.position.z = -5.8;
    this.chipGroup.add(vcRing);

    // Schematic Snapdragon 8 Gen 3 die core in the depth background
    const die = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 2.4, 0.25),
      new THREE.MeshStandardMaterial({
        color: 0x1e252c,
        metalness: 0.8,
        roughness: 0.22,
        emissive: 0x104434,
        emissiveIntensity: 0.45
      })
    );
    die.position.z = -6.8;
    this.chipGroup.add(die);

    // Fine radiating trace lines from die to vapor chamber ring
    const traceMat = new THREE.MeshStandardMaterial({ color: 0xc29258, metalness: 0.88, roughness: 0.25 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.06), traceMat);
      bar.position.set(Math.cos(a) * 1.68, Math.sin(a) * 1.68, -6.2);
      bar.rotation.z = a + Math.PI / 2;
      this.chipGroup.add(bar);
    }
  }

  /**
   * Update portal scene camera depth deterministically from local transition t (0..1)
   */
  public setTransitionProgress(t: number): void {
    const clamped = Math.max(0, Math.min(1, t));
    // Smooth fly-through straight along optical axis
    this.camera.position.set(0, 0, 7.6 - clamped * 10.6);
    this.camera.lookAt(0, 0, -7.2);
    this.lensGroup.rotation.z = clamped * 0.45;
    this.prismGroup.rotation.y = Math.sin(clamped * Math.PI) * 0.18;
    this.chipGroup.rotation.z = -clamped * 0.22;
  }

  public resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
}
