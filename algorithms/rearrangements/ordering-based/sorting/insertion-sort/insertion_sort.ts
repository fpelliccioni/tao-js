function insertion_sort<T>(f: Iter<T>, l: Iter<T>, r: Relation<T>) {
    if (equal(f, l)) return;
    const c = successor(f);
    if (equal(c, l)) return;

    // create a sentinel
    const min = min_element_nonempty(f, l, r);
    if (! equal(min, f)) {
        rotate_right_by_one_nonempty(f, successor(min));
        increment_custom_stat("Misplaced elements");
        register_move_distance(distance(f, min));
    }
    insertion_sort_suffix_nonempty(c, l, r);
}

function __insertion_sort_usage() {
    function linear_insert_unguarded<T>(c: Iter<T>, r: Relation<T>) {
        if ( ! call(r, c, predecessor(c))) return c;

        increment_custom_stat("Misplaced elements");

        const value = source_move(c);
        const d = shift_right_while_unguarded(c, bind(r, value));
        sink_move(d, value);
        register_move_distance(distance(d, c));
        return d;
    }

    function insertion_sort_suffix_nonempty<T>(f: Iter<T>, l: Iter<T>, r: Relation<T>) {
        //precondition: ! equal(f, l)
        let c = successor(f);
        while ( ! equal(c, l)) {
            linear_insert_unguarded(c, r);
            c = successor(c);
        }
    }


    register_custom_stat("Misplaced elements");

    const s = seq(array_descending(), lt);

    insertion_sort(...rng(s), lt);

}

function __insertion_sort_attributes() {
}

// Each case provides the Spanish label, English label, and replacement line.
function __insertion_sort_inputs() {
    return [
        "Descendente", "Descending", "const s = seq(array_descending(), lt);",
        "Ascendente", "Ascending", "const s = seq(array_ascending(), lt);",
        "Aleatoria", "Random", "const s = seq(array_random(), lt);",
        "Todos iguales", "All equal", "const s = seq(array_all_equal(), lt);",
        "Dos elementos", "Two elements", "const s = seq([2, 1], lt);",
        "Cinco ordenados", "Five sorted elements", "const s = seq([1, 2, 3, 4, 5], lt);",
    ];
}
