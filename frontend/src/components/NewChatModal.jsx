import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  ChevronLeft,
  MessageSquare,
  Users,
  Search,
  Check,
  Camera,
  ArrowRight,
} from 'lucide-react'

export default function NewChatModal({ contacts = [], onClose, onStartDm, onCreateGroup }) {
  const [step, setStep] = useState('menu') // 'menu' | 'dm' | 'group-members' | 'group-details'
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState([])
  const [groupName, setGroupName] = useState('')
  const [groupInfo, setGroupInfo] = useState('')
  const [photoUrl, setPhotoUrl] = useState(null)
  const fileRef = useRef(null)

  const filteredContacts = contacts.filter((c) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)
  })

  const selectedContacts = contacts.filter((c) => selectedIds.includes(c.id))

  function toggleMember(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  function handlePhoto(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setPhotoUrl(reader.result)
    reader.readAsDataURL(file)
  }

  function handleFinishGroup(e) {
    e.preventDefault()
    if (!groupName.trim() || selectedContacts.length < 1) return
    onCreateGroup({
      name: groupName.trim(),
      description: groupInfo.trim(),
      photoUrl,
      members: selectedContacts,
    })
    onClose()
  }

  function goBack() {
    setSearch('')
    if (step === 'group-details') setStep('group-members')
    else setStep('menu')
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={{ background: 'var(--bg-pane)', borderColor: 'var(--border-strong)', maxHeight: '82vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-4 py-3.5" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-2">
            {step !== 'menu' && (
              <button onClick={goBack} className="rounded-lg p-1 hover:bg-white/10 cursor-pointer" aria-label="Back">
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            <div>
              <h2 className="text-base font-bold leading-tight">
                {step === 'menu' && 'New conversation'}
                {step === 'dm' && 'New chat'}
                {step === 'group-members' && 'Add group members'}
                {step === 'group-details' && 'Group details'}
              </h2>
              {step === 'group-members' && (
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Step 1 of 2 • Select at least 1 member
                </p>
              )}
              {step === 'group-details' && (
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Step 2 of 2 • Name, photo & info
                </p>
              )}
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <AnimatePresence mode="wait">
          {step === 'menu' && (
            <motion.div
              key="menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="p-3 space-y-1.5"
            >
              <button
                onClick={() => setStep('dm')}
                className="flex w-full items-center gap-3.5 rounded-xl p-3.5 text-left hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                  style={{ background: 'rgb(var(--accent-rgb) / 0.14)', color: 'var(--accent)' }}
                >
                  <MessageSquare className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">New chat</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Start a private 1:1 conversation
                  </p>
                </div>
              </button>

              <button
                onClick={() => setStep('group-members')}
                className="flex w-full items-center gap-3.5 rounded-xl p-3.5 text-left hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                  style={{ background: 'rgb(var(--accent-rgb) / 0.14)', color: 'var(--accent)' }}
                >
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">New group</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Add members, set group name, photo & info
                  </p>
                </div>
              </button>
            </motion.div>
          )}

          {(step === 'dm' || step === 'group-members') && (
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="flex flex-1 flex-col overflow-hidden"
            >
              {/* Search */}
              <div className="px-4 pt-3 pb-2">
                <div
                  className="flex items-center gap-2 rounded-xl border px-3 py-2 focus-within:border-[var(--accent)]"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                >
                  <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search contacts..."
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              {/* Selected chips (group step 1) */}
              {step === 'group-members' && selectedContacts.length > 0 && (
                <div className="flex flex-wrap gap-1.5 px-4 pb-2">
                  {selectedContacts.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => toggleMember(c.id)}
                      className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer"
                      style={{ background: 'rgb(var(--accent-rgb) / 0.16)', color: 'var(--accent)' }}
                    >
                      {c.name}
                      <X className="h-3 w-3" />
                    </button>
                  ))}
                </div>
              )}

              {/* Contacts list */}
              <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-0.5">
                {filteredContacts.length === 0 && (
                  <p className="py-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    {contacts.length === 0
                      ? 'No other users registered in this workspace yet.'
                      : 'No matching contacts found.'}
                  </p>
                )}
                {filteredContacts.map((c) => {
                  const isSelected = selectedIds.includes(c.id)
                  return (
                    <button
                      key={c.id}
                      onClick={() => {
                        if (step === 'dm') {
                          onStartDm(c)
                          onClose()
                        } else {
                          toggleMember(c.id)
                        }
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <div
                            className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold"
                            style={{ background: 'var(--bg-surface-hover)' }}
                          >
                            {c.avatar}
                          </div>
                          {c.online && (
                            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#111b21] bg-[#00a884]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{c.name}</p>
                          <p className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                            {c.status}
                          </p>
                        </div>
                      </div>

                      {step === 'group-members' && (
                        <div
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border"
                          style={{
                            background: isSelected ? 'var(--accent)' : 'transparent',
                            borderColor: isSelected ? 'var(--accent)' : 'var(--border-strong)',
                            color: '#fff',
                          }}
                        >
                          {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Next button */}
              {step === 'group-members' && (
                <div className="border-t p-3 flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
                  <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    {selectedIds.length} selected
                  </span>
                  <button
                    disabled={selectedIds.length < 1}
                    onClick={() => setStep('group-details')}
                    className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ background: 'var(--accent)', color: '#fff' }}
                  >
                    Next
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {step === 'group-details' && (
            <motion.form
              key="group-details"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              onSubmit={handleFinishGroup}
              className="p-5 space-y-4 overflow-y-auto"
            >
              {/* Group Photo */}
              <div className="flex flex-col items-center">
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="relative flex h-24 w-24 items-center justify-center rounded-full border-2 border-dashed overflow-hidden cursor-pointer hover:border-[var(--accent)]"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
                  title="Upload group photo"
                >
                  {photoUrl ? (
                    <img src={photoUrl} alt="Group" className="h-full w-full object-cover" />
                  ) : (
                    <Camera className="h-7 w-7 opacity-60" />
                  )}
                </button>
                <span className="mt-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Add group icon (optional)
                </span>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Group name *
                </label>
                <input
                  required
                  value={groupName}
                  onChange={(e) => {
                    const val = e.target.value
                    setGroupName(val ? val.charAt(0).toUpperCase() + val.slice(1) : '')
                  }}
                  placeholder="e.g. Chemistry Doubt Batch"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Group info / description
                </label>
                <textarea
                  rows={2}
                  value={groupInfo}
                  onChange={(e) => setGroupInfo(e.target.value)}
                  placeholder="What is this group about?"
                  className="w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                />
              </div>

              <div className="rounded-xl px-3.5 py-2.5 text-xs" style={{ background: 'var(--bg-surface)', color: 'var(--text-secondary)' }}>
                <strong>{selectedContacts.length + 1} members</strong> (You +{' '}
                {selectedContacts.map((c) => c.name.split(' ')[0]).join(', ')})
              </div>

              <button
                type="submit"
                disabled={!groupName.trim()}
                className="w-full rounded-xl py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-40"
                style={{ background: 'var(--accent)', color: '#fff' }}
              >
                Create group
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )
}
