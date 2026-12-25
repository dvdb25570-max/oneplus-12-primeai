import * as THREE from 'three';
import {
  COLOR_VARIANTS,
  PHONE_DIMENSIONS,
  type ColorId,
  type ZoneId
} from '../config/specs';
import {
  createBackGlassTextures,
  createBatteryTexture,
  createCameraDialTexture,
  createFrontDisplayTexture,
  createMotherboardTexture,
  createWirelessCoilTexture,
  type BackGlassTextureSet
} from './textures';

export interface OnePlus12Layers {
  backGlass: THREE.Group;
  frame: THREE.Group;
  cameraAndMobo: THREE.Group;
  cooling: THREE.Group;
  batteryAndSub: THREE.Group;
  display: THREE.Group;
}

export class OnePlus12Model {
  public readonly root = new THREE.Group();
  public readonly layers: OnePlus12Layers;

  private backGlassMat: THREE.MeshPhysicalMaterial;
  private frameMat: THREE.MeshStandardMaterial;
  private islandBezelMat: THREE.MeshStandardMaterial;
  private dialMat: THREE.MeshStandardMaterial;
  private bridgeMat: THREE.MeshStandardMaterial;
  private displayScreenMat: THREE.MeshStandardMaterial;
  private vcHeatMat: THREE.MeshStandardMaterial;
  private vcTopPlateMat: THREE.MeshStandardMaterial;
  private socHighlightMat: THREE.MeshStandardMaterial;
  private batteryMat: THREE.MeshStandardMaterial;
  private wirelessCoilMat: THREE.MeshStandardMaterial;
  private lensRingMat: THREE.MeshStandardMaterial;
  private periscopeLensGroup: THREE.Group;

  private textureCache = new Map<ColorId, BackGlassTextureSet>();
  private dialCache = new Map<ColorId, THREE.CanvasTexture>();
  private currentColor: ColorId = 'emerald';

  constructor() {
    this.layers = {
      backGlass: new THREE.Group(),
      frame: new THREE.Group(),
      cameraAndMobo: new THREE.Group(),
      cooling: new THREE.Group(),
      batteryAndSub: new THREE.Group(),
      display: new THREE.Group()
    };

    const initial = COLOR_VARIANTS.emerald;
    const texSet = this.getBackTextures('emerald');
    const dialTex = this.getDialTexture('emerald');

    this.backGlassMat = new THREE.MeshPhysicalMaterial({
      map: texSet.map,
      roughnessMap: texSet.roughnessMap,
      bumpMap: texSet.bumpMap,
      bumpScale: 0.015,
      roughness: initial.roughness,
      metalness: initial.metalness,
      clearcoat: initial.clearcoat,
      clearcoatRoughness: initial.clearcoatRoughness,
      envMapIntensity: 1.35
    });

    this.frameMat = new THREE.MeshStandardMaterial({
      color: initial.frameColor,
      metalness: 0.88,
      roughness: 0.24,
      envMapIntensity: 1.45
    });

    this.islandBezelMat = new THREE.MeshStandardMaterial({
      color: initial.rimAccent,
      metalness: 0.92,
      roughness: 0.18,
      envMapIntensity: 1.7
    });

    this.bridgeMat = new THREE.MeshStandardMaterial({
      color: initial.frameColor,
      metalness: 0.9,
      roughness: 0.2,
      envMapIntensity: 1.5
    });

    this.dialMat = new THREE.MeshStandardMaterial({
      map: dialTex,
      metalness: 0.55,
      roughness: 0.3,
      envMapIntensity: 1.35
    });

    this.lensRingMat = new THREE.MeshStandardMaterial({
      color: 0xd0d8de,
      metalness: 0.94,
      roughness: 0.16,
      envMapIntensity: 1.8
    });

    const displayTex = createFrontDisplayTexture();
    this.displayScreenMat = new THREE.MeshStandardMaterial({
      map: displayTex,
      emissiveMap: displayTex,
      emissive: new THREE.Color(0x9ce8d2),
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.05
    });

    this.vcHeatMat = new THREE.MeshStandardMaterial({
      color: 0x9b6442,
      metalness: 0.86,
      roughness: 0.26,
      emissive: new THREE.Color(0xff5228),
      emissiveIntensity: 0.0,
      envMapIntensity: 1.3
    });

    this.vcTopPlateMat = new THREE.MeshStandardMaterial({
      color: 0x72503a,
      metalness: 0.82,
      roughness: 0.32,
      emissive: new THREE.Color(0xff6b2e),
      emissiveIntensity: 0.0,
      envMapIntensity: 1.2
    });

    this.socHighlightMat = new THREE.MeshStandardMaterial({
      color: 0x262d34,
      metalness: 0.72,
      roughness: 0.3,
      emissive: new THREE.Color(0x46c99b),
      emissiveIntensity: 0.0
    });

    this.batteryMat = new THREE.MeshStandardMaterial({
      map: createBatteryTexture(),
      roughness: 0.42,
      metalness: 0.35,
      emissive: new THREE.Color(0x30d49a),
      emissiveIntensity: 0.0
    });

    this.wirelessCoilMat = new THREE.MeshStandardMaterial({
      map: createWirelessCoilTexture(),
      transparent: true,
      roughness: 0.28,
      metalness: 0.85,
      emissive: new THREE.Color(0xffa452),
      emissiveIntensity: 0.0
    });

    this.periscopeLensGroup = new THREE.Group();

    this.buildBackGlassLayer();
    this.buildFrameLayer();
    this.buildCameraAndMoboLayer();
    this.buildCoolingLayer();
    this.buildBatteryAndSubLayer();
    this.buildDisplayLayer();

    this.root.add(
      this.layers.display,
      this.layers.batteryAndSub,
      this.layers.cooling,
      this.layers.cameraAndMobo,
      this.layers.frame,
      this.layers.backGlass
    );
  }

  private getBackTextures(id: ColorId): BackGlassTextureSet {
    let set = this.textureCache.get(id);
    if (!set) {
      set = createBackGlassTextures(id);
      this.textureCache.set(id, set);
    }
    return set;
  }

  private getDialTexture(id: ColorId): THREE.CanvasTexture {
    let tex = this.dialCache.get(id);
    if (!tex) {
      tex = createCameraDialTexture(id);
      this.dialCache.set(id, tex);
    }
    return tex;
  }

  private createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
    const s = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  private buildNormalizedUVSlab(w: number, h: number, depth: number, r: number, bevel = 0.08): THREE.BufferGeometry {
    const shape = this.createRoundedRectShape(w, h, r);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.9,
      bevelSegments: 5,
      curveSegments: 24
    });
    geo.center();

    // Normalize XY UVs to 0..1 across width/height so textures map accurately
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      uv.setXY(i, (px + w * 0.5) / w, (py + h * 0.5) / h);
    }
    uv.needsUpdate = true;
    return geo;
  }

  /**
   * Layer 1: Curved back glass panel + signature metallic bridge + camera island bezel & watch dial
   */
  private buildBackGlassLayer(): void {
    const { width, height, depth, cornerRadius, islandCenterX, islandCenterY, islandRadius, islandDepth } =
      PHONE_DIMENSIONS;

    // Back glass slab
    const backGeo = this.buildNormalizedUVSlab(width - 0.14, height - 0.14, 0.08, cornerRadius - 0.05, 0.06);
    const backMesh = new THREE.Mesh(backGeo, this.backGlassMat);
    backMesh.position.z = depth * 0.5 - 0.05;
    this.layers.backGlass.add(backMesh);

    // Signature curved metallic bridge/hinge seamlessly linking circular camera island to left frame
    const bridgeShape = new THREE.Shape();
    const bx = -width / 2 - 0.01;
    const byBottom = islandCenterY - islandRadius * 0.78;
    const byTop = islandCenterY + islandRadius * 0.92;
    bridgeShape.moveTo(bx, byBottom);
    bridgeShape.lineTo(islandCenterX, byBottom - 0.14);
    bridgeShape.lineTo(islandCenterX, byTop + 0.12);
    bridgeShape.lineTo(bx, byTop);
    bridgeShape.closePath();

    const bridgeGeo = new THREE.ExtrudeGeometry(bridgeShape, {
      depth: islandDepth * 0.65,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 3
    });
    const bridgeMesh = new THREE.Mesh(bridgeGeo, this.bridgeMat);
    bridgeMesh.position.z = depth * 0.5 - 0.02;
    this.layers.backGlass.add(bridgeMesh);

    // Outer stainless steel camera bezel ring
    const islandGroup = new THREE.Group();
    islandGroup.position.set(islandCenterX, islandCenterY, depth * 0.5);

    const outerCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(islandRadius, islandRadius + 0.08, islandDepth, 64),
      this.islandBezelMat
    );
    outerCyl.rotation.x = Math.PI / 2;
    outerCyl.position.z = islandDepth * 0.5;
    islandGroup.add(outerCyl);

    // Beveled chamfer lip ring around perimeter
    const lipRing = new THREE.Mesh(
      new THREE.TorusGeometry(islandRadius - 0.04, 0.055, 16, 72),
      this.lensRingMat
    );
    lipRing.position.z = islandDepth;
    islandGroup.add(lipRing);

    // Watch-dial textured inner face
    const dialFace = new THREE.Mesh(new THREE.CircleGeometry(islandRadius - 0.06, 64), this.dialMat);
    dialFace.position.z = islandDepth + 0.006;
    islandGroup.add(dialFace);

    // Dual-LED flash module positioned accurately outside upper-left edge of ring
    const flashHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.08, 24),
      this.lensRingMat
    );
    flashHousing.rotation.x = Math.PI / 2;
    flashHousing.position.set(islandCenterX - 2.02, islandCenterY + 2.06, depth * 0.5 + 0.04);
    this.layers.backGlass.add(flashHousing);

    const flashLED = new THREE.Mesh(
      new THREE.CircleGeometry(0.18, 24),
      new THREE.MeshStandardMaterial({
        color: 0xfff0d0,
        emissive: 0xffe4aa,
        emissiveIntensity: 0.25,
        roughness: 0.2
      })
    );
    flashLED.position.set(islandCenterX - 2.02, islandCenterY + 2.06, depth * 0.5 + 0.085);
    this.layers.backGlass.add(flashLED);

    // Quad layout camera windows seated on the dial (different sizes & real constructions!)
    const zLens = islandDepth + 0.025;

    // 1. Main camera: 50 MP Sony LYT-808 (top-left, largest circular aperture)
    const mainLens = this.createCircularLens(0.68, false);
    mainLens.position.set(-0.92, 0.84, zLens);
    islandGroup.add(mainLens);

    // 2. Periscope Telephoto: 64 MP OmniVision OV64B (bottom-left, circular ring + RECTANGULAR prism inside!)
    this.periscopeLensGroup = this.createCircularLens(PHONE_DIMENSIONS.periscopeRadius, true);
    this.periscopeLensGroup.position.set(
      PHONE_DIMENSIONS.periscopeLocalX,
      PHONE_DIMENSIONS.periscopeLocalY,
      zLens
    );
    islandGroup.add(this.periscopeLensGroup);

    // 3. Ultrawide camera: 48 MP Sony IMX581 (top-right, distinct smaller optic)
    const ultraLens = this.createCircularLens(0.56, false);
    ultraLens.position.set(0.92, 0.84, zLens);
    islandGroup.add(ultraLens);

    // 4. Multispectral / depth sensor dot (bottom-right)
    const sensorRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.34, 32),
      this.lensRingMat
    );
    sensorRing.position.set(0.92, -0.84, zLens);
    islandGroup.add(sensorRing);

    const sensorGlass = new THREE.Mesh(
      new THREE.CircleGeometry(0.25, 32),
      new THREE.MeshPhysicalMaterial({
        color: 0x05070a,
        roughness: 0.05,
        metalness: 0.2,
        clearcoat: 1.0
      })
    );
    sensorGlass.position.set(0.92, -0.84, zLens + 0.005);
    islandGroup.add(sensorGlass);

    this.layers.backGlass.add(islandGroup);
  }

  private createCircularLens(radius: number, isPeriscope: boolean): THREE.Group {
    const g = new THREE.Group();

    // Outer raised aluminum bezel ring
    const bezel = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.045, 16, 48),
      this.lensRingMat
    );
    g.add(bezel);

    // Dark recessed optical barrel
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(radius - 0.02, radius - 0.05, 0.14, 48, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0x080a0d,
        roughness: 0.35,
        metalness: 0.5,
        side: THREE.DoubleSide
      })
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = -0.05;
    g.add(barrel);

    // Backing dark chamber
    const chamber = new THREE.Mesh(
      new THREE.CircleGeometry(radius - 0.02, 48),
      new THREE.MeshStandardMaterial({ color: 0x040608, roughness: 0.6 })
    );
    chamber.position.z = -0.11;
    g.add(chamber);

    if (isPeriscope) {
      // Distinctive rectangular/rounded-square periscope prism window inside circular housing
      const prismFrame = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 1.12, radius * 0.78, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x161a1f, metalness: 0.75, roughness: 0.28 })
      );
      prismFrame.position.z = -0.055;
      g.add(prismFrame);

      const prismGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(radius * 0.94, radius * 0.62),
        new THREE.MeshPhysicalMaterial({
          color: 0x183848,
          emissive: 0x0d2838,
          emissiveIntensity: 0.55,
          roughness: 0.04,
          metalness: 0.25,
          reflectivity: 1.0,
          clearcoat: 1.0
        })
      );
      prismGlass.position.z = -0.022;
      g.add(prismGlass);
    } else {
      // Concentric multi-layer lens element & aperture blades
      const innerElement = new THREE.Mesh(
        new THREE.CircleGeometry(radius * 0.56, 40),
        new THREE.MeshPhysicalMaterial({
          color: 0x0c2432,
          emissive: 0x061622,
          emissiveIntensity: 0.45,
          roughness: 0.05,
          metalness: 0.4,
          clearcoat: 1.0
        })
      );
      innerElement.position.z = -0.04;
      g.add(innerElement);

      const coreOptic = new THREE.Mesh(
        new THREE.CircleGeometry(radius * 0.28, 32),
        new THREE.MeshStandardMaterial({ color: 0x05090d, roughness: 0.08, metalness: 0.85 })
      );
      coreOptic.position.z = -0.03;
      g.add(coreOptic);
    }

    // Outer AR-coated sapphire lens glass
    const topGlass = new THREE.Mesh(
      new THREE.CircleGeometry(radius - 0.02, 48),
      new THREE.MeshPhysicalMaterial({
        color: isPeriscope ? 0x204055 : 0x182e38,
        transparent: true,
        opacity: 0.32,
        roughness: 0.03,
        metalness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        reflectivity: 1.0
      })
    );
    topGlass.position.z = 0.012;
    g.add(topGlass);

    return g;
  }

  /**
   * Layer 2: Aluminum midframe with Alert Slider, buttons, USB-C, SIM tray, speaker grilles & antenna bands
   */
  private buildFrameLayer(): void {
    const { width, height, depth, cornerRadius } = PHONE_DIMENSIONS;

    // Frame perimeter ring
    const outerShape = this.createRoundedRectShape(width, height, cornerRadius);
    const innerHole = this.createRoundedRectShape(width - 0.34, height - 0.34, cornerRadius - 0.12);
    outerShape.holes.push(innerHole);

    const frameGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: depth - 0.16,
      bevelEnabled: true,
      bevelThickness: 0.075,
      bevelSize: 0.045,
      bevelSegments: 4,
      curveSegments: 24
    });
    frameGeo.center();

    const frameMesh = new THREE.Mesh(frameGeo, this.frameMat);
    this.layers.frame.add(frameMesh);

    // Internal structural midplate
    const midplate = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.42, height - 0.42, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x20252a, metalness: 0.72, roughness: 0.42 })
    );
    midplate.position.z = -0.02;
    this.layers.frame.add(midplate);

    // Left side: Signature 3-position textured Alert Slider
    const sliderBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 1.38, 0.24),
      this.islandBezelMat
    );
    sliderBase.position.set(-width / 2 - 0.03, 3.85, 0);
    this.layers.frame.add(sliderBase);

    // Ridges on Alert Slider
    for (let i = -3; i <= 3; i++) {
      const ridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.135, 0.06, 0.2),
        this.lensRingMat
      );
      ridge.position.set(-width / 2 - 0.035, 3.85 + i * 0.16, 0);
      this.layers.frame.add(ridge);
    }

    // Right side: Volume rocker & Power button
    const volBtn = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 2.25, 0.21),
      this.frameMat
    );
    volBtn.position.set(width / 2 + 0.03, 3.65, 0);
    this.layers.frame.add(volBtn);

    const pwrBtn = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 1.15, 0.21),
      this.frameMat
    );
    pwrBtn.position.set(width / 2 + 0.03, 1.15, 0);
    this.layers.frame.add(pwrBtn);

    // Bottom edge: USB-C port recess, SIM tray, speaker grille & mic hole
    const portMat = new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.8 });
    const usbC = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.28), portMat);
    usbC.position.set(0, -height / 2 - 0.005, 0);
    this.layers.frame.add(usbC);

    const usbTongue = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.11, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x8a9299, metalness: 0.9, roughness: 0.2 })
    );
    usbTongue.position.set(0, -height / 2 - 0.008, 0);
    this.layers.frame.add(usbTongue);

    // SIM tray outline on bottom-left
    const simTray = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.04, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x16191c, roughness: 0.5 })
    );
    simTray.position.set(-1.95, -height / 2 - 0.005, 0);
    this.layers.frame.add(simTray);

    // Bottom speaker grille slots on bottom-right
    for (let i = 0; i < 6; i++) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.2), portMat);
      slot.position.set(1.25 + i * 0.28, -height / 2 - 0.005, 0);
      this.layers.frame.add(slot);
    }

    // Antenna lines along rails
    const antMat = new THREE.MeshStandardMaterial({ color: 0x121518, roughness: 0.7 });
    [
      [-width / 2 - 0.005, 6.2],
      [-width / 2 - 0.005, -6.2],
      [width / 2 + 0.005, 6.2],
      [width / 2 + 0.005, -6.2]
    ].forEach(([ax, ay]) => {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, depth * 0.85), antMat);
      band.position.set(ax, ay, 0);
      this.layers.frame.add(band);
    });

    // Top edge: IR blaster & secondary mic
    const irBlaster = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 16), portMat);
    irBlaster.position.set(-1.4, height / 2 + 0.005, 0);
    this.layers.frame.add(irBlaster);

    const topMic = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 12), portMat);
    topMic.position.set(1.8, height / 2 + 0.005, 0);
    this.layers.frame.add(topMic);
  }

  /**
   * Layer 3: Internal triple camera module (with folded periscope prism) & L-shaped motherboard (Snapdragon 8 Gen 3)
   */
  private buildCameraAndMoboLayer(): void {
    const moboTex = createMotherboardTexture();

    // L-shaped motherboard PCB
    const pcbShape = new THREE.Shape();
    pcbShape.moveTo(-3.2, 1.5);
    pcbShape.lineTo(3.2, 1.5);
    pcbShape.lineTo(3.2, 7.2);
    pcbShape.lineTo(0.9, 7.2);
    pcbShape.lineTo(0.9, 2.8);
    pcbShape.lineTo(-3.2, 2.8);
    pcbShape.closePath();

    const pcbGeo = new THREE.ExtrudeGeometry(pcbShape, { depth: 0.14, bevelEnabled: false });
    const pcb = new THREE.Mesh(
      pcbGeo,
      new THREE.MeshStandardMaterial({ map: moboTex, roughness: 0.55, metalness: 0.25 })
    );
    pcb.position.z = 0.05;
    this.layers.cameraAndMobo.add(pcb);

    // Prominent Snapdragon 8 Gen 3 package shield
    const soc = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.55, 0.16), this.socHighlightMat);
    soc.position.set(2.05, 4.95, 0.24);
    this.layers.cameraAndMobo.add(soc);

    // Internal triple camera housings block (with folded periscope prism tunnel!)
    const camHousingMat = new THREE.MeshStandardMaterial({ color: 0x1b2025, metalness: 0.72, roughness: 0.32 });
    const mainCamBox = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 0.32), camHousingMat);
    mainCamBox.position.set(-2.05, 5.7, 0.22);
    this.layers.cameraAndMobo.add(mainCamBox);

    // Folded periscope telephoto housing (rectangular tunnel leading sideways to OV64B sensor!)
    const periTunnel = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.28, 0.3), camHousingMat);
    periTunnel.position.set(-1.55, 4.05, 0.2);
    this.layers.cameraAndMobo.add(periTunnel);

    // 45-degree optical prism visible inside periscope cutaway
    const prism = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.78, 3),
      new THREE.MeshPhysicalMaterial({
        color: 0x4ca6c8,
        emissive: 0x123c4e,
        emissiveIntensity: 0.35,
        roughness: 0.05,
        metalness: 0.3,
        clearcoat: 1.0
      })
    );
    prism.rotation.z = Math.PI / 2;
    prism.position.set(-2.25, 4.05, 0.25);
    this.layers.cameraAndMobo.add(prism);

    // Ultrawide IMX581 housing
    const uwBox = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.22, 0.24), camHousingMat);
    uwBox.position.set(-0.35, 5.75, 0.2);
    this.layers.cameraAndMobo.add(uwBox);

    // Copper/gold flex ribbon cables connecting motherboard to lower sub-board
    const flexMat = new THREE.MeshStandardMaterial({ color: 0xb67a42, metalness: 0.65, roughness: 0.38 });
    const flex1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.2, 0.04), flexMat);
    flex1.position.set(1.65, -0.6, 0.14);
    this.layers.cameraAndMobo.add(flex1);

    const flex2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.6, 0.04), flexMat);
    flex2.position.set(-1.45, -0.4, 0.14);
    this.layers.cameraAndMobo.add(flex2);
  }

  /**
   * Layer 4: Dual Cryo-velocity VC (9140 mm²) — TWO distinct layered vapor chamber plates
   */
  private buildCoolingLayer(): void {
    // Larger primary vapor chamber plate
    const plate1 = new THREE.Mesh(new THREE.BoxGeometry(6.35, 11.4, 0.09), this.vcHeatMat);
    plate1.position.set(0, 0.4, -0.06);
    this.layers.cooling.add(plate1);

    // Secondary stacked vapor chamber plate (dual-layer Cryo-velocity VC structure)
    const plate2 = new THREE.Mesh(new THREE.BoxGeometry(4.85, 6.4, 0.08), this.vcTopPlateMat);
    plate2.position.set(0.3, 2.25, 0.05);
    this.layers.cooling.add(plate2);

    // Thin copper thermal transfer ridges between layers
    const ridgeMat = new THREE.MeshStandardMaterial({ color: 0xc28154, metalness: 0.88, roughness: 0.22 });
    for (let i = -2; i <= 2; i++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 9.8, 0.04), ridgeMat);
      strip.position.set(i * 1.15, 0.1, -0.01);
      this.layers.cooling.add(strip);
    }
  }

  /**
   * Layer 5: Dual-cell 5400 mAh battery + wireless charging coil + NFC antenna + bottom sub-board & speaker
   */
  private buildBatteryAndSubLayer(): void {
    // Dual-cell pouch battery (two joined 2700 mAh cells = 5400 mAh total)
    const batGroup = new THREE.Group();
    const batBody = new THREE.Mesh(new THREE.BoxGeometry(6.1, 7.6, 0.36), this.batteryMat);
    batBody.position.set(0, -1.6, 0);
    batGroup.add(batBody);

    // Wireless charging copper coil seated over upper-middle of battery
    const coil = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), this.wirelessCoilMat);
    coil.position.set(0, -0.45, 0.2);
    batGroup.add(coil);

    // Bottom sub-board & stereo speaker enclosure
    const subBoard = new THREE.Mesh(
      new THREE.BoxGeometry(6.3, 1.85, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x162420, roughness: 0.55, metalness: 0.3 })
    );
    subBoard.position.set(0, -6.55, 0);
    batGroup.add(subBoard);

    const speakerBox = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.35, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x22272c, roughness: 0.45, metalness: 0.5 })
    );
    speakerBox.position.set(1.4, -6.55, 0.04);
    batGroup.add(speakerBox);

    // Haptic vibration motor
    const haptic = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.9, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x5c646c, metalness: 0.85, roughness: 0.28 })
    );
    haptic.position.set(-2.1, -6.55, 0.04);
    batGroup.add(haptic);

    this.layers.batteryAndSub.add(batGroup);
  }

  /**
   * Layer 6: Curved 6.82" LTPO ProXDR OLED display + Gorilla Glass Victus 2 + CENTERED 32MP front punch-hole
   */
  private buildDisplayLayer(): void {
    const { width, height, depth, cornerRadius } = PHONE_DIMENSIONS;

    // Front glass shell facing -Z (when phone rotates PI on Y, front faces viewer)
    const bezelGeo = this.buildNormalizedUVSlab(width - 0.12, height - 0.12, 0.08, cornerRadius - 0.04, 0.055);
    const bezelMat = new THREE.MeshPhysicalMaterial({
      color: 0x050709,
      roughness: 0.06,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04
    });
    const bezel = new THREE.Mesh(bezelGeo, bezelMat);
    bezel.position.z = -depth * 0.5 + 0.05;
    this.layers.display.add(bezel);

    // Glowing ProXDR OLED active panel
    const screenShape = this.createRoundedRectShape(width - 0.44, height - 0.44, cornerRadius - 0.14);
    const screenGeo = new THREE.ShapeGeometry(screenShape, 24);
    const pos = screenGeo.attributes.position;
    const uv = screenGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + (width - 0.44) / 2) / (width - 0.44), (pos.getY(i) + (height - 0.44) / 2) / (height - 0.44));
    }
    uv.needsUpdate = true;

    const screenMesh = new THREE.Mesh(screenGeo, this.displayScreenMat);
    screenMesh.rotation.y = Math.PI;
    screenMesh.position.z = -depth * 0.5 - 0.048;
    this.layers.display.add(screenMesh);

    // CRITICAL: Centered front punch-hole camera (32 MP Sony IMX615) — NOT in the corner!
    const punchHole = new THREE.Mesh(
      new THREE.CircleGeometry(0.18, 28),
      new THREE.MeshStandardMaterial({ color: 0x020305, roughness: 0.15 })
    );
    punchHole.rotation.y = Math.PI;
    punchHole.position.set(0, height * 0.5 - 0.68, -depth * 0.5 - 0.054);
    this.layers.display.add(punchHole);

    const punchLensTint = new THREE.Mesh(
      new THREE.CircleGeometry(0.08, 20),
      new THREE.MeshStandardMaterial({ color: 0x16384c, metalness: 0.6, roughness: 0.1 })
    );
    punchLensTint.rotation.y = Math.PI;
    punchLensTint.position.set(0, height * 0.5 - 0.68, -depth * 0.5 - 0.056);
    this.layers.display.add(punchLensTint);
  }

  public setColor(colorId: ColorId): void {
    if (colorId === this.currentColor) return;
    this.currentColor = colorId;
    const v = COLOR_VARIANTS[colorId];
    const tex = this.getBackTextures(colorId);
    const dial = this.getDialTexture(colorId);

    this.backGlassMat.map = tex.map;
    this.backGlassMat.roughnessMap = tex.roughnessMap;
    this.backGlassMat.bumpMap = tex.bumpMap;
    this.backGlassMat.roughness = v.roughness;
    this.backGlassMat.metalness = v.metalness;
    this.backGlassMat.clearcoat = v.clearcoat;
    this.backGlassMat.clearcoatRoughness = v.clearcoatRoughness;
    this.backGlassMat.needsUpdate = true;

    this.frameMat.color.setHex(v.frameColor);
    this.bridgeMat.color.setHex(v.frameColor);
    this.islandBezelMat.color.setHex(v.rimAccent);

    this.dialMat.map = dial;
    this.dialMat.needsUpdate = true;
  }

  public setExplodeFactor(amount: number): void {
    const t = Math.max(0, Math.min(1, amount));
    this.layers.backGlass.position.z = t * 5.8;
    this.layers.frame.position.z = t * 1.9;
    this.layers.cameraAndMobo.position.z = t * 0.1;
    this.layers.cooling.position.z = t * -1.75;
    this.layers.batteryAndSub.position.z = t * -3.65;
    this.layers.display.position.z = t * -5.8;
  }

  public setBackGlassOpacity(opacity: number): void {
    const clamped = Math.max(0, Math.min(1, opacity));
    const isTrans = clamped < 0.99;
    this.backGlassMat.transparent = isTrans;
    this.backGlassMat.opacity = clamped;
    this.layers.backGlass.visible = clamped > 0.02;
  }

  public setCoolingHeatLevel(level: number): void {
    const t = Math.max(0, Math.min(1, level));
    this.vcHeatMat.emissiveIntensity = t * 1.35;
    this.vcTopPlateMat.emissiveIntensity = t * 1.95;
  }

  public setChargingGlow(level: number): void {
    const t = Math.max(0, Math.min(1, level));
    this.wirelessCoilMat.emissiveIntensity = t * 1.8;
    this.batteryMat.emissiveIntensity = t * 0.45;
  }

  public setZoneHighlight(zone: ZoneId): void {
    this.socHighlightMat.emissiveIntensity = zone === 'performance' ? 1.5 : 0.0;
    this.vcHeatMat.emissiveIntensity = zone === 'cooling' ? 1.2 : 0.0;
    this.vcTopPlateMat.emissiveIntensity = zone === 'cooling' ? 1.75 : 0.0;
    this.batteryMat.emissiveIntensity = zone === 'battery' ? 0.65 : 0.0;
    this.wirelessCoilMat.emissiveIntensity = zone === 'battery' ? 1.1 : 0.0;
    this.displayScreenMat.emissiveIntensity = zone === 'display' ? 0.95 : 0.55;
    this.periscopeLensGroup.scale.setScalar(zone === 'cameras' ? 1.06 : 1.0);
  }

  public getColor(): ColorId {
    return this.currentColor;
  }

  public dispose(): void {
    this.textureCache.forEach((set) => {
      set.map.dispose();
      set.roughnessMap.dispose();
      set.bumpMap.dispose();
    });
    this.dialCache.forEach((t) => t.dispose());
  }
}
