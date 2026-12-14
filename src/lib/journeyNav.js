// Starting a stop of today's journey (lib/learning.js): a game, or the
// movement break.
export function startStop(dispatch, journey, idx) {
  const stop = journey?.stops?.[idx]
  if (!stop) return false
  if (stop.kind === 'move') dispatch({ type: 'START_MOVE', payload: idx })
  else dispatch({ type: 'START_GAME', payload: { moduleId: stop.moduleId, level: stop.level, journeyStop: idx } })
  return true
}

/**
 * The movement break still open once every game of today's plan is played:
 * its index, else -1. Without it on the home screen the day looked done
 * ("Alle Ideen geschafft!") while the chest stayed shut, because the break
 * was offered only on the results screen after a game: a child who played
 * the last game from its tile, or went home from the results, got no
 * sticker that day.
 */
export function pendingMove(journey) {
  const stops = journey?.stops ?? []
  const done = journey?.done ?? []
  if (journey?.chest || stops.some((st, i) => st.moduleId && !done.includes(i))) return -1
  return stops.findIndex((st, i) => st.kind === 'move' && !done.includes(i))
}
