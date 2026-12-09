/**
 * Generates randomized, non-semantic input attributes that suppress mobile keyboard
 * autofill strips (Android Chrome/Gboard, iOS Safari) and password manager popups.
 */
export function createNoAutofillProps(prefix = 'fld') {
  const token = `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
  return {
    id: token,
    name: token,
    autoComplete: `nope-${token}`,
    autoCorrect: 'off' as const,
    autoCapitalize: 'off' as const,
    spellCheck: false,
    'aria-autocomplete': 'none' as const,
    'data-lpignore': 'true',
    'data-1p-ignore': 'true',
    'data-bwignore': 'true',
    'data-form-type': 'other',
  };
}
