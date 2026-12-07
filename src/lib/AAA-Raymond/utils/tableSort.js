// Click-a-column sorting for the Players page tables (Raymond, Dec 6): click a column to sort by it, click it again to
// flip. Each table describes its columns as { [key]: { label, first: 'asc' | 'desc', value: (row) => number | string,
// text?: true (A–Z), dirLabels?: { asc, desc } } }. Plain functions, no site imports (tested in tests/tableSort.test.js).

/**
 * Rows in a column's order: dir 'asc' | 'desc' (default: the column's first direction). A missing number (no games,
 * didn't play that week) sorts as 0 (Raymond, Dec 6), so it flips with the rest. Ties: tie(a, b), else keep the order.
 */
export function sortRows(rows = [], columns = {}, key, dir = null, tie = () => 0) {
    const col = columns[key];
    if (!col) return [...rows];
    const sign = (dir ?? col.first) === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
        const x = col.value(a) ?? (col.text ? '' : 0);
        const y = col.value(b) ?? (col.text ? '' : 0);
        const c = col.text ? String(x).localeCompare(String(y)) : x - y;
        return sign * c || tie(a, b);
    });
}

/** The sort after clicking a column: the same column flips, another starts at its first direction. */
export function nextSort({ key, dir } = {}, clicked, columns = {}) {
    if (clicked === key) return { key, dir: dir === 'asc' ? 'desc' : 'asc' };
    return { key: clicked, dir: columns[clicked]?.first ?? 'desc' };
}

/** What the flip button says: "A–Z", "Highest first", or the column's own words. */
export function dirLabel(column, dir) {
    if (column?.dirLabels?.[dir]) return column.dirLabels[dir];
    if (column?.text) return dir === 'asc' ? 'A–Z' : 'Z–A';
    return dir === 'asc' ? 'Lowest first' : 'Highest first';
}
