import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alternativesFor } from './answersMatch.js';

export function CardSide({ card, side }) {
  const extra = alternativesFor(card, side);
  return (
    <Box sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}>
      {side === 'front' ? 'Front' : 'Back'}: {card[side]}
      {extra.length > 0 && (
        <Typography component="div" variant="caption" color="text.secondary">
          Also accepted: {extra.join(' · ')}
        </Typography>
      )}
    </Box>
  );
}

const columns = {
  display: 'grid', gap: 1.5,
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))',
};

export function CardForm({ card, onSave, onCancel }) {
  const [draft, setDraft] = useState(() => ({
    front: card?.front ?? '',
    back: card?.back ?? '',
    frontAlternatives: card ? alternativesFor(card, 'front').join('\n') : '',
    backAlternatives: card ? alternativesFor(card, 'back').join('\n') : '',
  }));
  const [saving, setSaving] = useState(false);
  const valid = draft.front.trim() && draft.back.trim();

  async function submit(event) {
    event.preventDefault();
    if (!valid || saving) return;
    const fields = { front: draft.front.trim(), back: draft.back.trim() };
    for (const side of ['front', 'back']) {
      const key = side + 'Alternatives';
      fields[key] = draft[key].split('\n');
      fields[key] = alternativesFor(fields, side);
    }
    setSaving(true);
    try {
      await onSave(fields);
      if (!card) setDraft({ front: '', back: '', frontAlternatives: '', backAlternatives: '' });
    } finally {
      setSaving(false);
    }
  }

  function field(name, label, multiline = false) {
    return (
      <TextField
        label={label}
        placeholder={multiline ? 'One answer per line' : label}
        size="small"
        multiline={multiline}
        minRows={multiline ? 2 : undefined}
        value={draft[name]}
        onChange={event => setDraft({ ...draft, [name]: event.target.value })}
        disabled={saving}
      />
    );
  }

  return (
    <Box component="form" onSubmit={submit} sx={{ width: '100%', mt: card ? 1 : 3 }}>
      <Box sx={columns}>{field('front', 'Front')}{field('back', 'Back')}</Box>
      <Box component="details" sx={{ my: 1.5 }}
        open={Boolean(card?.frontAlternatives?.length || card?.backAlternatives?.length)}>
        <Box component="summary" sx={{ cursor: 'pointer', color: 'primary.main' }}>
          Alternative answers
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ my: 1.5 }}>
          Enter one alternative per line. Questions use the main entry. Alternatives count
          only when answering on that side.
        </Typography>
        <Box sx={columns}>
          {field('frontAlternatives', 'Front alternatives', true)}
          {field('backAlternatives', 'Back alternatives', true)}
        </Box>
      </Box>
      <Button type="submit" variant="contained" disabled={!valid || saving}>
        {card ? 'Save' : 'Add Card'}
      </Button>
      {card && <Button onClick={onCancel} color="inherit" disabled={saving}>Cancel</Button>}
    </Box>
  );
}
