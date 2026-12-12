import { useEffect, useRef, useState } from 'preact/hooks';
import type * as ThreeTypes from 'three';
import {
  NCEE_STUDY_TIPS,
  onMascotMood,
  type MascotMood,
} from '../../lib/mascotState';

export interface Mascot3DProps {
  mood?: MascotMood;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  showBubble?: boolean;
  message?: string;
  listenGlobal?: boolean;
  variant?: 'light' | 'dark';
  className?: string;
}

const SIZE_PX: Record<'sm' | 'md' | 'lg', number> = {
  sm: 112,
  md: 168,
  lg: 240,
};

interface SpringState {
  value: number;
  velocity: number;
}

function createSpring(initial = 0): SpringState {
  return { value: initial, velocity: 0 };
}

function stepSpring(
  spring: SpringState,
  target: number,
  stiffness: number,
  damping: number,
  dt: number
): number {
  const force = (target - spring.value) * stiffness;
  spring.velocity += force * dt;
  spring.velocity *= Math.exp(-damping * dt);
  spring.value += spring.velocity * dt;
  return spring.value;
}

function buildKobiRig(THREE: typeof ThreeTypes) {
  const root = new THREE.Group();

  // Materials matching Quick Guide's emerald, forest, and gold palette
  const forestFeather = new THREE.MeshStandardMaterial({
    color: 0x123524,
    roughness: 0.55,
    metalness: 0.05,
  });
  const emeraldAccent = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.45,
    metalness: 0.08,
  });
  const neonCrest = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    roughness: 0.4,
    metalness: 0.05,
  });
  const whiteFeather = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.5,
    metalness: 0.02,
  });
  const creamBelly = new THREE.MeshStandardMaterial({
    color: 0xfef9e7,
    roughness: 0.6,
    metalness: 0.0,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.35,
    metalness: 0.2,
  });
  const darkGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.4,
    metalness: 0.15,
  });
  const capDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0b2117,
    roughness: 0.6,
    metalness: 0.1,
  });
  const eyeBlackMat = new THREE.MeshStandardMaterial({
    color: 0x0a1912,
    roughness: 0.12,
    metalness: 0.1,
  });
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const cheekMat = new THREE.MeshBasicMaterial({
    color: 0xfca5a5,
    transparent: true,
    opacity: 0.55,
  });
  const shadowDiscMat = new THREE.MeshBasicMaterial({
    color: 0x0b2117,
    transparent: true,
    opacity: 0.14,
  });

  // Ground shadow disc
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.72, 32), shadowDiscMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = -1.08;
  root.add(shadowDisc);

  // Character body group (hops, rotates, squash & stretch)
  const character = new THREE.Group();
  root.add(character);

  // Breathing chest group
  const torsoGroup = new THREE.Group();
  character.add(torsoGroup);

  // Torso (chunky rounded oval)
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.66, 28, 24), forestFeather);
  torso.scale.set(1.0, 1.12, 0.92);
  torso.position.y = -0.25;
  torsoGroup.add(torso);

  // Cream belly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 20), creamBelly);
  belly.scale.set(0.92, 1.0, 0.55);
  belly.position.set(0, -0.32, 0.36);
  torsoGroup.add(belly);

  // Tail feathers (pivoted for wagging/follow-through)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.48, -0.42);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.55, 6), forestFeather);
  tail.rotation.x = -Math.PI * 0.65;
  tail.position.set(0, -0.1, -0.14);
  tailPivot.add(tail);
  character.add(tailPivot);

  // Scholar Scarf around neck
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.11, 14, 28), emeraldAccent);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.set(0, 0.25, 0.04);
  character.add(scarfRing);

  // Pivoted scarf tail for secondary flutter
  const scarfTailPivot = new THREE.Group();
  scarfTailPivot.position.set(0.28, 0.22, 0.42);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.08), emeraldAccent);
  scarfTail.position.set(0.04, -0.18, 0.02);
  scarfTail.rotation.z = 0.22;
  scarfTail.rotation.x = -0.15;
  scarfTailPivot.add(scarfTail);

  const scarfStripe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.07, 0.09), goldMat);
  scarfStripe.position.set(0.06, -0.29, 0.03);
  scarfStripe.rotation.z = 0.22;
  scarfStripe.rotation.x = -0.15;
  scarfTailPivot.add(scarfStripe);
  character.add(scarfTailPivot);

  // Articulated Wings
  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(-0.62, -0.02, 0);
  const leftWing = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 16), forestFeather);
  leftWing.scale.set(0.48, 1.25, 0.85);
  leftWing.position.set(-0.08, -0.22, 0);
  leftWing.rotation.z = 0.2;
  leftWingPivot.add(leftWing);
  const leftWingTip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), emeraldAccent);
  leftWingTip.scale.set(0.5, 1.1, 0.75);
  leftWingTip.position.set(-0.14, -0.52, 0.04);
  leftWingPivot.add(leftWingTip);
  character.add(leftWingPivot);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(0.62, -0.02, 0);
  const rightWing = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 16), forestFeather);
  rightWing.scale.set(0.48, 1.25, 0.85);
  rightWing.position.set(0.08, -0.22, 0);
  rightWing.rotation.z = -0.2;
  rightWingPivot.add(rightWing);
  const rightWingTip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), emeraldAccent);
  rightWingTip.scale.set(0.5, 1.1, 0.75);
  rightWingTip.position.set(0.14, -0.52, 0.04);
  rightWingPivot.add(rightWingTip);
  character.add(rightWingPivot);

  // Chunky Golden Feet (articulated for jump tuck & idle shift)
  const makeFoot = (x: number) => {
    const footGroup = new THREE.Group();
    footGroup.position.set(x, -0.95, 0.12);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), goldMat);
    pad.scale.set(1.1, 0.55, 1.45);
    footGroup.add(pad);
    return footGroup;
  };
  const leftFoot = makeFoot(-0.24);
  const rightFoot = makeFoot(0.24);
  character.add(leftFoot);
  character.add(rightFoot);

  // Head Group (rotates to track pointer and tilt when thinking)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.68, 0.04);
  character.add(headGroup);

  // White Eagle Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.54, 28, 24), whiteFeather);
  head.scale.set(1.06, 0.98, 0.98);
  headGroup.add(head);

  // Stylized Emerald Feather Tuft / Crest (pivoted for follow-through)
  const crestPivot = new THREE.Group();
  crestPivot.position.set(0, 0.44, 0.06);
  const crest1 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 8), emeraldAccent);
  crest1.position.set(-0.08, 0.08, -0.01);
  crest1.rotation.z = 0.25;
  crestPivot.add(crest1);

  const crest2 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 8), neonCrest);
  crest2.position.set(0.06, 0.06, 0.06);
  crest2.rotation.z = -0.15;
  crestPivot.add(crest2);
  headGroup.add(crestPivot);

  // Expressive Eyes
  const makeEye = (x: number) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(x, 0.06, 0.45);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 16), eyeBlackMat);
    pupil.scale.set(0.95, 1.12, 0.65);
    eyeGroup.add(pupil);

    const catchlightMain = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), eyeWhiteMat);
    catchlightMain.position.set(0.04, 0.05, 0.075);
    eyeGroup.add(catchlightMain);

    const catchlightSmall = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeWhiteMat);
    catchlightSmall.position.set(-0.035, -0.04, 0.078);
    eyeGroup.add(catchlightSmall);

    return eyeGroup;
  };
  const leftEye = makeEye(-0.22);
  const rightEye = makeEye(0.22);
  headGroup.add(leftEye);
  headGroup.add(rightEye);

  // Friendly Eyebrows (expressive height & tilt)
  const leftBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.14, 6, 8), forestFeather);
  leftBrow.rotation.z = Math.PI / 2 - 0.12;
  leftBrow.position.set(-0.22, 0.23, 0.47);
  headGroup.add(leftBrow);

  const rightBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.14, 6, 8), forestFeather);
  rightBrow.rotation.z = Math.PI / 2 + 0.12;
  rightBrow.position.set(0.22, 0.23, 0.47);
  headGroup.add(rightBrow);

  // Rosy Cheeks
  const leftCheek = new THREE.Mesh(new THREE.CircleGeometry(0.085, 16), cheekMat);
  leftCheek.position.set(-0.33, -0.07, 0.46);
  leftCheek.rotation.y = -0.35;
  headGroup.add(leftCheek);

  const rightCheek = new THREE.Mesh(new THREE.CircleGeometry(0.085, 16), cheekMat);
  rightCheek.position.set(0.33, -0.07, 0.46);
  rightCheek.rotation.y = 0.35;
  headGroup.add(rightCheek);

  // Rounded Eagle Beak (lower beak hinged for speaking/chirping)
  const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 12), goldMat);
  upperBeak.rotation.x = Math.PI / 2 + 0.22;
  upperBeak.position.set(0, -0.04, 0.57);
  headGroup.add(upperBeak);

  const lowerBeakPivot = new THREE.Group();
  lowerBeakPivot.position.set(0, -0.1, 0.46);
  const lowerBeak = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), darkGoldMat);
  lowerBeak.scale.set(1.0, 0.65, 1.15);
  lowerBeak.position.set(0, -0.02, 0.05);
  lowerBeakPivot.add(lowerBeak);
  headGroup.add(lowerBeakPivot);

  // Jaunty Scholar Cap (Graduation Mortarboard)
  const capGroup = new THREE.Group();
  capGroup.position.set(0.04, 0.48, -0.02);
  capGroup.rotation.z = -0.14;
  capGroup.rotation.x = -0.08;

  const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.16, 20), capDarkMat);
  capGroup.add(capBase);

  const capBoard = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.055, 0.74), capDarkMat);
  capBoard.position.y = 0.1;
  capBoard.rotation.y = Math.PI / 4;
  capGroup.add(capBoard);

  const capTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), goldMat);
  capTrim.position.y = 0.14;
  capGroup.add(capTrim);

  // Swaying Golden Tassel
  const tasselPivot = new THREE.Group();
  tasselPivot.position.set(0.38, 0.11, 0.08);
  const tasselCord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8), goldMat);
  tasselCord.position.y = -0.14;
  tasselPivot.add(tasselCord);
  const tasselEnd = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 8), goldMat);
  tasselEnd.position.y = -0.3;
  tasselPivot.add(tasselEnd);
  capGroup.add(tasselPivot);

  headGroup.add(capGroup);

  // Celebration Sparkle Stars (hidden unless happy/celebrate/tapped)
  const sparklesGroup = new THREE.Group();
  const sparkles: ThreeTypes.Mesh[] = [];
  const sparkleGeo = new THREE.OctahedronGeometry(0.08, 0);
  for (let i = 0; i < 6; i++) {
    const mat = i % 2 === 0 ? goldMat : neonCrest;
    const star = new THREE.Mesh(sparkleGeo, mat);
    star.visible = false;
    sparklesGroup.add(star);
    sparkles.push(star);
  }
  root.add(sparklesGroup);

  return {
    root,
    character,
    torsoGroup,
    tailPivot,
    scarfTailPivot,
    headGroup,
    crestPivot,
    capGroup,
    tasselPivot,
    leftWingPivot,
    rightWingPivot,
    leftFoot,
    rightFoot,
    leftEye,
    rightEye,
    leftBrow,
    rightBrow,
    lowerBeakPivot,
    shadowDisc,
    sparkles,
  };
}

export default function Mascot3D({
  mood = 'idle',
  size = 'md',
  interactive = true,
  showBubble = false,
  message,
  listenGlobal = false,
  variant = 'light',
  className = '',
}: Mascot3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeMood, setActiveMood] = useState<MascotMood>(mood);
  const [bubbleText, setBubbleText] = useState<string | undefined>(message);
  const [tipIndex, setTipIndex] = useState(0);
  const [webglReady, setWebglReady] = useState(false);

  const moodRef = useRef<MascotMood>(activeMood);
  moodRef.current = activeMood;

  // Timeline refs for tap anticipation/jump/wave & beak chirp
  const tapAgeRef = useRef<number>(-1);
  const speakTimeRef = useRef<number>(0);

  // Sync prop changes
  useEffect(() => {
    setActiveMood(mood);
    if (mood === 'happy' || mood === 'celebrate' || mood === 'encourage') {
      speakTimeRef.current = 0.65;
    }
  }, [mood]);

  useEffect(() => {
    if (message !== undefined) {
      setBubbleText(message);
      speakTimeRef.current = 0.6;
    }
  }, [message]);

  // Optional global event listener
  useEffect(() => {
    if (!listenGlobal) return;
    let resetTimer: number | undefined;
    const unsub = onMascotMood((detail) => {
      setActiveMood(detail.mood);
      if (detail.message) {
        setBubbleText(detail.message);
        speakTimeRef.current = 0.65;
      }
      if (resetTimer) window.clearTimeout(resetTimer);
      if (detail.durationMs && detail.durationMs > 0) {
        resetTimer = window.setTimeout(() => {
          setActiveMood('idle');
        }, detail.durationMs);
      }
    });
    return () => {
      unsub();
      if (resetTimer) window.clearTimeout(resetTimer);
    };
  }, [listenGlobal]);

  // Three.js scene lifecycle (dynamically imported to keep initial bundle lean)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      const THREE = await import('three');
      if (cancelled || !containerRef.current) return;

      const px = SIZE_PX[size];
      const canvasW = size === 'lg' ? Math.round(px * 1.6) : px;
      const canvasH = px;
      let renderer: ThreeTypes.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: 'low-power',
        });
      } catch {
        return;
      }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(canvasW, canvasH);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);
      setWebglReady(true);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, canvasW / canvasH, 0.1, 20);
      camera.position.set(0, 0.25, 4.35);
      camera.lookAt(0, 0.1, 0);

      // Three-point warm & emerald lighting
      const hemiLight = new THREE.HemisphereLight(0xffffff, 0xbbf7d0, 1.15);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfffdf5, 1.4);
      keyLight.position.set(2.5, 4, 3.5);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x4ade80, 0.75);
      rimLight.position.set(-3, 2, -2);
      scene.add(rimLight);

      const rig = buildKobiRig(THREE);
      scene.add(rig.root);

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const pointer = { x: 0, y: 0, active: false };
      const onPointerMove = (e: PointerEvent) => {
        if (!interactive) return;
        const rect = container.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        pointer.x = THREE.MathUtils.clamp((e.clientX - cx) / 360, -1, 1);
        pointer.y = THREE.MathUtils.clamp((e.clientY - cy) / 360, -1, 1);
        pointer.active = true;
      };

      if (interactive && !prefersReducedMotion) {
        window.addEventListener('pointermove', onPointerMove, { passive: true });
      }

      // Damped springs for weighty, frame-rate independent motion
      const springs = {
        bodyX: createSpring(0),
        bodyY: createSpring(0),
        bodyZ: createSpring(0),
        bodyRotY: createSpring(0),
        bodyRotZ: createSpring(0),
        scaleY: createSpring(1),
        scaleXZ: createSpring(1),
        headX: createSpring(0),
        headY: createSpring(0),
        headZ: createSpring(0),
        leftWingZ: createSpring(0.08),
        leftWingX: createSpring(0),
        rightWingZ: createSpring(-0.08),
        rightWingX: createSpring(0),
        capLift: createSpring(0),
        tasselZ: createSpring(0),
        scarfZ: createSpring(0),
        leftBrowY: createSpring(0.23),
        rightBrowY: createSpring(0.23),
        leftBrowZ: createSpring(Math.PI / 2 - 0.12),
        rightBrowZ: createSpring(Math.PI / 2 + 0.12),
        beakOpen: createSpring(0),
      };

      let rafId = 0;
      const clock = new THREE.Clock();
      let elapsed = 0;
      let nextBlink = 2.4;
      let nextSaccade = 3.2;
      const saccade = { x: 0, y: 0 };

      // Periodic stroll state (walks sideways >=4cm & flaps wings every ~8s)
      let nextStroll = 2.0;
      let strollEnd = 0;
      let strollTargetX = 0;
      let strollDir = 1;

      const renderFrame = (dt: number) => {
        elapsed += dt;
        const t = elapsed;
        const currentMood = moodRef.current;

        // Advance tap jump/wave timeline (0..0.78s)
        let tapOffsetY = 0;
        let tapScaleY = 1;
        let tapScaleXZ = 1;
        let tapWaving = false;
        if (tapAgeRef.current >= 0) {
          tapAgeRef.current += dt;
          const age = tapAgeRef.current;
          if (age < 0.12) {
            const p = age / 0.12;
            tapOffsetY = -0.08 * Math.sin(p * Math.PI * 0.5);
            tapScaleY = 1 - 0.14 * p;
            tapScaleXZ = 1 + 0.1 * p;
          } else if (age < 0.48) {
            const p = (age - 0.12) / 0.36;
            tapOffsetY = Math.sin(p * Math.PI) * 0.34;
            const stretch = Math.sin(p * Math.PI) * 0.13;
            tapScaleY = 1 + stretch;
            tapScaleXZ = 1 - stretch * 0.65;
            tapWaving = true;
          } else if (age < 0.66) {
            const p = (age - 0.48) / 0.18;
            const sq = Math.sin(p * Math.PI) * 0.11;
            tapScaleY = 1 - sq;
            tapScaleXZ = 1 + sq * 0.75;
            tapWaving = true;
          } else if (age > 0.78) {
            tapAgeRef.current = -1;
          }
        }

        if (t > nextSaccade) {
          saccade.x = (Math.random() - 0.5) * 0.045;
          saccade.y = (Math.random() - 0.5) * 0.025;
          nextSaccade = t + 2.2 + Math.random() * 2.8;
        }

        // Trigger periodic sideways stroll when idle
        if (currentMood === 'idle' && tapAgeRef.current < 0) {
          if (t >= nextStroll && t > strollEnd) {
            strollDir = strollTargetX >= 0 ? -1 : 1;
            strollTargetX = strollDir * (size === 'lg' ? 0.72 : 0.28);
            strollEnd = t + 2.4;
            nextStroll = t + 8.5;
          }
        }
        const isStrolling = currentMood === 'idle' && t < strollEnd && tapAgeRef.current < 0;

        let targetX = currentMood === 'idle' ? strollTargetX : 0;
        let targetZ = 0;
        let targetY = Math.sin(t * 2.3) * 0.04;
        let targetBodyRotY = pointer.x * 0.14;
        let targetBodyRotZ = 0;
        let targetScaleY = 1;
        let targetScaleXZ = 1;
        let targetHeadY = pointer.x * 0.42;
        let targetHeadX = pointer.y * 0.24;
        let targetHeadZ = Math.sin(t * 1.1) * 0.03;

        let targetLeftWingZ = 0.08 + Math.sin(t * 2.3) * 0.04;
        let targetLeftWingX = 0;
        let targetRightWingZ = -0.08 - Math.sin(t * 2.3) * 0.04;
        let targetRightWingX = 0;

        if (isStrolling) {
          const stepPhase = t * 11;
          targetY += Math.abs(Math.sin(stepPhase)) * 0.07;
          targetBodyRotZ = Math.sin(stepPhase) * 0.07;
          targetBodyRotY = strollDir * 0.35 + pointer.x * 0.08;
          // Brisk wing flaps while walking sideways
          targetLeftWingZ = 0.85 + Math.sin(t * 16) * 0.35;
          targetRightWingZ = -0.85 - Math.sin(t * 16) * 0.35;
          targetLeftWingX = -0.25;
          targetRightWingX = -0.25;
        }

        let targetLeftBrowY = 0.23;
        let targetRightBrowY = 0.23;
        let targetLeftBrowZ = Math.PI / 2 - 0.12;
        let targetRightBrowZ = Math.PI / 2 + 0.12;

        let showSparkles = tapAgeRef.current >= 0.1 && tapAgeRef.current < 0.75;
        let happyEyeSquint = false;

        if (currentMood === 'thinking') {
          targetHeadZ = 0.24;
          targetHeadX = -0.1;
          targetHeadY = pointer.x * 0.25 + 0.12;
          targetRightWingZ = -0.62;
          targetRightWingX = -0.55;
          targetLeftWingZ = 0.12;
          targetRightBrowY = 0.275;
          targetLeftBrowY = 0.215;
          targetRightBrowZ = Math.PI / 2 + 0.24;
          targetLeftBrowZ = Math.PI / 2 - 0.04;
          targetY = Math.sin(t * 1.5) * 0.025;
        } else if (currentMood === 'happy') {
          const hopPhase = (t * 2.4) % 1;
          const hopSin = Math.sin(hopPhase * Math.PI);
          targetY = hopSin * 0.18;
          targetScaleY = 1 + (hopSin - 0.35) * 0.12;
          targetScaleXZ = 1 - (hopSin - 0.35) * 0.08;
          targetLeftWingZ = 0.68 + Math.sin(t * 14) * 0.3;
          targetRightWingZ = -0.68 - Math.sin(t * 14) * 0.3;
          targetLeftWingX = -0.18;
          targetRightWingX = -0.18;
          targetLeftBrowY = 0.27;
          targetRightBrowY = 0.27;
          targetLeftBrowZ = Math.PI / 2 - 0.22;
          targetRightBrowZ = Math.PI / 2 + 0.22;
          showSparkles = true;
          happyEyeSquint = true;
        } else if (currentMood === 'encourage') {
          targetHeadX = 0.12 + Math.sin(t * 4.2) * 0.13;
          targetHeadZ = -0.09;
          targetLeftWingZ = 0.26;
          targetRightWingZ = -0.26;
          targetLeftWingX = -0.22;
          targetRightWingX = -0.22;
          targetLeftBrowY = 0.255;
          targetRightBrowY = 0.255;
          targetLeftBrowZ = Math.PI / 2 + 0.16;
          targetRightBrowZ = Math.PI / 2 - 0.16;
        } else if (currentMood === 'celebrate') {
          const hopPhase = (t * 2.8) % 1;
          const hopSin = Math.sin(hopPhase * Math.PI);
          targetY = hopSin * 0.26;
          targetScaleY = 1 + (hopSin - 0.35) * 0.16;
          targetScaleXZ = 1 - (hopSin - 0.35) * 0.1;
          targetBodyRotY = Math.sin(t * 4.2) * 0.42;
          targetLeftWingZ = 0.92 + Math.sin(t * 16) * 0.36;
          targetRightWingZ = -0.92 - Math.sin(t * 16) * 0.36;
          targetLeftWingX = -0.25;
          targetRightWingX = -0.25;
          targetLeftBrowY = 0.28;
          targetRightBrowY = 0.28;
          targetLeftBrowZ = Math.PI / 2 - 0.25;
          targetRightBrowZ = Math.PI / 2 + 0.25;
          showSparkles = true;
          happyEyeSquint = true;
        }

        if (tapAgeRef.current >= 0) {
          targetY += tapOffsetY;
          targetScaleY *= tapScaleY;
          targetScaleXZ *= tapScaleXZ;
          if (tapWaving) {
            targetRightWingZ = -1.15 + Math.sin(t * 22) * 0.32;
            targetRightWingX = -0.35;
            targetLeftWingZ = 0.45;
            happyEyeSquint = true;
          }
        }

        let targetBeakOpen = 0;
        if (speakTimeRef.current > 0) {
          speakTimeRef.current = Math.max(0, speakTimeRef.current - dt);
          targetBeakOpen = Math.max(0, Math.sin(t * 24)) * 0.36;
        } else if (currentMood === 'celebrate') {
          targetBeakOpen = Math.max(0, Math.sin(t * 10)) * 0.24;
        }

        const bodyX = stepSpring(springs.bodyX, targetX, 55, 10, dt);
        const bodyY = stepSpring(springs.bodyY, targetY, 170, 14, dt);
        const bodyZ = stepSpring(springs.bodyZ, targetZ, 50, 10, dt);
        const bodyRotY = stepSpring(springs.bodyRotY, targetBodyRotY, 110, 12, dt);
        const bodyRotZ = stepSpring(springs.bodyRotZ, targetBodyRotZ, 150, 13, dt);
        const scaleY = stepSpring(springs.scaleY, targetScaleY, 210, 15, dt);
        const scaleXZ = stepSpring(springs.scaleXZ, targetScaleXZ, 210, 15, dt);

        const headX = stepSpring(springs.headX, targetHeadX, 130, 13, dt);
        const headY = stepSpring(springs.headY, targetHeadY, 130, 13, dt);
        const headZ = stepSpring(springs.headZ, targetHeadZ, 130, 13, dt);

        const leftWingZ = stepSpring(springs.leftWingZ, targetLeftWingZ, 190, 13, dt);
        const leftWingX = stepSpring(springs.leftWingX, targetLeftWingX, 160, 13, dt);
        const rightWingZ = stepSpring(springs.rightWingZ, targetRightWingZ, 190, 13, dt);
        const rightWingX = stepSpring(springs.rightWingX, targetRightWingX, 160, 13, dt);

        const capTargetLift = THREE.MathUtils.clamp(-springs.bodyY.velocity * 0.045, -0.02, 0.12);
        const capLift = stepSpring(springs.capLift, capTargetLift, 140, 10, dt);

        const tasselTargetZ =
          Math.sin(t * 2.8) * 0.11 -
          springs.headY.velocity * 0.12 -
          springs.bodyY.velocity * 0.14;
        const tasselZ = stepSpring(springs.tasselZ, tasselTargetZ, 120, 7, dt);

        const scarfTargetZ =
          Math.sin(t * 2.4 + 0.6) * 0.07 -
          springs.bodyRotY.velocity * 0.12 -
          springs.bodyY.velocity * 0.1;
        const scarfZ = stepSpring(springs.scarfZ, scarfTargetZ, 110, 8, dt);

        const leftBrowY = stepSpring(springs.leftBrowY, targetLeftBrowY, 150, 14, dt);
        const rightBrowY = stepSpring(springs.rightBrowY, targetRightBrowY, 150, 14, dt);
        const leftBrowZ = stepSpring(springs.leftBrowZ, targetLeftBrowZ, 150, 14, dt);
        const rightBrowZ = stepSpring(springs.rightBrowZ, targetRightBrowZ, 150, 14, dt);
        const beakOpen = stepSpring(springs.beakOpen, targetBeakOpen, 260, 16, dt);

        rig.character.position.set(bodyX, bodyY, bodyZ);
        rig.character.rotation.y = bodyRotY;
        rig.character.rotation.z = bodyRotZ;
        rig.character.scale.set(scaleXZ, scaleY, scaleXZ);

        const breathe = 1 + Math.sin(t * 2.5) * 0.022;
        rig.torsoGroup.scale.set(breathe, 1 / Math.sqrt(breathe), breathe);

        rig.headGroup.rotation.set(headX, headY, headZ);

        rig.leftWingPivot.rotation.set(leftWingX, 0, leftWingZ);
        rig.rightWingPivot.rotation.set(rightWingX, 0, rightWingZ);

        rig.capGroup.position.y = 0.48 + capLift;
        rig.capGroup.rotation.z = -0.14 - capLift * 0.6;
        rig.tasselPivot.rotation.z = tasselZ;
        rig.scarfTailPivot.rotation.z = scarfZ;
        rig.crestPivot.rotation.z = -springs.headZ.velocity * 0.08 + Math.sin(t * 3.1) * 0.04;
        rig.tailPivot.rotation.y =
          currentMood === 'happy' || currentMood === 'celebrate'
            ? Math.sin(t * 14) * 0.25
            : Math.sin(t * 2.2) * 0.06;
        rig.tailPivot.rotation.x = THREE.MathUtils.clamp(-springs.bodyY.velocity * 0.15, -0.25, 0.25);

        // Alternating foot steps when strolling, or airborne tuck when jumping
        if (isStrolling) {
          const stepPhase = t * 11;
          const leftLift = Math.max(0, Math.sin(stepPhase));
          const rightLift = Math.max(0, -Math.sin(stepPhase));
          rig.leftFoot.position.set(-0.24, -0.95 + leftLift * 0.11, 0.12 + Math.cos(stepPhase) * 0.14);
          rig.rightFoot.position.set(0.24, -0.95 + rightLift * 0.11, 0.12 - Math.cos(stepPhase) * 0.14);
          rig.leftFoot.rotation.x = -Math.cos(stepPhase) * 0.35;
          rig.rightFoot.rotation.x = Math.cos(stepPhase) * 0.35;
        } else {
          const airborneTuck = THREE.MathUtils.clamp(bodyY * 2.4, 0, 0.55);
          rig.leftFoot.position.set(-0.24, -0.95, 0.12);
          rig.rightFoot.position.set(0.24, -0.95, 0.12);
          rig.leftFoot.rotation.x = airborneTuck + Math.sin(t * 2.3) * 0.04;
          rig.rightFoot.rotation.x = airborneTuck - Math.sin(t * 2.3) * 0.04;
        }

        rig.leftBrow.position.y = leftBrowY;
        rig.rightBrow.position.y = rightBrowY;
        rig.leftBrow.rotation.z = leftBrowZ;
        rig.rightBrow.rotation.z = rightBrowZ;
        rig.lowerBeakPivot.rotation.x = beakOpen;

        const shadowScale = Math.max(0.65, 1 - bodyY * 0.85);
        rig.shadowDisc.position.set(bodyX, -1.08, bodyZ);
        rig.shadowDisc.scale.set(shadowScale, shadowScale, 1);

        let eyeScaleY = happyEyeSquint ? 0.82 : 1;
        let eyeScaleX = happyEyeSquint ? 1.12 : 1;
        if (t > nextBlink) {
          const blinkPhase = (t - nextBlink) / 0.13;
          if (blinkPhase < 1) {
            eyeScaleY = Math.max(0.1, Math.abs(Math.cos(blinkPhase * Math.PI)));
          } else {
            nextBlink = t + 2.6 + Math.random() * 2.6;
          }
        }
        rig.leftEye.scale.set(eyeScaleX, eyeScaleY, 1);
        rig.rightEye.scale.set(eyeScaleX, eyeScaleY, 1);
        const glanceX = pointer.active ? 0 : saccade.x;
        const glanceY = currentMood === 'thinking' ? 0.025 : pointer.active ? 0 : saccade.y;
        rig.leftEye.position.set(-0.22 + glanceX, 0.06 + glanceY, 0.45);
        rig.rightEye.position.set(0.22 + glanceX, 0.06 + glanceY, 0.45);

        rig.sparkles.forEach((star, idx) => {
          star.visible = showSparkles;
          if (showSparkles) {
            const angle = t * 2.8 + (idx * Math.PI * 2) / rig.sparkles.length;
            const radius = 1.05 + Math.sin(t * 4.5 + idx) * 0.12;
            star.position.set(
              Math.cos(angle) * radius,
              0.35 + Math.sin(t * 3.8 + idx) * 0.45,
              Math.sin(angle) * 0.45
            );
            star.rotation.x = t * 3.2 + idx;
            star.rotation.y = t * 2.6;
          }
        });

        renderer.render(scene, camera);
      };

      if (prefersReducedMotion) {
        renderFrame(0.016);
      } else {
        const animate = () => {
          const dt = Math.min(clock.getDelta(), 0.05);
          renderFrame(dt || 0.016);
          rafId = window.requestAnimationFrame(animate);
        };
        rafId = window.requestAnimationFrame(animate);
      }

      cleanup = () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        window.removeEventListener('pointermove', onPointerMove);
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose());
            } else {
              obj.material.dispose();
            }
          }
        });
        renderer.dispose();
      };
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [size, interactive]);

  function handleTap() {
    if (!interactive) return;
    tapAgeRef.current = 0;
    speakTimeRef.current = 0.7;
    if (showBubble) {
      const nextIdx = (tipIndex + 1) % NCEE_STUDY_TIPS.length;
      setTipIndex(nextIdx);
      setBubbleText(NCEE_STUDY_TIPS[nextIdx]);
    }
  }

  const px = SIZE_PX[size];
  const widthPx = size === 'lg' ? Math.round(px * 1.6) : px;
  const bubbleClasses =
    variant === 'dark'
      ? 'bg-brand-forest text-white'
      : 'bg-white text-slate-800 shadow-sm';

  return (
    <div class={`inline-flex flex-col items-center select-none ${className}`}>
      {showBubble && bubbleText && (
        <div
          class={`mb-2 max-w-[260px] rounded-xl px-3.5 py-2 text-xs font-semibold leading-snug text-center transition-all ${bubbleClasses}`}
          role="status"
          aria-live="polite"
        >
          {bubbleText}
        </div>
      )}

      <button
        type="button"
        onClick={handleTap}
        disabled={!interactive}
        aria-label="Kobi the Scholarly Eagle — tap for an NCEE study tip"
        title={interactive ? 'Tap Kobi for a study tip!' : 'Kobi the Scholarly Eagle'}
        style={{ width: `${widthPx}px`, height: `${px}px` }}
        class={`relative flex items-center justify-center rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
          interactive ? 'cursor-pointer' : 'cursor-default'
        }`}
      >
        {!webglReady && (
          <svg
            viewBox="0 0 120 120"
            class="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <circle cx="60" cy="68" r="34" fill="#123524" />
            <circle cx="60" cy="40" r="24" fill="#F8FAFC" />
            <polygon points="36,24 60,14 84,24 60,34" fill="#0B2117" />
            <circle cx="51" cy="39" r="5" fill="#0A1912" />
            <circle cx="69" cy="39" r="5" fill="#0A1912" />
            <polygon points="55,46 65,46 60,55" fill="#F59E0B" />
            <rect x="42" y="56" width="36" height="8" rx="4" fill="#16A34A" />
          </svg>
        )}
        <div ref={containerRef} style={{ width: `${widthPx}px`, height: `${px}px` }} />
      </button>
    </div>
  );
}
