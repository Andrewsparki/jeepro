"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { chapterDerivations } from "@/features/study/data/chapter-derivations";
import { getChapterGuide } from "@/features/study/data/chapter-guide";
import { MathRenderer } from "@/components/ui/math-renderer";

const panel = "app-panel app-panel-padding space-y-3";
const models: Record<string, { x: string; y: string; points: number[][] }> = {
  "physics-measurement": { x: "Measured length (cm)", y: "Relative error (%)", points: [1, 2, 4, 5, 10].map((x) => [x, 10/x]) },
  "laws-of-motion": { x: "Net force (N), mass = 3 kg", y: "Acceleration (m/s²)", points: [0, 3, 6, 9, 12].map((x) => [x, x/3]) },
  "work-energy-power": { x: "Speed (m/s), mass = 2 kg", y: "Kinetic energy (J)", points: [0, 1, 2, 3, 4].map((x) => [x, x*x]) },
  "rotational-motion": { x: "Torque (N m), I = 2 kg m²", y: "Angular acceleration (rad/s²)", points: [0, 2, 4, 6, 8].map((x) => [x, x/2]) },
  gravitation: { x: "Orbital radius r/r₀", y: "Circular speed v/v₀", points: [1, 2, 3, 4, 5].map((x) => [x, 1/Math.sqrt(x)]) },
  thermodynamics: { x: "Heat input Q (J), work by gas = 80 J", y: "Change in internal energy (J)", points: [0, 80, 150, 225, 300].map((x) => [x, x-80]) },
  "kinetic-theory": { x: "Absolute temperature T/T₀", y: "RMS speed v/v₀", points: [1, 2, 3, 4, 5].map((x) => [x, Math.sqrt(x)]) },
  "oscillations-waves": { x: "Displacement (m), ω = 3 rad/s", y: "Acceleration (m/s²)", points: [-.2, -.1, 0, .1, .2].map((x) => [x, -9*x]) },
  "magnetic-effects-of-current-magnetism": { x: "Angle between v and B (degrees)", y: "Force divided by |q|vB", points: [0, 30, 60, 90, 120, 150, 180].map((x) => [x, Math.sin(Math.PI*x/180)]) },
  "emi-ac": { x: "Flux rate (Wb/s), 50 turns", y: "Signed emf (V)", points: [-.2, -.1, 0, .1, .2].map((x) => [x, -50*x]) },
  "electromagnetic-waves": { x: "Frequency (MHz), in vacuum", y: "Wavelength (m)", points: [50, 75, 100, 150, 200].map((x) => [x, 300/x]) },
  optics: { x: "Slit separation d/d₀", y: "Fringe spacing β/β₀", points: [1, 1.5, 2, 2.5, 3].map((x) => [x, 1/x]) },
  "dual-nature": { x: "Photon energy (eV), work function = 2 eV", y: "Stopping voltage (V)", points: [2, 3, 4, 5, 6].map((x) => [x, x-2]) },
  atoms: { x: "Hydrogen principal quantum number n", y: "Bound energy (eV)", points: [1, 2, 3, 4, 5].map((x) => [x, -13.6/(x*x)]) },
  "experimental-skills": { x: "Observed reading (cm)", y: "Corrected reading (cm), zero error = +0.02 cm", points: [1, 1.5, 2, 2.34, 3].map((x) => [x, x-.02]) },
  "some-basic-concepts-in-chemistry": { x: "Mass of water (g)", y: "Amount (mol)", points: [0, 9, 18, 27, 36].map((x) => [x, x/18]) },
  "atomic-structure": { x: "Principal quantum number n, He⁺", y: "Bound energy (eV)", points: [1, 2, 3, 4].map((x) => [x, -54.4/(x*x)]) },
  "chemical-bonding-and-molecular-structure": { x: "Antibonding electrons, 8 bonding electrons", y: "Bond order", points: [0, 2, 4, 6, 8].map((x) => [x, (8-x)/2]) },
  "purification-and-characterisation-of-organic-compounds": { x: "Spot distance (cm), 5 cm solvent front", y: "Retention factor Rf", points: [0, 1, 2, 3, 4, 5].map((x) => [x, x/5]) },
  "organic-compounds-containing-halogens": { x: "Relative nucleophile concentration, fixed substrate", y: "Relative SN2 rate", points: [0, 1, 2, 3, 4].map((x) => [x, x]) },
  limits: { x: "x, approaching 2", y: "(x²−4)/(x−2)", points: [[1,3],[1.8,3.8],[1.95,3.95],[2.05,4.05],[2.2,4.2],[3,5]] },
  continuity: { x: "x (radians)", y: "sin(x)/x, extended at x=0", points: [-2,-1,-.5,0,.5,1,2].map((x) => [x, x === 0 ? 1 : Math.sin(x)/x]) },
  trigonometry: { x: "x (radians)", y: "sin x", points: Array.from({ length: 17 }, (_, i) => [i*Math.PI/8, Math.sin(i*Math.PI/8)]) },
  kinematics: { x: "Time (s)", y: "Velocity (m/s)", points: [[0, 2], [1, 5], [2, 8], [3, 11], [4, 14]] },
  "current-electricity": { x: "Current (A)", y: "Voltage (V)", points: [[0, 0], [.5, 2], [1, 4], [1.5, 6], [2, 8]] },
  electrostatics: { x: "r/r₀", y: "E/E₀", points: [[1, 1], [1.5, 4/9], [2, .25], [2.5, .16], [3, 1/9]] },
  nuclei: { x: "Number of half-lives", y: "Fraction remaining", points: [[0, 1], [1, .5], [2, .25], [3, .125], [4, .0625]] },
  "chemical-kinetics": { x: "Time (min)", y: "Fraction remaining", points: [[0, 1], [10, .5], [20, .25], [30, .125], [40, .0625]] },
  solutions: { x: "Mole fraction of A", y: "Partial pressure (kPa)", points: [[0, 0], [.25, 20], [.5, 40], [.75, 60], [1, 80]] },
  differentiability: { x: "x", y: "Slope of x²", points: [[-2, -4], [-1, -2], [0, 0], [1, 2], [2, 4]] },
  integral: { x: "x", y: "x²", points: [[0, 0], [.5, .25], [1, 1], [1.5, 2.25], [2, 4]] },
  "differential-equations": { x: "x", y: "3e²ˣ", points: [0, .25, .5, .75, 1].map((x) => [x, 3 * Math.exp(2 * x)]) },
  "quadratic-equations": { x: "x", y: "x² + 2x + 5", points: [-4,-3,-2,-1,0,1,2].map((x) => [x, x*x+2*x+5]) },
  sequence: { x: "Term number", y: "Term value", points: [1,2,3,4,5].map((n) => [n, 2*n+1]) },
  "properties-of-solids-liquids": { x: "Strain", y: "Stress (MPa)", points: [[0,0],[.00025,50],[.0005,100],[.00075,150]] },
};

export function ChapterGuideTab({ slug, mode }: { slug: string; mode: "notes" | "derivations" | "graphs" | "revision" | "practice" | "flashcards" }) {
  const guide = getChapterGuide(slug);
  if (!guide) return null;
  const model = models[slug];
  const derivation = chapterDerivations[slug];

  if (mode === "flashcards") {
    return <section className={panel}>
      <h2 className="app-section-title">Recall the key result</h2>
      <p>{guide.note}</p>
      <details className="border-t border-border pt-3">
        <summary className="cursor-pointer font-medium text-accent">Reveal the relation</summary>
        <MathRenderer content={"$$" + guide.formula + "$$"} />
      </details>
    </section>;
  }

  if (mode === "practice" || mode === "revision") {
    return <section className={panel}>
      <h2 className="app-section-title">{mode === "practice" ? "Original practice question" : "Quick recall"}</h2>
      {mode === "revision" && <p>{guide.note}</p>}
      <p>{guide.question}</p>
      <details className="border-t border-border pt-3">
        <summary className="cursor-pointer font-medium text-accent">Reveal worked answer</summary>
        <p className="mt-2">{guide.solution}</p>
      </details>
    </section>;
  }

  return <section className={panel}>
    <h2 className="app-section-title">{mode === "notes" ? "Chapter guide" : mode === "derivations" ? "Worked reasoning" : model ? "Chapter plot" : "Concept model"}</h2>
    <p>{guide.note}</p>
    <MathRenderer content={"$$" + guide.formula + "$$"} />
    {mode === "graphs" && model && <>
      <div className="h-56 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={[...model.points.map(([x, y]) => ({ x, y })), ...(slug === "limits" ? [{ x: 2, y: null }] : [])].sort((a, b) => a.x - b.x)} margin={{ top: 8, right: 16, left: 0, bottom: 10 }}>
            <CartesianGrid stroke="var(--border)" />
            <XAxis dataKey="x" type="number" domain={["dataMin", "dataMax"]} stroke="var(--muted-foreground)" />
            <YAxis stroke="var(--muted-foreground)" />
            <Tooltip contentStyle={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }} />
            <Line dataKey="y" stroke="var(--accent)" strokeWidth={2} strokeOpacity={["atoms", "atomic-structure", "sequence"].includes(slug) ? 0 : 1} dot={{ fill: "var(--accent)", r: 3 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="app-caption">Horizontal: {model.x} · Vertical: {model.y}. {["atoms", "atomic-structure", "sequence"].includes(slug) ? "Points show discrete values." : "Lines connect sample points."}</p>
      <details>
        <summary className="cursor-pointer text-sm text-accent">Show plotted values</summary>
        <table className="mt-2 text-sm">
          <thead><tr><th scope="col" className="pr-6">{model.x}</th><th scope="col">{model.y}</th></tr></thead>
          <tbody>{model.points.map(([x,y]) => <tr key={x}><td>{Number(x.toPrecision(5))}</td><td>{Number(y.toPrecision(5))}</td></tr>)}</tbody>
        </table>
      </details>
    </>}
    {mode === "graphs" && !model && <p className="app-caption">This model is shown as a relation and a worked example.</p>}
    {mode === "derivations" && derivation && <div className="space-y-3 border-t border-border pt-3">
      <h3 className="app-section-title">{derivation.title}</h3>
      <ol className="list-decimal space-y-3 pl-5">
        {derivation.steps.map(([text, formula]) => <li key={text}>
          <p>{text}</p>
          <MathRenderer content={"$$" + formula + "$$"} />
        </li>)}
      </ol>
    </div>}
    <p className="font-medium">{guide.question}</p>
    <p>{guide.solution}</p>
  </section>;
}
