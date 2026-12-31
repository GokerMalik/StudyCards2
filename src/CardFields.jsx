import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alternativesFor, analyzeAlternatives } from './answersMatch.js';

export function CardSide({ card, side }) {
  const extra = alternativesFor(card, side);
  return (
    <Box sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}>
      {side === 'front' ? 'Front' : 'Back'}: {card[side]}
      {extra.length > 0 && (
        <Typography component="div" variant="caption" color="text.secondary">
          {extra.some(line => line.startsWith('=')) ? 'Answer rules' : 'Also accepted'}: {extra.join(' · ')}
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
  const front = analyzeAlternatives({ ...draft, frontAlternatives: draft.frontAlternatives.split('\n') }, 'front');
  const back = analyzeAlternatives({ ...draft, backAlternatives: draft.backAlternatives.split('\n') }, 'back');
  const valid = draft.front.trim() && draft.back.trim() && !front.errors.length && !back.errors.length;

  async function submit(event) {
    event.preventDefault();
    if (!valid || saving) return;
    const fields = {
      front: draft.front.trim(), back: draft.back.trim(),
      frontAlternatives: front.lines, backAlternatives: back.lines,
    };
    setSaving(true);
    try {
      await onSave(fields);
      if (!card) setDraft({ front: '', back: '', frontAlternatives: '', backAlternatives: '' });
    } finally {
      setSaving(false);
    }
  }

  function field(name, label, analysis) {
    const multiline = Boolean(analysis);
    return (
      <TextField
        label={label}
        placeholder={multiline ? 'One answer per line' : label}
        size="small"
        multiline={multiline}
        error={Boolean(analysis?.errors.length)}
        helperText={analysis?.errors[0]}
        fullWidth
        minRows={multiline ? 2 : undefined}
        value={draft[name]}
        onChange={event => setDraft({ ...draft, [name]: event.target.value })}
        disabled={saving}
      />
    );
  }

  function alternatives(side, label, analysis) {
    return (
      <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
        {field(side + 'Alternatives', label + ' alternatives', analysis)}
        {analysis.lines.some(line => line.startsWith('=')) && !analysis.errors.length && (
          <Box component="details" sx={{ mt: 1 }}>
            <Box component="summary" sx={{ cursor: 'pointer', color: 'primary.main' }}>
              Preview {label.toLowerCase()} answers ({analysis.variants.length + Number(Boolean(draft[side].trim()))})
            </Box>
            <Box component="ul" sx={{ pl: 3, my: 1, maxHeight: 200, overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
              {draft[side].trim() && <li>{draft[side].trim()} (main)</li>}
              {analysis.variants.map(({ text }) => <li key={text}>{text}</li>)}
            </Box>
          </Box>
        )}
      </Box>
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
          Enter one answer per line. Questions use the main entry. Start a line with
          {' '}<code>=</code> for optional text or choices, e.g. <code>=I [really] (love|like) this book.</code>
          {' '}Feedback includes optional text and uses the first choice.
        </Typography>
        <Box sx={columns}>
          {alternatives('front', 'Front', front)}
          {alternatives('back', 'Back', back)}
        </Box>
      </Box>
      <Button type="submit" variant="contained" disabled={!valid || saving}>
        {card ? 'Save' : 'Add Card'}
      </Button>
      {card && <Button onClick={onCancel} color="inherit" disabled={saving}>Cancel</Button>}
    </Box>
  );
}
