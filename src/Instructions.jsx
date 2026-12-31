import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

function Topic({ title, open, children }) {
  return (
    <Box component="details" open={open} sx={{
      '& + details': { borderTop: 1, borderColor: 'divider' },
      '&[open] svg': { transform: 'rotate(180deg)' },
    }}>
      <Box component="summary" sx={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        cursor: 'pointer', color: 'primary.main', fontWeight: 600, py: 1.75,
        '&::-webkit-details-marker': { display: 'none' },
      }}>
        {title}
        <ExpandMoreIcon />
      </Box>
      <Box sx={{
        typography: 'body2', lineHeight: 1.6, pb: 2, overflowWrap: 'anywhere',
        '& p, & ol': { m: 0 }, '& ol': { pl: 2.5 },
        '& p + p, & li + li': { mt: 1 }, '& code': { color: 'primary.light' },
      }}>
        {children}
      </Box>
    </Box>
  );
}

export default function Instructions() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Button variant="outlined" startIcon={<HelpOutlineIcon />} sx={{ ml: 'auto' }}
        aria-haspopup="dialog" onClick={() => setOpen(true)}>
        Instructions
      </Button>
      <Dialog open={open} onClose={close} fullWidth maxWidth="sm" aria-labelledby="instructions-title">
        <DialogTitle id="instructions-title">Instructions</DialogTitle>
        <DialogContent dividers sx={{ py: 0 }}>
          <Topic title="Study your first deck" open>
            <ol>
              <li>Choose a category or enter a new category name and select <strong>Add</strong>.</li>
              <li>Select <strong>Study</strong> beside an existing deck to start right away.
                To make your own, enter a deck name and select <strong>Add</strong>.</li>
              <li>Select the deck name to edit it. Enter a prompt on the <strong>Front</strong> and
                its answer on the <strong>Back</strong>, then select <strong>Add Card</strong>.</li>
              <li>Use the category name above the editor to return to your decks.
                Select <strong>Study</strong> beside your deck.</li>
            </ol>
          </Topic>
          <Topic title="Choose a direction and check answers">
            <p>In the deck editor, <strong>Ask Backside</strong> shows the front and asks for the back.
              <strong> Ask Frontside</strong> reverses this. <strong>Ask Both</strong> randomly picks
              one direction per card.</p>
            <p>Type your answer and press <strong>Enter</strong> or <strong>Submit</strong>.
              Capitalization, spaces at either end and a final sentence period are optional.
              Accents and spaces between words matter.</p>
            <p>A correct answer clears the card. After a miss, review the highlighted words,
              then press <strong>Continue</strong> or <strong>Enter</strong> to put the card back
              in the queue. Use <strong>Pass</strong> before submitting to revisit it without
              recording an attempt.</p>
            <p><strong>Finish the session to save your results.</strong> Each card must be answered correctly once.</p>
          </Topic>
          <Topic title="Accept several answers for one card">
            <p>Expand <strong>Alternative answers</strong> in the card editor. Add one answer
              per line on the side you will type. Questions always show the main entry.</p>
            <p>Start a line with <code>=</code> to combine variations. Brackets make text
              optional. Parentheses with a vertical bar offer a choice.</p>
            <p><code>=I [really] (love|like) this book.</code></p>
            <p>Both “I like this book” and “I really love this book” earn full credit.
              Open the preview under the field to see all four answers this line accepts.</p>
            <p>Use <code>[(really|truly)]</code> for an optional choice or <code>colo[u]r</code> for
              an optional letter within an expression. When feedback uses an expression,
              it includes optional text and shows the first choice.</p>
          </Topic>
          <Topic title="Read scores and build a workout">
            <p><strong>Seen</strong> counts submitted attempts, including retries.
              <strong> Correct</strong> counts successes. <strong>Score</strong> gives more
              weight to recall after a break. A first correct answer earns 0.10.</p>
            <p>After studying, go to <strong>Categories</strong> and find <strong>Workouts</strong>.
              Select <strong>Create Collection</strong>, name it, choose decks and select
              <strong> Create</strong>. You get up to 20 previously studied cards with the
              lowest scores. Create a new workout to refresh the selection.</p>
          </Topic>
          <Topic title="Back up or transfer your cards">
            <p>Open the menu beside <strong>Study Cards</strong>. Choose <strong>Save Table as</strong> to
              save a JSON file with your cards and progress. Use <strong>Load Table</strong> to
              open it on another device. Browser and Windows data stay separate.</p>
            <p><strong>Browser:</strong> Loading a table replaces the data in this browser profile.
              Save a backup first.</p>
            <p><strong>Windows:</strong> If you keep your cards in a separate file, open it each
              time you launch the app. Further saves update that file during this run.</p>
          </Topic>
        </DialogContent>
        <DialogActions>
          <Button onClick={close}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
