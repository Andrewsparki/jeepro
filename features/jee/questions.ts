export type Question = {
  id: string;
  subject: string;
  topic: string;
  prompt: string;
  options?: string[];
  answer: string;
  hint: string;
  solution: string;
};

export const questions: Question[] = [
  { id: "p1", subject: "Physics", topic: "Kinematics", prompt: "A projectile leaves level ground at 20 m/s and 30° above the horizontal. With g = 10 m/s², what is its time of flight in seconds?", answer: "2", hint: "Find the vertical component of velocity.", solution: "The initial vertical speed is 10 m/s. It takes 1 s to reach the apex and another 1 s to return." },
  { id: "p2", subject: "Physics", topic: "Circuits", prompt: "A 6 Ω and a 3 Ω resistor are connected in parallel across 12 V. Find the total current in amperes.", answer: "6", hint: "Both resistors have the same potential difference.", solution: "The branch currents are 12/6 = 2 A and 12/3 = 4 A. The total is 6 A." },
  { id: "p3", subject: "Physics", topic: "Gravitation", prompt: "What happens to the orbital period of a circular satellite when its orbital radius doubles?", options: ["It doubles", "It grows by a factor of 2√2", "It quadruples", "It stays the same"], answer: "1", hint: "Use Kepler’s third law.", solution: "The period scales as r raised to 3/2, so doubling r multiplies the period by 2√2." },
  { id: "c1", subject: "Chemistry", topic: "Equilibrium", prompt: "At 25 °C, find the pH of a 0.001 M aqueous HCl solution, treating HCl as fully dissociated.", answer: "3", hint: "Use the negative base-10 logarithm of the hydrogen ion concentration.", solution: "The hydrogen ion concentration is approximately 10⁻³ M, so pH = 3." },
  { id: "c2", subject: "Chemistry", topic: "Chemical kinetics", prompt: "A first-order reaction has a half-life of 10 min. What fraction remains after 30 min?", options: ["1/3", "1/6", "1/8", "1/10"], answer: "2", hint: "Count the number of half-lives.", solution: "Three half-lives pass, so the fraction remaining is (1/2)³ = 1/8." },
  { id: "c3", subject: "Chemistry", topic: "Bonding", prompt: "What is the molecular geometry of NH₃?", options: ["Trigonal planar", "Tetrahedral", "Trigonal pyramidal", "Bent"], answer: "2", hint: "Count lone pairs on nitrogen.", solution: "Nitrogen has three bonding pairs and one lone pair. The arrangement of atoms is trigonal pyramidal." },
  { id: "m1", subject: "Mathematics", topic: "Calculus", prompt: "Find the slope of the tangent to y = x³ − 4x at x = 2.", answer: "8", hint: "Differentiate before substituting.", solution: "The slope is 3x² − 4. At x = 2 this is 12 − 4 = 8." },
  { id: "m2", subject: "Mathematics", topic: "Probability", prompt: "Two fair dice are rolled. What is the probability of obtaining a sum of 9?", options: ["1/6", "1/9", "1/12", "1/18"], answer: "1", hint: "Count ordered outcomes.", solution: "The four successful pairs are (3,6), (4,5), (5,4), and (6,3). The probability is 4/36 = 1/9." },
  { id: "m3", subject: "Mathematics", topic: "Sequences", prompt: "An arithmetic progression starts at 5 with common difference 3. Find the sum of its first 10 terms.", answer: "185", hint: "Find the tenth term and average it with the first.", solution: "The tenth term is 32. The sum is 10 × (5 + 32)/2 = 185." },
];

export function isCorrect(question: Question, answer: string) {
  if (!answer.trim()) return false;
  if (question.options) return question.answer === answer;
  return Number(answer) === Number(question.answer);
}
