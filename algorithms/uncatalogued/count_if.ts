// Reference: Elements of Programming, ch. 6, p. 95.

// Doc (es): Cuenta los elementos que cumplen p. Con un acumulador inicial j, lo avanza una vez por cada coincidencia y devuelve su posición final.
// Doc (en): Counts the elements satisfying p. Given an initial accumulator j, advances it once per match and returns its final position.
function count_if<I extends Iter<unknown>, J extends number | Iter<unknown>>(
    f: I, l: I, p: Predicate<ValueOf<I>>, j: J,
): J extends Iter<unknown> ? J : number;
function count_if<I extends Iter<unknown>>(f: I, l: I, p: Predicate<ValueOf<I>>): number;
function count_if<I extends Iter<unknown>>(
    f: I, l: I, p: Predicate<ValueOf<I>>, j?: number | Iter<unknown>,
): number | Iter<unknown> {
    if (j === undefined) {
        const count = count_if(f, l, p, 0);
        post(() => 0 <= count && count <= distance(f, l), "The count must be within the range length.");
        return count;
    }

    pre(() => is_bounded_range(f, l), "The iterators must delimit a readable range.");
    // Precondition: successor(j) is defined for each advance.
    while (!equal(f, l)) {
        if (p(source(f))) j = successor(j);
        f = successor(f);
    }
    return j;
}

function __count_if_usage() {
    const d = seq([2, 3, 4, 7, 8]);
    const [f, l] = rng(d);
    const count = count_if(f, l, even);

    const positions = seq([0, 1, 2, 3, 4]);
    const j = begin(positions);
    const advanced = count_if(f, l, even, j);
}

function __count_if_attributes() {
}
