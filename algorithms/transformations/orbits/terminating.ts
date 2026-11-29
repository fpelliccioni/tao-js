// Reference: Elements of Programming, ch. 2, p. 22.

// Doc (es): Determina si la órbita alcanza un estado terminal.
// Doc (en): Determines whether the orbit reaches a terminal state.
function terminating<T>(x: T, f: Transformation<T>, p: Predicate<T>): boolean {
    // Precondition: p(x) ⇔ f(x) is defined
    const result = !p(collision_point(x, f, p));
    post(() => result === (orbit_reference(x, f, p).cycleLength === 0),
        "The orbit terminates exactly when it has no cycle.");
    return result;
}

function __terminating_usage() {
    // links[x] is the next state after x.
    const links = seq([1, 4, 3, 2]);
    const first = begin(links);
    const next = (x: number) => source(successor(first, x));
    const hasNext = predicate(x => 0 <= x && x < size(links));

    // 0 → 1 → 4, where there is no next state.
    const chainTerminates = terminating(0, next, hasNext);

    // 2 → 3 → 2 → ..., repeating forever.
    const cycleTerminates = terminating(2, next, hasNext);

    print("Chain terminates: " + chainTerminates);
    print("Cycle terminates: " + cycleTerminates);
}

function __terminating_attributes() {
}
