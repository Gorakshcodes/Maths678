
// Curriculum based on Standard Middle School Math Curriculum

interface CurriculumMap {
  [key: number]: string[];
}

export const GRADE_CURRICULUM: CurriculumMap = {
  6: [
    "G6 Unit 1: Ratios and Unit Rates",
    "G6 Unit 2: Arithmetic Operations & Division of Fractions",
    "G6 Unit 3: Rational Numbers",
    "G6 Unit 4: Expressions and Equations",
    "G6 Unit 5: Area, Surface Area, and Volume",
    "G6 Unit 6: Statistics"
  ],
  7: [
    "G7 Unit 1: Ratios and Proportional Relationships",
    "G7 Unit 2: Rational Numbers",
    "G7 Unit 3: Expressions and Equations",
    "G7 Unit 4: Percent and Proportional Relationships",
    "G7 Unit 5: Statistics and Probability",
    "G7 Unit 6: Geometry"
  ],
  8: [
    "G8 Unit 1: Integer Exponents and Scientific Notation",
    "G8 Unit 2: The Concept of Congruence",
    "G8 Unit 3: Similarity",
    "G8 Unit 4: Linear Equations",
    "G8 Unit 5: Examples of Functions from Geometry",
    "G8 Unit 6: Linear Functions",
    "G8 Unit 7: Irrational Numbers & Pythagorean Theorem"
  ]
};

export const DIFFICULTY_LEVELS: string[] = [
  "Primary (Basic recall)",
  "Conceptual (Understanding)",
  "Application (Word Problems)",
  "Complex (Multi-step)",
  "Mixed Review",
  "Elon Musk Level (First Principles)"
];

export const QUESTION_TYPES: string[] = [
  "Text-Based",
  "Multiple Choice"
];

export const SKILL_LEVELS = {
  1: "Proficient (Standard School Curriculum)",
  2: "Advanced (High Mastery)",
  3: "Expert (First Principles & Deep Logic)",
  4: "Olympiad (International Competition Level)",
  5: "Research (Super Intelligence / Genius)"
};

export const SKILL_EXAMPLES = {
  1: "Solve for x: 3x + 5 = 14",
  2: "A tank is 2/5 full. Adding 12 gallons makes it 2/3 full. What is the total capacity?",
  3: "Why does y=mx+b create a straight line? Prove it using similar triangles on the graph.",
  4: "Find all integer pairs (x, y) such that xy + x + y = 71.",
  5: "Under what condition does the linear Diophantine equation ax + by = c have NO integer solutions?"
};

export const MASTERY_THRESHOLD = 7; // 7 out of 10 correct to advance

// Mathematical symbols for the background animation
export const MATH_SYMBOLS = [
  "∑", "∫", "π", "√", "∞", "≠", "≈", "∆", "∇", "∂", "∀", "∃", "∈", "∉", 
  "E=mc²", "a²+b²=c²", "sin(x)", "log(x)", "φ", "Ω", "λ", "μ", "x", "y", "z"
];
