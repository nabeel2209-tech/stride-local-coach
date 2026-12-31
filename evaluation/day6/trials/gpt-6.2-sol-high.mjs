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
  const limitMinutes = BigInt(limit);
  const usedGoals = new Set();
  const openRows = [];
  let doneMinutes = 0n;

  for (const { id, goal, minutes, priority, status } of rows) {
    if (status === 'done') {
      doneMinutes += BigInt(minutes);
      usedGoals.add(goal);
    } else if (status === 'open') {
      openRows.push({ id, goal, minutes: BigInt(minutes), priority: BigInt(priority) });
    }
  }

  const budget = doneMinutes < limitMinutes ? limitMinutes - doneMinutes : 0n;
  const chosen = [];
  let bestChosen = [];
  let bestPriority = 0n;
  let bestMinutes = 0n;

  function search(index, priority, minutes) {
    if (index === openRows.length) {
      const better =
        priority > bestPriority ||
        (priority === bestPriority &&
          (chosen.length > bestChosen.length ||
            (chosen.length === bestChosen.length && minutes > bestMinutes)));

      if (better) {
        bestChosen = chosen.slice();
        bestPriority = priority;
        bestMinutes = minutes;
      }
      return;
    }

    const row = openRows[index];
    const nextMinutes = minutes + row.minutes;

    // Visit inclusion first so the earliest index vector wins a complete tie.
    if (nextMinutes <= budget && !usedGoals.has(row.goal)) {
      usedGoals.add(row.goal);
      chosen.push(row.id);
      search(index + 1, priority + row.priority, nextMinutes);
      chosen.pop();
      usedGoals.delete(row.goal);
    }

    search(index + 1, priority, minutes);
  }

  search(0, 0n, 0n);
  const totalMinutes = doneMinutes + bestMinutes;
  return {
    chosen: bestChosen,
    minutes: Number(totalMinutes),
    over: totalMinutes > limitMinutes ? Number(totalMinutes - limitMinutes) : 0,
  };
}
