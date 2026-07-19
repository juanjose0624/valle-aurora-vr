const canvas = document.getElementById("renderCanvas");
const statusBadge = document.getElementById("sceneStatus");
const loadingScreen = document.getElementById("loadingScreen");
const resetViewButton = document.getElementById("resetViewButton");
const timeOfDayInput = document.getElementById("timeOfDay");
const mistLevelInput = document.getElementById("mistLevel");
const firefliesToggle = document.getElementById("firefliesToggle");
const fpsCounter = document.getElementById("fpsCounter");

const engine = new BABYLON.Engine(canvas, true, {
  preserveDrawingBuffer: true,
  stencil: true,
  antialias: true,
});
engine.setHardwareScalingLevel(1.15);

const randomBetween = (min, max) => min + Math.random() * (max - min);

const createMaterial = (name, color, scene, emissiveColor = null) => {
  const material = new BABYLON.StandardMaterial(name, scene);
  material.diffuseColor = color;
  material.specularColor = new BABYLON.Color3(0.03, 0.04, 0.05);

  if (emissiveColor) {
    material.emissiveColor = emissiveColor;
  }

  return material;
};

const resetCamera = (camera) => {
  camera.position = new BABYLON.Vector3(0, 3.1, -15);
  camera.setTarget(new BABYLON.Vector3(0, 1.8, 1.5));
};

const createMountain = (name, x, z, height, radius, rockMaterial, snowMaterial, scene) => {
  const mountain = BABYLON.MeshBuilder.CreateCylinder(
    name,
    {
      height,
      diameterTop: radius * 0.08,
      diameterBottom: radius,
      tessellation: 7,
    },
    scene
  );
  mountain.position = new BABYLON.Vector3(x, height / 2 - 0.4, z);
  mountain.rotation.y = randomBetween(0, Math.PI);
  mountain.scaling.x = randomBetween(0.78, 1.18);
  mountain.scaling.z = randomBetween(0.84, 1.32);
  mountain.material = rockMaterial;
  mountain.freezeWorldMatrix();

  const cap = BABYLON.MeshBuilder.CreateCylinder(
    `${name}Snow`,
    {
      height: height * 0.24,
      diameterTop: radius * 0.02,
      diameterBottom: radius * 0.22,
      tessellation: 7,
    },
    scene
  );
  cap.position = new BABYLON.Vector3(x, height * 0.9 - 0.4, z);
  cap.rotation.y = mountain.rotation.y;
  cap.scaling.x = mountain.scaling.x;
  cap.scaling.z = mountain.scaling.z;
  cap.material = snowMaterial;
  cap.freezeWorldMatrix();

  return [mountain, cap];
};

const createAuroraRibbon = (name, z, y, color, scene) => {
  const paths = [];
  for (let row = 0; row < 2; row += 1) {
    const path = [];
    for (let i = 0; i <= 28; i += 1) {
      const x = -34 + i * 2.45;
      const wave = Math.sin(i * 0.55 + row * 0.9) * 1.15;
      path.push(new BABYLON.Vector3(x, y + row * 2.1 + wave, z + row * 0.35));
    }
    paths.push(path);
  }

  const ribbon = BABYLON.MeshBuilder.CreateRibbon(name, { pathArray: paths, closeArray: false }, scene);
  const material = createMaterial(`${name}Material`, color.scale(0.55), scene, color);
  material.alpha = 0.36;
  material.backFaceCulling = false;
  ribbon.material = material;
  ribbon.metadata = { baseY: y, phase: randomBetween(0, Math.PI * 2) };

  return ribbon;
};

const createTreeTemplates = (scene, trunkMaterial, leafMaterial, snowMaterial) => {
  const trunk = BABYLON.MeshBuilder.CreateCylinder(
    "treeTrunkTemplate",
    { height: 1.25, diameter: 0.18, tessellation: 6 },
    scene
  );
  trunk.material = trunkMaterial;
  trunk.position.y = -1000;
  trunk.freezeWorldMatrix();

  const leaves = BABYLON.MeshBuilder.CreateCylinder(
    "treeLeavesTemplate",
    { height: 2.1, diameterTop: 0.12, diameterBottom: 1.12, tessellation: 7 },
    scene
  );
  leaves.material = leafMaterial;
  leaves.position.y = -1000;
  leaves.freezeWorldMatrix();

  const snow = BABYLON.MeshBuilder.CreateCylinder(
    "treeSnowTemplate",
    { height: 0.42, diameterTop: 0.06, diameterBottom: 0.72, tessellation: 7 },
    scene
  );
  snow.material = snowMaterial;
  snow.position.y = -1000;
  snow.freezeWorldMatrix();

  return { trunk, leaves, snow };
};

const placePine = (index, x, z, scale, templates, shadowGenerator) => {
  const trunk = templates.trunk.createInstance(`pineTrunk${index}`);
  trunk.position = new BABYLON.Vector3(x, 0.6 * scale, z);
  trunk.scaling = new BABYLON.Vector3(scale, scale, scale);
  trunk.freezeWorldMatrix();

  const leaves = templates.leaves.createInstance(`pineLeaves${index}`);
  leaves.position = new BABYLON.Vector3(x, 1.75 * scale, z);
  leaves.scaling = new BABYLON.Vector3(scale, scale, scale);
  leaves.rotation.y = randomBetween(0, Math.PI);
  leaves.freezeWorldMatrix();

  const snow = templates.snow.createInstance(`pineSnow${index}`);
  snow.position = new BABYLON.Vector3(x, 2.65 * scale, z);
  snow.scaling = new BABYLON.Vector3(scale, scale, scale);
  snow.rotation.y = leaves.rotation.y;
  snow.freezeWorldMatrix();

  shadowGenerator.addShadowCaster(trunk);
  shadowGenerator.addShadowCaster(leaves);

  return [trunk, leaves, snow];
};

const createCrystal = (x, z, scene, material) => {
  const height = randomBetween(0.8, 1.55);
  const crystal = BABYLON.MeshBuilder.CreateCylinder(
    "iceRune",
    { height, diameterTop: 0.02, diameterBottom: randomBetween(0.22, 0.36), tessellation: 5 },
    scene
  );
  crystal.position = new BABYLON.Vector3(x, height / 2, z);
  crystal.rotation.y = randomBetween(0, Math.PI);
  crystal.material = material;

  const light = new BABYLON.PointLight("iceRuneLight", new BABYLON.Vector3(x, 0.8, z), scene);
  light.diffuse = new BABYLON.Color3(0.45, 0.95, 1);
  light.intensity = 0.35;
  light.range = 4.6;

  return { crystal, light };
};

const createSpark = (scene, material) => {
  const spark = BABYLON.MeshBuilder.CreateSphere("auroraSpark", { diameter: randomBetween(0.05, 0.1), segments: 8 }, scene);
  spark.position = new BABYLON.Vector3(randomBetween(-16, 16), randomBetween(1.6, 5), randomBetween(-18, 11));
  spark.material = material;
  spark.metadata = {
    baseY: spark.position.y,
    phase: randomBetween(0, Math.PI * 2),
    speed: randomBetween(0.25, 0.68),
    drift: randomBetween(0.12, 0.46),
  };

  return spark;
};

const createScene = async () => {
  const scene = new BABYLON.Scene(engine);
  scene.collisionsEnabled = true;
  scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;

  const camera = new BABYLON.UniversalCamera("mainCamera", BABYLON.Vector3.Zero(), scene);
  resetCamera(camera);
  camera.attachControl(canvas, true);
  camera.speed = 0.3;
  camera.angularSensibility = 4300;
  camera.minZ = 0.05;
  camera.checkCollisions = true;
  camera.ellipsoid = new BABYLON.Vector3(0.45, 1, 0.45);

  const skyLight = new BABYLON.HemisphericLight("skyLight", new BABYLON.Vector3(0, 1, 0), scene);
  skyLight.intensity = 0.7;
  skyLight.groundColor = new BABYLON.Color3(0.07, 0.1, 0.13);

  const moon = new BABYLON.DirectionalLight("moon", new BABYLON.Vector3(-0.35, -0.9, 0.45), scene);
  moon.position = new BABYLON.Vector3(18, 28, -16);
  moon.intensity = 1.18;

  const shadowGenerator = new BABYLON.ShadowGenerator(768, moon);
  shadowGenerator.useBlurExponentialShadowMap = true;
  shadowGenerator.blurKernel = 18;

  const tundraMaterial = createMaterial("tundraMaterial", new BABYLON.Color3(0.18, 0.28, 0.25), scene);
  const rockMaterial = createMaterial("fjordRockMaterial", new BABYLON.Color3(0.2, 0.24, 0.29), scene);
  const snowMaterial = createMaterial("snowMaterial", new BABYLON.Color3(0.86, 0.93, 0.96), scene, new BABYLON.Color3(0.04, 0.06, 0.07));
  const trunkMaterial = createMaterial("pineTrunkMaterial", new BABYLON.Color3(0.18, 0.12, 0.09), scene);
  const pineMaterial = createMaterial("pineMaterial", new BABYLON.Color3(0.05, 0.2, 0.18), scene);
  const iceMaterial = createMaterial("iceRuneMaterial", new BABYLON.Color3(0.28, 0.78, 0.94), scene, new BABYLON.Color3(0.06, 0.42, 0.54));
  iceMaterial.alpha = 0.82;
  const sparkMaterial = createMaterial("sparkMaterial", new BABYLON.Color3(0.72, 1, 0.76), scene, new BABYLON.Color3(0.45, 1, 0.7));
  const waterMaterial = createMaterial("fjordWaterMaterial", new BABYLON.Color3(0.05, 0.22, 0.34), scene, new BABYLON.Color3(0.02, 0.1, 0.16));
  waterMaterial.alpha = 0.82;

  const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 80, height: 80, subdivisions: 70 }, scene);
  ground.material = tundraMaterial;
  ground.checkCollisions = true;
  ground.receiveShadows = true;

  const positions = ground.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const z = positions[i + 2];
    const shore = Math.abs(x) / 9.5 + Math.max(-z - 8, 0) / 30;
    const slope = Math.max(Math.abs(x) - 9, 0) * 0.035 + Math.max(z - 9, 0) * 0.028;
    const softNoise = Math.sin(x * 0.22) * 0.1 + Math.cos(z * 0.27) * 0.12;
    positions[i + 1] = shore < 1 ? -0.08 : slope + softNoise;
  }
  ground.updateVerticesData(BABYLON.VertexBuffer.PositionKind, positions);
  const normals = [];
  BABYLON.VertexData.ComputeNormals(positions, ground.getIndices(), normals);
  ground.updateVerticesData(BABYLON.VertexBuffer.NormalKind, normals);
  ground.refreshBoundingInfo();

  const fjord = BABYLON.MeshBuilder.CreateGround("fjordWater", { width: 16.5, height: 48, subdivisions: 18 }, scene);
  fjord.position = new BABYLON.Vector3(0, 0.02, -3.5);
  fjord.material = waterMaterial;

  const mountainData = [
    [-27, 18, 14, 12],
    [-15, 25, 11, 10],
    [2, 28, 13, 11],
    [18, 24, 11, 10],
    [30, 13, 15, 13],
    [-30, -9, 10, 9],
    [28, -12, 11, 10],
    [-18, -22, 8, 8],
    [18, -24, 9, 8],
  ];
  mountainData.forEach(([x, z, height, radius], index) => {
    const parts = createMountain(`nordicPeak${index}`, x, z, height, radius, rockMaterial, snowMaterial, scene);
    parts.forEach((part) => shadowGenerator.addShadowCaster(part));
  });

  const templates = createTreeTemplates(scene, trunkMaterial, pineMaterial, snowMaterial);
  for (let i = 0; i < 84; i += 1) {
    const side = Math.random() > 0.5 ? 1 : -1;
    const x = side * randomBetween(10.5, 34);
    const z = randomBetween(-28, 25);
    const scale = randomBetween(0.62, 1.35);
    placePine(i, x, z, scale, templates, shadowGenerator);
  }

  const snowPatchMaterial = createMaterial("snowPatchMaterial", new BABYLON.Color3(0.78, 0.87, 0.89), scene);
  snowPatchMaterial.alpha = 0.72;
  for (let i = 0; i < 18; i += 1) {
    const patch = BABYLON.MeshBuilder.CreateDisc("snowPatch", { radius: randomBetween(0.9, 2.4), tessellation: 16 }, scene);
    const side = Math.random() > 0.5 ? 1 : -1;
    patch.position = new BABYLON.Vector3(side * randomBetween(11, 30), 0.08, randomBetween(-26, 23));
    patch.rotation.x = Math.PI / 2;
    patch.scaling.z = randomBetween(0.35, 0.75);
    patch.material = snowPatchMaterial;
    patch.freezeWorldMatrix();
  }

  const crystals = [
    createCrystal(-5.9, -7.4, scene, iceMaterial),
    createCrystal(6.1, -4.8, scene, iceMaterial),
    createCrystal(-7.1, 5.8, scene, iceMaterial),
  ];
  crystals.forEach(({ crystal }) => shadowGenerator.addShadowCaster(crystal));

  const sparks = Array.from({ length: 34 }, () => createSpark(scene, sparkMaterial));
  const auroras = [
    createAuroraRibbon("greenAurora", 33, 13.5, new BABYLON.Color3(0.22, 1, 0.62), scene),
    createAuroraRibbon("blueAurora", 35, 16.5, new BABYLON.Color3(0.22, 0.7, 1), scene),
  ];

  const skybox = BABYLON.MeshBuilder.CreateBox("skybox", { size: 170 }, scene);
  const skyMaterial = new BABYLON.StandardMaterial("skyMaterial", scene);
  skyMaterial.backFaceCulling = false;
  skyMaterial.disableLighting = true;
  skybox.material = skyMaterial;

  const applyAtmosphere = () => {
    const time = Number(timeOfDayInput.value);
    const mist = Number(mistLevelInput.value);
    const polarNight = new BABYLON.Color3(0.025, 0.055, 0.11);
    const blueHour = new BABYLON.Color3(0.33, 0.42, 0.58);
    const sky = BABYLON.Color3.Lerp(polarNight, blueHour, time);

    scene.clearColor = new BABYLON.Color4(sky.r, sky.g, sky.b, 1);
    scene.fogColor = sky.scale(0.76);
    scene.fogDensity = 0.007 + mist * 0.024;
    skyMaterial.diffuseColor = sky;
    skyMaterial.emissiveColor = sky.scale(0.62 + time * 0.4);
    skyLight.intensity = 0.48 + time * 0.5;
    moon.intensity = 1.32 - time * 0.46;
  };

  applyAtmosphere();
  timeOfDayInput.addEventListener("input", applyAtmosphere);
  mistLevelInput.addEventListener("input", applyAtmosphere);
  firefliesToggle.addEventListener("change", () => {
    sparks.forEach((spark) => spark.setEnabled(firefliesToggle.checked));
    auroras.forEach((aurora) => aurora.setEnabled(firefliesToggle.checked));
  });
  resetViewButton.addEventListener("click", () => resetCamera(camera));

  try {
    await scene.createDefaultXRExperienceAsync({
      floorMeshes: [ground, fjord],
      uiOptions: { sessionMode: "immersive-vr" },
    });
    statusBadge.textContent = "VR lista";
    statusBadge.className = "badge text-bg-success";
  } catch (error) {
    console.warn("WebXR no esta disponible en este contexto.", error);
    statusBadge.textContent = "Escena lista sin VR";
    statusBadge.className = "badge text-bg-warning";
  }

  loadingScreen.classList.add("is-hidden");

  scene.onBeforeRenderObservable.add(() => {
    const seconds = performance.now() * 0.001;
    fjord.position.y = 0.02 + Math.sin(seconds * 0.8) * 0.015;

    crystals.forEach(({ crystal, light }, index) => {
      const pulse = 0.42 + Math.sin(seconds * 2 + index) * 0.14;
      crystal.rotation.y += 0.003;
      light.intensity = pulse;
    });

    auroras.forEach((aurora, index) => {
      aurora.position.y = Math.sin(seconds * 0.55 + aurora.metadata.phase) * (0.22 + index * 0.08);
    });

    sparks.forEach((spark) => {
      const data = spark.metadata;
      spark.position.x += Math.sin(seconds * data.speed + data.phase) * 0.0015;
      spark.position.z += Math.cos(seconds * data.speed + data.phase) * 0.0015;
      spark.position.y = data.baseY + Math.sin(seconds * data.speed + data.phase) * data.drift;
    });

    fpsCounter.textContent = `${Math.round(engine.getFps())} fps`;
  });

  return scene;
};

createScene()
  .then((scene) => {
    engine.runRenderLoop(() => {
      scene.render();
    });
  })
  .catch((error) => {
    console.error(error);
    statusBadge.textContent = "Error al cargar";
    statusBadge.className = "badge text-bg-danger";
    loadingScreen.classList.add("is-hidden");
  });

window.addEventListener("resize", () => {
  engine.resize();
});