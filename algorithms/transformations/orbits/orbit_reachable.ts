// Reference: Elements of Programming, ch. 2, p. 19 (reachability definition).

// Doc (es): Determina si un estado se alcanza en cero o más aplicaciones de la transformación.
// Doc (en): Checks whether a state can be reached in zero or more applications of the transformation.
function orbit_reachable<T>(x: T, y: T, f: Transformation<T>, p: Predicate<T>): boolean {
    // Precondition: p(x) ⇔ f(x) is defined.
    const point = connection_point(x, f, p);
    let current = x;
    while (current !== y && current !== point) current = f(current);
    if (current !== y && p(point)) {
        current = f(point);
        while (current !== y && current !== point) current = f(current);
    }
    const result = current === y;
    post(() => result === orbit_reference(x, f, p).states.includes(y),
        "The result must agree with membership in the orbit.");
    return result;
}

function __orbit_reachable_usage() {
    const links = seq([1, 2, 3, 1]);
    const first = begin(links);
    const next = (x: number) => source(successor(first, x));
    const hasNext = predicate(x => 0 <= x && x < size(links));
    const result = orbit_reachable(1, 3, next, hasNext);
    print("Reachable: " + result);
}

function __orbit_reachable_attributes() {
}
