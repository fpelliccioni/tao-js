// Reference: Elements of Programming, ch. 2, p. 26.

// Doc (es): Devuelve la entrada al ciclo, o el estado terminal si la órbita termina.
// Doc (en): Returns the entry to the cycle, or the terminal state for a terminating orbit.
function connection_point<T>(x: T, f: Transformation<T>, p: Predicate<T>): T {
    // Precondition: p(x) ⇔ f(x) is defined
    const collision = collision_point(x, f, p);
    const result = p(collision) ? convergent_point(x, f(collision), f) : collision;
    post(() => result === orbit_reference(x, f, p).connection,
        "The result must be the first state in the cycle or the terminal state.");
    return result;
}

function __connection_point_usage() {
    const links = seq([1, 2, 3, 1]);
    const first = begin(links);
    const next = (x: number) => source(successor(first, x));
    const hasNext = predicate(x => 0 <= x && x < size(links));
    const result = connection_point(0, next, hasNext);
    print("Connection point: " + result);
}

function __connection_point_attributes() {
}
