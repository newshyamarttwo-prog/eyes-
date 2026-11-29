import { buildUniqueOptions, makeNumericQuestion, mulberry32, randInt } from './prng';
import type { QuizQuestion } from './types';

interface ConceptItem {
  chapter: string;
  difficulty: 'Board' | 'Standard' | 'Competitive';
  prompt: string;
  correct: string;
  distractors: [string, string, string];
  explanation: string;
}

const PHYSICS_CONCEPTS: readonly ConceptItem[] = [
  {
    chapter: 'Electrostatics',
    difficulty: 'Board',
    prompt: 'What is the SI unit of electric flux?',
    correct: 'N·m²/C',
    distractors: ['N·C/m²', 'J/C', 'V/m'],
    explanation: 'Electric flux Φ = E · A has SI unit (N/C) × m² = N·m²/C (also equivalent to V·m).',
  },
  {
    chapter: 'Electrostatics',
    difficulty: 'Board',
    prompt: 'Two electric field lines never intersect each other because:',
    correct: 'At the point of intersection, the electric field would have two directions simultaneously',
    distractors: [
      'Electric charges repel along curved lines only',
      'Electric field inside a conductor is always infinite',
      'Potential is zero everywhere along field lines',
    ],
    explanation: 'The tangent to an electric field line gives the unique direction of net electric field E at that point.',
  },
  {
    chapter: 'Electrostatics',
    difficulty: 'Standard',
    prompt: 'According to Gauss’s Law, the net electric flux through a closed Gaussian surface depends only on:',
    correct: 'The net charge enclosed inside the closed surface',
    distractors: [
      'The radius and shape of the closed surface',
      'Charges located outside the closed surface',
      'The velocity of test charges on the boundary',
    ],
    explanation: 'Gauss’s Law states Φ = ∮ E · dA = q_enclosed / ε₀, independent of surface shape or external charges.',
  },
  {
    chapter: 'Capacitance',
    difficulty: 'Board',
    prompt: 'If a dielectric slab of constant K is inserted between the plates of an isolated charged capacitor, its capacitance:',
    correct: 'Increases by a factor of K',
    distractors: [
      'Decreases by a factor of K',
      'Remains completely unchanged',
      'Drops to zero immediately',
    ],
    explanation: 'C = K ε₀ A / d, so inserting a dielectric of constant K multiplies capacitance by K.',
  },
  {
    chapter: 'Current Electricity',
    difficulty: 'Board',
    prompt: 'Kirchhoff’s Junction Rule (First Law) is a direct consequence of conservation of:',
    correct: 'Electric charge',
    distractors: ['Mechanical energy', 'Linear momentum', 'Magnetic flux'],
    explanation: 'Total current entering a junction equals total current leaving it, conserving electric charge.',
  },
  {
    chapter: 'Current Electricity',
    difficulty: 'Standard',
    prompt: 'Kirchhoff’s Loop Rule (Second Law) is based on conservation of:',
    correct: 'Energy',
    distractors: ['Charge', 'Angular momentum', 'Mass'],
    explanation: 'The algebraic sum of potential changes around any closed loop is zero because electrostatic fields are conservative (energy conservation).',
  },
  {
    chapter: 'Current Electricity',
    difficulty: 'Standard',
    prompt: 'Which material has a negative temperature coefficient of resistivity (resistivity decreases as temperature rises)?',
    correct: 'Silicon (semiconductor)',
    distractors: ['Copper', 'Nichrome', 'Silver'],
    explanation: 'In semiconductors like Silicon and Germanium, rising temperature frees exponentially more charge carriers, lowering resistivity.',
  },
  {
    chapter: 'Magnetism',
    difficulty: 'Board',
    prompt: 'The work done by a purely magnetic Lorentz force F = q(v × B) on a moving charged particle is always:',
    correct: 'Zero',
    distractors: ['qvB', 'mv²/r', 'Infinite'],
    explanation: 'The magnetic force q(v × B) is always perpendicular to instantaneous velocity v, so F · v = 0 and work done is zero.',
  },
  {
    chapter: 'Magnetism',
    difficulty: 'Standard',
    prompt: 'To convert a moving-coil galvanometer into an ammeter, we connect:',
    correct: 'A low-resistance shunt in parallel',
    distractors: [
      'A high-resistance resistor in series',
      'A high-resistance shunt in parallel',
      'A capacitor in series',
    ],
    explanation: 'A low resistance in parallel bypasses most current and keeps the ammeter’s total resistance very small.',
  },
  {
    chapter: 'Magnetism',
    difficulty: 'Competitive',
    prompt: 'Which type of magnetic material is weakly repelled by a magnet and has small negative magnetic susceptibility χ?',
    correct: 'Diamagnetic',
    distractors: ['Paramagnetic', 'Ferromagnetic', 'Ferrimagnetic'],
    explanation: 'Diamagnetic substances (e.g., Bi, Cu, water) have χ < 0 and move from stronger to weaker magnetic field regions.',
  },
  {
    chapter: 'EMI & AC',
    difficulty: 'Board',
    prompt: 'Lenz’s Law gives the polarity of induced EMF and is a direct statement of conservation of:',
    correct: 'Energy',
    distractors: ['Electric charge', 'Linear momentum', 'Torque'],
    explanation: 'Induced current opposes the change in magnetic flux producing it, requiring mechanical work to be converted into electrical energy.',
  },
  {
    chapter: 'EMI & AC',
    difficulty: 'Standard',
    prompt: 'At resonance in a series LCR AC circuit, the phase difference between voltage and current is:',
    correct: '0° (in phase, purely resistive)',
    distractors: ['90° (current leads)', '90° (voltage leads)', '180°'],
    explanation: 'At resonance X_L = X_C, so impedance Z = R and tan φ = (X_L − X_C)/R = 0, giving φ = 0°.',
  },
  {
    chapter: 'EMI & AC',
    difficulty: 'Standard',
    prompt: 'In an ideal AC circuit containing only a pure inductor or pure capacitor, the average power consumed over a full cycle is:',
    correct: 'Zero (wattless current)',
    distractors: ['V_rms × I_rms', 'I² X_L', '½ V₀ I₀'],
    explanation: 'P_avg = V_rms I_rms cos φ. Since φ = 90°, cos 90° = 0 and average power dissipated is zero.',
  },
  {
    chapter: 'Electromagnetic Waves',
    difficulty: 'Board',
    prompt: 'Which electromagnetic wave has the shortest wavelength and highest frequency?',
    correct: 'Gamma rays',
    distractors: ['X-rays', 'Ultraviolet rays', 'Microwaves'],
    explanation: 'Across the EM spectrum, gamma rays have wavelengths below 10⁻¹² m and the highest photon energies.',
  },
  {
    chapter: 'Ray & Wave Optics',
    difficulty: 'Board',
    prompt: 'Optical fibers transmit light signals over long distances using the phenomenon of:',
    correct: 'Total internal reflection (TIR)',
    distractors: ['Diffraction', 'Polarization', 'Dispersion'],
    explanation: 'Light entering the higher-index core hits the core-cladding interface above the critical angle and undergoes TIR.',
  },
  {
    chapter: 'Ray & Wave Optics',
    difficulty: 'Standard',
    prompt: 'Polarization proves that light waves are:',
    correct: 'Transverse electromagnetic waves',
    distractors: [
      'Longitudinal compression waves',
      'Purely mechanical sound waves',
      'Stationary matter waves',
    ],
    explanation: 'Only transverse waves can have vibrations restricted to a single plane perpendicular to propagation.',
  },
  {
    chapter: 'Dual Nature & Atoms',
    difficulty: 'Board',
    prompt: 'In the photoelectric effect, the stopping potential depends on the:',
    correct: 'Frequency of incident light and work function of the metal',
    distractors: [
      'Intensity of incident light only',
      'Area of the metal plate only',
      'Distance between lamp and cathode',
    ],
    explanation: 'eV₀ = hν − φ₀. Raising frequency increases kinetic energy and stopping potential; intensity only changes photocurrent.',
  },
  {
    chapter: 'Nuclei',
    difficulty: 'Standard',
    prompt: 'Nuclear forces between two nucleons (p-p, n-n, p-n) inside a nucleus are:',
    correct: 'Strong, short-range, and charge-independent',
    distractors: [
      'Long-range and inverse-square like gravity',
      'Attractive at all distances down to zero',
      'Proportional to electric charge',
    ],
    explanation: 'The strong nuclear force acts over ~1–3 fm and is nearly identical for p-p, n-n, and p-n pairs.',
  },
  {
    chapter: 'Semiconductors',
    difficulty: 'Board',
    prompt: 'Doping pure Silicon with a pentavalent impurity like Phosphorus produces an:',
    correct: 'n-type semiconductor (majority electrons)',
    distractors: [
      'p-type semiconductor (majority holes)',
      'Superconductor at room temperature',
      'Perfect electrical insulator',
    ],
    explanation: 'Pentavalent atoms (Group 15: P, As, Sb) donate a 5th valence electron, making electrons the majority carriers.',
  },
  {
    chapter: 'Semiconductors',
    difficulty: 'Standard',
    prompt: 'A full-wave rectifier using a center-tapped transformer converts 50 Hz AC into pulsating DC with ripple frequency:',
    correct: '100 Hz',
    distractors: ['50 Hz', '25 Hz', '200 Hz'],
    explanation: 'A full-wave rectifier produces two output pulses per AC input cycle, doubling the fundamental ripple frequency to 2f = 100 Hz.',
  },
];

export function generatePhysicsQuestion(globalId: number, localIndex: number): QuizQuestion {
  const rng = mulberry32(localIndex * 2654435761 + 101);
  const templateCount = 15;
  const slot = localIndex % templateCount;

  // Mix curated concepts cleanly every ~200th index so students get rich theory + numericals
  if (localIndex % 180 === 0) {
    const concept = PHYSICS_CONCEPTS[Math.floor(localIndex / 180) % PHYSICS_CONCEPTS.length];
    const { options, correctIndex } = buildUniqueOptions(rng, concept.correct, concept.distractors);
    return {
      id: globalId,
      subject: 'physics',
      chapter: concept.chapter,
      difficulty: concept.difficulty,
      prompt: concept.prompt,
      options,
      correctIndex,
      explanation: concept.explanation,
    };
  }

  switch (slot) {
    case 0: {
      // Coulomb force: F = 9 * q1(uC) * q2(uC) / r^2 (in N -> scaled nicely using mN or N)
      const q1 = randInt(rng, 2, 12);
      const q2 = randInt(rng, 2, 10);
      const r = randInt(rng, 1, 6); // in meters -> let's use mC so answer is clean kN or N!
      // F = 9e9 * (q1*1e-3) * (q2*1e-3) / r^2 = 9000 * q1 * q2 / r^2 N; pick r divisible cleanly or keep 9 * q1 * q2 / r^2 in mN when q is uC
      const q1u = q1 * r;
      const q2u = q2 * r;
      const forceMN = 9 * q1 * q2; // since (9e9 * q1*r*1e-6 * q2*r*1e-6) / r^2 = 9e-3 * q1 * q2 N = 9*q1*q2 mN
      return makeNumericQuestion({
        id: globalId,
        subject: 'physics',
        chapter: 'Electrostatics',
        difficulty: 'Board',
        prompt: `Two point charges q₁ = ${q1u} µC and q₂ = ${q2u} µC are separated by ${r} m in vacuum (k = 9 × 10⁹ N·m²/C²). What is the electrostatic force between them?`,
        correctValue: forceMN,
        unit: 'mN',
        distractorOffsets: [9 * q1, -9 * q2, forceMN],
        explanation: `F = k q₁ q₂ / r² = 9 × 10⁹ × (${q1u} × 10⁻⁶) × (${q2u} × 10⁻⁶) / ${r}² = ${forceMN} × 10⁻³ N = ${forceMN} mN.`,
        rng,
      });
    }
    case 1: {
      // Capacitor energy U = 0.5 * C(uF) * V^2 (in mJ when C*V^2*0.5 * 10^-3)
      const c = randInt(rng, 2, 20) * 2; // even uF
      const v = randInt(rng, 5, 25) * 10; // 50..250 V
      const energyMJ = (0.5 * c * v * v) / 1000;
      return makeNumericQuestion({
        id: globalId,
        subject: 'physics',
        chapter: 'Capacitance',
        difficulty: 'Board',
        prompt: `A ${c} µF capacitor is charged to a potential difference of ${v} V. How much electrostatic energy is stored in it?`,
        correctValue: energyMJ,
        unit: 'mJ',
        decimals: 1,
        distractorOffsets: [energyMJ, -energyMJ * 0.5, 10],
        explanation: `U = ½ C V² = 0.5 × (${c} × 10⁻⁶) × ${v}² = ${energyMJ} mJ.`,
        rng,
      });
    }
    case 2: {
      // Capacitors in series: C1 and C2
      const base = randInt(rng, 1, 15);
      const c1 = base * 3;
      const c2 = base * 6;
      const ceq = base * 2; // (3b * 6b)/(9b) = 2b
      return makeNumericQuestion({
        id: globalId,
        subject: 'physics',
        chapter: 'Capacitance',
        difficulty: 'Standard',
        prompt: `Two capacitors of ${c1} µF and ${c2} µF are connected in series. What is their equivalent capacitance?`,
        correctValue: ceq,
        unit: 'µF',
        distractorOffsets: [c1 + c2 - ceq, base, -base],
        explanation: `For series combination, 1/C_eq = 1/${c1} + 1/${c2} ⇒ C_eq = (${c1} × ${c2}) / (${c1} + ${c2}) = ${ceq} µF.`,
        rng,
      });
    }
    case 3: {
      // Terminal voltage V = E - I*r
      const rInt = randInt(rng, 1, 6);
      const rExt = randInt(rng, 2, 18);
      const current = randInt(rng, 1, 5);
      const emf = current * (rExt + rInt);
      const terminalV = emf - current * rInt;
      return makeNumericQuestion({
        id: globalId,
        subject: 'physics',
        chapter: 'Current Electricity',
        difficulty: 'Board',
        prompt: `A cell of EMF ${emf} V and internal resistance ${rInt} Ω delivers a steady current of ${current} A to an external load. What is the terminal potential difference across the cell?`,
        correctValue: terminalV,
        unit: 'V',
        distractorOffsets: [current * rInt, -current, rInt],
        explanation: `V = E − I·r = ${emf} − (${current} × ${rInt}) = ${terminalV} V.`,
        rng,
      });
    }
    case 4: {
      // Balanced Wheatstone bridge: P/Q = R/S => S = Q*R/P
      const k = randInt(rng, 2, 9);
      const p = randInt(rng, 2, 12);
      const q = p * k;
      const rVal = randInt(rng, 3, 18);
      const sVal = rVal * k;
      return makeNumericQuestion({
        id: globalId,
        subject: 'physics',
        chapter: 'Current Electricity',
        difficulty: 'Standard',
        prompt: `In a balanced Wheatstone bridge, arms P = ${p} Ω, Q = ${q} Ω, and R = ${rVal} Ω. Find the unknown resistance S in the fourth arm.`,
        correctValue: sVal,
        unit: 'Ω',
        distractorOffsets: [k, -rVal, rVal],
        explanation: `Balanced Wheatstone condition: P / Q = R / S ⇒ S = (Q × R) / P = (${q} × ${rVal}) / ${p} = ${sVal} Ω.`,
        rng,
      });
    }
    case 5: {
      // Joule Heating Power P = I^2 * R
      const current = randInt(rng, 2, 10);
      const res = randInt(rng, 2, 25);
      const power = current * current * res;
      return makeNumericQuestion({
        id: globalId,
        subject: 'physics',
        chapter: 'Current Electricity',
        difficulty: 'Board',
        prompt: `A steady current of ${current} A flows through a heating resistor of ${res} Ω. What is the electrical power dissipated as heat?`,
        correctValue: power,
        unit: 'W',
        distractorOffsets: [current * res - power, res * 10, -current * 5],
        explanation: `Power P = I² R = ${current}² × ${res} = ${power} W.`,
        rng,
      });
    }
    case 6: {
      // Magnetic force on straight conductor F = B * I * L * sin(theta)
      const b = randInt(rng, 1, 8); // 0.1 * b T
      const bVal = b * 0.5;
      const current = randInt(rng, 2, 12);
      const len = randInt(rng, 2, 8); // meters
      const angle = rng() > 0.5 ? 30 : 90;
      const sinVal = angle === 30 ? 0.5 : 1;
      const force = bVal * current * len * sinVal;
      return makeNumericQuestion({
        id: globalId,
        subject: 'physics',
        chapter: 'Magnetism',
        difficulty: 'Standard',
        prompt: `A straight wire of length ${len} m carrying ${current} A current is placed at ${angle}° to a uniform magnetic field of ${bVal} T. Find the magnetic force acting on the wire.`,
        correctValue: force,
        unit: 'N',
        decimals: 1,
        distractorOffsets: [force * 0.5, -force * 0.25, current],
        explanation: `F = B I L sin θ = ${bVal} × ${current} × ${len} × sin(${angle}°) = ${force} N.`,
        rng,
      });
    }
    case 7: {
      // Faraday's Law induced EMF: |e| = N * (Phi2 - Phi1) / dt
      const turns = randInt(rng, 10, 80) * 5;
      const dt = randInt(rng, 2, 10);
      const dPhi = randInt(rng, 1, 6) * dt; // in mWb
      const emf = (turns * dPhi) / (dt * 1000);
      return makeNumericQuestion({
        id: globalId,
        subject: 'physics',
        chapter: 'EMI & AC',
        difficulty: 'Board',
        prompt: `Magnetic flux linked with a ${turns}-turn coil changes uniformly by ${dPhi} mWb in ${dt} s. What is the magnitude of induced EMF?`,
        correctValue: emf,
        unit: 'V',
        decimals: 2,
        distractorOffsets: [emf, -emf * 0.5, 0.5],
        explanation: `|ε| = N (ΔΦ / Δt) = ${turns} × (${dPhi} × 10⁻³ / ${dt}) = ${emf} V.`,
        rng,
      });
    }
    case 8: {
      // Transformer turns ratio Vs = Vp * Ns / Np
      const np = randInt(rng, 2, 10) * 50;
      const ratio = randInt(rng, 2, 6);
      const ns = np * ratio;
      const vp = randInt(rng, 10, 40) * 10;
      const vs = vp * ratio;
      return makeNumericQuestion({
        id: globalId,
        subject: 'physics',
        chapter: 'EMI & AC',
        difficulty: 'Board',
        prompt: `An ideal step-up transformer has ${np} primary turns and ${ns} secondary turns. If the primary RMS voltage is ${vp} V, what is the secondary RMS voltage?`,
        correctValue: vs,
        unit: 'V',
        distractorOffsets: [vp / ratio - vs, vp, -vp],
        explanation: `Transformer equation: V_s / V_p = N_s / N_p ⇒ V_s = ${vp} × (${ns} / ${np}) = ${vs} V.`,
        rng,
      });
    }
    case 9: {
      // Thin lens power combination P = P1 + P2 (or 100/f(cm))
      const f1 = randInt(rng, 2, 10) * 10; // +20..+100 cm
      const f2 = -randInt(rng, 2, 10) * 10;
      const p1 = 100 / f1;
      const p2 = 100 / f2;
      const pNet = Number((p1 + p2).toFixed(2));
      return makeNumericQuestion({
        id: globalId,
        subject: 'physics',
        chapter: 'Ray & Wave Optics',
        difficulty: 'Standard',
        prompt: `A convex lens of focal length +${f1} cm is kept in contact with a concave lens of focal length ${f2} cm. What is the net power of the combination?`,
        correctValue: pNet,
        unit: 'D',
        decimals: 2,
        distractorOffsets: [1.5, -1.25, 2.5],
        explanation: `P = P₁ + P₂ = (100/${f1}) + (100/${f2}) = ${pNet} D.`,
        rng,
      });
    }
    case 10: {
      // YDSE fringe width beta = lambda * D / d
      const d = randInt(rng, 1, 4); // mm
      const D = randInt(rng, 1, 3); // m
      const lambdaNm = randInt(rng, 4, 8) * 100; // 400..800 nm
      // beta in mm = (lambdaNm * 1e-9 * D) / (d * 1e-3) * 1e3 = (lambdaNm * D / d) * 1e-3 mm
      const betaMm = (lambdaNm * D) / (d * 1000);
      return makeNumericQuestion({
        id: globalId,
        subject: 'physics',
        chapter: 'Ray & Wave Optics',
        difficulty: 'Competitive',
        prompt: `In Young’s double-slit experiment, slit separation d = ${d} mm, screen distance D = ${D} m, and light wavelength λ = ${lambdaNm} nm. What is the fringe width?`,
        correctValue: betaMm,
        unit: 'mm',
        decimals: 2,
        distractorOffsets: [0.2, 0.45, 0.8],
        explanation: `β = λD / d = (${lambdaNm} × 10⁻⁹ × ${D}) / (${d} × 10⁻³) = ${betaMm.toFixed(2)} mm.`,
        rng,
      });
    }
    case 11: {
      // Photoelectric effect: K_max = E_photon - phi
      const cleanLambdas = [2000, 2480, 3100, 4000, 4960, 6200];
      const lam = cleanLambdas[randInt(rng, 0, cleanLambdas.length - 1)];
      const ePhoton = 12400 / lam;
      const phi = Number((randInt(rng, 10, Math.floor((ePhoton - 0.5) * 10)) / 10).toFixed(1));
      const kMax = Number((ePhoton - phi).toFixed(1));
      return makeNumericQuestion({
        id: globalId,
        subject: 'physics',
        chapter: 'Dual Nature & Atoms',
        difficulty: 'Standard',
        prompt: `Light of wavelength ${lam} Å falls on a metal surface of work function ${phi} eV (hc ≈ 12400 eV·Å). What is the maximum kinetic energy of emitted photoelectrons?`,
        correctValue: kMax,
        unit: 'eV',
        decimals: 1,
        distractorOffsets: [phi, 1.0, -0.8],
        explanation: `Photon energy E = 12400 / ${lam} = ${ePhoton.toFixed(1)} eV. By Einstein’s equation, K_max = E − φ₀ = ${ePhoton.toFixed(1)} − ${phi} = ${kMax} eV.`,
        rng,
      });
    }
    case 12: {
      // Bohr Atom energy level E_n = -13.6 / n^2 eV or energy difference
      const n = randInt(rng, 1, 4);
      const energy = Number((-13.6 / (n * n)).toFixed(2));
      return makeNumericQuestion({
        id: globalId,
        subject: 'physics',
        chapter: 'Dual Nature & Atoms',
        difficulty: 'Board',
        prompt: `According to Bohr’s model, what is the total energy of an electron in the n = ${n} orbit of a Hydrogen atom?`,
        correctValue: energy,
        unit: 'eV',
        decimals: 2,
        distractorOffsets: [-energy * 2, 3.4, -2.5],
        explanation: `E_n = −13.6 / n² eV. For n = ${n}, E_${n} = −13.6 / ${n * n} = ${energy} eV.`,
        rng,
      });
    }
    case 13: {
      // Radioactive Half-life N = N0 * (1/2)^k
      const halfLife = randInt(rng, 2, 12);
      const cycles = randInt(rng, 2, 5);
      const totalTime = halfLife * cycles;
      const denom = Math.pow(2, cycles);
      const n0 = denom * randInt(rng, 2, 15);
      const remaining = n0 / denom;
      return makeNumericQuestion({
        id: globalId,
        subject: 'physics',
        chapter: 'Nuclei',
        difficulty: 'Standard',
        prompt: `A radioactive sample initially has ${n0} mg of undecayed nuclei with a half-life of ${halfLife} days. How much remains undecayed after ${totalTime} days?`,
        correctValue: remaining,
        unit: 'mg',
        distractorOffsets: [remaining, -remaining * 0.5, remaining * 3],
        explanation: `Number of half-lives n = ${totalTime} / ${halfLife} = ${cycles}. N = N₀ / 2^${cycles} = ${n0} / ${denom} = ${remaining} mg.`,
        rng,
      });
    }
    default: {
      // Logic gate truth evaluation (AND, OR, NAND, NOR, XOR)
      const gates = ['AND', 'OR', 'NAND', 'NOR', 'XOR'] as const;
      const gate = gates[randInt(rng, 0, gates.length - 1)];
      const a = randInt(rng, 0, 1);
      const b = randInt(rng, 0, 1);
      let out = 0;
      if (gate === 'AND') out = a & b;
      if (gate === 'OR') out = a | b;
      if (gate === 'NAND') out = (a & b) ^ 1;
      if (gate === 'NOR') out = (a | b) ^ 1;
      if (gate === 'XOR') out = a ^ b;

      const { options, correctIndex } = buildUniqueOptions(rng, `${out}`, [
        `${out ^ 1}`,
        'High-Impedance (Hi-Z)',
        'Oscillating',
      ]);
      return {
        id: globalId,
        subject: 'physics',
        chapter: 'Semiconductors',
        difficulty: 'Board',
        prompt: `A 2-input ${gate} logic gate receives inputs A = ${a} and B = ${b}. What is its digital output Y?`,
        options,
        correctIndex,
        explanation: `For a ${gate} gate with A = ${a} and B = ${b}, Boolean evaluation gives Y = ${out}.`,
      };
    }
  }
}
