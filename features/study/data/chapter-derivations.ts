export const chapterDerivations: Record<string, { title: string; steps: [string, string][] }> = {
  gravitation: { title: "Circular orbital speed", steps: [
    ["Set gravitational force equal to the centripetal force it supplies.", String.raw`\frac{GMm}{r^2}=\frac{mv^2}{r}`],
    ["Cancel the satellite mass and solve for the positive speed.", String.raw`v=\sqrt{\frac{GM}{r}}`],
  ] },
  "kinetic-theory": { title: "RMS speed in an ideal gas", steps: [
    ["Combine the kinetic expression for pressure with the ideal gas law, where N is the number of particles.", String.raw`\frac{Nm v_{\rm rms}^2}{3V}=\frac{Nk_BT}{V}`],
    ["Cancel the common factors and take the positive square root.", String.raw`v_{\rm rms}=\sqrt{\frac{3k_BT}{m}}`],
  ] },
  optics: { title: "Young’s fringe spacing", steps: [
    ["For small angles, the path difference at screen displacement x is approximately dx/D.", String.raw`\Delta \simeq d\sin\theta \simeq \frac{dx}{D}`],
    ["Bright fringe m satisfies Δ=mλ. Subtract adjacent fringe positions.", String.raw`x_m=\frac{m\lambda D}{d},\qquad \beta=x_{m+1}-x_m=\frac{\lambda D}{d}`],
  ] },
  "chemical-kinetics": { title: "First-order integrated rate law", steps: [
    ["For a first-order decay with constant rate coefficient k, separate concentration and time.", String.raw`\frac{d[A]}{[A]}=-k\,dt`],
    ["Integrate from the initial concentration to the concentration at time t, then exponentiate.", String.raw`\ln\frac{[A]_t}{[A]_0}=-kt,\qquad [A]_t=[A]_0e^{-kt}`],
  ] },
  "some-basic-concepts-in-chemistry": { title: "Mass and mole amount", steps: [
    ["Molar mass is the mass per mole. For a sample of a single substance, multiply by the amount.", String.raw`m=nM`],
    ["Divide by the molar mass to isolate the amount. Matching mass units cancel.", String.raw`n=\frac{m}{M}`],
  ] },
  sets: { title: "Why inclusion–exclusion subtracts the overlap", steps: [
    ["Split the union into three disjoint pieces.", String.raw`A\cup B=(A\setminus B)\sqcup(A\cap B)\sqcup(B\setminus A)`],
    ["Adding the sizes of A and B counts their intersection twice. Remove one copy.", String.raw`n(A\cup B)=n(A)+n(B)-n(A\cap B)`],
  ] },
  "quadratic-equations": { title: "Quadratic formula by completing the square", steps: [
    ["For a nonzero leading coefficient, multiply by 4a and complete the square.", String.raw`ax^2+bx+c=0\quad\Longrightarrow\quad(2ax+b)^2=b^2-4ac`],
    ["Take both square roots and isolate x. For negative discriminant the solutions are complex.", String.raw`x=\frac{-b\pm\sqrt{b^2-4ac}}{2a}`],
  ] },
  differentiability: { title: "Differentiate the square function from the limit", steps: [
    ["Expand and cancel for h ≠ 0.", String.raw`\frac{(x+h)^2-x^2}{h}=\frac{2xh+h^2}{h}=2x+h`],
    ["Let h tend to zero.", String.raw`\frac{d}{dx}x^2=\lim_{h\to0}(2x+h)=2x`],
  ] },
  sequence: { title: "Sum an arithmetic progression", steps: [
    ["Write the sum both forward and backward. Each paired position sums to the same first-plus-last value.", String.raw`a_k+a_{n+1-k}=a_1+a_n`],
    ["The two sums together contain n such pairs.", String.raw`2S_n=n(a_1+a_n)\quad\Longrightarrow\quad S_n=\frac{n}{2}(a_1+a_n)`],
  ] },
  "p-c": { title: "Counting unordered selections", steps: [
    ["Count ordered selections of r distinct objects from n.", String.raw`{}^nP_r=n(n-1)\cdots(n-r+1)=\frac{n!}{(n-r)!}`],
    ["Each unordered selection occurs in r! different orders. Divide out that repetition.", String.raw`{n\choose r}=\frac{{}^nP_r}{r!}=\frac{n!}{r!(n-r)!}`],
  ] },
};
