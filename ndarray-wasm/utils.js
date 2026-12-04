import { NDArray } from './ndarray.js';

/**
 * NumPy-style array construction utilities.
 */

/**
 * Return evenly spaced values within a given interval.
 * @param {number} start
 * @param {number} stop
 * @param {number} [step=1]
 * @param {string} [dtype='float32']
 */
export function arange(start, stop, step = 1, dtype = 'float32') {
    const size = Math.ceil((stop - start) / step);
    const arr = NDArray.zeros([size], dtype);
    for (let i = 0; i < size; i++) {
        arr.data[i] = start + i * step;
    }
    return arr;
}

/**
 * Return evenly spaced numbers over a specified interval.
 * @param {number} start
 * @param {number} stop
 * @param {number} [num=50]
 * @param {string} [dtype='float32']
 */
export function linspace(start, stop, num = 50, dtype = 'float32') {
    const arr = NDArray.zeros([num], dtype);
    const step = (stop - start) / (num - 1);
    for (let i = 0; i < num; i++) {
        arr.data[i] = start + i * step;
    }
    return arr;
}

/**
 * Return a 2-D array with ones on the diagonal and zeros elsewhere.
 * @param {number} n
 * @param {string} [dtype='float32']
 */
export function eye(n, dtype = 'float32') {
    const arr = NDArray.zeros([n, n], dtype);
    for (let i = 0; i < n; i++) {
        arr.set(1, i, i);
    }
    return arr;
}
