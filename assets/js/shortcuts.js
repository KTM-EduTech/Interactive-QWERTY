/* ==========================================================================
   KeySense — Shortcut & function dictionary
   Part of the KTM EduTech Interactive QWERTY Keyboard & Shortcut Inspector.

   Combos are written as Modifier+Modifier+Key using the tokens
   Ctrl, Alt, Shift, Meta (Meta = Windows key on PC, Command on macOS).
   Order doesn't matter: app.js normalises every combo on load.

   Main-key tokens: letters A–Z, digits 0–9, the literal symbol on unshifted
   punctuation keys (= - [ ] \ ; ' , . / `), and named keys such as Tab,
   Enter, Escape, Space, Backspace, Delete, Home, End, PageUp, PageDown,
   ArrowLeft/Right/Up/Down, F1–F12, PrintScreen, Insert.

   Flags (optional 5th argument):
     classroom: true   → listed under "Classroom essentials"
     osLevel:   true   → normally handled by the operating system, so the
                          browser may never receive it
   ========================================================================== */
(function () {
  'use strict';

  const win = [];
  const mac = [];

  /** Shortcut that exists on both systems: Ctrl on Windows, ⌘ Command on macOS. */
  function pair(rest, title, desc, cat, flags) {
    const extra = rest;
    win.push({ combo: 'Ctrl+' + extra, title, desc, cat, ...(flags || {}), pairCombo: 'Meta+' + extra });
    mac.push({ combo: 'Meta+' + extra, title, desc, cat, ...(flags || {}), pairCombo: 'Ctrl+' + extra });
  }
  const w = (combo, title, desc, cat, flags) => win.push({ combo, title, desc, cat, ...(flags || {}) });
  const m = (combo, title, desc, cat, flags) => mac.push({ combo, title, desc, cat, ...(flags || {}) });

  const C = { classroom: true };
  const OS = { osLevel: true };
  const COS = { classroom: true, osLevel: true };

  /* ---- Editing & clipboard ------------------------------------------- */
  pair('C', 'Copy', 'Copies the selected text, file or object to the clipboard.', 'Editing', C);
  pair('X', 'Cut', 'Removes the selection and places it on the clipboard, ready to paste.', 'Editing', C);
  pair('V', 'Paste', 'Inserts whatever is on the clipboard at the cursor.', 'Editing', C);
  pair('Z', 'Undo', 'Reverses your most recent change. Press it again to step further back.', 'Editing', C);
  pair('Shift+Z', 'Redo', 'Brings back a change you just undid.', 'Editing');
  pair('Shift+V', 'Paste without formatting', 'Pastes plain text only, dropping fonts, colours and links (Chrome, Google Docs, many web apps).', 'Editing', C);
  pair('/', 'Toggle comment / show shortcuts', 'Comments out the line in code editors; shows the shortcut list in Google Docs and many web apps.', 'Editing');
  w('Ctrl+Y', 'Redo', 'Brings back a change you just undid (Windows apps).', 'Editing', C);
  w('Ctrl+Backspace', 'Delete previous word', 'Deletes the whole word before the cursor.', 'Editing');
  w('Ctrl+Delete', 'Delete next word', 'Deletes the whole word after the cursor.', 'Editing');
  w('Meta+V', 'Clipboard history', 'Opens the Windows clipboard history so you can paste something you copied earlier.', 'Editing', OS);
  w('Meta+.', 'Emoji & symbols panel', 'Opens the Windows emoji, GIF and symbol picker.', 'Editing', COS);
  w('Meta+;', 'Emoji & symbols panel', 'Opens the Windows emoji, GIF and symbol picker.', 'Editing', OS);
  w('Meta+H', 'Voice typing', 'Starts Windows voice typing in the current text field.', 'Editing', OS);
  m('Alt+Shift+Meta+V', 'Paste and match style', 'Pastes text so it takes on the style of the surrounding text (Apple apps).', 'Editing');
  m('Alt+Backspace', 'Delete previous word', 'Deletes the whole word before the cursor.', 'Editing');
  m('Meta+Backspace', 'Delete to line start / Move to Bin', 'In text, deletes back to the start of the line. In Finder, moves the selected file to the Bin.', 'Editing');
  m('Ctrl+Meta+Space', 'Emoji & symbols', 'Opens the macOS Character Viewer for emoji and special symbols.', 'Editing', COS);

  [['Shift+Tab', 'Previous field', 'Moves focus back to the previous button, link or field. In documents it removes an indent.', C],
   ['Shift+Enter', 'New line (without sending)', 'Starts a new line instead of submitting, in chat apps, forms and spreadsheets.', C]].forEach(([c, t, d, f]) => {
    w(c, t, d, 'Editing', f); m(c, t, d, 'Editing', f);
  });
  w('Shift+Delete', 'Delete permanently / Cut', 'In File Explorer, deletes without using the Recycle Bin (it asks first). In older apps, cuts the selection.', 'Editing');

  /* ---- Selection ------------------------------------------------------ */
  pair('A', 'Select all', 'Selects everything in the current document, field or folder.', 'Selection', C);
  ['Shift+ArrowLeft', 'Shift+ArrowRight'].forEach((c, i) => {
    const t = i ? 'Select one character right' : 'Select one character left';
    w(c, t, 'Grows or shrinks the selection one character at a time.', 'Selection');
    m(c, t, 'Grows or shrinks the selection one character at a time.', 'Selection');
  });
  ['Shift+ArrowUp', 'Shift+ArrowDown'].forEach((c, i) => {
    const t = i ? 'Select line below' : 'Select line above';
    w(c, t, 'Extends the selection to the same point on the next line.', 'Selection');
    m(c, t, 'Extends the selection to the same point on the next line.', 'Selection');
  });
  w('Ctrl+Shift+ArrowLeft', 'Select word left', 'Extends the selection to the start of the previous word.', 'Selection', C);
  w('Ctrl+Shift+ArrowRight', 'Select word right', 'Extends the selection to the end of the next word.', 'Selection', C);
  w('Shift+Home', 'Select to line start', 'Selects from the cursor to the beginning of the line.', 'Selection');
  w('Shift+End', 'Select to line end', 'Selects from the cursor to the end of the line.', 'Selection');
  w('Ctrl+Shift+Home', 'Select to document start', 'Selects everything from the cursor to the top of the document.', 'Selection');
  w('Ctrl+Shift+End', 'Select to document end', 'Selects everything from the cursor to the bottom of the document.', 'Selection');
  m('Alt+Shift+ArrowLeft', 'Select word left', 'Extends the selection to the start of the previous word.', 'Selection', C);
  m('Alt+Shift+ArrowRight', 'Select word right', 'Extends the selection to the end of the next word.', 'Selection', C);
  m('Shift+Meta+ArrowLeft', 'Select to line start', 'Selects from the cursor to the beginning of the line.', 'Selection');
  m('Shift+Meta+ArrowRight', 'Select to line end', 'Selects from the cursor to the end of the line.', 'Selection');
  m('Shift+Meta+ArrowUp', 'Select to document start', 'Selects everything from the cursor to the top of the document.', 'Selection');
  m('Shift+Meta+ArrowDown', 'Select to document end', 'Selects everything from the cursor to the bottom of the document.', 'Selection');

  /* ---- Cursor movement ----------------------------------------------- */
  w('Ctrl+ArrowLeft', 'Jump one word left', 'Moves the cursor to the start of the previous word.', 'Cursor', C);
  w('Ctrl+ArrowRight', 'Jump one word right', 'Moves the cursor to the start of the next word.', 'Cursor', C);
  w('Ctrl+ArrowUp', 'Previous paragraph', 'Moves the cursor to the start of the previous paragraph (Word and many editors).', 'Cursor');
  w('Ctrl+ArrowDown', 'Next paragraph', 'Moves the cursor to the start of the next paragraph (Word and many editors).', 'Cursor');
  w('Ctrl+Home', 'Go to document start', 'Jumps to the very top of the document or page.', 'Cursor');
  w('Ctrl+End', 'Go to document end', 'Jumps to the very bottom of the document or page.', 'Cursor');
  m('Alt+ArrowLeft', 'Jump one word left', 'Moves the cursor to the start of the previous word.', 'Cursor', C);
  m('Alt+ArrowRight', 'Jump one word right', 'Moves the cursor to the end of the next word.', 'Cursor', C);
  m('Meta+ArrowLeft', 'Go to line start', 'Moves the cursor to the beginning of the current line.', 'Cursor');
  m('Meta+ArrowRight', 'Go to line end', 'Moves the cursor to the end of the current line.', 'Cursor');
  m('Meta+ArrowUp', 'Go to document start', 'Jumps to the very top of the document.', 'Cursor');
  m('Meta+ArrowDown', 'Go to document end', 'Jumps to the very bottom of the document.', 'Cursor');

  /* ---- Files & documents --------------------------------------------- */
  pair('S', 'Save', 'Saves your work. Many web apps such as Google Docs save automatically.', 'File', C);
  pair('O', 'Open', 'Opens a file picker to choose an existing file.', 'File');
  pair('N', 'New window / document', 'Opens a new browser window, or a new blank document in most apps.', 'File');
  pair('P', 'Print', 'Opens the print dialog. In most browsers you can also choose "Save as PDF" here.', 'File', C);
  pair('W', 'Close tab / window', 'Closes the current tab, document or window.', 'File');
  w('Ctrl+Shift+S', 'Save as', 'Saves a copy with a new name or in a new place (many Windows apps).', 'File');
  w('Ctrl+Shift+N', 'New folder / Incognito window', 'In File Explorer, creates a new folder. In Chrome and Edge, opens a private (Incognito/InPrivate) window.', 'File');
  w('F2', 'Rename', 'Renames the selected file, or edits the active spreadsheet cell.', 'File');
  w('Alt+Enter', 'Properties', 'Shows the properties of the selected file in File Explorer.', 'File');
  m('Shift+Meta+S', 'Save as / Duplicate', 'Saves a copy of the document, or duplicates it in Apple apps.', 'File');
  m('Meta+Q', 'Quit app', 'Closes the whole application, not just the window.', 'File', C);
  m('Meta+,', 'Settings', 'Opens the current app’s settings (preferences).', 'File');
  m('Meta+H', 'Hide app', 'Hides every window of the current app.', 'File');
  m('Meta+M', 'Minimise window', 'Minimises the front window to the Dock.', 'File');
  m('Alt+Meta+H', 'Hide other apps', 'Hides every app except the one you’re using.', 'File');
  m('Meta+I', 'Italic / Get Info', 'In text, toggles italic. In Finder, shows information about the selected file.', 'File');
  m('Shift+Meta+N', 'New folder / Incognito window', 'In Finder, creates a new folder. In Chrome, opens an Incognito window.', 'File');

  /* ---- Search --------------------------------------------------------- */
  pair('F', 'Find', 'Opens the search bar to find words on the page or in the document.', 'Search', C);
  pair('G', 'Find next', 'Jumps to the next match of your last search.', 'Search');
  pair('Shift+G', 'Find previous', 'Jumps back to the previous match. In macOS Finder, opens "Go to Folder".', 'Search');
  w('Ctrl+H', 'History / Find & replace', 'In browsers, opens your browsing history. In Word and Google Docs, opens Find and Replace.', 'Search');
  w('F3', 'Find next', 'Jumps to the next search match (browsers and File Explorer).', 'Search');
  w('Shift+F3', 'Find previous / Change case', 'Finds the previous match in browsers. In Word, cycles the case of the selected text.', 'Search');
  w('Meta+S', 'Windows search', 'Opens Windows search.', 'Search', OS);
  m('Meta+Space', 'Spotlight search', 'Opens Spotlight to search apps, files and the web.', 'Search', COS);
  m('Alt+Meta+Space', 'Finder search window', 'Opens a new Finder window ready to search.', 'Search', OS);
  m('Alt+Meta+F', 'Find & replace', 'Opens find and replace in many Mac apps and code editors.', 'Search');

  /* ---- Browser & tabs ------------------------------------------------- */
  pair('T', 'New tab', 'Opens a new browser tab.', 'Browser', C);
  pair('Shift+T', 'Reopen closed tab', 'Brings back the tab you closed most recently, with its history.', 'Browser', C);
  m('Meta+R', 'Reload page', 'Reloads the current page.', 'Browser');
  pair('Shift+R', 'Hard reload', 'Reloads the page and ignores cached files.', 'Browser');
  pair('L', 'Address bar / Align left', 'In browsers, selects the address bar so you can type a URL. In Word and Docs, aligns text left.', 'Browser', C);
  pair('D', 'Bookmark page', 'Saves the current page to your bookmarks (Chrome, Edge, Firefox).', 'Browser');
  pair('Shift+B', 'Show / hide bookmarks bar', 'Toggles the bookmarks bar under the address bar.', 'Browser');
  pair('Enter', 'Open link in new tab', 'Opens the focused link in a new background tab.', 'Browser');
  for (let i = 1; i <= 8; i++) pair(String(i), 'Go to tab ' + i, 'Switches to tab number ' + i + ' in the current window.', 'Browser');
  pair('9', 'Go to last tab', 'Switches to the right-most tab, however many tabs are open.', 'Browser');
  w('Ctrl+Tab', 'Next tab', 'Moves to the next tab on the right.', 'Browser', C);
  w('Ctrl+Shift+Tab', 'Previous tab', 'Moves to the next tab on the left.', 'Browser');
  w('Ctrl+PageDown', 'Next tab / sheet', 'Moves to the next browser tab, or the next sheet in Excel and Google Sheets.', 'Browser');
  w('Ctrl+PageUp', 'Previous tab / sheet', 'Moves to the previous browser tab, or the previous sheet in Excel and Google Sheets.', 'Browser');
  w('Ctrl+J', 'Downloads / Justify', 'In browsers, opens your downloads. In Word and Docs, justifies the paragraph.', 'Browser');
  w('Ctrl+E', 'Search bar / Centre text', 'In Chrome, focuses search in the address bar. In Word and Docs, centres the paragraph.', 'Browser');
  w('Ctrl+F5', 'Hard reload', 'Reloads the page and ignores cached files.', 'Browser');
  w('Alt+D', 'Address bar', 'Selects the browser address bar.', 'Browser');
  w('Alt+ArrowLeft', 'Back', 'Goes back to the previous page.', 'Browser', C);
  w('Alt+ArrowRight', 'Forward', 'Goes forward again after going back.', 'Browser');
  w('Alt+Home', 'Home page', 'Opens your browser’s home page.', 'Browser');
  w('Ctrl+Shift+Delete', 'Clear browsing data', 'Opens the dialog to clear history, cookies and cache.', 'Browser');
  m('Ctrl+Tab', 'Next tab', 'Moves to the next tab on the right.', 'Browser', C);
  m('Ctrl+Shift+Tab', 'Previous tab', 'Moves to the next tab on the left.', 'Browser');
  m('Alt+Meta+ArrowRight', 'Next tab', 'Moves to the next tab on the right (Chrome, Safari).', 'Browser');
  m('Alt+Meta+ArrowLeft', 'Previous tab', 'Moves to the next tab on the left (Chrome, Safari).', 'Browser');
  m('Meta+[', 'Back', 'Goes back to the previous page.', 'Browser', C);
  m('Meta+]', 'Forward', 'Goes forward again after going back.', 'Browser');
  m('Meta+Y', 'History', 'Opens your browsing history (Chrome).', 'Browser');
  m('Shift+Meta+J', 'Downloads', 'Opens your downloads (Chrome).', 'Browser');
  m('Shift+Meta+Backspace', 'Clear browsing data', 'Opens the dialog to clear history, cookies and cache (Chrome).', 'Browser');

  /* ---- Text formatting ----------------------------------------------- */
  pair('B', 'Bold', 'Turns bold on or off for the selected text.', 'Format', C);
  pair('U', 'Underline / View source', 'In documents, underlines the selected text. In Chrome on Windows, Ctrl+U shows the page’s HTML source.', 'Format', C);
  pair('K', 'Insert link', 'Adds a hyperlink to the selected text. In some apps it opens a command palette.', 'Format', C);
  pair('Shift+7', 'Numbered list', 'Starts or removes a numbered list (Google Docs).', 'Format');
  pair('Shift+8', 'Bulleted list', 'Starts or removes a bulleted list (Google Docs).', 'Format');
  pair('\\', 'Clear formatting', 'Removes bold, italics, colours and other formatting (Google Docs).', 'Format');
  w('Ctrl+Shift+.', 'Bigger text', 'Increases the font size of the selected text (Word, Google Docs).', 'Format');
  w('Ctrl+Shift+,', 'Smaller text', 'Decreases the font size of the selected text (Word, Google Docs).', 'Format');
  m('Shift+Meta+,', 'Smaller text', 'Decreases the font size of the selected text (Pages, Google Docs).', 'Format');
  w('Ctrl+I', 'Italic', 'Turns italic on or off for the selected text.', 'Format', C);
  w('Ctrl+R', 'Reload / Align right', 'In browsers, reloads the page. In Word and Docs, aligns text right.', 'Browser');
  w('Ctrl+Space', 'Clear character formatting', 'Removes character formatting from the selection (Word).', 'Format');

  /* ---- View & zoom ---------------------------------------------------- */
  pair('=', 'Zoom in', 'Makes the page or document bigger. Great for projecting in class.', 'View', C);
  pair('-', 'Zoom out', 'Makes the page or document smaller.', 'View', C);
  pair('0', 'Reset zoom', 'Returns to 100% zoom.', 'View', C);
  w('F11', 'Full screen', 'Toggles full-screen mode in browsers and many apps.', 'View', C);
  m('Ctrl+Meta+F', 'Full screen', 'Toggles full-screen mode for the current window.', 'View', C);
  m('Shift+Meta+.', 'Bigger text / Show hidden files', 'In documents, increases the font size (Pages, Google Docs). In Finder and file dialogs, shows or hides hidden files.', 'View');

  /* ---- System & windows ---------------------------------------------- */
  w('Alt+Tab', 'Switch app', 'Cycles between open windows. Keep Alt held and tap Tab to move along.', 'System', COS);
  w('Alt+Shift+Tab', 'Switch app (backwards)', 'Cycles between open windows in reverse order.', 'System', OS);
  w('Alt+F4', 'Close app / window', 'Closes the active window. On the desktop it opens the shut-down dialog.', 'System', COS);
  w('Alt+Space', 'Window menu', 'Opens the window menu (restore, move, size, minimise, maximise, close).', 'System', OS);
  w('Meta+D', 'Show desktop', 'Hides all windows to show the desktop. Press again to bring them back.', 'System', COS);
  w('Meta+E', 'File Explorer', 'Opens a new File Explorer window.', 'System', COS);
  w('Meta+L', 'Lock computer', 'Locks your account immediately. Use it whenever you leave a device.', 'System', COS);
  w('Meta+Shift+S', 'Snipping Tool', 'Opens the screenshot overlay so you can capture part of the screen.', 'System', COS);
  w('Meta+PrintScreen', 'Save screenshot', 'Captures the whole screen and saves it to Pictures › Screenshots.', 'System', OS);
  w('Alt+PrintScreen', 'Screenshot active window', 'Copies an image of just the active window to the clipboard.', 'System', OS);
  w('Meta+I', 'Settings', 'Opens Windows Settings.', 'System', OS);
  w('Meta+A', 'Quick settings', 'Opens quick settings for Wi-Fi, volume and brightness.', 'System', OS);
  w('Meta+N', 'Notifications', 'Opens the notification centre and calendar.', 'System', OS);
  w('Meta+R', 'Run dialog', 'Opens the Run box to launch a program by name.', 'System', OS);
  w('Meta+X', 'Power user menu', 'Opens the quick-link menu (Device Manager, Terminal, Task Manager and more).', 'System', OS);
  w('Meta+Tab', 'Task View', 'Shows all open windows and virtual desktops.', 'System', OS);
  w('Meta+P', 'Projector / display mode', 'Chooses how to use a second screen or classroom projector (duplicate, extend, second screen only).', 'System', COS);
  w('Meta+K', 'Cast to a display', 'Connects to a wireless display or audio device.', 'System', OS);
  w('Meta+M', 'Minimise all', 'Minimises every window.', 'System', OS);
  w('Meta+ArrowLeft', 'Snap window left', 'Snaps the window to the left half of the screen.', 'System', COS);
  w('Meta+ArrowRight', 'Snap window right', 'Snaps the window to the right half of the screen.', 'System', COS);
  w('Meta+ArrowUp', 'Maximise window', 'Makes the window fill the screen.', 'System', OS);
  w('Meta+ArrowDown', 'Restore / minimise window', 'Restores a maximised window, or minimises it.', 'System', OS);
  w('Ctrl+Meta+D', 'New virtual desktop', 'Creates a new virtual desktop.', 'System', OS);
  w('Ctrl+Meta+ArrowLeft', 'Previous virtual desktop', 'Switches to the virtual desktop on the left.', 'System', OS);
  w('Ctrl+Meta+ArrowRight', 'Next virtual desktop', 'Switches to the virtual desktop on the right.', 'System', OS);
  w('Meta+Space', 'Switch input language', 'Changes the keyboard language or layout (for example English and Thai).', 'System', OS);
  w('Meta+G', 'Game Bar', 'Opens the Xbox Game Bar (screen recording and performance).', 'System', OS);
  w('Ctrl+Alt+Delete', 'Security options', 'Opens the secure screen to lock, switch user, sign out or open Task Manager.', 'System', COS);
  w('Ctrl+Shift+Escape', 'Task Manager', 'Opens Task Manager directly, handy when an app freezes.', 'System', COS);
  w('Shift+F10', 'Context menu', 'Opens the right-click menu for the selected item.', 'System');
  m('Meta+Tab', 'Switch app', 'Cycles between open apps. Keep ⌘ held and tap Tab to move along.', 'System', COS);
  m('Shift+Meta+Tab', 'Switch app (backwards)', 'Cycles between open apps in reverse order.', 'System', OS);
  m('Meta+`', 'Switch window in app', 'Cycles between the windows of the app you’re using.', 'System', OS);
  m('Alt+Meta+Escape', 'Force Quit', 'Opens the Force Quit window, handy when an app freezes.', 'System', COS);
  m('Ctrl+Meta+Q', 'Lock screen', 'Locks your Mac immediately. Use it whenever you leave a device.', 'System', COS);
  m('Shift+Meta+Q', 'Log out', 'Logs out of your user account after asking to confirm.', 'System', OS);
  m('Shift+Meta+3', 'Screenshot: whole screen', 'Saves a picture of the whole screen to the desktop.', 'System', COS);
  m('Shift+Meta+4', 'Screenshot: selection', 'Turns the pointer into crosshairs so you can capture part of the screen.', 'System', COS);
  m('Shift+Meta+5', 'Screenshot & recording tools', 'Opens the toolbar for screenshots and screen recording.', 'System', COS);
  m('Ctrl+Shift+Meta+4', 'Copy selection screenshot', 'Captures part of the screen straight to the clipboard.', 'System', OS);
  m('Ctrl+ArrowUp', 'Mission Control', 'Shows all open windows and desktops (Spaces).', 'System', OS);
  m('Ctrl+ArrowDown', 'App windows', 'Shows all windows of the current app.', 'System', OS);
  m('Ctrl+ArrowLeft', 'Previous desktop', 'Moves to the desktop (Space) on the left.', 'System', OS);
  m('Ctrl+ArrowRight', 'Next desktop', 'Moves to the desktop (Space) on the right.', 'System', OS);
  m('Alt+Meta+D', 'Show / hide Dock', 'Toggles Dock auto-hide.', 'System', OS);
  m('Shift+Meta+A', 'Applications folder', 'Opens the Applications folder in Finder.', 'System');
  m('Shift+Meta+D', 'Desktop folder', 'Opens the Desktop folder in Finder.', 'System');

  /* ---- Accessibility -------------------------------------------------- */
  w('Meta+=', 'Magnifier: zoom in', 'Starts Windows Magnifier and zooms in on the screen.', 'Accessibility', COS);
  w('Meta+-', 'Magnifier: zoom out', 'Zooms Windows Magnifier out.', 'Accessibility', OS);
  w('Meta+Escape', 'Close Magnifier', 'Turns off Windows Magnifier.', 'Accessibility', OS);
  w('Ctrl+Meta+Enter', 'Narrator', 'Turns the Narrator screen reader on or off.', 'Accessibility', OS);
  w('Meta+U', 'Accessibility settings', 'Opens Windows accessibility settings.', 'Accessibility', OS);
  w('Ctrl+Meta+C', 'Colour filters', 'Turns colour filters on or off (if enabled in Settings).', 'Accessibility', OS);
  m('Alt+Meta+F5', 'Accessibility shortcuts', 'Opens the macOS accessibility shortcuts panel.', 'Accessibility', OS);
  m('Meta+F5', 'VoiceOver', 'Turns the VoiceOver screen reader on or off.', 'Accessibility', OS);
  m('Alt+Meta+8', 'Zoom on / off', 'Turns screen zoom on or off (if enabled in Accessibility settings).', 'Accessibility', OS);
  m('Alt+Meta+=', 'Zoom in (screen)', 'Zooms the whole screen in (if Zoom is enabled).', 'Accessibility', OS);
  m('Alt+Meta+-', 'Zoom out (screen)', 'Zooms the whole screen out (if Zoom is enabled).', 'Accessibility', OS);

  /* ---- Developer tools ----------------------------------------------- */
  w('Ctrl+Shift+I', 'Developer tools', 'Opens the browser DevTools panel.', 'DevTools');
  w('Ctrl+Shift+J', 'JavaScript console', 'Opens DevTools on the Console tab.', 'DevTools');
  w('Ctrl+Shift+C', 'Inspect element', 'Opens DevTools in element-picking mode.', 'DevTools');
  m('Alt+Meta+I', 'Developer tools', 'Opens the browser DevTools panel.', 'DevTools');
  m('Alt+Meta+J', 'JavaScript console', 'Opens DevTools on the Console tab.', 'DevTools');
  m('Alt+Meta+C', 'Inspect element', 'Opens DevTools in element-picking mode.', 'DevTools');
  m('Alt+Meta+U', 'View page source', 'Shows the page’s HTML source (Chrome).', 'DevTools');

  /* ---- Single keys (no modifiers) ------------------------------------ */
  const SINGLE = {
    Escape: ['Escape', 'Closes menus and dialogs, or cancels what you’re doing.'],
    Tab: ['Tab', 'Moves focus to the next button, link or field. In documents it indents.'],
    CapsLock: ['Caps Lock', 'Types every letter in capitals until you press it again. Shift then gives lowercase.'],
    Backspace: ['Backspace', 'Deletes the character before the cursor.', 'Delete (⌫)', 'Deletes the character before the cursor. Mac keyboards label this key "delete".'],
    Enter: ['Enter', 'Confirms, submits or starts a new line.', 'Return', 'Confirms, submits or starts a new line.'],
    Space: ['Space bar', 'Types a space, presses a focused button or scrolls the page down.'],
    Insert: ['Insert', 'Switches between inserting and overtyping text in some apps.'],
    Delete: ['Delete', 'Deletes the character after the cursor, or the selected item.', 'Forward delete (⌦)', 'Deletes the character after the cursor. On Mac laptops use fn + delete.'],
    Home: ['Home', 'Moves to the start of the line, or the top of the page.'],
    End: ['End', 'Moves to the end of the line, or the bottom of the page.'],
    PageUp: ['Page Up', 'Scrolls up by one screen.'],
    PageDown: ['Page Down', 'Scrolls down by one screen.'],
    ArrowUp: ['Arrow up', 'Moves up one line or item.'],
    ArrowDown: ['Arrow down', 'Moves down one line or item.'],
    ArrowLeft: ['Arrow left', 'Moves left one character or item.'],
    ArrowRight: ['Arrow right', 'Moves right one character or item.'],
    PrintScreen: ['Print Screen', 'Captures the screen. On Windows 11 it opens the Snipping Tool by default.'],
    ScrollLock: ['Scroll Lock', 'A legacy key. In Excel it makes the arrow keys scroll instead of moving the cell.'],
    Pause: ['Pause / Break', 'A legacy key, still used to pause some console programs.'],
    ContextMenu: ['Menu key', 'Opens the right-click menu for the focused item.'],
    NumLock: ['Num Lock', 'Switches the number pad between digits and navigation keys.'],
    F1: ['F1 · Help', 'Opens help for the current app.', 'F1', 'Lowers screen brightness on most Macs. Hold fn for F1.'],
    F2: ['F2 · Rename', 'Renames the selected file, or edits the active spreadsheet cell.', 'F2', 'Raises screen brightness on most Macs. Hold fn for F2.'],
    F3: ['F3 · Find next', 'Finds the next match in browsers and File Explorer.', 'F3', 'Opens Mission Control on most Macs. Hold fn for F3.'],
    F4: ['F4 · Repeat / address list', 'Repeats the last action in Office; in Excel, toggles $ references.', 'F4', 'Opens Spotlight or Launchpad on most Macs. Hold fn for F4.'],
    F5: ['F5 · Refresh', 'Reloads the page, or starts a slideshow in PowerPoint.', 'F5', 'Dictation or keyboard backlight on most Macs. Hold fn for F5.'],
    F6: ['F6 · Cycle panes', 'Moves focus between the address bar, page and other panes.', 'F6', 'Do Not Disturb or backlight on most Macs. Hold fn for F6.'],
    F7: ['F7 · Spelling / caret browsing', 'Runs the spell checker in Office, or turns on caret browsing in browsers.', 'F7', 'Previous track on most Macs. Hold fn for F7.'],
    F8: ['F8', 'Extends selection in Word; used for start-up options on older PCs.', 'F8', 'Play / pause on most Macs. Hold fn for F8.'],
    F9: ['F9', 'Updates fields in Word, recalculates in Excel.', 'F9', 'Next track on most Macs. Hold fn for F9.'],
    F10: ['F10 · Menu bar', 'Shows the menu bar or ribbon key tips in many apps.', 'F10', 'Mute on most Macs. Hold fn for F10.'],
    F11: ['F11 · Full screen', 'Toggles full-screen mode in browsers.', 'F11', 'Volume down on most Macs. Hold fn for F11.'],
    F12: ['F12 · DevTools / Save as', 'Opens browser developer tools, or Save As in Office.', 'F12', 'Volume up on most Macs. Hold fn for F12.']
  };

  window.KTM_SHORTCUTS = { win, mac, SINGLE };
})();
