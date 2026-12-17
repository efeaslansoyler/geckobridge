import tseslint from "typescript-eslint";

type Comment = {
  type: "Line" | "Block";
  value: string;
  loc: { start: { line: number; column: number }; end: { line: number } };
};
const parseForESLint = tseslint.parser.parseForESLint as (
  source: string,
  options: { filePath: string; comment: true },
) => { ast: { comments: Comment[] } };

export function countUnexplainedComments(source: string, file: string): number {
  const { comments } = parseForESLint(source, { filePath: file, comment: true }).ast;
  const lines = source.split("\n");
  const standalone = ({ loc }: Comment) => lines[loc.start.line - 1].slice(0, loc.start.column).trim() === "";
  let count = 0;
  let whyEnd = -1;
  for (const comment of comments) {
    const { type, value, loc } = comment;
    if (type === "Line" && value.startsWith(" why:")) {
      whyEnd = standalone(comment) ? loc.end.line : -1;
    } else if (/^\s*(?:eslint-disable\b|@ts-)/.test(value)) {
      continue;
    } else if (type === "Line" && loc.start.line === whyEnd + 1 && standalone(comment)) {
      whyEnd = loc.end.line;
    } else {
      count++;
    }
  }
  return count;
}
