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

const MATH_CONCEPTS: readonly ConceptItem[] = [
  {
    chapter: 'Relations & Functions',
    difficulty: 'Board',
    prompt: 'A relation R on a non-empty set A is called an equivalence relation if and only if R is:',
    correct: 'Reflexive, symmetric, and transitive',
    distractors: [
      'Reflexive and symmetric only',
      'Symmetric and anti-symmetric',
      'Injective and surjective',
    ],
    explanation: 'By definition, an equivalence relation must satisfy all three properties: reflexivity, symmetry, and transitivity.',
  },
  {
    chapter: 'Inverse Trigonometry',
    difficulty: 'Board',
    prompt: 'What is the principal value branch (range) of the function y = cos⁻¹(x)?',
    correct: '[0, π]',
    distractors: ['[−π/2, π/2]', '(−π/2, π/2)', '[0, π] − {π/2}'],
    explanation: 'The principal value range of cos⁻¹(x) is the closed interval [0, π].',
  },
  {
    chapter: 'Inverse Trigonometry',
    difficulty: 'Standard',
    prompt: 'For all x ∈ [−1, 1], what is the exact value of sin⁻¹(x) + cos⁻¹(x)?',
    correct: 'π / 2',
    distractors: ['π', '0', '2π'],
    explanation: 'A fundamental inverse trigonometric identity gives sin⁻¹(x) + cos⁻¹(x) = π/2 for every x ∈ [−1, 1].',
  },
  {
    chapter: 'Matrices & Determinants',
    difficulty: 'Board',
    prompt: 'Every diagonal element of a skew-symmetric matrix A (where Aᵀ = −A) is always equal to:',
    correct: '0',
    distractors: ['1', '−1', 'det(A)'],
    explanation: 'For diagonal entries, a_ii = −a_ii ⇒ 2a_ii = 0 ⇒ a_ii = 0.',
  },
  {
    chapter: 'Matrices & Determinants',
    difficulty: 'Standard',
    prompt: 'A square matrix A is invertible (non-singular) if and only if:',
    correct: '|A| ≠ 0',
    distractors: ['|A| = 0', 'Aᵀ = A', 'Trace(A) = 0'],
    explanation: 'Since A⁻¹ = adj(A)/|A|, the inverse exists if and only if determinant |A| ≠ 0.',
  },
  {
    chapter: 'Continuity & Differentiation',
    difficulty: 'Board',
    prompt: 'Which statement about continuity and differentiability of a real function f(x) at x = c is always true?',
    correct: 'Every differentiable function at c is continuous at c, but the converse is not always true',
    distractors: [
      'Every continuous function at c is differentiable at c',
      'Discontinuous functions can still be differentiable at c',
      'Continuity and differentiability are completely unrelated',
    ],
    explanation: 'Differentiability implies continuity, whereas f(x) = |x| is continuous at x = 0 yet not differentiable there.',
  },
  {
    chapter: 'Integrals',
    difficulty: 'Standard',
    prompt: 'What is the value of ∫ eˣ [f(x) + f′(x)] dx?',
    correct: 'eˣ f(x) + C',
    distractors: ['eˣ f′(x) + C', 'eˣ [f(x)]² + C', 'f(x)/eˣ + C'],
    explanation: 'By product rule differentiation, d/dx(eˣ f(x)) = eˣ f(x) + eˣ f′(x).',
  },
  {
    chapter: 'Differential Equations',
    difficulty: 'Board',
    prompt: 'What is the degree of the differential equation (d²y/dx²) + sin(dy/dx) = 0?',
    correct: 'Not defined',
    distractors: ['1', '2', '0'],
    explanation: 'Degree is only defined when the differential equation is a polynomial in its derivatives; sin(dy/dx) makes it non-polynomial.',
  },
  {
    chapter: 'Vectors & 3D Geometry',
    difficulty: 'Board',
    prompt: 'If l, m, n are the direction cosines of a straight line in 3D space, then l² + m² + n² equals:',
    correct: '1',
    distractors: ['0', '3', '√3'],
    explanation: 'Direction cosines are components of a unit vector along the line, so l² + m² + n² = 1.',
  },
  {
    chapter: 'Linear Programming',
    difficulty: 'Board',
    prompt: 'In Linear Programming (LPP), the optimal value (maximum or minimum) of the objective function over a bounded feasible region always occurs at a:',
    correct: 'Corner point (vertex) of the feasible region',
    distractors: [
      'Origin (0, 0) regardless of constraints',
      'Centroid of the feasible polygon',
      'Midpoint of an interior line segment',
    ],
    explanation: 'By the Fundamental Theorem of LPP, optimal values over a bounded convex polygon occur at corner vertices.',
  },
  {
    chapter: 'Probability',
    difficulty: 'Standard',
    prompt: 'If events A and B are independent with P(A) > 0 and P(B) > 0, then:',
    correct: 'P(A ∩ B) = P(A) · P(B)',
    distractors: [
      'P(A ∩ B) = 0',
      'P(A ∪ B) = P(A) + P(B)',
      'P(A | B) = 0',
    ],
    explanation: 'Independence means the occurrence of B does not change the probability of A: P(A|B) = P(A) ⇒ P(A∩B) = P(A)P(B).',
  },
  {
    chapter: 'Probability',
    difficulty: 'Competitive',
    prompt: 'In a Binomial Distribution B(n, p) with failure probability q = 1 − p, the relation between mean (μ) and variance (σ²) is always:',
    correct: 'Mean > Variance (np > npq, for 0 < p < 1)',
    distractors: [
      'Variance > Mean always',
      'Mean = Variance always',
      'Mean + Variance = 1',
    ],
    explanation: 'Since 0 < q < 1, variance npq is strictly smaller than mean np.',
  },
];

export function generateMathQuestion(globalId: number, localIndex: number): QuizQuestion {
  const rng = mulberry32(localIndex * 3266489917 + 303);
  const templateCount = 15;
  const slot = localIndex % templateCount;

  if (localIndex % 180 === 0) {
    const concept = MATH_CONCEPTS[Math.floor(localIndex / 180) % MATH_CONCEPTS.length];
    const { options, correctIndex } = buildUniqueOptions(rng, concept.correct, concept.distractors);
    return {
      id: globalId,
      subject: 'math',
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
      // Number of functions / bijections / reflexive relations
      const n = randInt(rng, 2, 5);
      const kind = randInt(rng, 0, 2);
      if (kind === 0) {
        // Bijections on set of n elements = n!
        const fact = n === 2 ? 2 : n === 3 ? 6 : n === 4 ? 24 : 120;
        return makeNumericQuestion({
          id: globalId,
          subject: 'math',
          chapter: 'Relations & Functions',
          difficulty: 'Board',
          prompt: `How many one-one and onto (bijective) functions can be defined from a set A = {1, ..., ${n}} onto itself?`,
          correctValue: fact,
          distractorOffsets: [n, -1, fact],
          explanation: `A bijection from a finite set of ${n} elements to itself corresponds to permutations of ${n} elements: ${n}! = ${fact}.`,
          rng,
        });
      }
      if (kind === 1) {
        // Reflexive relations on set of size n (keep n <= 4 -> 2^(n^2 - n) up to 4096)
        const s = Math.min(n, 4);
        const count = Math.pow(2, s * s - s);
        return makeNumericQuestion({
          id: globalId,
          subject: 'math',
          chapter: 'Relations & Functions',
          difficulty: 'Competitive',
          prompt: `Let A be a set with ${s} elements. How many total reflexive relations can be defined on A?`,
          correctValue: count,
          distractorOffsets: [Math.pow(2, s) - count, s * s, -2],
          explanation: `Diagonal pairs (${s}) are fixed, and the remaining ${s * s - s} off-diagonal pairs can each be included or excluded: 2^(${s}²−${s}) = 2^${s * s - s} = ${count}.`,
          rng,
        });
      }
      // Number of functions from A(m) to B(n) = n^m
      const m = randInt(rng, 2, 4);
      const bSize = randInt(rng, 2, 5);
      const totalFns = Math.pow(bSize, m);
      return makeNumericQuestion({
        id: globalId,
        subject: 'math',
        chapter: 'Relations & Functions',
        difficulty: 'Board',
        prompt: `Set A has ${m} elements and Set B has ${bSize} elements. What is the total number of functions from A to B?`,
        correctValue: totalFns,
        distractorOffsets: [Math.pow(m, bSize) - totalFns, m * bSize - totalFns, bSize],
        explanation: `Each of the ${m} elements in A can map independently to any of the ${bSize} elements in B, giving ${bSize}^${m} = ${totalFns}.`,
        rng,
      });
    }
    case 1: {
      // Inverse Trigonometry exact evaluation
      const cases = [
        {
          prompt: 'Find the principal value of sin⁻¹(1/2) + cos⁻¹(1/2).',
          ans: 'π/2',
          alts: ['π/3', 'π/6', 'π'],
          exp: 'Since sin⁻¹(x) + cos⁻¹(x) = π/2 for x ∈ [−1, 1], the value is π/2.',
        },
        {
          prompt: 'Evaluate tan⁻¹(√3) − sec⁻¹(−2).',
          ans: '−π/3',
          alts: ['π/3', '2π/3', '0'],
          exp: 'tan⁻¹(√3) = π/3 and sec⁻¹(−2) = π − π/3 = 2π/3 ⇒ π/3 − 2π/3 = −π/3.',
        },
        {
          prompt: 'Find the principal value of cos⁻¹(−1/2).',
          ans: '2π/3',
          alts: ['π/3', '−π/3', '5π/6'],
          exp: 'cos⁻¹(−x) = π − cos⁻¹(x) = π − π/3 = 2π/3 ∈ [0, π].',
        },
        {
          prompt: 'Evaluate sin⁻¹(sin(3π/5)) in its principal branch [−π/2, π/2].',
          ans: '2π/5',
          alts: ['3π/5', '−2π/5', 'π/5'],
          exp: 'Since 3π/5 ∉ [−π/2, π/2], rewrite sin(3π/5) = sin(π − 3π/5) = sin(2π/5), giving 2π/5.',
        },
        {
          prompt: 'Evaluate tan⁻¹(1) + cos⁻¹(−1/2) + sin⁻¹(−1/2).',
          ans: '3π/4',
          alts: ['π/4', 'π/2', '5π/4'],
          exp: 'tan⁻¹(1) = π/4, and cos⁻¹(−1/2) + sin⁻¹(−1/2) = π/2 ⇒ π/4 + π/2 = 3π/4.',
        },
      ];
      const c = pickOne(rng, cases);
      const { options, correctIndex } = buildUniqueOptions(rng, c.ans, c.alts);
      return {
        id: globalId,
        subject: 'math',
        chapter: 'Inverse Trigonometry',
        difficulty: 'Standard',
        prompt: c.prompt,
        options,
        correctIndex,
        explanation: c.exp,
      };
    }
    case 2: {
      // 2x2 Determinant |a b; c d| = ad - bc
      const a = randInt(rng, -5, 9);
      const b = randInt(rng, -5, 9);
      const c = randInt(rng, -5, 9);
      const d = randInt(rng, -5, 9);
      const det = a * d - b * c;
      return makeNumericQuestion({
        id: globalId,
        subject: 'math',
        chapter: 'Matrices & Determinants',
        difficulty: 'Board',
        prompt: `Evaluate the 2×2 determinant: | ${a}   ${b} ; ${c}   ${d} |`,
        correctValue: det,
        distractorOffsets: [(a * d + b * c) - det, 2, -3],
        explanation: `Determinant = (${a})(${d}) − (${b})(${c}) = ${a * d} − (${b * c}) = ${det}.`,
        rng,
      });
    }
    case 3: {
      // |adj A| = |A|^(n-1) and |kA| = k^n |A|
      const n = pickOne(rng, [2, 3]);
      const detA = randInt(rng, 2, 6);
      const isScale = rng() > 0.5;
      if (isScale) {
        const k = randInt(rng, 2, 4);
        const ans = Math.pow(k, n) * detA;
        return makeNumericQuestion({
          id: globalId,
          subject: 'math',
          chapter: 'Matrices & Determinants',
          difficulty: 'Standard',
          prompt: `Let A be a ${n}×${n} square matrix with |A| = ${detA}. What is the value of |${k}A|?`,
          correctValue: ans,
          distractorOffsets: [k * detA - ans, Math.pow(k, n - 1) * detA - ans, detA],
          explanation: `For an n×n matrix, |kA| = kⁿ |A|. Here |${k}A| = ${k}^${n} × ${detA} = ${ans}.`,
          rng,
        });
      }
      const adjDet = Math.pow(detA, n - 1);
      return makeNumericQuestion({
        id: globalId,
        subject: 'math',
        chapter: 'Matrices & Determinants',
        difficulty: 'Standard',
        prompt: `If A is a non-singular ${n}×${n} matrix with |A| = ${detA}, what is |adj(A)|?`,
        correctValue: adjDet,
        distractorOffsets: [Math.pow(detA, n) - adjDet, detA * n - adjDet, 2],
        explanation: `Using |adj(A)| = |A|^(n−1), we get ${detA}^(${n}−1) = ${adjDet}.`,
        rng,
      });
    }
    case 4: {
      // Derivative of polynomial at x = x0: f(x) = a x^3 + b x^2 + c x + d
      const a = randInt(rng, 1, 5);
      const b = randInt(rng, -6, 6);
      const c = randInt(rng, -8, 8);
      const d = randInt(rng, 1, 10);
      const x0 = randInt(rng, 1, 4);
      const deriv = 3 * a * x0 * x0 + 2 * b * x0 + c;
      const bTerm = b >= 0 ? `+ ${b}x²` : `− ${Math.abs(b)}x²`;
      const cTerm = c >= 0 ? `+ ${c}x` : `− ${Math.abs(c)}x`;
      return makeNumericQuestion({
        id: globalId,
        subject: 'math',
        chapter: 'Continuity & Differentiation',
        difficulty: 'Board',
        prompt: `If f(x) = ${a}x³ ${bTerm} ${cTerm} + ${d}, find f′(${x0}).`,
        correctValue: deriv,
        distractorOffsets: [b, -a * x0, 4],
        explanation: `f′(x) = ${3 * a}x² ${b >= 0 ? `+ ${2 * b}` : `− ${2 * Math.abs(b)}`}x ${c >= 0 ? `+ ${c}` : `− ${Math.abs(c)}`}. Substituting x = ${x0} gives f′(${x0}) = ${deriv}.`,
        rng,
      });
    }
    case 5: {
      // Slope of tangent to y = a x^2 + b x + c at x = x0
      const a = randInt(rng, 1, 6);
      const b = randInt(rng, -5, 7);
      const c = randInt(rng, 1, 9);
      const x0 = randInt(rng, 1, 5);
      const slope = 2 * a * x0 + b;
      const bStr = b >= 0 ? `+ ${b}x` : `− ${Math.abs(b)}x`;
      return makeNumericQuestion({
        id: globalId,
        subject: 'math',
        chapter: 'Applications of Derivatives',
        difficulty: 'Board',
        prompt: `Find the slope of the tangent to the curve y = ${a}x² ${bStr} + ${c} at x = ${x0}.`,
        correctValue: slope,
        distractorOffsets: [a * x0, -slope || 2, 3],
        explanation: `dy/dx = ${2 * a}x ${b >= 0 ? `+ ${b}` : `− ${Math.abs(b)}`}. At x = ${x0}, slope m = ${2 * a}(${x0}) + (${b}) = ${slope}.`,
        rng,
      });
    }
    case 6: {
      // Maximum or minimum value of quadratic f(x) = ±a(x - h)^2 + k
      const a = randInt(rng, 1, 5);
      const h = randInt(rng, -4, 4);
      const k = randInt(rng, -8, 12);
      const isMax = rng() > 0.5;
      const bCoeff = isMax ? 2 * a * h : -2 * a * h;
      const cCoeff = isMax ? k - a * h * h : k + a * h * h;
      const lead = isMax ? `−${a}x²` : `${a}x²`;
      const bStr = bCoeff === 0 ? '' : bCoeff > 0 ? ` + ${bCoeff}x` : ` − ${Math.abs(bCoeff)}x`;
      const cStr = cCoeff === 0 ? '' : cCoeff > 0 ? ` + ${cCoeff}` : ` − ${Math.abs(cCoeff)}`;
      return makeNumericQuestion({
        id: globalId,
        subject: 'math',
        chapter: 'Applications of Derivatives',
        difficulty: 'Standard',
        prompt: `Find the absolute ${isMax ? 'maximum' : 'minimum'} value of f(x) = ${lead}${bStr}${cStr} for all real x.`,
        correctValue: k,
        distractorOffsets: [h - k, a, -a],
        explanation: `Setting f′(x) = 0 gives critical point x = ${h}. Evaluating f(${h}) yields ${k}.`,
        rng,
      });
    }
    case 7: {
      // Definite integral ∫_0^a (3k x^2 + 2m x) dx = k a^3 + m a^2
      const k = randInt(rng, 1, 4);
      const m = randInt(rng, 1, 6);
      const a = randInt(rng, 1, 4);
      const integralVal = k * a * a * a + m * a * a;
      return makeNumericQuestion({
        id: globalId,
        subject: 'math',
        chapter: 'Integrals',
        difficulty: 'Board',
        prompt: `Evaluate the definite integral: ∫₀^${a} (${3 * k}x² + ${2 * m}x) dx.`,
        correctValue: integralVal,
        distractorOffsets: [k * a * a, -m * a, 6],
        explanation: `Antiderivative is [${k}x³ + ${m}x²] from 0 to ${a}, giving ${k}(${a}³) + ${m}(${a}²) = ${integralVal}.`,
        rng,
      });
    }
    case 8: {
      // Odd-even symmetry ∫_{-a}^a (p x^5 + q sin^3(x) + c) dx = 2*a*c
      const a = randInt(rng, 1, 5);
      const p = randInt(rng, 2, 9);
      const q = randInt(rng, 2, 9);
      const c = randInt(rng, 1, 8);
      const ans = 2 * a * c;
      return makeNumericQuestion({
        id: globalId,
        subject: 'math',
        chapter: 'Integrals',
        difficulty: 'Competitive',
        prompt: `Evaluate ∫_{−${a}}^{${a}} (${p}x⁵ + ${q}sin³x + ${c}) dx.`,
        correctValue: ans,
        distractorOffsets: [a * c - ans, p + q, -ans],
        explanation: `${p}x⁵ and ${q}sin³x are odd functions, so their integrals over [−${a}, ${a}] vanish. Only ∫_{−${a}}^{${a}} ${c} dx = 2(${a})(${c}) = ${ans} remains.`,
        rng,
      });
    }
    case 9: {
      // Order of Differential Equation
      const ord = randInt(rng, 1, 4);
      const pow = randInt(rng, 1, 3);
      const derivStr = ord === 1 ? 'dy/dx' : ord === 2 ? 'd²y/dx²' : ord === 3 ? 'd³y/dx³' : 'd⁴y/dx⁴';
      const { options, correctIndex } = buildUniqueOptions(rng, `${ord}`, ['1', '2', '3', '4']);
      return {
        id: globalId,
        subject: 'math',
        chapter: 'Differential Equations',
        difficulty: 'Board',
        prompt: `What is the order of the differential equation (${derivStr})^${pow} + 3x(dy/dx) − 5y = 0?`,
        options,
        correctIndex,
        explanation: `The highest-order derivative appearing in the equation is ${derivStr}, so its order is ${ord}.`,
      };
    }
    case 10: {
      // Integrating factor of dy/dx + (k/x) y = x^2 or dy/dx + a y = e^x
      const k = randInt(rng, 2, 7);
      const useTrig = rng() > 0.5;
      if (useTrig) {
        const { options, correctIndex } = buildUniqueOptions(rng, `x^${k}`, [
          `x^${k - 1}`,
          `e^(${k}x)`,
          `${k} ln|x|`,
        ]);
        return {
          id: globalId,
          subject: 'math',
          chapter: 'Differential Equations',
          difficulty: 'Standard',
          prompt: `Find the Integrating Factor (I.F.) of the linear differential equation: dy/dx + (${k}/x)y = x² (x > 0).`,
          options,
          correctIndex,
          explanation: `Here P(x) = ${k}/x. Integrating Factor = e^(∫(${k}/x)dx) = e^(${k} ln x) = x^${k}.`,
        };
      }
      const { options, correctIndex } = buildUniqueOptions(rng, `e^(${k}x)`, [
        `e^(−${k}x)`,
        `x^${k}`,
        `${k}x`,
      ]);
      return {
        id: globalId,
        subject: 'math',
        chapter: 'Differential Equations',
        difficulty: 'Board',
        prompt: `Find the Integrating Factor (I.F.) of the linear differential equation: dy/dx + ${k}y = e^(2x).`,
        options,
        correctIndex,
        explanation: `Here P(x) = ${k}. Integrating Factor = e^(∫ ${k} dx) = e^(${k}x).`,
      };
    }
    case 11: {
      // Vector Dot Product a . b
      const a1 = randInt(rng, -4, 6);
      const a2 = randInt(rng, -4, 6);
      const a3 = randInt(rng, -4, 6);
      const b1 = randInt(rng, -4, 6);
      const b2 = randInt(rng, -4, 6);
      const b3 = randInt(rng, -4, 6);
      const dot = a1 * b1 + a2 * b2 + a3 * b3;
      const fmtVec = (x: number, y: number, z: number) =>
        `${x}î ${y >= 0 ? `+ ${y}` : `− ${Math.abs(y)}`}ĵ ${z >= 0 ? `+ ${z}` : `− ${Math.abs(z)}`}k̂`;
      return makeNumericQuestion({
        id: globalId,
        subject: 'math',
        chapter: 'Vectors & 3D Geometry',
        difficulty: 'Board',
        prompt: `Find the scalar (dot) product a⃗ · b⃗ for a⃗ = ${fmtVec(a1, a2, a3)} and b⃗ = ${fmtVec(b1, b2, b3)}.`,
        correctValue: dot,
        distractorOffsets: [3, -2, 5],
        explanation: `a⃗ · b⃗ = (${a1})(${b1}) + (${a2})(${b2}) + (${a3})(${b3}) = ${dot}.`,
        rng,
      });
    }
    case 12: {
      // Orthogonal vectors condition: find lambda
      const b1 = randInt(rng, 1, 5);
      const b2 = randInt(rng, 1, 4);
      const a1 = randInt(rng, 1, 5);
      const a3 = randInt(rng, 1, 4);
      const lam = randInt(rng, 1, 6);
      // We construct a⃗ = a1 i + lam j + a3 k and b⃗ = b1 i - b2 j + b3 k such that a1*b1 - lam*b2 + a3*b3 = 0?
      // Simpler: solve for lambda where a⃗ = 2i + λj + k and b⃗ = b1 i + b2 j + b3 k => 2*b1 + λ*b2 + b3 = 0 => set b3 = -(2*b1 + lam*b2)
      const b3 = -(a1 * b1 + lam * b2);
      return makeNumericQuestion({
        id: globalId,
        subject: 'math',
        chapter: 'Vectors & 3D Geometry',
        difficulty: 'Standard',
        prompt: `Find the value of λ if vectors a⃗ = ${a1}î + λĵ + k̂ and b⃗ = ${b1}î + ${b2}ĵ ${b3 >= 0 ? `+ ${b3}` : `− ${Math.abs(b3)}`}k̂ are perpendicular.`,
        correctValue: lam,
        distractorOffsets: [-lam * 2, 2, -1],
        explanation: `Perpendicular vectors satisfy a⃗ · b⃗ = 0 ⇒ (${a1})(${b1}) + λ(${b2}) + (${b3}) = 0 ⇒ λ = ${lam}.`,
        rng,
      });
    }
    case 13: {
      // Distance between parallel planes ax + by + cz + d1 = 0 and ax + by + cz + d2 = 0 using Pythagorean triples
      const triples = [
        [1, 2, 2, 3],
        [2, 3, 6, 7],
        [3, 4, 12, 13],
        [2, 6, 9, 11],
      ];
      const [a, b, c, norm] = pickOne(rng, triples);
      const step = randInt(rng, 1, 6);
      const d1 = randInt(rng, -5, 5);
      const d2 = d1 + step * norm;
      return makeNumericQuestion({
        id: globalId,
        subject: 'math',
        chapter: 'Vectors & 3D Geometry',
        difficulty: 'Competitive',
        prompt: `What is the perpendicular distance between parallel planes ${a}x + ${b}y + ${c}z + (${d1}) = 0 and ${a}x + ${b}y + ${c}z + (${d2}) = 0?`,
        correctValue: step,
        unit: 'units',
        distractorOffsets: [norm - step, 2, -1],
        explanation: `Distance = |d₂ − d₁| / √(${a}² + ${b}² + ${c}²) = |${d2} − (${d1})| / ${norm} = ${step * norm} / ${norm} = ${step} units.`,
        rng,
      });
    }
    default: {
      // Conditional Probability P(A|B) = P(A∩B) / P(B)
      const denom = pickOne(rng, [10, 12, 15, 20]);
      const pBNum = randInt(rng, 4, denom - 2);
      const pIntNum = randInt(rng, 1, pBNum - 1);
      const ratio = Number((pIntNum / pBNum).toFixed(2));
      return makeNumericQuestion({
        id: globalId,
        subject: 'math',
        chapter: 'Probability',
        difficulty: 'Board',
        prompt: `Given P(B) = ${pBNum}/${denom} and P(A ∩ B) = ${pIntNum}/${denom}, calculate the conditional probability P(A | B) (rounded to 2 decimals).`,
        correctValue: ratio,
        decimals: 2,
        distractorOffsets: [0.15, 0.25, -0.1],
        explanation: `P(A | B) = P(A ∩ B) / P(B) = (${pIntNum}/${denom}) / (${pBNum}/${denom}) = ${pIntNum}/${pBNum} ≈ ${ratio.toFixed(2)}.`,
        rng,
      });
    }
  }
}
