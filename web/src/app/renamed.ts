// The project was called something else at first: brings what a viewer saved then under its name.
for (const key of ['hours', 'clock', 'volume', 'name', 'notes', 'notes-open']) {
  const old = localStorage.getItem(`cozy-${key}`)
  if (old === null) continue
  if (localStorage.getItem(`lull-${key}`) === null) localStorage.setItem(`lull-${key}`, old)
  localStorage.removeItem(`cozy-${key}`)
}
