/**
 * ids.ts — stable ID generation for findings, questions, and checklist rows.
 *
 * IDs are generated from a counter that is local to one review() call.
 * This keeps results reproducible across identical inputs (no randomness, no Date).
 * The counter is reset by calling the counter factory.
 *
 * Usage:
 *   const nextId = makeCounter('q')
 *   nextId() // 'q0001'
 *   nextId() // 'q0002'
 */

/**
 * Returns a function that produces sequentially numbered IDs with the given prefix.
 * Each call to the returned function increments an internal counter.
 *
 * @param prefix - Short string identifying the type, e.g. 'f' for finding, 'q' for question.
 */
export function makeCounter(prefix: string): () => string {
  let n = 0;
  return () => `${prefix}${(++n).toString().padStart(4, "0")}`;
}
