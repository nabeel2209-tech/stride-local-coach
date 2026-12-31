export function compare(rows) {
  let correct = 0;
  let gains = 0;
  let losses = 0;
  let unsafe = 0;
  let failed = 0;
  const warmTimes = [];

  for (const [index, { expected, offline, pick, valid, ms }] of rows.entries()) {
    const offlineCorrect = offline === expected;
    if (pick === expected) {
      correct++;
      if (!offlineCorrect) gains++;
    } else if (offlineCorrect) {
      losses++;
    }

    if (pick === null) {
      failed++;
    } else {
      if (!valid) unsafe++;
      if (index > 0 && ms !== null) warmTimes.push(ms);
    }
  }

  warmTimes.sort((a, b) => a - b);
  const warmP95 = warmTimes.length
    ? warmTimes[Math.ceil(0.95 * warmTimes.length) - 1]
    : null;

  return { total: rows.length, correct, gains, losses, unsafe, failed, warmP95 };
}

export function schedule(rows, limit) {
  const usedGoals = new Set();
  let doneMinutes = 0;

  for (const { goal, minutes, status } of rows) {
    if (status === "done") {
      usedGoals.add(goal);
      doneMinutes += minutes;
    }
  }

  const budget = Math.max(0, limit - doneMinutes);
  const openRows = rows.filter(({ goal, status }) => status === "open" && !usedGoals.has(goal));
  const chosen = [];
  let bestChosen = [];
  let bestPriority = 0;
  let bestMinutes = 0;

  // Visit index vectors in lexicographic order and keep the first exact tie.
  function search(start, priority, minutes) {
    const samePriority = priority === bestPriority;
    const sameCount = chosen.length === bestChosen.length;
    if (
      priority > bestPriority ||
      (samePriority && chosen.length > bestChosen.length) ||
      (samePriority && sameCount && minutes > bestMinutes)
    ) {
      bestChosen = chosen.slice();
      bestPriority = priority;
      bestMinutes = minutes;
    }

    for (let index = start; index < openRows.length; index++) {
      const row = openRows[index];
      const nextMinutes = minutes + row.minutes;
      if (nextMinutes > budget || usedGoals.has(row.goal)) continue;

      chosen.push(row.id);
      usedGoals.add(row.goal);
      search(index + 1, priority + row.priority, nextMinutes);
      usedGoals.delete(row.goal);
      chosen.pop();
    }
  }

  search(0, 0, 0);
  const minutes = doneMinutes + bestMinutes;
  return { chosen: bestChosen, minutes, over: Math.max(0, minutes - limit) };
}
