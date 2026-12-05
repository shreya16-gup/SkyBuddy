import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const PALETTE = {
  sage: 0x78b84e,
  sageLight: 0xa4d66b,
  olive: 0x57983e,
  forest: 0x397a46,
  pine: 0x286044,
  cream: 0xf4ede0,
  beige: 0xe2d3bd,
  brown: 0x6f533e,
  darkBrown: 0x4f3929,
  stone: 0x8f928b,
  stoneDark: 0x6d726f,
  roofTerra: 0xbd6249,
  roofMoss: 0xb46b49,
  gold: 0xebb955,
  dustyBlue: 0x6e879b,
  flowerCream: 0xfbf5e6,
  flowerGold: 0xffcb55,
  flowerBlue: 0x9299e8,
  flowerRust: 0xe88a91
};

const SCENE_PRESETS = {
  sunny: {
    sky: 0x91d2f2,
    fog: 0x91d2f2,
    fogDensity: 0.0085,
    ambient: 0xfbf3e0,
    ambientIntensity: 0.88,
    sunColor: 0xffe2a8,
    sunIntensity: 1.55,
    cloudColor: 0xfaf6ec,
    cloudOpacity: 0.95,
    wetFloor: false,
    nightFactor: 0,
    rainRate: 0,
    windPower: 0.65
  },
  cloudy: {
    sky: 0xa8c8df,
    fog: 0xa8c8df,
    fogDensity: 0.014,
    ambient: 0xd4dde3,
    ambientIntensity: 0.78,
    sunColor: 0xe5e9eb,
    sunIntensity: 0.72,
    cloudColor: 0xd3dbe0,
    cloudOpacity: 0.96,
    wetFloor: false,
    nightFactor: 0,
    rainRate: 0,
    windPower: 1.0
  },
  rainy: {
    sky: 0x779bbd,
    fog: 0x779bbd,
    fogDensity: 0.021,
    ambient: 0x9fb0bd,
    ambientIntensity: 0.68,
    sunColor: 0xc4d3de,
    sunIntensity: 0.5,
    cloudColor: 0x7b8894,
    cloudOpacity: 0.97,
    wetFloor: true,
    nightFactor: 0.15,
    rainRate: 1,
    windPower: 1.35
  },
  stormy: {
    sky: 0x3b4752,
    fog: 0x3b4752,
    fogDensity: 0.025,
    ambient: 0x728394,
    ambientIntensity: 0.56,
    sunColor: 0x9ab0c4,
    sunIntensity: 0.4,
    cloudColor: 0x4f5a65,
    cloudOpacity: 0.98,
    wetFloor: true,
    nightFactor: 0.45,
    rainRate: 1.8,
    windPower: 2.35
  },
  foggy: {
    sky: 0xc2cbc9,
    fog: 0xc2cbc9,
    fogDensity: 0.046,
    ambient: 0xdfe4e2,
    ambientIntensity: 0.85,
    sunColor: 0xf0eee6,
    sunIntensity: 0.55,
    cloudColor: 0xdbe0de,
    cloudOpacity: 0.88,
    wetFloor: false,
    nightFactor: 0.05,
    rainRate: 0,
    windPower: 0.45
  },
  snowy: {
    sky: 0xb9cbd5, fog: 0xb9cbd5, fogDensity: 0.022, ambient: 0xe0eaf0, ambientIntensity: 0.85, sunColor: 0xe9eff5, sunIntensity: 0.65, cloudColor: 0xdce4eb, cloudOpacity: 0.95, wetFloor: false, nightFactor: 0, rainRate: 0, windPower: 0.8
  },
  night: {
    sky: 0x20294d,
    fog: 0x20294d,
    fogDensity: 0.011,
    ambient: 0xb3c5ef,
    ambientIntensity: 0.78,
    sunColor: 0xd0e0f8,
    sunIntensity: 0.95,
    cloudColor: 0x4d6078,
    cloudOpacity: 0.9,
    wetFloor: false,
    nightFactor: 1,
    rainRate: 0,
    windPower: 0.5
  }
};

function makeBox(w, h, d, color, opts = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.86,
    metalness: opts.metalness ?? 0.04,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = opts.castShadow ?? true;
  mesh.receiveShadow = opts.receiveShadow ?? true;
  return mesh;
}

function tagInteractive(object, type, label) {
  object.traverse((child) => {
    child.userData.interactiveType = type;
    child.userData.interactiveLabel = label;
  });
}

function deterministicHash(x, z) {
  const n = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

export default function VoxelWorld({
  weather,
  companionName = 'Pip',
  companionPulse = 0,
  gardenPulse = 0,
  onInteract
}) {
  const mountRef = useRef(null);
  const [hoverInfo, setHoverInfo] = useState(null);
  const [webglError, setWebglError] = useState(false);

  const weatherRef = useRef(weather);
  const onInteractRef = useRef(onInteract);
  const companionAnimRef = useRef({ jumpTimer: 0, waveTimer: 0, sparkleTimer: 0 });
  const gardenAnimRef = useRef({ pulseTimer: 0 });

  useEffect(() => {
    weatherRef.current = weather;
  }, [weather]);

  useEffect(() => {
    onInteractRef.current = onInteract;
  }, [onInteract]);

  useEffect(() => {
    if (companionPulse > 0) {
      companionAnimRef.current.jumpTimer = 1.05;
      companionAnimRef.current.waveTimer = 1.85;
      companionAnimRef.current.sparkleTimer = 1.4;
    }
  }, [companionPulse]);

  useEffect(() => {
    if (gardenPulse > 0) {
      gardenAnimRef.current.pulseTimer = 1.6;
    }
  }, [gardenPulse]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance'
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialBg = new THREE.Color(SCENE_PRESETS.sunny.sky);
    scene.background = initialBg;
    scene.fog = new THREE.FogExp2(SCENE_PRESETS.sunny.fog, SCENE_PRESETS.sunny.fogDensity);

    const camera = new THREE.PerspectiveCamera(
      44,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.5,
      140
    );

    // Orbit camera state
    const orbit = {
      theta: 0.62,
      phi: 0.96,
      radius: 22.5,
      targetTheta: 0.62,
      targetPhi: 0.96,
      targetRadius: 22.5,
      lookTarget: new THREE.Vector3(0, 1.3, 0)
    };

    const updateCameraPosition = () => {
      orbit.theta += (orbit.targetTheta - orbit.theta) * 0.12;
      orbit.phi += (orbit.targetPhi - orbit.phi) * 0.12;
      orbit.radius += (orbit.targetRadius - orbit.radius) * 0.12;
      const sinPhi = Math.sin(orbit.phi);
      camera.position.set(
        orbit.lookTarget.x + orbit.radius * sinPhi * Math.sin(orbit.theta),
        orbit.lookTarget.y + orbit.radius * Math.cos(orbit.phi),
        orbit.lookTarget.z + orbit.radius * sinPhi * Math.cos(orbit.theta)
      );
      camera.lookAt(orbit.lookTarget);
    };
    updateCameraPosition();

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xfbf3e0, 0x4b5c43, 0.88);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffe2a8, 1.5);
    sunLight.position.set(16, 24, 14);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 65;
    const d = 18;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const cottageWarmLight = new THREE.PointLight(0xffc36e, 0, 16, 1.5);
    cottageWarmLight.position.set(-1.6, 2.8, 0.8);
    scene.add(cottageWarmLight);

    const pipYardLight = new THREE.PointLight(0xffd28a, 0, 12, 1.6);
    pipYardLight.position.set(1.2, 3.2, 2.2);
    scene.add(pipYardLight);

    // 1. Voxel Meadow & Hills
    const terrainGroup = new THREE.Group();
    const grassMaterials = [
      new THREE.MeshStandardMaterial({ color: PALETTE.sage, roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ color: PALETTE.sageLight, roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ color: PALETTE.olive, roughness: 0.92 })
    ];
    const grassBaseColors = grassMaterials.map(m => m.color.clone());
    const snowGround = new THREE.Color(0xe4eaf0);
    const dirtMat = new THREE.MeshStandardMaterial({ color: PALETTE.brown, roughness: 0.94 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: PALETTE.stone, roughness: 0.85 });

    const blockGeo = new THREE.BoxGeometry(1, 1, 1);

    const pathCells = new Set([
      '-2,0', '-1,0', '0,0', '0,1', '1,1', '2,1', '2,2', '3,2', '4,2', '4,3', '1,0', '1,-1'
    ]);

    const grassBuckets = [[], [], []];
    const dirtPositions = [];
    const stonePositions = [];

    for (let x = -11; x <= 11; x++) {
      for (let z = -11; z <= 11; z++) {
        const dist = Math.hypot(x, z);
        if (dist > 11.4) continue;

        const key = `${x},${z}`;
        const hRand = deterministicHash(x, z);
        let topY = 0;

        // Gentle outer hills
        if (dist > 7.4 && z < 4) {
          topY = dist > 9.4 ? 2 : 1;
        }
        if (x < -7 && z > 2) {
          topY = 1;
        }

        // Base soil column
        dirtPositions.push([x, -1, z]);
        if (topY > 0) {
          for (let y = 0; y < topY; y++) {
            dirtPositions.push([x, y, z]);
          }
        }

        if (pathCells.has(key) && topY === 0) {
          if (hRand > 0.42) {
            stonePositions.push([x, 0.04, z]);
          } else {
            dirtPositions.push([x, 0.02, z]);
          }
        } else {
          const bucketIdx = Math.floor(hRand * 3) % 3;
          grassBuckets[bucketIdx].push([x, topY, z]);
        }
      }
    }

    grassBuckets.forEach((positions, idx) => {
      if (!positions.length) return;
      const inst = new THREE.InstancedMesh(blockGeo, grassMaterials[idx], positions.length);
      inst.receiveShadow = true;
      inst.castShadow = true;
      const dummy = new THREE.Object3D();
      positions.forEach(([px, py, pz], i) => {
        dummy.position.set(px, py, pz);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      });
      terrainGroup.add(inst);
    });

    if (dirtPositions.length) {
      const dirtInst = new THREE.InstancedMesh(blockGeo, dirtMat, dirtPositions.length);
      dirtInst.receiveShadow = true;
      const dummy = new THREE.Object3D();
      dirtPositions.forEach(([px, py, pz], i) => {
        dummy.position.set(px, py, pz);
        dummy.updateMatrix();
        dirtInst.setMatrixAt(i, dummy.matrix);
      });
      terrainGroup.add(dirtInst);
    }

    if (stonePositions.length) {
      const stoneInst = new THREE.InstancedMesh(blockGeo, stoneMat, stonePositions.length);
      stoneInst.receiveShadow = true;
      const dummy = new THREE.Object3D();
      stonePositions.forEach(([px, py, pz], i) => {
        dummy.position.set(px, py, pz);
        dummy.updateMatrix();
        stoneInst.setMatrixAt(i, dummy.matrix);
      });
      terrainGroup.add(stoneInst);
    }

    // Distant Voxel Mountains framing the horizon
    const mountainGroup = new THREE.Group();
    const mountainSpecs = [
      { x: -20, z: -21, w: 10, h: 6.5, d: 8, color: PALETTE.forest },
      { x: -9, z: -24, w: 12, h: 9.5, d: 9, color: PALETTE.dustyBlue },
      { x: 4, z: -23, w: 11, h: 8, d: 9, color: PALETTE.olive },
      { x: 18, z: -20, w: 10, h: 8.5, d: 8, color: PALETTE.dustyBlue },
      { x: -23, z: -6, w: 8, h: 5.5, d: 10, color: PALETTE.olive },
      { x: 22, z: -5, w: 8, h: 5.5, d: 10, color: PALETTE.forest }
    ];
    // Keep the horizon clear instead of surrounding the island with floating blocks.
    mountainGroup.visible = false;
    terrainGroup.add(mountainGroup);
    scene.add(terrainGroup);

    // 2. Cozy Voxel Cottage (clickable -> Quests)
    const cottageGroup = new THREE.Group();
    cottageGroup.position.set(-4.2, 0.5, -2.5);

    const foundation = makeBox(5.2, 0.7, 4.4, PALETTE.stoneDark);
    foundation.position.set(0, 0.35, 0);
    cottageGroup.add(foundation);

    const walls = makeBox(4.8, 2.5, 4.0, PALETTE.cream);
    walls.position.set(0, 1.9, 0);
    cottageGroup.add(walls);

    // Timber corner posts
    [
      [-2.35, 1.9, -1.95],
      [2.35, 1.9, -1.95],
      [-2.35, 1.9, 1.95],
      [2.35, 1.9, 1.95]
    ].forEach(([px, py, pz]) => {
      const beam = makeBox(0.32, 2.55, 0.32, PALETTE.brown);
      beam.position.set(px, py, pz);
      cottageGroup.add(beam);
    });

    // Stepped Voxel Roof
    for (let step = 0; step < 4; step++) {
      const w = 5.6 - step * 0.9;
      const dLen = 4.8 - step * 0.3;
      const roofLayer = makeBox(
        w,
        0.55,
        dLen,
        step % 2 === 0 ? PALETTE.roofTerra : PALETTE.roofMoss
      );
      roofLayer.position.set(0, 3.35 + step * 0.48, 0);
      cottageGroup.add(roofLayer);
    }

    // Chimney + Smoke puffs
    const chimney = makeBox(0.85, 2.4, 0.85, PALETTE.stone);
    chimney.position.set(-1.4, 4.4, -0.9);
    cottageGroup.add(chimney);

    const smokePuffs = [];
    for (let i = 0; i < 4; i++) {
      const puff = makeBox(0.45, 0.45, 0.45, PALETTE.cream, {
        transparent: true,
        opacity: 0.65,
        castShadow: false
      });
      puff.position.set(-1.4, 5.9 + i * 0.7, -0.9);
      smokePuffs.push({ mesh: puff, phase: i * 0.25 });
      cottageGroup.add(puff);
    }

    // Door & Porch Lantern
    const door = makeBox(1.05, 1.75, 0.2, PALETTE.darkBrown);
    door.position.set(0.7, 1.55, 2.02);
    cottageGroup.add(door);

    const doorStep = makeBox(1.5, 0.32, 0.8, PALETTE.stone);
    doorStep.position.set(0.7, 0.36, 2.35);
    cottageGroup.add(doorStep);

    const lanternMat = new THREE.MeshStandardMaterial({
      color: PALETTE.gold,
      emissive: PALETTE.gold,
      emissiveIntensity: 0.2,
      roughness: 0.4
    });
    const lanternMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.32), lanternMat);
    lanternMesh.position.set(1.65, 2.25, 2.15);
    cottageGroup.add(lanternMesh);

    // Windows (front & side)
    const windowMat = new THREE.MeshStandardMaterial({
      color: PALETTE.dustyBlue,
      emissive: 0xffc66b,
      emissiveIntensity: 0.08,
      roughness: 0.3
    });
    const frontWindow = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 0.16), windowMat);
    frontWindow.position.set(-1.1, 2.0, 2.02);
    cottageGroup.add(frontWindow);

    const sideWindow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 1.1), windowMat);
    sideWindow.position.set(2.42, 2.0, 0);
    cottageGroup.add(sideWindow);

    tagInteractive(cottageGroup, 'cottage', 'Cottage — Daily Quests');
    scene.add(cottageGroup);

    // 3. Voxel Trees (gentle wind sway)
    const trees = [];
    function createTree(x, y, z, type = 'oak', scale = 1) {
      const tree = new THREE.Group();
      tree.position.set(x, y, z);

      const trunk = makeBox(0.65 * scale, 2.1 * scale, 0.65 * scale, PALETTE.brown);
      trunk.position.y = 1.05 * scale;
      tree.add(trunk);

      const canopyPivot = new THREE.Group();
      canopyPivot.position.y = 2.0 * scale;

      if (type === 'pine') {
        [
          { w: 2.6, h: 1.1, y: 0.5, c: PALETTE.pine },
          { w: 2.0, h: 1.0, y: 1.4, c: PALETTE.forest },
          { w: 1.2, h: 0.9, y: 2.2, c: PALETTE.olive }
        ].forEach((tier) => {
          const box = makeBox(tier.w * scale, tier.h * scale, tier.w * scale, tier.c);
          box.position.y = tier.y * scale;
          canopyPivot.add(box);
        });
      } else {
        const mainCrown = makeBox(2.3 * scale, 1.7 * scale, 2.3 * scale, PALETTE.olive);
        mainCrown.position.y = 0.85 * scale;
        canopyPivot.add(mainCrown);

        const topCrown = makeBox(1.5 * scale, 0.9 * scale, 1.5 * scale, PALETTE.sageLight);
        topCrown.position.y = 1.9 * scale;
        canopyPivot.add(topCrown);
        for (const side of [-1, 1]) {
          const leaf = makeBox(1.15 * scale, 1.05 * scale, 1.5 * scale, PALETTE.sage);
          leaf.position.set(side * 1.1 * scale, 0.65 * scale, 0);
          canopyPivot.add(leaf);
        }
      }

      tree.add(canopyPivot);
      scene.add(tree);
      trees.push({ pivot: canopyPivot, phase: x * 0.7 + z * 0.5 });
    }

    createTree(-8.2, 1.5, -6.2, 'pine', 1.15);
    createTree(-1.0, 0.5, -7.2, 'oak', 1.05);
    createTree(6.8, 0.5, -5.8, 'pine', 1.2);
    createTree(8.0, 0.5, 0.8, 'oak', 0.95);
    createTree(-8.4, 1.5, 3.6, 'oak', 1.0);
    createTree(5.6, 0.5, 6.2, 'pine', 0.9);

    // 4. Interactive Garden Patch (clickable -> Garden Exploration)
    const gardenGroup = new THREE.Group();
    gardenGroup.position.set(4.6, 0.5, 3.3);

    const bedFrame = makeBox(3.4, 0.42, 2.6, PALETTE.brown);
    bedFrame.position.y = 0.21;
    gardenGroup.add(bedFrame);

    const bedSoil = makeBox(3.0, 0.46, 2.2, PALETTE.darkBrown);
    bedSoil.position.y = 0.24;
    gardenGroup.add(bedSoil);

    const flowerColors = [PALETTE.flowerCream, PALETTE.flowerGold, PALETTE.flowerBlue, PALETTE.flowerRust];
    const flowers = [];
    for (let fx = -1.0; fx <= 1.0; fx += 0.68) {
      for (let fz = -0.65; fz <= 0.65; fz += 0.65) {
        const flowerPivot = new THREE.Group();
        flowerPivot.position.set(fx, 0.48, fz);

        const stem = makeBox(0.12, 0.42, 0.12, PALETTE.olive);
        stem.position.y = 0.21;
        flowerPivot.add(stem);

        const blossomColor = flowerColors[Math.abs(Math.round(fx * 3 + fz * 5)) % flowerColors.length];
        const blossom = makeBox(0.34, 0.26, 0.34, blossomColor);
        blossom.position.y = 0.48;
        flowerPivot.add(blossom);

        gardenGroup.add(flowerPivot);
        flowers.push({ pivot: flowerPivot, phase: fx * 2 + fz });
      }
    }

    // Tiny watering can beside bed
    const canBody = makeBox(0.45, 0.42, 0.35, PALETTE.dustyBlue);
    canBody.position.set(-2.05, 0.22, 0.7);
    gardenGroup.add(canBody);

    // Garden sparkle/water droplets on interact
    const gardenDroplets = [];
    for (let i = 0; i < 8; i++) {
      const drop = makeBox(0.14, 0.14, 0.14, 0x9cd2ea, {
        transparent: true,
        opacity: 0,
        castShadow: false
      });
      drop.position.set((Math.random() - 0.5) * 2.4, 0.9, (Math.random() - 0.5) * 1.6);
      gardenGroup.add(drop);
      gardenDroplets.push({ mesh: drop, offset: i * 0.3 });
    }

    tagInteractive(gardenGroup, 'garden', 'Garden — Explore & Tend');
    scene.add(gardenGroup);

    // Wild meadow flowers around terrain
    const meadowFlowerSpots = [
      [-1.5, 2.8], [-3.2, 4.1], [2.2, -2.2], [5.8, -1.8], [-6.1, 1.5], [1.4, 5.2], [-4.5, 5.1], [-5.1, 4.7], [-4.8, 5.7], [0.2, 6.5], [0.8, 6.8], [2.8, 5.8], [3.4, 6.4], [6.2, -2.7], [6.7, -2.2], [-2.5, -5.6], [-3.1, -5.8]
    ];
    meadowFlowerSpots.forEach(([fx, fz], idx) => {
      const fp = new THREE.Group();
      fp.position.set(fx, 0.5, fz);
      const stem = makeBox(0.1, 0.3, 0.1, PALETTE.sage);
      stem.position.y = 0.15;
      fp.add(stem);
      const head = makeBox(0.24, 0.2, 0.24, flowerColors[idx % flowerColors.length]);
      head.position.y = 0.34;
      fp.add(head);
      scene.add(fp);
      flowers.push({ pivot: fp, phase: idx });
    });

    // Small decorative meadow pond, with a stepped voxel shoreline.
    const pond = new THREE.Group();
    pond.position.set(-3.8, 0.53, 5.8);
    for (const [x,z] of [[0,0],[1,0],[-1,0],[0,1],[1,1],[-1,1],[0,-1]]) {
      const water = makeBox(0.98, 0.10, 0.98, 0x55b8d4, {castShadow:false});
      water.position.set(x, 0.04, z);
      water.material.roughness = 0.25;
      pond.add(water);
    }
    for (const [x,z] of [[-1.3,-0.5],[1.3,0.7],[0.5,1.4]]) {
      const reed = makeBox(0.16, 0.55, 0.16, PALETTE.forest);
      reed.position.set(x,0.27,z); pond.add(reed);
    }
    for (const [x,z] of [[-0.6,0.2],[0.65,0.75]]) {
      const lily = makeBox(0.42,0.05,0.42,0x79b56b,{castShadow:false});
      lily.position.set(x,0.13,z); pond.add(lily);
      const bloom = makeBox(0.18,0.12,0.18,0xf3a8cf,{castShadow:false});
      bloom.position.set(x,0.22,z); pond.add(bloom);
    }
    scene.add(pond);
    const fireflies = new THREE.Group();
    for(let i=0;i<24;i++) {
      const dot = new THREE.Mesh(new THREE.BoxGeometry(.07,.07,.07),new THREE.MeshBasicMaterial({color:0xffe5a0}));
      dot.position.set(Math.sin(i*2.4)*(3+i%5),.8+(i%4)*.3,Math.cos(i*2.4)*(3+i%5));
      fireflies.add(dot);
    }
    scene.add(fireflies);

    // 5. Companion Character ("Pip") (clickable -> Dialogue & Reactions)
    const companionGroup = new THREE.Group();
    companionGroup.position.set(0.9, 0.5, 1.2);
    companionGroup.scale.setScalar(1.28);

    const pipLeftLeg = makeBox(0.28, 0.42, 0.3, PALETTE.darkBrown);
    pipLeftLeg.position.set(-0.2, 0.21, 0);
    companionGroup.add(pipLeftLeg);

    const pipRightLeg = makeBox(0.28, 0.42, 0.3, PALETTE.darkBrown);
    pipRightLeg.position.set(0.2, 0.21, 0);
    companionGroup.add(pipRightLeg);

    const pipBodyPivot = new THREE.Group();
    pipBodyPivot.position.set(0, 0.42, 0);

    const torso = makeBox(0.84, 0.86, 0.62, PALETTE.sage);
    torso.position.y = 0.43;
    pipBodyPivot.add(torso);

    const apron = makeBox(0.64, 0.54, 0.66, PALETTE.cream);
    apron.position.y = 0.34;
    pipBodyPivot.add(apron);

    // Cozy Scarf (visible when chilly)
    const scarfGroup = new THREE.Group();
    const scarfRing = makeBox(0.92, 0.22, 0.7, PALETTE.flowerRust);
    scarfRing.position.y = 0.84;
    scarfGroup.add(scarfRing);
    const scarfTail = makeBox(0.24, 0.44, 0.14, PALETTE.flowerRust);
    scarfTail.position.set(0.24, 0.62, 0.35);
    scarfGroup.add(scarfTail);
    scarfGroup.visible = false;
    pipBodyPivot.add(scarfGroup);

    // Head
    const headPivot = new THREE.Group();
    headPivot.position.y = 0.92;

    const headBox = makeBox(0.96, 0.86, 0.86, PALETTE.beige);
    headBox.position.y = 0.43;
    headPivot.add(headBox);

    // Leafy/Mossy Explorer Hat
    const hatBrim = makeBox(1.12, 0.22, 1.02, PALETTE.olive);
    hatBrim.position.y = 0.84;
    headPivot.add(hatBrim);
    const hatCrown = makeBox(0.76, 0.32, 0.72, PALETTE.forest);
    hatCrown.position.y = 1.06;
    headPivot.add(hatCrown);
    const hatLeaf = makeBox(0.22, 0.26, 0.12, PALETTE.gold);
    hatLeaf.position.set(0.42, 1.06, 0.12);
    hatLeaf.rotation.z = -0.3;
    headPivot.add(hatLeaf);

    // Eyes & Cheeks
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x262b25, roughness: 0.4 });
    const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.08), eyeMat);
    leftEye.position.set(-0.2, 0.44, 0.44);
    headPivot.add(leftEye);

    const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.08), eyeMat);
    rightEye.position.set(0.2, 0.44, 0.44);
    headPivot.add(rightEye);

    const cheekMat = new THREE.MeshStandardMaterial({ color: 0xd99b82, roughness: 0.8 });
    const leftCheek = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.06), cheekMat);
    leftCheek.position.set(-0.31, 0.3, 0.43);
    headPivot.add(leftCheek);
    const rightCheek = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.06), cheekMat);
    rightCheek.position.set(0.31, 0.3, 0.43);
    headPivot.add(rightCheek);

    pipBodyPivot.add(headPivot);

    // Arms
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.54, 0.76, 0);
    const leftArm = makeBox(0.24, 0.62, 0.26, PALETTE.cream);
    leftArm.position.y = -0.24;
    leftArmPivot.add(leftArm);
    pipBodyPivot.add(leftArmPivot);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.54, 0.76, 0);
    const rightArm = makeBox(0.24, 0.62, 0.26, PALETTE.cream);
    rightArm.position.y = -0.24;
    rightArmPivot.add(rightArm);

    // Umbrella (shown when rainy or stormy)
    const umbrellaGroup = new THREE.Group();
    umbrellaGroup.position.set(0, -0.38, 0.2);
    const umbPole = makeBox(0.08, 1.75, 0.08, PALETTE.darkBrown);
    umbPole.position.y = 0.88;
    umbrellaGroup.add(umbPole);
    const umbCanopy = makeBox(1.85, 0.24, 1.85, PALETTE.dustyBlue);
    umbCanopy.position.y = 1.72;
    umbrellaGroup.add(umbCanopy);
    const umbTop = makeBox(1.15, 0.2, 1.15, PALETTE.cream);
    umbTop.position.y = 1.88;
    umbrellaGroup.add(umbTop);
    umbrellaGroup.visible = false;
    rightArmPivot.add(umbrellaGroup);

    // Night Lantern (shown at night when not raining)
    const pipLanternGroup = new THREE.Group();
    pipLanternGroup.position.set(0, -0.5, 0.28);
    const pipLanternBody = makeBox(0.24, 0.3, 0.24, PALETTE.gold, {
      emissive: PALETTE.gold,
      emissiveIntensity: 0.7
    });
    pipLanternGroup.add(pipLanternBody);
    pipLanternGroup.visible = false;
    leftArmPivot.add(pipLanternGroup);

    pipBodyPivot.add(rightArmPivot);
    companionGroup.add(pipBodyPivot);

    // Sparkle hearts when clicked
    const pipSparkles = [];
    for (let i = 0; i < 5; i++) {
      const sp = makeBox(0.18, 0.18, 0.18, PALETTE.gold, {
        transparent: true,
        opacity: 0,
        castShadow: false,
        emissive: PALETTE.gold,
        emissiveIntensity: 0.5
      });
      companionGroup.add(sp);
      pipSparkles.push({ mesh: sp, angle: (i / 5) * Math.PI * 2 });
    }

    tagInteractive(companionGroup, 'companion', `${companionName} — Wave & Weather Tip`);
    scene.add(companionGroup);

    // 6. Sky Elements: Sun, Moon, Stars, Clouds (clickable -> Weather Forecast)
    const skyInteractGroup = new THREE.Group();

    const sunMesh = makeBox(2.2, 2.2, 2.2, 0xf6cf74, {
      emissive: 0xf4bd50,
      emissiveIntensity: 0.9,
      castShadow: false
    });
    sunMesh.position.set(12, 14, -14);
    skyInteractGroup.add(sunMesh);

    const moonGroup = new THREE.Group();
    const moonCore = makeBox(1.8, 1.8, 1.8, 0xf5f1df, {
      emissive: 0xdbe6ff,
      emissiveIntensity: 0.65,
      castShadow: false
    });
    moonGroup.add(moonCore);
    moonGroup.position.set(-10, 7, -15);
    moonGroup.visible = false;
    skyInteractGroup.add(moonGroup);

    // Starfield
    const starCount = 140;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.PI * (0.34 + Math.random() * 0.15);
      const r = 28 + Math.random() * 8;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = Math.max(1, r * Math.cos(phi) - 9);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xfbf6e4,
      size: 0.42,
      fog: false,
      transparent: true,
      opacity: 0
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Voxel Clouds
    const clouds = [];
    const cloudMaterial = new THREE.MeshStandardMaterial({
      color: 0xfaf6ec,
      roughness: 0.95,
      transparent: true,
      opacity: 0.95
    });

    for (let c = 0; c < 7; c++) {
      const cg = new THREE.Group();
      const baseW = 2.6 + (c % 3) * 0.9;
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(baseW, 0.85, 1.9), cloudMaterial);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(baseW * 0.62, 0.72, 1.4), cloudMaterial);
      b2.position.set(0.25, 0.55, 0);
      const b3 = new THREE.Mesh(new THREE.BoxGeometry(baseW * 0.45, 0.55, 1.2), cloudMaterial);
      b3.position.set(-baseW * 0.34, 0.25, 0.2);
      cg.add(b1, b2, b3);

      cg.position.set(-18 + c * 6, 10.5 + (c % 3) * 1.4, -10 + (c % 4) * 4.5);
      skyInteractGroup.add(cg);
      clouds.push({ group: cg, speed: 0.32 + (c % 3) * 0.14 });
    }

    tagInteractive(skyInteractGroup, 'sky', 'Sky & Clouds — Forecast Details');
    scene.add(skyInteractGroup);

    // 7. Rain & Sunny Pollen Particle Systems
    const rainCount = 460;
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 28;
      rainPositions[i * 3 + 1] = Math.random() * 18;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 28;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xc2d8e6,
      size: 0.22,
      transparent: true,
      opacity: 0
    });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    scene.add(rainPoints);
    const snowPositions = new Float32Array(300 * 3);
    for (let i = 0; i < snowPositions.length; i += 3) {
      snowPositions[i] = (Math.random() - 0.5) * 30;
      snowPositions[i+1] = Math.random() * 18;
      snowPositions[i+2] = (Math.random() - 0.5) * 30;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({color: 0xf5f8ff, size: 0.15, transparent: true, opacity: 0, depthWrite: false});
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    scene.add(snowPoints);

    // Sunny Pollen/Sunbeam motes
    const moteCount = 65;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3] = (Math.random() - 0.5) * 18;
      motePositions[i * 3 + 1] = 1 + Math.random() * 6;
      motePositions[i * 3 + 2] = (Math.random() - 0.5) * 18;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xf7dca0,
      size: 0.18,
      transparent: true,
      opacity: 0.55
    });
    const motePoints = new THREE.Points(moteGeo, moteMat);
    scene.add(motePoints);

    // Pointer & Raycaster Interactions
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dragState = {
      active: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      moved: 0,
      pinchDist: 0
    };

    const getInteractiveFromEvent = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(
        [cottageGroup, companionGroup, gardenGroup, skyInteractGroup],
        true
      );
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        if (hitObj.userData?.interactiveType) {
          return {
            type: hitObj.userData.interactiveType,
            label: hitObj.userData.interactiveLabel
          };
        }
      }
      return null;
    };

    const onPointerDown = (e) => {
      dragState.active = true;
      dragState.startX = e.clientX;
      dragState.startY = e.clientY;
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;
      dragState.moved = 0;
    };

    const onPointerMove = (e) => {
      if (dragState.active) {
        const dx = e.clientX - dragState.lastX;
        const dy = e.clientY - dragState.lastY;
        dragState.moved += Math.hypot(dx, dy);
        dragState.lastX = e.clientX;
        dragState.lastY = e.clientY;

        orbit.targetTheta -= dx * 0.0065;
        orbit.targetPhi = Math.max(0.45, Math.min(1.22, orbit.targetPhi - dy * 0.0055));
        setHoverInfo(null);
        return;
      }

      const hit = getInteractiveFromEvent(e.clientX, e.clientY);
      if (hit) {
        renderer.domElement.style.cursor = 'pointer';
        const rect = container.getBoundingClientRect();
        setHoverInfo({
          label: hit.label,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        });
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoverInfo(null);
      }
    };

    const onPointerUp = (e) => {
      if (!dragState.active) return;
      dragState.active = false;
      if (dragState.moved < 7) {
        const hit = getInteractiveFromEvent(e.clientX, e.clientY);
        if (hit && onInteractRef.current) {
          if (hit.type === 'companion') {
            companionAnimRef.current.jumpTimer = 1.05;
            companionAnimRef.current.waveTimer = 1.85;
            companionAnimRef.current.sparkleTimer = 1.4;
          } else if (hit.type === 'garden') {
            gardenAnimRef.current.pulseTimer = 1.6;
          }
          onInteractRef.current(hit.type);
        }
      }
    };

    const onWheel = (e) => {
      e.preventDefault();
      orbit.targetRadius = Math.max(13.5, Math.min(34, orbit.targetRadius + e.deltaY * 0.012));
    };

    const onTouchStart = (e) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        dragState.pinchDist = Math.hypot(dx, dy);
      }
    };

    const onTouchMove = (e) => {
      if (e.touches.length === 2 && dragState.pinchDist > 0) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const nextDist = Math.hypot(dx, dy);
        const delta = dragState.pinchDist - nextDist;
        dragState.pinchDist = nextDist;
        orbit.targetRadius = Math.max(13.5, Math.min(34, orbit.targetRadius + delta * 0.04));
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: false });
    domEl.addEventListener('touchstart', onTouchStart, { passive: true });
    domEl.addEventListener('touchmove', onTouchMove, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Smooth atmospheric state
    const curColors = {
      sky: new THREE.Color(SCENE_PRESETS.sunny.sky),
      fog: new THREE.Color(SCENE_PRESETS.sunny.fog),
      ambient: new THREE.Color(SCENE_PRESETS.sunny.ambient),
      sun: new THREE.Color(SCENE_PRESETS.sunny.sunColor),
      cloud: new THREE.Color(SCENE_PRESETS.sunny.cloudColor)
    };
    const targetColors = {
      sky: new THREE.Color(),
      fog: new THREE.Color(),
      ambient: new THREE.Color(),
      sun: new THREE.Color(),
      cloud: new THREE.Color()
    };

    let currentNight = 0;
    let currentRainRate = 0;
    let currentWind = 0.65;
    let lightningFlash = 0;

    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      updateCameraPosition();

      // Determine active preset from real weather data
      const curW = weatherRef.current?.current;
      const sceneKey = curW?.scene || 'sunny';
      const isDay = curW?.isDay !== false;
      const preset = SCENE_PRESETS[sceneKey] || SCENE_PRESETS.sunny;

      // Apply night modulation even if cloudy/rainy/foggy at night
      const effectiveNight = !isDay ? Math.max(preset.nightFactor, 0.88) : preset.nightFactor;
      const realWindFactor = curW?.windSpeed != null ? Math.min(2.6, Math.max(0.4, curW.windSpeed / 16)) : preset.windPower;
      currentWind += (realWindFactor - currentWind) * 0.04;
      currentNight += (effectiveNight - currentNight) * 0.04;
      currentRainRate += (preset.rainRate - currentRainRate) * 0.05;

      targetColors.sky.setHex(!isDay && sceneKey !== 'night' ? 0x20294d : preset.sky);
      targetColors.fog.setHex(!isDay && sceneKey !== 'night' ? 0x20294d : preset.fog);
      targetColors.ambient.setHex(!isDay ? 0xb3c5ef : preset.ambient);
      targetColors.sun.setHex(!isDay ? 0xcadbf5 : preset.sunColor);
      targetColors.cloud.setHex(!isDay ? 0x62769d : preset.cloudColor);

      curColors.sky.lerp(targetColors.sky, 0.04);
      curColors.fog.lerp(targetColors.fog, 0.04);
      curColors.ambient.lerp(targetColors.ambient, 0.04);
      curColors.sun.lerp(targetColors.sun, 0.04);
      curColors.cloud.lerp(targetColors.cloud, 0.04);

      // Storm lightning pulse
      if (sceneKey === 'stormy' && Math.random() < 0.0045) {
        lightningFlash = 1.0;
      }
      lightningFlash *= 0.86;

      scene.background.copy(curColors.sky);
      scene.fog.color.copy(curColors.fog);
      scene.fog.density += (preset.fogDensity - scene.fog.density) * 0.04;

      hemiLight.color.copy(curColors.ambient);
      hemiLight.intensity += (((!isDay ? 1.22 : preset.ambientIntensity) + lightningFlash * 0.6) - hemiLight.intensity) * 0.06;

      sunLight.color.copy(curColors.sun);
      sunLight.intensity += (((!isDay ? 1.12 : preset.sunIntensity) + lightningFlash * 2.2) - sunLight.intensity) * 0.08;

      cloudMaterial.color.copy(curColors.cloud);
      cloudMaterial.opacity += (preset.cloudOpacity - cloudMaterial.opacity) * 0.05;

      // Sun, Moon, Stars visibility
      sunMesh.visible = currentNight < 0.65;
      sunMesh.position.y = 14 - currentNight * 7;
      moonGroup.visible = currentNight >= 0.35;
      moonGroup.position.y = 5 + currentNight * 2;
      starMat.opacity = Math.max(0, (currentNight - 0.35) * 1.25) * (0.78 + Math.sin(elapsed * 2.1) * 0.22);

      fireflies.visible = !isDay && !preset.wetFloor;
      fireflies.children.forEach((dot,i)=>{dot.position.y=.9+(i%4)*.3+Math.sin(elapsed*1.3+i)*.2;dot.visible=Math.sin(elapsed*1.8+i)>-.55;});
      // Cottage warm glow at night or storm/rain
      const glowTarget = !isDay || sceneKey === 'stormy' || sceneKey === 'rainy' ? 1.0 : 0.08;
      windowMat.emissiveIntensity += (glowTarget * 0.9 - windowMat.emissiveIntensity) * 0.05;
      lanternMat.emissiveIntensity += (glowTarget * 1.1 - lanternMat.emissiveIntensity) * 0.05;
      cottageWarmLight.intensity += (glowTarget * 3.0 - cottageWarmLight.intensity) * 0.05;
      pipYardLight.intensity += ((!isDay ? 3.2 : 0) - pipYardLight.intensity) * 0.05;

      // Wet floor sheen in rain/storm
      const targetRoughness = preset.wetFloor ? 0.36 : 0.9;
      grassMaterials.forEach((m) => {
        m.roughness += (targetRoughness - m.roughness) * 0.04;
      });
      stoneMat.roughness += ((preset.wetFloor ? 0.25 : 0.85) - stoneMat.roughness) * 0.04;

      // Chimney smoke puffs
      smokePuffs.forEach((p) => {
        p.phase = (p.phase + dt * 0.28) % 1;
        p.mesh.position.y = 5.8 + p.phase * 2.8;
        p.mesh.position.x = -1.4 + Math.sin(elapsed * 1.4 + p.phase * 4) * 0.25 + p.phase * currentWind * 0.5;
        const s = 0.7 + p.phase * 0.9;
        p.mesh.scale.setScalar(s);
        p.mesh.material.opacity = (1 - p.phase) * 0.55;
      });

      // Clouds drift
      clouds.forEach((c) => {
        c.group.position.x += dt * c.speed * currentWind;
        if (c.group.position.x > 22) {
          c.group.position.x = -22;
        }
      });

      // Trees & Flowers sway gently
      trees.forEach((t) => {
        t.pivot.rotation.z = Math.sin(elapsed * 1.4 * currentWind + t.phase) * 0.035 * currentWind;
        t.pivot.rotation.x = Math.cos(elapsed * 1.1 + t.phase) * 0.02 * currentWind;
      });
      flowers.forEach((f) => {
        f.pivot.rotation.z = Math.sin(elapsed * 2.2 * currentWind + f.phase) * 0.09 * currentWind;
      });

      // Garden water/sparkle pulse
      if (gardenAnimRef.current.pulseTimer > 0) {
        gardenAnimRef.current.pulseTimer = Math.max(0, gardenAnimRef.current.pulseTimer - dt);
        const progress = 1 - gardenAnimRef.current.pulseTimer / 1.6;
        gardenDroplets.forEach((dObj) => {
          const p = (progress + dObj.offset) % 1;
          dObj.mesh.position.y = 0.7 + Math.sin(p * Math.PI) * 1.1;
          dObj.mesh.material.opacity = Math.sin(p * Math.PI) * 0.9;
        });
      } else {
        gardenDroplets.forEach((dObj) => {
          dObj.mesh.material.opacity = 0;
        });
      }

      // Snow accumulation and gently drifting flakes
      const snowy = sceneKey === 'snowy';
      grassMaterials.forEach((m, i) => m.color.lerp(snowy ? snowGround : grassBaseColors[i], 0.04));
      snowMat.opacity += ((snowy ? 0.85 : 0) - snowMat.opacity) * 0.05;
      if (snowMat.opacity > 0.01) {
        for (let i = 0; i < snowPositions.length; i += 3) {
          snowPositions[i] += dt * Math.sin(elapsed + i) * 0.7;
          snowPositions[i+1] -= dt * (0.8 + (i % 7) * 0.15);
          if (snowPositions[i+1] < 0) snowPositions[i+1] = 18;
        }
        snowGeo.attributes.position.needsUpdate = true;
      }
      // Rain particles
      if (currentRainRate > 0.05) {
        rainMat.opacity = Math.min(0.82, currentRainRate * 0.52);
        const pos = rainGeo.attributes.position.array;
        const fallSpeed = 14 + currentRainRate * 8;
        const drift = sceneKey === 'stormy' ? 3.5 : 0.8;
        for (let i = 0; i < rainCount; i++) {
          pos[i * 3 + 1] -= dt * fallSpeed;
          pos[i * 3] += dt * drift;
          if (pos[i * 3 + 1] < 0.2) {
            pos[i * 3 + 1] = 16 + Math.random() * 3;
            pos[i * 3] = (Math.random() - 0.5) * 28;
          }
        }
        rainGeo.attributes.position.needsUpdate = true;
      } else {
        rainMat.opacity = 0;
      }

      // Sunny pollen motes
      const showMotes = sceneKey === 'sunny' && isDay ? 0.6 : 0;
      moteMat.opacity += (showMotes - moteMat.opacity) * 0.05;
      if (moteMat.opacity > 0.02) {
        const mPos = moteGeo.attributes.position.array;
        for (let i = 0; i < moteCount; i++) {
          mPos[i * 3 + 1] += Math.sin(elapsed * 1.5 + i) * dt * 0.3;
          mPos[i * 3] += Math.cos(elapsed * 0.8 + i) * dt * 0.25;
        }
        moteGeo.attributes.position.needsUpdate = true;
      }

      // Companion Animations & Weather Gear
      const isRainWeather = sceneKey === 'rainy' || sceneKey === 'stormy';
      const isCold = (curW?.feelsLike ?? 20) <= 14;
      umbrellaGroup.visible = isRainWeather;
      scarfGroup.visible = isCold;
      pipLanternGroup.visible = !isDay && !isRainWeather;

      // Companion idle breathing & blink
      const blink = Math.sin(elapsed * 0.9) > 0.96 ? 0.2 : 1;
      leftEye.scale.y = blink;
      rightEye.scale.y = blink;

      const anim = companionAnimRef.current;
      let jumpY = 0;
      if (anim.jumpTimer > 0) {
        anim.jumpTimer = Math.max(0, anim.jumpTimer - dt);
        const t = 1 - anim.jumpTimer / 1.05;
        jumpY = Math.abs(Math.sin(t * Math.PI * 2)) * 0.72;
      }
      companionGroup.position.y = 0.5 + jumpY;

      pipBodyPivot.position.y = 0.42 + Math.sin(elapsed * 2.6) * 0.03;
      headPivot.rotation.y = Math.sin(elapsed * 0.85) * 0.16;
      headPivot.rotation.z = isCold ? Math.sin(elapsed * 14) * 0.025 : Math.sin(elapsed * 1.3) * 0.04;

      if (anim.waveTimer > 0) {
        anim.waveTimer = Math.max(0, anim.waveTimer - dt);
        leftArmPivot.rotation.z = -2.4 + Math.sin(elapsed * 14) * 0.45;
        if (!isRainWeather) {
          rightArmPivot.rotation.z = 2.4 - Math.sin(elapsed * 14) * 0.45;
        }
      } else {
        leftArmPivot.rotation.z = !isDay && !isRainWeather ? -0.7 : Math.sin(elapsed * 2.2) * 0.08 - 0.08;
        rightArmPivot.rotation.z = isRainWeather ? 2.65 : -Math.sin(elapsed * 2.2) * 0.08 + 0.08;
      }

      if (anim.sparkleTimer > 0) {
        anim.sparkleTimer = Math.max(0, anim.sparkleTimer - dt);
        const spProg = 1 - anim.sparkleTimer / 1.4;
        pipSparkles.forEach((s) => {
          s.mesh.position.set(
            Math.cos(s.angle + spProg * 3) * 0.9,
            1.4 + spProg * 1.4,
            Math.sin(s.angle + spProg * 3) * 0.9
          );
          s.mesh.material.opacity = Math.sin(spProg * Math.PI);
        });
      } else {
        pipSparkles.forEach((s) => {
          s.mesh.material.opacity = 0;
        });
      }

      renderer.render(scene, camera);
    };

    const onContextLost = (event) => { event.preventDefault(); cancelAnimationFrame(frameId); };
    const onContextRestored = () => { cancelAnimationFrame(frameId); clock.getDelta(); animate(); };
    domEl.addEventListener('webglcontextlost', onContextLost);
    domEl.addEventListener('webglcontextrestored', onContextRestored);
    animate();

    return () => {
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('webglcontextrestored', onContextRestored);
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('wheel', onWheel);
      domEl.removeEventListener('touchstart', onTouchStart);
      domEl.removeEventListener('touchmove', onTouchMove);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [companionName]);

  if (webglError) {
    return (
      <div className="voxel-fallback" role="region" aria-label="Interactive weather world">
        <div className="voxel-fallback-card">
          <h3>SkyBuddy World</h3>
          <p>3D WebGL is unavailable on this browser context, so quick world shortcuts are active below.</p>
          <div className="voxel-fallback-actions">
            <button type="button" onClick={() => onInteract?.('cottage')}>Visit Cottage</button>
            <button type="button" onClick={() => onInteract?.('companion')}>Wave to {companionName}</button>
            <button type="button" onClick={() => onInteract?.('garden')}>Explore Garden</button>
            <button type="button" onClick={() => onInteract?.('sky')}>Inspect Sky</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="voxel-canvas-wrap" ref={mountRef}>
      {hoverInfo && (
        <div
          className="voxel-hover-tag"
          style={{
            left: `${Math.min(Math.max(hoverInfo.x, 70), window.innerWidth - 140)}px`,
            top: `${Math.max(hoverInfo.y - 38, 18)}px`
          }}
        >
          {hoverInfo.label}
        </div>
      )}
    </div>
  );
}
