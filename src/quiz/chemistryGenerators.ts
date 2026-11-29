import { buildUniqueOptions, makeNumericQuestion, mulberry32, pickOne, randInt } from './prng';
import type { QuizQuestion } from './types';

interface ConceptItem {
  chapter: string;
  difficulty: 'Board' | 'Standard' | 'Competitive';
  prompt: string;
  correct: string;
  distractors: [string, string, string];
  explanation: string;
}

const CHEMISTRY_CONCEPTS: readonly ConceptItem[] = [
  {
    chapter: 'Solutions',
    difficulty: 'Board',
    prompt: 'Which concentration term is completely independent of temperature?',
    correct: 'Molality (m)',
    distractors: ['Molarity (M)', 'Normality (N)', 'Volume percentage (% v/v)'],
    explanation: 'Molality depends only on mass of solvent (kg), which does not expand or contract with temperature.',
  },
  {
    chapter: 'Solutions',
    difficulty: 'Standard',
    prompt: 'Solutions that obey Raoult’s Law over the entire range of concentration with ΔH_mix = 0 and ΔV_mix = 0 are called:',
    correct: 'Ideal solutions',
    distractors: ['Minimum boiling azeotropes', 'Hypertonic solutions', 'Buffer solutions'],
    explanation: 'An ideal solution shows zero enthalpy and zero volume change on mixing (e.g., n-hexane + n-heptane).',
  },
  {
    chapter: 'Solutions',
    difficulty: 'Board',
    prompt: 'When blood cells are placed in a hypertonic solution, water flows out and the cells shrink. This occurs due to:',
    correct: 'Osmosis (plasmolysis)',
    distractors: ['Reverse osmosis', 'Tyndall effect', 'Electrophoresis'],
    explanation: 'Solvent moves across the semi-permeable membrane from lower solute concentration (cell) to higher solute concentration.',
  },
  {
    chapter: 'Electrochemistry',
    difficulty: 'Board',
    prompt: 'During electrolysis, the amount of substance deposited at an electrode is directly proportional to the quantity of electricity passed. This is:',
    correct: 'Faraday’s First Law of Electrolysis',
    distractors: ['Kohlrausch’s Law', 'Raoult’s Law', 'Henry’s Law'],
    explanation: 'Faraday’s First Law gives w = Z · I · t = (E / 96500) · Q.',
  },
  {
    chapter: 'Electrochemistry',
    difficulty: 'Standard',
    prompt: 'Molar conductivity (Λ_m) of a weak electrolyte like CH₃COOH increases sharply on dilution primarily because:',
    correct: 'Its degree of dissociation α increases significantly',
    distractors: [
      'Ionic radius increases with water volume',
      'Inter-ionic attraction reverses into repulsion',
      'Solvent viscosity drops to zero',
    ],
    explanation: 'According to Ostwald’s dilution law, dilution shifts ionization equilibrium forward, increasing the number of ions.',
  },
  {
    chapter: 'Chemical Kinetics',
    difficulty: 'Board',
    prompt: 'The half-life period (t₁/₂) of a first-order reaction is:',
    correct: 'Independent of initial reactant concentration',
    distractors: [
      'Directly proportional to initial concentration',
      'Inversely proportional to initial concentration',
      'Proportional to the square of initial concentration',
    ],
    explanation: 'For a first-order reaction, t₁/₂ = 0.693 / k, which contains no [R]₀ term.',
  },
  {
    chapter: 'Chemical Kinetics',
    difficulty: 'Standard',
    prompt: 'A catalyst increases the rate of a chemical reaction by:',
    correct: 'Providing an alternate pathway with lower activation energy E_a',
    distractors: [
      'Increasing the enthalpy change ΔH of the reaction',
      'Shifting the equilibrium constant K_eq toward products',
      'Raising the kinetic energy of all molecules permanently',
    ],
    explanation: 'A catalyst lowers the activation barrier E_a for both forward and reverse steps equally without altering ΔH or K_eq.',
  },
  {
    chapter: 'd & f-Block Elements',
    difficulty: 'Board',
    prompt: 'Transition metals exhibit variable oxidation states primarily because:',
    correct: 'Their (n−1)d and ns orbitals have very small energy difference',
    distractors: [
      'They have completely filled f-subshells only',
      'Their atomic radii increase rapidly across a period',
      'They form only purely ionic bonds',
    ],
    explanation: 'Both ns and (n−1)d electrons can participate in bond formation due to comparable orbital energies.',
  },
  {
    chapter: 'd & f-Block Elements',
    difficulty: 'Standard',
    prompt: 'The gradual decrease in atomic and ionic radii across the lanthanoid series (La to Lu) is known as:',
    correct: 'Lanthanoid contraction',
    distractors: ['Inert pair effect', 'Jahn-Teller distortion', 'Shielding enhancement'],
    explanation: 'Poor shielding of nuclear charge by 4f electrons pulls outer shells closer as atomic number increases.',
  },
  {
    chapter: 'Coordination Compounds',
    difficulty: 'Standard',
    prompt: 'Which ligand is an example of a hexadentate chelating ligand used to treat heavy-metal poisoning?',
    correct: 'EDTA⁴⁻ (ethylenediaminetetraacetate)',
    distractors: ['CN⁻ (cyanide)', 'NH₃ (ammine)', 'CO (carbonyl)'],
    explanation: 'EDTA⁴⁻ binds through 2 nitrogen and 4 oxygen donor atoms simultaneously, forming stable chelate rings.',
  },
  {
    chapter: 'Haloalkanes & Haloarenes',
    difficulty: 'Board',
    prompt: 'An S_N2 nucleophilic substitution reaction proceeds through a single transition state with:',
    correct: '100% inversion of stereochemical configuration (Walden inversion)',
    distractors: [
      'Complete racemization via planar carbocation',
      '100% retention of configuration',
      'Free-radical chain propagation',
    ],
    explanation: 'Back-side attack by the nucleophile inverts the chiral center in one concerted bimolecular step.',
  },
  {
    chapter: 'Alcohols, Phenols & Ethers',
    difficulty: 'Board',
    prompt: 'Which reagent distinguishes 1°, 2°, and 3° alcohols immediately at room temperature via turbidity?',
    correct: 'Lucas reagent (conc. HCl + anhydrous ZnCl₂)',
    distractors: ['Tollens’ reagent', 'Fehling’s solution', 'Hinsberg reagent'],
    explanation: '3° alcohols give immediate turbidity, 2° alcohols in ~5 minutes, and 1° alcohols do not react at room temperature.',
  },
  {
    chapter: 'Aldehydes, Ketones & Acids',
    difficulty: 'Standard',
    prompt: 'Aldehydes lacking an α-hydrogen (such as HCHO and C₆H₅CHO) undergo self-oxidation and reduction with conc. NaOH in the:',
    correct: 'Cannizzaro reaction',
    distractors: ['Aldol condensation', 'Clemmensen reduction', 'Williamson synthesis'],
    explanation: 'Cannizzaro reaction is a disproportionation of non-enolizable aldehydes into an alcohol and a carboxylate salt.',
  },
  {
    chapter: 'Amines',
    difficulty: 'Standard',
    prompt: 'Primary aliphatic and aromatic amines react with CHCl₃ and ethanolic KOH to produce foul-smelling isocyanides in the:',
    correct: 'Carbylamine reaction',
    distractors: ['Hofmann bromamide reaction', 'Sandmeyer reaction', 'Gabriel phthalimide synthesis'],
    explanation: 'Only 1° amines (R−NH₂) give the carbylamine test; 2° and 3° amines do not react.',
  },
  {
    chapter: 'Biomolecules',
    difficulty: 'Board',
    prompt: 'In DNA, Adenine (A) always pairs with Thymine (T) via two hydrogen bonds, whereas in RNA Uracil replaces:',
    correct: 'Thymine',
    distractors: ['Guanine', 'Cytosine', 'Adenine'],
    explanation: 'DNA bases are A, G, C, T; RNA uses Uracil (U) instead of Thymine (T).',
  },
];

export function generateChemistryQuestion(globalId: number, localIndex: number): QuizQuestion {
  const rng = mulberry32(localIndex * 2246822519 + 202);
  const templateCount = 15;
  const slot = localIndex % templateCount;

  if (localIndex % 180 === 0) {
    const concept = CHEMISTRY_CONCEPTS[Math.floor(localIndex / 180) % CHEMISTRY_CONCEPTS.length];
    const { options, correctIndex } = buildUniqueOptions(rng, concept.correct, concept.distractors);
    return {
      id: globalId,
      subject: 'chemistry',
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
      // Molarity M = (mass / molarMass) / V_L
      const solutes = [
        { name: 'NaOH', mm: 40 },
        { name: 'Glucose (C₆H₁₂O₆)', mm: 180 },
        { name: 'Urea (NH₂CONH₂)', mm: 60 },
        { name: 'Oxalic acid dihydrate', mm: 126 },
      ];
      const solute = pickOne(rng, solutes);
      const molesTimes10 = randInt(rng, 2, 15); // 0.2 .. 1.5 mol
      const massG = Number(((molesTimes10 / 10) * solute.mm).toFixed(1));
      const volMl = pickOne(rng, [250, 500, 1000, 2000]);
      const molarity = Number(((molesTimes10 / 10) / (volMl / 1000)).toFixed(2));
      return makeNumericQuestion({
        id: globalId,
        subject: 'chemistry',
        chapter: 'Solutions',
        difficulty: 'Board',
        prompt: `${massG} g of ${solute.name} (molar mass = ${solute.mm} g/mol) is dissolved in water to make ${volMl} mL of solution. What is its molarity?`,
        correctValue: molarity,
        unit: 'M',
        decimals: 2,
        distractorOffsets: [0.25, 0.5, 1.0],
        explanation: `Moles = ${massG} / ${solute.mm} = ${(molesTimes10 / 10).toFixed(2)} mol. Volume = ${volMl / 1000} L ⇒ M = ${molarity} mol/L.`,
        rng,
      });
    }
    case 1: {
      // Ideal Van 't Hoff factor i for strong electrolytes
      const salts = [
        { formula: 'NaCl', i: 2, ions: 'Na⁺ + Cl⁻' },
        { formula: 'CaCl₂', i: 3, ions: 'Ca²⁺ + 2Cl⁻' },
        { formula: 'K₂SO₄', i: 3, ions: '2K⁺ + SO₄²⁻' },
        { formula: 'AlCl₃', i: 4, ions: 'Al³⁺ + 3Cl⁻' },
        { formula: 'Al₂(SO₄)₃', i: 5, ions: '2Al³⁺ + 3SO₄²⁻' },
        { formula: 'K₄[Fe(CN)₆]', i: 5, ions: '4K⁺ + [Fe(CN)₆]⁴⁻' },
        { formula: 'Urea (aq)', i: 1, ions: 'non-electrolyte' },
      ];
      const salt = pickOne(rng, salts);
      const { options, correctIndex } = buildUniqueOptions(rng, `i = ${salt.i}`, [
        'i = 1',
        'i = 2',
        'i = 3',
        'i = 4',
        'i = 5',
      ]);
      return {
        id: globalId,
        subject: 'chemistry',
        chapter: 'Solutions',
        difficulty: 'Board',
        prompt: `Assuming 100% dissociation in dilute aqueous solution, what is the ideal Van ’t Hoff factor (i) for ${salt.formula}?`,
        options,
        correctIndex,
        explanation: `${salt.formula} yields ${salt.ions}, giving ${salt.i} particle(s) per formula unit, so ideal i = ${salt.i}.`,
      };
    }
    case 2: {
      // Elevation in boiling point dTb = i * Kb * m
      const kb = 0.52;
      const m = randInt(rng, 1, 5);
      const i = pickOne(rng, [1, 2, 3]);
      const soluteName = i === 1 ? 'glucose (i = 1)' : i === 2 ? 'NaCl (i = 2)' : 'CaCl₂ (i = 3)';
      const dTb = Number((i * kb * m).toFixed(2));
      return makeNumericQuestion({
        id: globalId,
        subject: 'chemistry',
        chapter: 'Solutions',
        difficulty: 'Standard',
        prompt: `What is the elevation in boiling point ΔT_b for a ${m} m aqueous solution of ${soluteName}, given K_b = 0.52 K·kg/mol?`,
        correctValue: dTb,
        unit: 'K',
        decimals: 2,
        distractorOffsets: [0.52, 1.04, 0.26],
        explanation: `ΔT_b = i · K_b · m = ${i} × 0.52 × ${m} = ${dTb} K.`,
        rng,
      });
    }
    case 3: {
      // Standard Cell EMF E°cell = E°cathode - E°anode
      const cathodes = [
        { name: 'Ag⁺/Ag', e: 0.80 },
        { name: 'Cu²⁺/Cu', e: 0.34 },
        { name: 'Cl₂/Cl⁻', e: 1.36 },
        { name: 'Br₂/Br⁻', e: 1.09 },
      ];
      const anodes = [
        { name: 'Zn²⁺/Zn', e: -0.76 },
        { name: 'Fe²⁺/Fe', e: -0.44 },
        { name: 'Mg²⁺/Mg', e: -2.36 },
        { name: 'Ni²⁺/Ni', e: -0.25 },
      ];
      const cat = pickOne(rng, cathodes);
      const ano = pickOne(rng, anodes);
      const eCell = Number((cat.e - ano.e).toFixed(2));
      return makeNumericQuestion({
        id: globalId,
        subject: 'chemistry',
        chapter: 'Electrochemistry',
        difficulty: 'Board',
        prompt: `Given E°(${cat.name}) = +${cat.e.toFixed(2)} V and E°(${ano.name}) = ${ano.e.toFixed(2)} V, calculate the standard EMF (E°_cell) of the galvanic cell.`,
        correctValue: eCell,
        unit: 'V',
        decimals: 2,
        distractorOffsets: [Number((cat.e + ano.e).toFixed(2)) - eCell, 0.4, -0.35],
        explanation: `E°_cell = E°_cathode − E°_anode = ${cat.e.toFixed(2)} − (${ano.e.toFixed(2)}) = ${eCell.toFixed(2)} V.`,
        rng,
      });
    }
    case 4: {
      // Standard Gibbs Free Energy ΔG° = -n F E°cell (in kJ/mol, F = 96500)
      const n = pickOne(rng, [1, 2, 3]);
      const eCell = pickOne(rng, [0.5, 1.0, 1.1, 1.5, 2.0]);
      const dGkj = Number((-n * 96.5 * eCell).toFixed(1));
      return makeNumericQuestion({
        id: globalId,
        subject: 'chemistry',
        chapter: 'Electrochemistry',
        difficulty: 'Standard',
        prompt: `For a galvanic cell reaction with n = ${n} electrons transferred and E°_cell = ${eCell.toFixed(1)} V (F = 96500 C/mol), what is ΔG°?`,
        correctValue: dGkj,
        unit: 'kJ/mol',
        decimals: 1,
        distractorOffsets: [-dGkj * 2, 96.5, -48.2],
        explanation: `ΔG° = −n F E°_cell = −${n} × 96.5 × ${eCell.toFixed(1)} = ${dGkj} kJ/mol.`,
        rng,
      });
    }
    case 5: {
      // Faraday electrolysis charge in Faradays needed for M^(n+) + ne- -> M
      const metals = [
        { ion: 'Cu²⁺', name: 'Cu', n: 2 },
        { ion: 'Al³⁺', name: 'Al', n: 3 },
        { ion: 'Ag⁺', name: 'Ag', n: 1 },
        { ion: 'Mg²⁺', name: 'Mg', n: 2 },
      ];
      const metal = pickOne(rng, metals);
      const moles = randInt(rng, 2, 8);
      const faradays = moles * metal.n;
      return makeNumericQuestion({
        id: globalId,
        subject: 'chemistry',
        chapter: 'Electrochemistry',
        difficulty: 'Board',
        prompt: `How many Faradays (F) of electric charge are required to deposit ${moles} moles of ${metal.name} from molten/aqueous ${metal.ion}?`,
        correctValue: faradays,
        unit: 'F',
        distractorOffsets: [moles - faradays, 2, -1],
        explanation: `${metal.ion} + ${metal.n}e⁻ → ${metal.name}. Depositing ${moles} mol requires ${moles} × ${metal.n} = ${faradays} F.`,
        rng,
      });
    }
    case 6: {
      // First-order kinetics half-life t1/2 = 0.693 / k
      const halfLives = [10, 15, 20, 30, 40, 50, 60, 100];
      const tHalf = pickOne(rng, halfLives);
      const k = Number((0.693 / tHalf).toFixed(4));
      const mult = pickOne(rng, [2, 3, 4]); // 75%, 87.5%, 93.75%
      const pct = mult === 2 ? '75%' : mult === 3 ? '87.5%' : '93.75%';
      const timeReq = tHalf * mult;
      return makeNumericQuestion({
        id: globalId,
        subject: 'chemistry',
        chapter: 'Chemical Kinetics',
        difficulty: 'Standard',
        prompt: `A first-order reaction has rate constant k = ${k} min⁻¹ (t₁/₂ ≈ ${tHalf} min). How much time is required for ${pct} completion?`,
        correctValue: timeReq,
        unit: 'min',
        distractorOffsets: [tHalf, -tHalf * 0.5, tHalf * 2],
        explanation: `${pct} completion leaves 1/${Math.pow(2, mult)} of reactant, taking ${mult} half-lives: ${mult} × ${tHalf} = ${timeReq} min.`,
        rng,
      });
    }
    case 7: {
      // Zero-order rate constant units vs First/Second order
      const orders = [
        { order: 'zero-order', unit: 'mol L⁻¹ s⁻¹' },
        { order: 'first-order', unit: 's⁻¹' },
        { order: 'second-order', unit: 'mol⁻¹ L s⁻¹' },
        { order: 'third-order', unit: 'mol⁻² L² s⁻¹' },
      ];
      const chosen = pickOne(rng, orders);
      const { options, correctIndex } = buildUniqueOptions(
        rng,
        chosen.unit,
        orders.map((o) => o.unit)
      );
      return {
        id: globalId,
        subject: 'chemistry',
        chapter: 'Chemical Kinetics',
        difficulty: 'Board',
        prompt: `What is the standard unit of the rate constant (k) for a ${chosen.order} gas/solution reaction (time in seconds)?`,
        options,
        correctIndex,
        explanation: `General unit of k for nth order is (mol L⁻¹)^(1−n) s⁻¹, giving ${chosen.unit} for ${chosen.order}.`,
      };
    }
    case 8: {
      // Rate doubling with temperature rise (every 10°C doubles rate -> 2^((T2-T1)/10))
      const t1 = pickOne(rng, [20, 25, 30]);
      const steps = randInt(rng, 2, 5);
      const t2 = t1 + steps * 10;
      const factor = Math.pow(2, steps);
      return makeNumericQuestion({
        id: globalId,
        subject: 'chemistry',
        chapter: 'Chemical Kinetics',
        difficulty: 'Standard',
        prompt: `The rate of a reaction doubles for every 10 °C rise in temperature. By what factor does the rate increase when temperature rises from ${t1} °C to ${t2} °C?`,
        correctValue: factor,
        unit: 'times',
        distractorOffsets: [steps * 2 - factor, factor * 0.5, 4],
        explanation: `Number of 10 °C intervals = (${t2} − ${t1})/10 = ${steps}. Rate factor = 2^${steps} = ${factor} times.`,
        rng,
      });
    }
    case 9: {
      // Spin-only magnetic moment mu = sqrt(n(n+2)) BM
      const ions = [
        { ion: 'Sc³⁺ (d⁰)', n: 0, mu: 0 },
        { ion: 'Ti³⁺ (d¹)', n: 1, mu: 1.73 },
        { ion: 'V³⁺ (d²)', n: 2, mu: 2.83 },
        { ion: 'Cr³⁺ (d³)', n: 3, mu: 3.87 },
        { ion: 'Mn²⁺ (d⁵ high-spin)', n: 5, mu: 5.92 },
        { ion: 'Fe²⁺ (d⁶ high-spin)', n: 4, mu: 4.90 },
        { ion: 'Ni²⁺ (d⁸)', n: 2, mu: 2.83 },
        { ion: 'Cu²⁺ (d⁹)', n: 1, mu: 1.73 },
      ];
      const item = pickOne(rng, ions);
      return makeNumericQuestion({
        id: globalId,
        subject: 'chemistry',
        chapter: 'd & f-Block Elements',
        difficulty: 'Competitive',
        prompt: `Calculate the spin-only magnetic moment (μ) of ${item.ion} ion in Bohr Magnetons (BM).`,
        correctValue: item.mu,
        unit: 'BM',
        decimals: 2,
        distractorOffsets: [1.0, 2.0, 1.73],
        explanation: `${item.ion} has n = ${item.n} unpaired electron(s). μ = √(${item.n}(${item.n}+2)) = ${item.mu.toFixed(2)} BM.`,
        rng,
      });
    }
    case 10: {
      // Oxidation state in Coordination Compounds & Oxoanions
      const complexes = [
        { formula: 'K₄[Fe(CN)₆]', metal: 'Fe', ox: 2 },
        { formula: 'K₃[Fe(CN)₆]', metal: 'Fe', ox: 3 },
        { formula: '[Co(NH₃)₆]Cl₃', metal: 'Co', ox: 3 },
        { formula: '[Pt(NH₃)₂Cl₂]', metal: 'Pt', ox: 2 },
        { formula: '[Ni(CO)₄]', metal: 'Ni', ox: 0 },
        { formula: 'KMnO₄', metal: 'Mn', ox: 7 },
        { formula: 'K₂Cr₂O₇', metal: 'Cr', ox: 6 },
      ];
      const comp = pickOne(rng, complexes);
      const correctStr = comp.ox === 0 ? '0' : `+${comp.ox}`;
      const { options, correctIndex } = buildUniqueOptions(rng, correctStr, [
        '+1',
        '+2',
        '+3',
        '+4',
        '+6',
        '+7',
      ]);
      return {
        id: globalId,
        subject: 'chemistry',
        chapter: 'Coordination Compounds',
        difficulty: 'Board',
        prompt: `What is the oxidation state of ${comp.metal} in ${comp.formula}?`,
        options,
        correctIndex,
        explanation: `Balancing ligand and counter-ion charges in ${comp.formula} gives an oxidation state of ${correctStr} for ${comp.metal}.`,
      };
    }
    case 11: {
      // Coordination number of complexes
      const items = [
        { formula: '[Co(en)₃]³⁺', cn: 6, note: 'en is bidentate (3 × 2 = 6)' },
        { formula: '[Fe(C₂O₄)₃]³⁻', cn: 6, note: 'oxalate C₂O₄²⁻ is bidentate (3 × 2 = 6)' },
        { formula: '[Pt(NH₃)₂Cl₂]', cn: 4, note: '4 monodentate ligands' },
        { formula: '[Ag(NH₃)₂]⁺', cn: 2, note: '2 monodentate ligands' },
        { formula: '[Ni(CO)₄]', cn: 4, note: '4 monodentate carbonyl ligands' },
        { formula: '[Cr(NH₃)₄Cl₂]⁺', cn: 6, note: '6 monodentate ligands' },
      ];
      const item = pickOne(rng, items);
      const { options, correctIndex } = buildUniqueOptions(rng, `${item.cn}`, ['2', '4', '6', '8']);
      return {
        id: globalId,
        subject: 'chemistry',
        chapter: 'Coordination Compounds',
        difficulty: 'Standard',
        prompt: `What is the coordination number of the central metal atom/ion in ${item.formula}?`,
        options,
        correctIndex,
        explanation: `In ${item.formula}, ${item.note}, so the coordination number is ${item.cn}.`,
      };
    }
    case 12: {
      // Named organic reactions & product matching
      const reactions = [
        {
          reagent: 'R-X + Na in dry ether → R-R',
          name: 'Wurtz reaction',
          alt: ['Finkelstein reaction', 'Swarts reaction', 'Kolbe reaction'],
        },
        {
          reagent: 'R-Cl + NaI in dry acetone → R-I + NaCl',
          name: 'Finkelstein reaction',
          alt: ['Swarts reaction', 'Wurtz reaction', 'Sandmeyer reaction'],
        },
        {
          reagent: 'Phenol + CHCl₃ + aq. NaOH → Salicylaldehyde',
          name: 'Reimer–Tiemann reaction',
          alt: ['Kolbe’s reaction', 'Williamson synthesis', 'Etard reaction'],
        },
        {
          reagent: 'R-CONH₂ + Br₂ + 4NaOH → R-NH₂',
          name: 'Hofmann bromamide degradation',
          alt: ['Gabriel phthalimide synthesis', 'Carbylamine reaction', 'Stephen reduction'],
        },
        {
          reagent: 'R-COCl + H₂ (Pd/BaSO₄) → R-CHO',
          name: 'Rosenmund reduction',
          alt: ['Clemmensen reduction', 'Wolff–Kishner reduction', 'Cannizzaro reaction'],
        },
        {
          reagent: 'ArN₂⁺Cl⁻ + CuCl/HCl → ArCl + N₂',
          name: 'Sandmeyer reaction',
          alt: ['Gattermann reaction', 'Balz–Schiemann reaction', 'Coupling reaction'],
        },
      ];
      const rxn = pickOne(rng, reactions);
      const { options, correctIndex } = buildUniqueOptions(rng, rxn.name, rxn.alt);
      return {
        id: globalId,
        subject: 'chemistry',
        chapter: 'Organic Chemistry',
        difficulty: 'Board',
        prompt: `Identify the named organic reaction: ${rxn.reagent}`,
        options,
        correctIndex,
        explanation: `The conversion "${rxn.reagent}" is the classic ${rxn.name} in Class 12 Organic Chemistry.`,
      };
    }
    case 13: {
      // Haloalkane SN1 vs SN2 reactivity
      const prompts = [
        {
          q: 'Which alkyl halide reacts fastest via the S_N1 mechanism?',
          a: '(CH₃)₃C–Br (3°)',
          d: ['CH₃–Br (1°)', 'CH₃CH₂–Br (1°)', '(CH₃)₂CH–Br (2°)'],
          e: 'S_N1 proceeds via a carbocation intermediate; 3° carbocations are most stable, so 3° halides react fastest.',
        },
        {
          q: 'Which alkyl halide reacts fastest via the S_N2 mechanism?',
          a: 'CH₃–Br (methyl)',
          d: ['(CH₃)₃C–Br (3°)', '(CH₃)₂CH–Br (2°)', 'C₆H₅–Br (aryl)'],
          e: 'S_N2 requires unhindered backside nucleophilic attack, making CH₃–Br the most reactive.',
        },
        {
          q: 'Among haloalkanes R–F, R–Cl, R–Br, R–I with the same alkyl group, which is most reactive toward nucleophilic substitution?',
          a: 'R–I',
          d: ['R–F', 'R–Cl', 'R–Br'],
          e: 'C–I has the lowest bond dissociation enthalpy and I⁻ is the best leaving group.',
        },
      ];
      const item = pickOne(rng, prompts);
      const { options, correctIndex } = buildUniqueOptions(rng, item.a, item.d);
      return {
        id: globalId,
        subject: 'chemistry',
        chapter: 'Haloalkanes & Haloarenes',
        difficulty: 'Standard',
        prompt: item.q,
        options,
        correctIndex,
        explanation: item.e,
      };
    }
    default: {
      // Vitamins & Biomolecules deficiency / properties
      const vit = pickOne(rng, [
        { q: 'Deficiency of Vitamin C (ascorbic acid) causes:', a: 'Scurvy (bleeding gums)', d: ['Night blindness', 'Rickets', 'Beri-beri'] },
        { q: 'Deficiency of Vitamin A (retinol) causes:', a: 'Xerophthalmia / Night blindness', d: ['Scurvy', 'Pernicious anaemia', 'Rickets'] },
        { q: 'Deficiency of Vitamin D causes:', a: 'Rickets (bone deformities)', d: ['Scurvy', 'Beri-beri', 'Cheilosis'] },
        { q: 'Which vitamin is water-soluble and must be supplied regularly in diet?', a: 'Vitamin B₁₂ (and Vitamin C)', d: ['Vitamin A', 'Vitamin D', 'Vitamin E'] },
      ]);
      const { options, correctIndex } = buildUniqueOptions(rng, vit.a, vit.d);
      return {
        id: globalId,
        subject: 'chemistry',
        chapter: 'Biomolecules',
        difficulty: 'Board',
        prompt: vit.q,
        options,
        correctIndex,
        explanation: `${vit.a} is directly associated with this Class 12 Biomolecules NCERT topic.`,
      };
    }
  }
}
