import * as THREE from 'three';

export interface StudioLights {
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  fillLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  sweepLight: THREE.PointLight;
  dispose: () => void;
}

/**
 * Generates a procedural studio softbox environment map via PMREMGenerator
 * so glass, ceramic, and chamfered aluminum catch crisp realistic reflections
 * without downloading external HDR assets.
 */
export function buildStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b1014);

  // Large cool softbox top-right
  const coolSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.5, 2.9), side: THREE.DoubleSide })
  );
  coolSoftbox.position.set(10, 9, 10);
  coolSoftbox.lookAt(0, 0, 0);
  envScene.add(coolSoftbox);

  // Narrow warm rim strip behind device
  const warmStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 2.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.85, 1.35), side: THREE.DoubleSide })
  );
  warmStrip.position.set(-6, 5, -14);
  warmStrip.lookAt(0, 0, 0);
  envScene.add(warmStrip);

  // Crisp vertical side strip for aluminum chamfer highlight
  const sideStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 22),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 2.15, 2.4), side: THREE.DoubleSide })
  );
  sideStrip.position.set(-14, 0, 6);
  sideStrip.lookAt(0, 0, 0);
  envScene.add(sideStrip);

  // Subtle emerald bounce floor
  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.18, 0.34, 0.28), side: THREE.DoubleSide })
  );
  floorBounce.position.set(0, -10, 0);
  floorBounce.rotation.x = Math.PI / 2;
  envScene.add(floorBounce);

  // Dark contrast flags for crisp metal edge separation
  const darkFlag = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 18),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.02, 0.025, 0.03), side: THREE.DoubleSide })
  );
  darkFlag.position.set(12, -2, -6);
  darkFlag.lookAt(0, 0, 0);
  envScene.add(darkFlag);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();

  return envRT.texture;
}

export function createStudioLights(scene: THREE.Scene): StudioLights {
  // Large cool key light from top-right
  const keyLight = new THREE.DirectionalLight(0xeef5ff, 2.35);
  keyLight.position.set(12, 16, 18);
  scene.add(keyLight);

  // Narrow warm rim strip behind device
  const rimLight = new THREE.DirectionalLight(0xffdfb8, 1.45);
  rimLight.position.set(-10, 6, -14);
  scene.add(rimLight);

  // Soft cool fill to preserve Silky Black contour on dark background
  const fillLight = new THREE.DirectionalLight(0xa8c6da, 0.85);
  fillLight.position.set(-14, -4, 10);
  scene.add(fillLight);

  const hemiLight = new THREE.HemisphereLight(0xcde2ee, 0x182622, 0.65);
  scene.add(hemiLight);

  // Moving accent strip light that glides across glass and camera ring
  const sweepLight = new THREE.PointLight(0xffffff, 18, 28, 1.5);
  sweepLight.position.set(4, 6, 8);
  scene.add(sweepLight);

  return {
    keyLight,
    rimLight,
    fillLight,
    hemiLight,
    sweepLight,
    dispose: () => {
      scene.remove(keyLight, rimLight, fillLight, hemiLight, sweepLight);
    }
  };
}
