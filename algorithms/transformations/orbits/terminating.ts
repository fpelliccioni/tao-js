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
    const links = seq([1, 4, 3, 2]);
    const first = begin(links);
    const next = (x: number) => source(successor(first, x));
    const hasNext = predicate(x => 0 <= x && x < size(links));
    const from0 = terminating(0, next, hasNext);
    const from2 = terminating(2, next, hasNext);
    print("Terminates from 0: " + from0);
    print("Terminates from 2: " + from2);
}

function __terminating_attributes() {
}
