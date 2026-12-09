import { describe, it, expect } from "vitest";
import { toSpeech, sentences } from "./toSpeech";
describe("toSpeech maths", () => {
  it("\\frac", () => expect(toSpeech("$\\frac{a}{b}$")).toBe("(a) over (b)"));
  it("nested \\frac and \\dfrac", () => expect(toSpeech("$\\dfrac{1}{\\frac{2}{3}}$")).toContain("(1) over ((2) over (3))"));
  it("^2 and ^3", () => { expect(toSpeech("$x^2$")).toBe("x squared"); expect(toSpeech("$y^3$")).toBe("y cubed"); expect(toSpeech("$x^{2}$")).toBe("x squared"); });
  it("^{n} and ^{n+1}", () => { expect(toSpeech("$a^{n}$")).toBe("a to the power (n)"); expect(toSpeech("$2^{n+1}$")).toContain("to the power (n plus 1)"); });
  it("\\sqrt", () => { expect(toSpeech("$\\sqrt{x+1}$")).toBe("the square root of (x plus 1)"); expect(toSpeech("$\\sqrt{b^2-4ac}$")).toContain("the square root of (b squared minus 4ac)"); });
  it("\\le \\ge \\ne", () => { expect(toSpeech("$x \\le 3$")).toBe("x less than or equal to 3"); expect(toSpeech("$a \\ne b$")).toBe("a not equal to b"); expect(toSpeech("$a \\geq 1$")).toContain("greater than or equal to"); });
  it("\\pi", () => expect(toSpeech("$2\\pi r$")).toBe("2 pi r"));
  it("\\sum with limits", () => expect(toSpeech("$\\sum_{i=1}^{n} i$")).toBe("the sum of from i equals 1 to n i"));
  it("equation with signs", () => { expect(toSpeech("$x = -3 + 2$")).toBe("x equals negative 3 plus 2"); expect(toSpeech("$a - b$")).toBe("a minus b"); });
  it("display maths ends a sentence", () => expect(toSpeech("So $$x^2=4$$ done")).toBe("So x squared equals 4. done"));
});
describe("toSpeech markdown", () => {
  it("strips markdown", () => { expect(toSpeech("# Title\n**bold** and *it* and `code`")).toBe("Title bold and it and code"); expect(toSpeech("[link](http://x.y)")).toBe("link"); });
  it("lists and code blocks", () => { expect(toSpeech("- one\n- two")).toBe(". one. two"); expect(toSpeech("```py\nx=1\n```")).toBe("code omitted.") ; });
  it("sentences", () => expect(sentences("One. Two! Three?")).toEqual(["One.", "Two!", "Three?"]));
});
