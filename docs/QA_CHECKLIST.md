# Cross-device QA checklist

## Input
- [ ] Mouse: click an arrow to clear/block it
- [ ] Touch: tap works, no double-activation, no page zoom/scroll
- [ ] Keyboard: arrows/WASD move focus, Enter/Space activate, H hint, U or Ctrl+Z undo, R restart, Esc settings

## Layout
- [ ] Small phone (about 360x640), portrait and landscape
- [ ] Tablet and laptop; large desktop (board stays centred, capped cell size)
- [ ] Resize the window mid-level: board rescales, nothing is lost

## Gameplay
- [ ] Blocked move: shake, path line and x marker; board unchanged; undo not consumed
- [ ] Hint never plays the move and always shows a legal arrow
- [ ] Rapid taps during animation are ignored; repeated undo/restart is stable
- [ ] Complete a level, see the overlay, continue to the next level

## Persistence
- [ ] Refresh keeps current level, completions and settings
- [ ] Corrupt `arrow-escape:save` in localStorage: game still starts
- [ ] Private mode / blocked storage: game still plays

## Accessibility
- [ ] Visible focus on all controls; dialogs close with Esc
- [ ] Screen reader announces moves, blocks, hints
- [ ] Reduce-motion setting and OS preference both calm animations
