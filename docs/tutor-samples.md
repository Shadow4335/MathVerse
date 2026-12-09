# Tutor sample answers

The 8 test doubts from Appendix B, run through /api/tutor once per provider (forced, no fallback). Numbers are checked by hand in the review notes at the end.

## Provider: groq

Model config: openai/gpt-oss-120b. Date: 2026-12-09.

### Doubt 1 (mode: beginner)

**Student:** I don't understand quadratic equations.

**Tutor** (via groq):

_No answer (provider unavailable)._

### Doubt 2

**Student:** Why do we reverse the inequality sign when multiplying by a negative number?

**Tutor** (via groq):

### Why the sign flips  

Suppose we know  

\[
a > b .
\]

If we **add** the same number to both sides, the order stays the same  
(e.g. \(a+5 > b+5\)).  

Multiplying is different.  
Multiplying by a **positive** number just stretches the whole number line, so the
relative order is unchanged:

\[
a> b \;\Longrightarrow\; 2a>2b .
\]

Multiplying by a **negative** number does two things at once:

1. **It reverses direction** on the number line (think of looking in a mirror at
   the origin).  
2. It also stretches the distance.

So every point that was to the right of another point moves to the left of it after
the “flip”.  Hence the inequality sign must reverse:

\[
a>b \;\Longrightarrow\; (-1)a < (-1)b .
\]

In symbols, for any negative number \(c\),

\[
a>b \;\Longrightarrow\; ca < cb \qquad (c<0).
\]

---

#### Everyday picture  

Imagine you are standing on a road pointing east (the positive direction).  
If you walk **forward** 3 m, you end up 3 m east of where you started.  
If you walk **backward** 3 m, you end up 3 m west of where you started.  
Walking forward preserves “who is ahead”, walking backward swaps who is ahead.
Multiplying by a negative number is the same as “walking backward”.

---

**College source** – this reasoning is given in the course material *Inequalities*, pp. 3‑4.

### Doubt 3 (mode: steps)

**Student:** Explain the Euclidean Algorithm with an example.

**Tutor** (via groq):

**Euclidean Algorithm – Step‑by‑Step**

We will find the greatest common divisor (gcd) of the two integers  

\[
a=252,\qquad b=105 .
\]

The Euclidean algorithm repeatedly replaces the larger number by the remainder obtained when it is divided by the smaller number. When a remainder becomes \(0\), the last non‑zero remainder is the gcd.

---

### Step 1 – First division  

Divide the larger number \(252\) by the smaller number \(105\).

\[
252 = 105\cdot q_1 + r_1 ,\qquad 0\le r_1<105 .
\]

Using the calculator:

\[
\text{calculate}(\text{expression}="252/105") \rightarrow 2.4
\]

So the integer quotient is \(q_1=2\). Compute the remainder:

\[
r_1 = 252-105\cdot2 = 252-210 = 42 .
\]

**Why allowed?**  
Division with remainder is a basic property of integers: for any \(a,b>0\) there exist unique integers \(q,r\) with \(a=bq+r\) and \(0\le r<b\).

---

### Step 2 – Second division  

Now replace \(a\) by the previous divisor \(105\) and \(b\) by the remainder \(42\):

\[
105 = 42\cdot q_2 + r_2 ,\qquad 0\le r_2<42 .
\]

Calculator:

\[
\text{calculate}(\text{expression}="105/42") \rightarrow 2.5
\]

Thus \(q_2=2\) and

\[
r_2 = 105-42\cdot2 = 105-84 = 21 .
\]

**Why allowed?**  
We are applying the same division‑with‑remainder theorem to the new pair \((105,42)\).

---

### Step 3 – Third division  

Replace again: \(a\gets42\), \(b\gets21\).

\[
42 = 21\cdot q_3 + r_3 ,\qquad 0\le r_3<21 .
\]

Calculator:

\[
\text{calculate}(\text{expression}="42/21") \rightarrow 2
\]

So \(q_3=2\) and the remainder is

\[
r_3 = 42-21\cdot2 = 42-42 = 0 .
\]

**Why allowed?**  
When the remainder becomes zero, the algorithm stops. The last non‑zero remainder (\(21\)) is the gcd.

---

### Step 4 – Result  

\[
\boxed{\gcd(252,105)=21}
\]

---

### Quick Check  

1. Verify that \(21\) divides both original numbers:

\[
\text{calculate}(\text{expression}="252/21") \rightarrow 12
\]
\[
\text{calculate}(\text{expression}="105/21") \rightarrow 5
\]

Both quotients are integers, so \(21\) is a common divisor.

2. Verify that no larger integer divides both. Any common divisor must also divide the last non‑zero remainder, which is \(21\); therefore nothing larger than \(21\) can be a common divisor.

Hence the Euclidean algorithm correctly gives the gcd as \(21\).  

*(The explanation follows the standard textbook presentation; the steps are a supplementary illustration, not a direct citation from the college material.)*

### Doubt 4

**Student:** How do I know whether to use permutation or combination?

**Tutor** (via groq):

**When to use what?**  

1. **Ask yourself: “Does the order matter?”**  
   * If **yes** → **Permutation** (arrangements).  
   * If **no** → **Combination** (selections).

2. **Why it matters**  
   * **Permutation:** every different ordering counts as a new outcome.  
     *Example:* Picking 1st, 2nd, and 3rd prize winners from 10 contestants.  
   * **Combination:** only the set of items matters; swapping them doesn’t create a new outcome.  
     *Example:* Forming a 3‑person committee from the same 10 contestants.

3. **Quick checklist**  

| Situation | Order matters? | Use |
|-----------|----------------|-----|
| Arrange photos on a shelf | Yes | Permutation |
| Choose 2 toppings for a pizza | No  | Combination |
| Assign captain, vice‑captain, treasurer | Yes | Permutation |
| Pick a team of 4 players (no positions) | No  | Combination |

4. **Formulas** (from the course material)  

*Permutation:* \[
P(n,r)=\frac{n!}{(n-r)!}
\]  
*Combination:* \[
C(n,r)=\frac{n!}{r!\,(n-r)!}
\]  
(See *Mathematics–1 Counting: Lecture 1*, p. 7–9.)

---

### Everyday analogy  
Think of a **deck of cards**:

- **Permutation:** You deal out 3 cards one after another to three friends. Who gets which card matters → different orders = different deals.  
- **Combination:** You just pick any 3 cards to make a hand; the order you look at them doesn’t change the hand → only the set matters.

So, whenever a problem asks you to “arrange,” “order,” “rank,” or “assign positions,” go with **permutations**. When it asks you to “choose,” “select,” “form a committee,” or “pick a set,” go with **combinations**.

### Doubt 5 (mode: concept)

**Student:** Why is the slope of perpendicular lines the negative reciprocal?

**Tutor** (via groq):

### Quick picture of what “slope’’ means  

A line can be described by a **direction vector**.  
If you move from one point on the line to another, you change

\[
\Delta x \;\text{(run)}\qquad\text{and}\qquad \Delta y \;\text{(rise)} .
\]

The **slope** is just the ratio  

\[
m=\frac{\Delta y}{\Delta x}\;,
\]

so it tells you how steep the line is: “for every step right we go up by \(m\) steps”.

---

## Why perpendicular lines give a *negative reciprocal*  

1. **Take a direction vector \((\Delta x,\Delta y)\) for the first line.**  
   Its slope is  

   \[
   m_1=\frac{\Delta y}{\Delta x}.
   \]

2. **Rotate that vector by \(90^{\circ}\) (a right‑angle).**  
   Rotating \((a,b)\) anticlockwise by \(90^{\circ}\) swaps the coordinates and changes one sign:

   \[
   (a,b)\;\longrightarrow\;(-b,\,a).
   \]

   This new vector \((-\,\Delta y,\;\Delta x)\) points along any line that is **perpendicular** to the original one.

3. **Compute the slope of the rotated vector.**  

   \[
   m_2=\frac{\Delta x}{-\,\Delta y}= -\,\frac{1}{\displaystyle\frac{\Delta y}{\Delta x}}
        = -\frac{1}{m_1}.
   \]

   Hence  

   \[
   m_2 = -\frac{1}{m_1}\qquad\text{or}\qquad m_1\,m_2=-1.
   \]

   The two slopes are *negative reciprocals* of each other.

---

### A trigonometric viewpoint (the “angle‑with‑the‑x‑axis’’ picture)

If a line makes an angle \(\theta\) with the positive \(x\)-axis, its slope is  

\[
m=\tan\theta .
\]

For two perpendicular lines the angles differ by \(90^{\circ}\):

\[
\theta_2 = \theta_1 + 90^{\circ}.
\]

Using the tangent shift identity  

\[
\tan(\theta+90^{\circ}) = -\cot\theta = -\frac{1}{\tan\theta},
\]

we again obtain  

\[
m_2 = -\frac{1}{m_1}.
\]

---

### Special case: horizontal ↔ vertical  

A horizontal line has slope \(0\) (rise = 0).  
A vertical line has “undefined’’ slope (run = 0).  
These two are perpendicular, and the rule \(m_1 m_2 = -1\) fails only because we cannot write a number for the vertical slope. The geometric idea of a \(90^{\circ}\) rotation still holds.

---

### College‑material reference  

The textbook “Coordinate Geometry – Lines” states the rule explicitly:

> “\(m_1 m_2 = -1 \iff m_2 = -\dfrac{1}{m_1}\) … Horizontal and vertical lines are also perpendicular, but their slopes do not satisfy \(m_1 m_2 = -1\) because the slope of a vertical line is undefined.”  
> \([\,\text{Coordinate Geometry – Lines},\; p.\,14\text{–}15\,]\)

---

#### Bottom line  
Because a slope is just “rise over run”, turning a direction vector through a right angle swaps the coordinates and flips one sign. That algebraic swap turns the ratio \(\Delta y/\Delta x\) into \(-\Delta x/\Delta y\), i.e. the **negative reciprocal**. This is why perpendicular lines always have slopes that multiply to \(-1\) (except for the vertical/horizontal special case).

### Doubt 6 (mode: steps)

**Student:** Solve 2x² − 7x + 3 = 0 step by step.

**Tutor** (via groq):

**Solve \(2x^{2}-7x+3=0\) – Step‑by‑Step**

1. **Identify the coefficients**  
   The quadratic is in the standard form \(ax^{2}+bx+c=0\) with  
   \[
   a=2,\qquad b=-7,\qquad c=3.
   \]

2. **Compute the discriminant \(\Delta\)**  
   \[
   \Delta = b^{2}-4ac.
   \]  
   Using the calculator:  
   \[
   (-7)^{2}-4\cdot2\cdot3 = 49-24 = 25.
   \]  
   *Why allowed?* The discriminant tells us the nature of the roots and is part of the quadratic formula.

3. **Take the square‑root of the discriminant**  
   \[
   \sqrt{\Delta}= \sqrt{25}=5.
   \]  
   (We use the positive root because the quadratic formula needs \(\pm\sqrt{\Delta}\).)

4. **Apply the quadratic formula**  
   \[
   x=\frac{-b\pm\sqrt{\Delta}}{2a}.
   \]  
   Plugging in the numbers:  
   \[
   x=\frac{-(-7)\pm5}{2\cdot2}= \frac{7\pm5}{4}.
   \]

5. **Find the two solutions**  

   *First root* (\(+\) sign):  
   \[
   x_{1}= \frac{7+5}{4}= \frac{12}{4}=3.
   \]

   *Second root* (\(-\) sign):  
   \[
   x_{2}= \frac{7-5}{4}= \frac{2}{4}= \frac12.
   \]

6. **Answer**  
   \[
   \boxed{x=3\quad\text{or}\quad x=\dfrac12}
   \]

7. **Quick check** – Substitute each root back into the original equation:

   *For \(x=3\):*  
   \(2(3)^{2}-7(3)+3 = 2\cdot9-21+3 = 18-21+3 = 0.\)

   *For \(x=\frac12\):*  
   \(2\left(\frac12\right)^{2}-7\left(\frac12\right)+3 = 2\cdot\frac14-\frac{7}{2}+3 = \frac12-3.5+3 = 0.\)

   Both give zero, confirming the solutions are correct.

**Student:** Give me another example.

**Tutor** (via groq):

**Another quadratic‑equation example – solving \(x^{2}+4x+8=0\) step by step**

---

### 1. Write the equation in standard form  

The quadratic is already in the form  
\[
ax^{2}+bx+c=0,
\]  
with  

\[
a=1,\qquad b=4,\qquad c=8.
\]

---

### 2. Compute the discriminant \(\Delta=b^{2}-4ac\)  

\[
\Delta = 4^{2}-4\cdot1\cdot8 = 16-32 = -16.
\]  

*Why allowed?* The discriminant tells us whether the roots are real, repeated, or complex and is required by the quadratic formula.

---

### 3. Take the square‑root of \(\Delta\)  

\[
\sqrt{\Delta}= \sqrt{-16}=4i,
\]  
because \(\sqrt{-1}=i\).  

*Why allowed?* The quadratic formula uses \(\pm\sqrt{\Delta}\); when \(\Delta<0\) the roots are complex.

---

### 4. Apply the quadratic formula  

\[
x=\frac{-b\pm\sqrt{\Delta}}{2a}.
\]  

Substituting the numbers:

\[
x=\frac{-4\pm 4i}{2\cdot1}= \frac{-4\pm 4i}{2}.
\]

---

### 5. Simplify the two possibilities  

* **Root 1 (using “+”):**  

\[
x_{1}= \frac{-4+4i}{2}= -2+2i.
\]  

* **Root 2 (using “–”):**  

\[
x_{2}= \frac{-4-4i}{2}= -2-2i.
\]  

(We used basic fraction reduction \(\frac{-4}{2}=-2\) and \(\frac{4i}{2}=2i\).)

---

### 6. Final answer  

\[
\boxed{x=-2\pm 2i}
\]

---

### 7. Quick check (plug each root back in)

Take \(x_{1}=-2+2i\):

\[
\begin{aligned}
x_{1}^{2}+4x_{1}+8
&=(-2+2i)^{2}+4(-2+2i)+8\\
&= (4-8i-4)+(-8+8i)+8\\
&=0.
\end{aligned}
\]

The same computation with \(x_{2}=-2-2i\) also yields 0 (the conjugate gives the conjugate result, which cancels).  
Thus both roots satisfy the original equation.

---

**Take‑away:**  
- If \(\Delta>0\) you get two distinct real roots.  
- If \(\Delta=0\) you get one repeated real root.  
- If \(\Delta<0\) you get a pair of complex‑conjugate roots, as illustrated above.

**Student:** Explain using a real-life situation.

**Tutor** (HTTP 503: Both AI providers are unavailable right now. Try again in a minute.):

_No answer (provider unavailable)._

### Doubt 7 (mode: simple)

**Student:** Explain the change of base formula in simpler words.

**Tutor** (via groq):

**Change‑of‑Base Formula (in plain words)**  

When you have a logarithm with a “weird” base \(b\) (for example \(\log_{7} 23\)) and your calculator only knows how to do logs in base 10 or base \(e\), you can *convert* it to one of those familiar bases.

The rule is  

\[
\boxed{\displaystyle \log_{b} a \;=\; \frac{\log_{c} a}{\log_{c} b}}
\]

where  

* \(a\) is the number you’re taking the log of,  
* \(b\) is the original base, and  
* \(c\) is any base you’re comfortable with (commonly \(10\) or \(e\)).  

---

### Why does it work? (simple analogy)

Think of a **currency exchange**.  

*Suppose 1 £ (British pound) equals 1.3 € (euros).*  

If you want to know how many euros are in 5 £, you multiply:  

\[
5\text{ £} \times \frac{1.3\text{ €}}{1\text{ £}} = 6.5\text{ €}.
\]

The fraction \(\frac{1.3\text{ €}}{1\text{ £}}\) is the *exchange rate*.

In the change‑of‑base formula, \(\log_{c} a\) is the “value” of \(a\) measured in the new base \(c\), and \(\log_{c} b\) is the “exchange rate” that tells you how many “\(c\)‑units” correspond to one “\(b\)‑unit”. Dividing gives the value of \(a\) in the original base \(b\).

---

### Quick use‑case

To compute \(\log_{7} 23\) on a calculator that only does \(\log_{10}\) (written as **log**) :

\[
\log_{7} 23 = \frac{\log_{10} 23}{\log_{10} 7}.
\]

Just type `log(23) ÷ log(7)` and you’ll get the answer.

---

*The above explanation is a supplemental, friendly description; it is not quoted directly from the college course sheets.*

### Doubt 8

_Skipped: Circles › Tangents lesson not generated yet (only the chapter 12 pilot exists); context resolution is covered by the panel test instead._


## Provider: gemini

Model config: gemini-3.1-flash-lite. Date: 2026-12-09.

### Doubt 1 (mode: beginner)

**Student:** I don't understand quadratic equations.

**Tutor** (via gemini):

It is completely normal to find quadratic equations a bit tricky at first! Let’s break it down into simple pieces.

### What is a Quadratic Equation?
A quadratic equation is just an equation where the highest exponent of the variable (usually $x$) is **2**. It looks like this:

$$ax^2 + bx + c = 0$$

*   **$x$**: The unknown we want to find.
*   **$a, b,$ and $c$**: These are just fixed numbers (constants).
*   **$x^2$**: This "squared" part is what makes it "quadratic."

Think of it as a "balancing act"—we want to find the value of $x$ that makes the left side of the equation equal to zero.

---

### A Simple Example
Imagine the equation:
$$x^2 - 4 = 0$$

Here:
*   $a = 1$ (because $x^2$ is the same as $1 \cdot x^2$)
*   $b = 0$ (there is no plain "$x$" term)
*   $c = -4$

To solve this, we just need to isolate $x$:
1. Add $4$ to both sides: $x^2 = 4$
2. Ask yourself: "What number times itself gives me 4?"
3. The answer is $2$ (because $2 \times 2 = 4$) or $-2$ (because $-2 \times -2 = 4$).

So, $x = 2$ or $x = -2$.

---

### How would you like to proceed?
To help you best, let me know which of these sounds like the right next step:

1.  **"Can we try a slightly harder one together?"** (Maybe one with an $x$ term).
2.  **"What happens if we can't easily see the answer?"** (I can show you the Quadratic Formula).
3.  **"What do these look like on a graph?"** (Visualizing it can make it much easier to understand).

Which one feels like the best place to start?

### Doubt 2

**Student:** Why do we reverse the inequality sign when multiplying by a negative number?

**Tutor** (via gemini):

Think of the number line as a seesaw. 

If we have $3 > 2$, that is true—$3$ is further to the right. 

Now, if you multiply both sides by $-1$, you are essentially spinning the seesaw $180$ degrees. Everything that was on the positive side flips to the negative side:
*   $3$ becomes $-3$
*   $2$ becomes $-2$

On the number line, $-2$ is now to the right of $-3$. So, because the numbers "switched sides" relative to each other, the relationship flips: $-3 < -2$.

**Everyday Analogy:**
Imagine you are at a race. If Person A is **ahead of** Person B, it means they are further "forward." If suddenly everyone has to run in the **opposite direction** (multiplying by a negative), the person who was "ahead" is now "behind." The direction of who is "in front" has reversed!

(This is a supplementary explanation, not from the college sheets.)

### Doubt 3 (mode: steps)

**Student:** Explain the Euclidean Algorithm with an example.

**Tutor** (via gemini):

The **Euclidean Algorithm** is an efficient method for finding the **Greatest Common Divisor (GCD)** of two positive integers. The GCD is the largest positive integer that divides both numbers without leaving a remainder.

According to our course material, the Euclidean Algorithm relies on the principle that the GCD of two numbers also divides their difference, and by extension, their remainder when divided [Mathematics for Problem Solving, p. 14].

---

### The Euclidean Algorithm Steps

To find $\gcd(a, b)$ where $a > b$:
1. Divide $a$ by $b$ to get a quotient $q$ and a remainder $r$ ($a = bq + r$).
2. If $r = 0$, then $b$ is the GCD.
3. If $r \neq 0$, replace $a$ with $b$ and $b$ with $r$, then repeat the process.

---

### Example: Find $\gcd(270, 192)$

Let’s solve this step-by-step:

**Step 1: Divide 270 by 192**
$$270 = 192 \times 1 + 78$$
*Why:* We are performing the division algorithm ($a = bq + r$). The remainder is $78$. Since it is not $0$, we continue.

**Step 2: Divide 192 by 78**
$$192 = 78 \times 2 + 36$$
*Why:* We take the previous divisor ($192$) and the previous remainder ($78$). The new remainder is $36$. Still not $0$.

**Step 3: Divide 78 by 36**
$$78 = 36 \times 2 + 6$$
*Why:* We repeat the process with $78$ and $36$. The new remainder is $6$.

**Step 4: Divide 36 by 6**
$$36 = 6 \times 6 + 0$$
*Why:* The remainder is now $0$. According to the algorithm, the last non-zero remainder (or the divisor at this step) is the GCD.

**Final Answer:**
The $\gcd(270, 192) = 6$.

---

### Quick Check
*   $270 / 6 = 45$ (Exactly divisible)
*   $192 / 6 = 32$ (Exactly divisible)
*   Since $45$ and $32$ share no common factors (other than 1), $6$ is indeed the greatest common divisor.

(Note: This explanation is derived from the standard Euclidean Algorithm definition found in [Mathematics for Problem Solving, p. 14].)

### Doubt 4

**Student:** How do I know whether to use permutation or combination?

**Tutor** (via gemini):

Think of it like this: **Does the order matter?**

*   **Permutations = Position/Placement:** You care about the order. 
    *   *Analogy:* Think of a race. If you come in 1st, 2nd, or 3rd, it matters who is where! That is a permutation.
*   **Combinations = Collection/Committee:** You just care about who is in the group, not their order.
    *   *Analogy:* Think of a fruit salad. If you have apples, grapes, and bananas, it’s the same salad whether you put the apples or the bananas in the bowl first. That is a combination.

***

**Quick Rule of Thumb:**
*   **P**ermutation = **P**lacement (Order matters)
*   **C**ombination = **C**ommittee (Order doesn't matter)

Does that help clear up the confusion?

### Doubt 5 (mode: concept)

**Student:** Why is the slope of perpendicular lines the negative reciprocal?

**Tutor** (via gemini):

To understand why perpendicular lines have negative reciprocal slopes, let’s look at what happens when you rotate a line.

### The Intuition: A Rotation of 90 Degrees

Imagine you have a line with a slope of $m = \frac{\text{rise}}{\text{run}}$. 
*   If you move along this line, for every "run" units you move horizontally, you move "rise" units vertically.

Now, imagine rotating that entire line by $90^\circ$ to make it perpendicular. 
*   The original "run" (horizontal movement) now becomes a vertical movement.
*   The original "rise" (vertical movement) now becomes a horizontal movement.

Because you rotated the line, the **new slope** flips the rise and run: $\frac{\text{run}}{\text{rise}}$. Furthermore, because you are rotating into a different quadrant (or direction), the sign of the movement must reverse to maintain that $90^\circ$ angle. This gives us the negative: $-\frac{\text{run}}{\text{rise}}$.

### A Visual Example
Think of a line with a slope of $2$ (or $\frac{2}{1}$). This means for every $1$ step right, you go $2$ steps up.

If you rotate that movement by $90^\circ$:
1.  Your "right" becomes "up".
2.  Your "up" becomes "left" (which is negative direction).

So, for every $2$ steps up, you must go $1$ step left. Your new slope is $\frac{\text{rise}}{\text{run}} = \frac{1}{-2}$, or simply $-\frac{1}{2}$.

### The Mathematical Connection
If you have two perpendicular lines with slopes $m_1$ and $m_2$, the condition for them to be perpendicular is:
$$m_1 \times m_2 = -1$$

If you divide both sides by $m_1$, you get:
$$m_2 = -\frac{1}{m_1}$$

This confirms that the second slope must be the negative reciprocal of the first. 

***

*Supplementary explanation (not from college sheets).* Does that picture of "flipping and switching signs" make sense, or would you like to see how this looks on a coordinate plane?

### Doubt 6 (mode: steps)

**Student:** Solve 2x² − 7x + 3 = 0 step by step.

**Tutor** (via gemini):

To solve the quadratic equation $2x^2 - 7x + 3 = 0$, we can use the quadratic formula.

### Step 1: Identify the coefficients
For a quadratic equation in the form $ax^2 + bx + c = 0$, the coefficients are:
*   $a = 2$
*   $b = -7$
*   $c = 3$

### Step 2: Use the quadratic formula
The quadratic formula is given by:
$$x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$$
*(Source: Standard algebraic formula)*

### Step 3: Calculate the discriminant ($b^2 - 4ac$)
Let's substitute our values into the discriminant part of the formula:
$$(-7)^2 - 4(2)(3)$$



### Step 4: Solve for $x$
Now, substitute the discriminant back into the full formula:
$$x = \frac{-(-7) \pm \sqrt{25}}{2(2)}$$
$$x = \frac{7 \pm 5}{4}$$

This gives us two possible values for $x$:

1.  $x_1 = \frac{7 + 5}{4} = \frac{12}{4} = 3$
2.  $x_2 = \frac{7 - 5}{4} = \frac{2}{4} = 0.5$

***

**Answer:**
The solutions are $x = 3$ and $x = 0.5$.

**Quick Check:**
If we plug $x = 3$ back into the original equation:
$2(3)^2 - 7(3) + 3$

The result is $0$, so the solution is correct.

**Student:** Give me another example.

**Tutor** (via gemini):

Let's solve another quadratic equation: **$x^2 - 5x + 6 = 0$**.

### Step 1: Identify the coefficients
For the standard form $ax^2 + bx + c = 0$:
*   $a = 1$
*   $b = -5$
*   $c = 6$

### Step 2: Use the quadratic formula
We use $x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$.

### Step 3: Calculate the discriminant
We calculate $b^2 - 4ac$:
$$(-5)^2 - 4(1)(6)$$
The discriminant is $1$.

### Step 4: Solve for $x$
Now substitute the values into the formula:
$$x = \frac{-(-5) \pm \sqrt{1}}{2(1)}$$
$$x = \frac{5 \pm 1}{2}$$

This gives us two solutions:
1. $x_1 = \frac{5 + 1}{2} = \frac{6}{2} = 3$
2. $x_2 = \frac{5 - 1}{2} = \frac{4}{2} = 2$

***

**Answer:**
The solutions are $x = 3$ and $x = 2$.

**Quick Check:**
If we plug $x = 2$ back into the original equation:
$2^2 - 5(2) + 6 = 4 - 10 + 6 = 0$.
The solution is correct!

**Student:** Explain using a real-life situation.

**Tutor** (via gemini):

Quadratic equations are incredibly useful in real life because they describe **trajectories**—the paths objects take when they are thrown, kicked, or launched.

### A Real-Life Scenario: Throwing a Ball
Imagine you are standing on a balcony and throw a ball upward. The height ($h$) of the ball in meters after $t$ seconds can be modeled by a quadratic equation.

Let’s use this model: **$h = -t^2 + 4t + 5$**

Suppose we want to know **when** the ball will hit the ground. When the ball hits the ground, its height is $0$. So, we set the equation to zero:
$$-t^2 + 4t + 5 = 0$$

### Step 1: Identify coefficients
Here, $a = -1$, $b = 4$, and $c = 5$.

### Step 2: Use the quadratic formula
$$t = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$$

### Step 3: Calculate the discriminant
$$b^2 - 4ac = (4)^2 - 4(-1)(5) = 16 + 20 = 36$$
Since $\sqrt{36} = 6$, this will be a clean calculation.

### Step 4: Solve for time ($t$)
$$t = \frac{-4 \pm 6}{2(-1)}$$
$$t = \frac{-4 \pm 6}{-2}$$

This gives us two results:
1. $t_1 = \frac{-4 + 6}{-2} = \frac{2}{-2} = -1$
2. $t_2 = \frac{-4 - 6}{-2} = \frac{-10}{-2} = 5$

***

### What do these numbers mean?
*   **$t = 5$ seconds:** This makes perfect sense! It’s the time that has passed after you threw the ball when it hits the ground.
*   **$t = -1$ second:** In physics, negative time represents a point *before* you threw the ball (if the ball had been following that same path all along). Since we only care about the moment after the throw, we ignore the negative answer.

**Answer:**
The ball hits the ground exactly **5 seconds** after you throw it.

**Quick Check:**
If we put $t=5$ back into our original height equation:
$-(5)^2 + 4(5) + 5 = -25 + 20 + 5 = 0$.
The math holds up!

### Doubt 7 (mode: simple)

**Student:** Explain the change of base formula in simpler words.

**Tutor** (via gemini):

The change of base formula is like having a **universal translator** for logarithms. 

Sometimes, your calculator only understands logs with base 10 or base $e$, but you might have a problem with a different base. This formula lets you rewrite that problem into a language your calculator speaks.

### The Formula
If you have $\log_b(a)$, you can pick any new base $c$ (usually $10$ or $e$) and write it as a fraction:

$$\log_b(a) = \frac{\log_c(a)}{\log_c(b)}$$

### An Analogy
Imagine you are at a foreign store where they only accept Euros, but you only have Dollars. The "change of base" is like going to a currency exchange kiosk. You trade your Dollars ($a$) and the local exchange rate ($b$) into a common currency ($c$) so you can actually use the money to buy what you need.

***

*Supplementary explanation (not from college sheets).* 

Does that help it make sense, or would you like to see an example using numbers?

### Doubt 8

_Skipped: Circles › Tangents lesson not generated yet (only the chapter 12 pilot exists); context resolution is covered by the panel test instead._

## Provider: groq

Model config: openai/gpt-oss-120b. Date: 2026-12-09.

### Doubt 1 (mode: beginner)

**Student:** I don't understand quadratic equations.

**Tutor** (via groq):

### What is a quadratic equation?

A **quadratic equation** is an equation that contains the variable \(x\) raised to the second power (i.e. \(x^2\)) and nothing higher than that.  
Its most common “standard” form is  

\[
ax^{2}+bx+c=0,
\]

where  

* \(a,\;b,\;c\) are numbers (called **coefficients**).  
* \(a\neq 0\) (otherwise the term \(ax^{2}\) would disappear and the equation would become linear).  

The word **quadratic** comes from the Latin *quadratus* meaning “square”, because the highest power is a square \((x^2)\).

> **College source:** “Quadratic Equation … \(ax^{2}+bx+c=0\)” – *Quadratic Equations*, Newton School of Technology, Mathematics for Problem Solving, p. 1‑2 (college material).

---

### 1. Why do we care about solving it?

“Solving” means finding all numbers \(x\) that make the equation true. Those numbers are called **roots** or **solutions**.  

A quadratic can have

* two different real roots,
* one repeated real root, or
* no real roots (the solutions are complex numbers).

The method we use depends on how easy it is to rewrite the equation.

---

## 2. Three basic methods (one idea at a time)

### 2.1 Factoring (when possible)

If the left‑hand side can be written as a product of two linear factors, e.g.

\[
(ax+b)(cx+d)=0,
\]

then we use the **Zero‑Product Property**:

\[
\text{If }uv=0,\text{ then }u=0\text{ or }v=0.
\]

**Example:** Solve \(x^{2}+5x+6=0\).

We look for two numbers whose **product** is \(6\) (the constant term) and whose **sum** is \(5\) (the coefficient of \(x\)).  
Those numbers are \(2\) and \(3\).

\[
x^{2}+5x+6 = (x+2)(x+3)=0.
\]

Hence  

\[
x+2=0 \;\; \text{or} \;\; x+3=0 \quad\Longrightarrow\quad
\boxed{x=-2\;\text{or}\;x=-3}.
\]

*The factor‑finding step is illustrated in the college sheet (p. 7‑8).*  

---

### 2.2 Completing the square  

When factoring is not obvious, we can rewrite the quadratic as a perfect square plus (or minus) a constant.

**Steps for \(x^{2}+bx+c=0\):**

1. Move the constant term to the right: \(x^{2}+bx = -c\).
2. Add \(\bigl(\frac{b}{2}\bigr)^{2}\) to **both** sides.  
   This makes the left side a perfect square: \((x+\frac{b}{2})^{2}\).
3. Solve the resulting linear equation after taking square roots.

**Example:** Solve \(x^{2}-8x+13=0\).

1. \(x^{2}-8x = -13\).  
2. \(\displaystyle\left(\frac{-8}{2}\right)^{2}=(-4)^{2}=16\). Add 16 to both sides:

\[
x^{2}-8x+16 = -13+16 \;\Longrightarrow\; (x-4)^{2}=3.
\]

3. Take square roots:

\[
x-4 = \pm\sqrt{3}\;\Longrightarrow\; x = 4 \pm \sqrt{3}.
\]

So the solutions are \(\boxed{x=4+\sqrt3,\;x=4-\sqrt3}\).

---

### 2.3 Quadratic formula (works for every quadratic)

From completing the square, one can derive the **quadratic formula**:

\[
\boxed{x=\frac{-b\pm\sqrt{b^{2}-4ac}}{2a}}.
\]

*Derivation can be found in the course sheet; the formula itself is a standard result.*

**Key pieces in the formula**

* **Discriminant** \(\Delta = b^{2}-4ac\).  
  - \(\Delta>0\): two distinct real roots.  
  - \(\Delta=0\): one repeated real root.  
  - \(\Delta<0\): no real roots (two complex conjugates).

**Example:** Solve \(2x^{2}+3x-2=0\).

First compute the discriminant:

\[
\Delta = 3^{2} - 4\cdot 2\cdot (-2) = 9 + 16 = 25.
\]

(We used the **calculate** tool to avoid arithmetic mistakes.)

\[
\text{Result}= \text{calculate}({"expression":"3^2 - 4*2*(-2)"})
\]

\[
\Delta = 25.
\]

Now apply the formula:

\[
x = \frac{-3 \pm \sqrt{25}}{2\cdot 2}
   = \frac{-3 \pm 5}{4}.
\]

Two possibilities:

* \(x = \frac{-3+5}{4} = \frac{2}{4}= \frac12\).
* \(x = \frac{-3-5}{4} = \frac{-8}{4}= -2\).

\[
\boxed{x=\frac12 \text{ or } x=-2 }.
\]

---

## 3. Quick checklist when you see a quadratic

| Situation | Best first try | Why |
|-----------|----------------|-----|
| Small integer coefficients & you can spot two numbers whose product = \(c\) and sum = \(b\) | **Factor** | Fastest, gives integer roots. |
| Coefficients are not friendly, but you can finish the square easily | **Complete the square** | Gives exact radical form. |
| Anything else (or you just want a universal method) | **Quadratic formula** | Works for every \(a,b,c\). |

---

### TL;DR (very short)

*Quadratic equation:* \(ax^{2}+bx+c=0\) (with \(a\neq0\)).  
Solve it by **factoring**, **completing the square**, or the **quadratic formula** \(x=\frac{-b\pm\sqrt{b^{2}-4ac}}{2a}\).  
The discriminant \(b^{2}-4ac\) tells you how many real solutions there are.

Feel free to ask for a worked example of any of the three methods, or to try solving one yourself and we can check it together!

### Doubt 6 (mode: steps)

**Student:** Solve 2x² − 7x + 3 = 0 step by step.

**Tutor** (HTTP 503: Both AI providers are unavailable right now. Try again in a minute.):

_No answer (provider unavailable)._

**Student:** Give me another example.

**Tutor** (HTTP 503: Both AI providers are unavailable right now. Try again in a minute.):

_No answer (provider unavailable)._

**Student:** Explain using a real-life situation.

**Tutor** (HTTP 503: Both AI providers are unavailable right now. Try again in a minute.):

_No answer (provider unavailable)._

## Review notes (numbers checked by hand)

- Doubt 6 (Groq and Gemini): Δ = (−7)² − 4·2·3 = 25, roots x = 3 and x = 1/2; both substitute back to 0. Second example x² + 4x + 8 = 0: Δ = −16, roots −2 ± 2i. Correct.
- Doubt 3: Groq gcd(252, 105): 252 = 2·105 + 42, 105 = 2·42 + 21, 42 = 2·21, so 21. Gemini gcd(270, 192): 270 = 1·192 + 78, 192 = 2·78 + 36, 78 = 2·36 + 6, 36 = 6·6, so 6. Correct.
- Doubt 7: the change-of-base formula as stated is correct; the answer has no numeric example.
- Calls to the calculator tool were used for the arithmetic shown ("Using the calculator" in Groq answers).
- Doubt 8 was not run: the Circles › Tangents lesson is not generated yet (only chapter 12 exists). Page-context resolution was checked separately with the lesson panel on a chapter 12 lesson (context pill shown, answer sent).

## Run notes and gaps

- Gemini free quota for `gemini-3.8-flash`/`3.6-flash` was exhausted. The Gemini section was produced with `gemini-3.1-flash-lite`, the only Gemini model with quota left at the time.
- Groq run: doubt 1 and the third turn of doubt 6 returned "provider unavailable" on the first run (free-tier rate limit). A retry for those two also failed for doubt 6. These gaps are not filled, so the Groq sample set is incomplete.
- Doubt 1's first Groq run and the later retry sections are both kept above, in order, so nothing was hidden.
