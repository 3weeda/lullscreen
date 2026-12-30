import { options } from './options'

// The viewer's name and notes. They live in this browser's storage and go nowhere else.

const NAME = 'lull-name'
const SHOWN = 'lull-name-shown'
const NOTES = 'lull-notes'
const OPEN = 'lull-notes-open'

type Note = { id: string; text: string; done: boolean }

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

// ---------- the name ----------
const setUpName = () => {
  const hello = $<HTMLButtonElement>('hello')
  const form = $<HTMLFormElement>('ask')
  const field = $<HTMLInputElement>('name')
  const later = $<HTMLButtonElement>('later')
  const again = $<HTMLButtonElement>('add-name')
  const button = $<HTMLButtonElement>('name-button')
  // null: never asked; '': chose to stay without
  const saved = () => localStorage.getItem(NAME)

  const show = (asking = saved() === null) => {
    const name = saved()
    form.hidden = !asking
    // hidden, the name is still kept
    const shown = !!name && localStorage.getItem(SHOWN) !== 'off'
    hello.hidden = asking || !shown
    button.setAttribute('aria-pressed', String(shown))
    again.hidden = asking || !!name
    hello.querySelector('bdi')!.textContent = name
  }
  const ask = () => {
    field.value = saved() ?? ''
    show(true)
    field.select()
  }
  const keep = (name: string) => {
    localStorage.setItem(NAME, name)
    localStorage.removeItem(SHOWN)
    show()
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    keep(field.value.trim())
  }
  // leaves a name that is already there as it was
  later.onclick = () => keep(saved() ?? '')
  field.onkeydown = (e) => {
    if (e.key === 'Escape') later.click()
  }
  hello.onclick = ask
  again.onclick = ask
  button.onclick = () => {
    if (!saved()) return ask()
    localStorage.setItem(SHOWN, localStorage.getItem(SHOWN) === 'off' ? 'on' : 'off')
    show(false)
  }
  show()
  addEventListener('storage', (e) => {
    if ((e.key === NAME || e.key === SHOWN) && document.activeElement !== field) show()
  })
}

// ---------- the notes ----------
const readNotes = (): Note[] => {
  try {
    const list = JSON.parse(localStorage.getItem(NOTES) ?? '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

const setUpNotes = () => {
  const panel = $('notes')
  const list = $<HTMLUListElement>('list')
  const form = $<HTMLFormElement>('add')
  const field = $<HTMLInputElement>('note')
  const clear = $<HTMLButtonElement>('clear')
  const button = $<HTMLButtonElement>('notes-button')

  /** Always starts from what is stored, so that two open tabs do not undo each other. */
  const change = (edit: (notes: Note[]) => Note[]) => {
    const notes = edit(readNotes())
    localStorage.setItem(NOTES, JSON.stringify(notes))
    clear.hidden = !notes.some((n) => n.done)
  }
  const grow = (t: HTMLTextAreaElement) => {
    t.style.height = 'auto'
    t.style.height = `${t.scrollHeight}px`
  }

  const row = (note: Note) => {
    const li = document.createElement('li')
    const check = document.createElement('input')
    const text = document.createElement('textarea')
    const drop = document.createElement('button')
    check.type = 'checkbox'
    check.checked = note.done
    check.ariaLabel = `Done: ${note.text}`
    text.value = note.text
    text.rows = 1
    text.dir = 'auto'
    text.ariaLabel = 'Note'
    drop.type = 'button'
    drop.textContent = '×'
    drop.ariaLabel = `Delete: ${note.text}`
    const remove = () => {
      change((all) => all.filter((n) => n.id !== note.id))
      li.remove()
    }
    check.onchange = () =>
      change((all) => all.map((n) => (n.id === note.id ? { ...n, done: check.checked } : n)))
    text.oninput = () => {
      grow(text)
      change((all) => all.map((n) => (n.id === note.id ? { ...n, text: text.value } : n)))
    }
    text.onkeydown = (e) => {
      if ((e.key === 'Enter' && !e.shiftKey && !e.isComposing) || e.key === 'Escape') {
        e.preventDefault()
        text.blur()
      }
    }
    text.onblur = () => {
      if (!text.value.trim()) remove()
    }
    drop.onclick = () => {
      remove()
      field.focus()
    }
    li.append(check, text, drop)
    return li
  }

  const show = () => {
    const notes = readNotes().filter((n) => n.text.trim())
    list.replaceChildren(...notes.map(row))
    clear.hidden = !notes.some((n) => n.done)
    for (const t of list.querySelectorAll('textarea')) grow(t)
  }
  const setOpen = (open: boolean) => {
    panel.hidden = !open
    button.setAttribute('aria-pressed', String(open))
    if (open) show() // heights can only be measured while it is on screen
  }
  const toggle = () => {
    const open = !!panel.hidden
    localStorage.setItem(OPEN, open ? 'on' : 'off')
    setOpen(open)
    if (open) field.focus()
  }

  form.onsubmit = (e) => {
    e.preventDefault()
    const text = field.value.trim()
    if (!text) return
    const note = { id: crypto.randomUUID(), text, done: false }
    change((all) => [...all, note])
    const li = row(note)
    list.append(li)
    grow(li.querySelector('textarea')!)
    li.scrollIntoView({ block: 'nearest' })
    field.value = ''
  }
  field.onkeydown = (e) => {
    if (e.key === 'Escape') field.blur()
  }
  clear.onclick = () => {
    change((all) => all.filter((n) => !n.done))
    show()
    field.focus()
  }
  button.onclick = toggle
  addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    if (options.film || isTyping(e)) return
    e.preventDefault() // or the letter lands in the field
    toggle()
  })
  addEventListener('storage', (e) => {
    if (e.key === NOTES && !panel.hidden && !list.contains(document.activeElement)) show()
  })
  setOpen(localStorage.getItem(OPEN) === 'on')
  // text that was measured in the fallback font may wrap differently
  addEventListener('resize', () => !panel.hidden && list.querySelectorAll('textarea').forEach(grow))
}

/** Whether a key press is meant for a text field and not for the scene. */
export const isTyping = (e: Event) =>
  (e.target as Element | null)?.matches?.('input:not([type=range], [type=checkbox]), textarea') ??
  false

export const setUpOwn = () => {
  setUpName()
  setUpNotes()
}
