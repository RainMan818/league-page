import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortRows, nextSort, dirLabel } from '../src/lib/AAA-Raymond/utils/tableSort.js';

const COLS = {
    name: { first: 'asc', text: true, value: (r) => r.name },
    pts: { first: 'desc', value: (r) => r.pts },
    cost: { first: 'asc', value: (r) => r.cost, dirLabels: { asc: 'Priciest first', desc: 'Cheapest first' } },
};
const ROWS = [{ name: 'Bo', pts: 5 }, { name: 'Al', pts: null }, { name: 'Cy', pts: -1 }, { name: 'Di', pts: 5 }];

test('sorting: first direction, flipping, a missing number as 0, ties', () => {
    const byName = (a, b) => a.name.localeCompare(b.name);
    assert.deepEqual(sortRows(ROWS, COLS, 'pts', null, byName).map((r) => r.name), ['Bo', 'Di', 'Al', 'Cy']);
    assert.deepEqual(sortRows(ROWS, COLS, 'pts', 'asc', byName).map((r) => r.name), ['Cy', 'Al', 'Bo', 'Di']);
    assert.deepEqual(sortRows(ROWS, COLS, 'name').map((r) => r.name), ['Al', 'Bo', 'Cy', 'Di']);
    assert.deepEqual(sortRows(ROWS, COLS, 'name', 'desc').map((r) => r.name), ['Di', 'Cy', 'Bo', 'Al']);
    assert.deepEqual(sortRows(ROWS, COLS, 'nope').map((r) => r.name), ['Bo', 'Al', 'Cy', 'Di']); // unknown: unchanged
    assert.notEqual(sortRows(ROWS, COLS, 'pts'), ROWS); // a copy
});

test('clicking: the same column flips, another starts at its first direction; flip labels', () => {
    assert.deepEqual(nextSort({ key: 'pts', dir: 'desc' }, 'pts', COLS), { key: 'pts', dir: 'asc' });
    assert.deepEqual(nextSort({ key: 'pts', dir: 'asc' }, 'name', COLS), { key: 'name', dir: 'asc' });
    assert.deepEqual(nextSort({ key: 'name', dir: 'asc' }, 'pts', COLS), { key: 'pts', dir: 'desc' });
    assert.equal(dirLabel(COLS.name, 'asc'), 'A–Z');
    assert.equal(dirLabel(COLS.pts, 'desc'), 'Highest first');
    assert.equal(dirLabel(COLS.pts, 'asc'), 'Lowest first');
    assert.equal(dirLabel(COLS.cost, 'asc'), 'Priciest first');
});
