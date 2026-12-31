export function compare(rows) {
  let correct = 0;
  let gains = 0;
  let losses = 0;
  let unsafe = 0;
  let failed = 0;
  const times = [];

  for (const [index, row] of rows.entries()) {
    const matched = row.pick === row.expected;
    const offlineMatched = row.offline === row.expected;

    if (matched) correct++;
    if (matched && !offlineMatched) gains++;
    if (!matched && offlineMatched) losses++;

    if (row.pick === null) {
      failed++;
    } else {
      if (!row.valid) unsafe++;
      if (index > 0 && row.ms !== null) times.push(row.ms);
    }
  }

  times.sort((a, b) => a - b);
  const rank = Math.ceil(0.95 * times.length);
  const warmP95 = rank === 0 ? null : times[rank - 1];

  return { total: rows.length, correct, gains, losses, unsafe, failed, warmP95 };
}

export function schedule(rows, limit) {
  const usedGoals = new Set();
  let doneMinutes = 0n;
  for (const row of rows) {
    if (row.status === 'done') {
      doneMinutes += BigInt(row.minutes);
      usedGoals.add(row.goal);
    }
  }

  const remaining = BigInt(limit) - doneMinutes;
  const candidates = rows.filter(row => row.status === 'open' && !usedGoals.has(row.goal));
  const selected = [];
  let best = { chosen: [], priority: 0n, minutes: 0n };

  function search(index, priority, minutes) {
    if (index === candidates.length) {
      const count = selected.length;
      if (
        priority > best.priority ||
        (priority === best.priority && count > best.chosen.length) ||
        (priority === best.priority && count === best.chosen.length && minutes > best.minutes)
      ) {
        best = { chosen: selected.slice(), priority, minutes };
      }
      return;
    }

    const row = candidates[index];
    const nextMinutes = minutes + BigInt(row.minutes);
    // Taking the earlier row first visits equal-size selections in index order.
    if (nextMinutes <= remaining && !usedGoals.has(row.goal)) {
      selected.push(row.id);
      usedGoals.add(row.goal);
      search(index + 1, priority + BigInt(row.priority), nextMinutes);
      usedGoals.delete(row.goal);
      selected.pop();
    }
    search(index + 1, priority, minutes);
  }

  search(0, 0n, 0n);
  const minutes = doneMinutes + best.minutes;
  const over = minutes > BigInt(limit) ? minutes - BigInt(limit) : 0n;
  return { chosen: best.chosen, minutes: Number(minutes), over: Number(over) };
}
