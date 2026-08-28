import { CutsProject } from "../types";

const MAX_HISTORY = 100;

export type HistoryState = {
    past: CutsProject[]; //past: []
    present: CutsProject; //present: project in initialProject
    future: CutsProject[]; //future: []
};

export function createHistory(initial: CutsProject): HistoryState {
    return {
        past: [],
        present: initial,
        future: [],
    };
}

export function pushHistory(
    history: HistoryState,
    next: CutsProject
): HistoryState {

    if (history.present === next) {
        return history;
    }

    const past = [...history.past, history.present]; // js spread operator, safely append in array

    // if the array store more than 100, drop the oldest record in the timeline
    if (past.length > MAX_HISTORY) {
        past.shift();
    }

    return {
        past,
        present: next,
        future: [],
    };
}

export function undo(history: HistoryState): HistoryState {

    if (history.past.length === 0) {
        return history;
    }
    // extract last element (newest) from past array, (!) is TypeScript non-null assertion operator telling compiler the index 
    // is guaranteed to exist
    const previous = history.past.at(-1)!;

    return {
        past: history.past.slice(0, -1),
        present: previous,
        future: [history.present, ...history.future],
    };
}

export function redo(history: HistoryState): HistoryState {

    if (history.future.length === 0) {
        return history;
    } // if future is empty, nth to restore

    const next = history.future[0]; // capture the 1st item in future stack list array buffer

    return {
        past: [...history.past, history.present],
        present: next,
        future: history.future.slice(1),
    };
}