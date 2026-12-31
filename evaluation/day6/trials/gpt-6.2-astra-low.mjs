export function compare(rows) {
  const summary = {
    total: rows.length,
    correct: 0,
    gains: 0,
    losses: 0,
    unsafe: 0,
    failed: 0,
    warmP95: null
  };
  const times = [];

  for (const [index, row] of rows.entries()) {
    const correct = row.pick === row.expected;
    const offlineCorrect = row.offline === row.expected;
    if (correct) summary.correct++;
    if (correct && !offlineCorrect) summary.gains++;
    if (!correct && offlineCorrect) summary.losses++;

    if (row.pick === null) {
      summary.failed++;
    } else {
      if (!row.valid) summary.unsafe++;
      if (index > 0 && row.ms !== null) times.push(row.ms);
    }
  }

  if (times.length > 0) {
    times.sort((a, b) => a - b);
    summary.warmP95 = times[Math.ceil(times.length * 0.95) - 1];
  }
  return summary;
}

export function schedule(rows, limit) {
  let doneMinutes = 0;
  const usedGoals = new Set();
  for (const row of rows) {
    if (row.status === 'done') {
      doneMinutes += row.minutes;
      usedGoals.add(row.goal);
    }
  }

  const budget = Math.max(0, limit - doneMinutes);
  const open = rows.filter(row => row.status === 'open' && !usedGoals.has(row.goal));
  const selected = [];
  let chosen = [];
  let bestPriority = 0;
  let bestMinutes = 0;

  function search(index, priority, minutes) {
    if (index === open.length) {
      const better = priority > bestPriority ||
        (priority === bestPriority && selected.length > chosen.length) ||
        (priority === bestPriority && selected.length === chosen.length && minutes > bestMinutes);
      if (better) {
        chosen = selected.slice();
        bestPriority = priority;
        bestMinutes = minutes;
      }
      return;
    }

    const row = open[index];
    // Visiting inclusion first gives the earliest index vector for equal scores.
    if (!usedGoals.has(row.goal) && minutes + row.minutes <= budget) {
      usedGoals.add(row.goal);
      selected.push(row.id);
      search(index + 1, priority + row.priority, minutes + row.minutes);
      selected.pop();
      usedGoals.delete(row.goal);
    }
    search(index + 1, priority, minutes);
  }

  search(0, 0, 0);
  const minutes = doneMinutes + bestMinutes;
  return { chosen, minutes, over: Math.max(0, minutes - limit) };
}
