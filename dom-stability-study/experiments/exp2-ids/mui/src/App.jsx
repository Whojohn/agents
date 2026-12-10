// MUI components WITHOUT manually supplied ids, to see which ids MUI generates on its own.
// ?extra=1 inserts one extra id-using component (TextField, whose input id comes from useId) BEFORE the measured components.
import { useState } from 'react';
import { Button, Menu, MenuItem, List, ListItemButton, ListItemText, Collapse, Tabs, Tab, TextField, Box } from '@mui/material';

function Dropdown() {
  const [anchor, setAnchor] = useState(null);
  const close = () => setAnchor(null);
  return (
    <div>
      <Button variant="contained" aria-haspopup="true" aria-expanded={anchor ? 'true' : undefined} onClick={(e) => setAnchor(e.currentTarget)}>Actions</Button>
      <Menu anchorEl={anchor} open={!!anchor} onClose={close}>
        <MenuItem onClick={close}>Edit</MenuItem>
        <MenuItem onClick={close}>Duplicate</MenuItem>
        <MenuItem onClick={close}>Archive</MenuItem>
      </Menu>
    </div>
  );
}

function SideMenu() {
  const [open, setOpen] = useState(false);
  return (
    <List component="nav" aria-label="Side menu" sx={{ width: 220 }}>
      <ListItemButton selected><ListItemText primary="Dashboard" /></ListItemButton>
      <ListItemButton><ListItemText primary="Orders" /></ListItemButton>
      <ListItemButton onClick={() => setOpen(!open)}><ListItemText primary="Customers" /></ListItemButton>
      <Collapse in={open} timeout={0} unmountOnExit>
        <List component="div" disablePadding>
          <ListItemButton sx={{ pl: 4 }}><ListItemText primary="Active" /></ListItemButton>
          <ListItemButton sx={{ pl: 4 }}><ListItemText primary="Archived" /></ListItemButton>
        </List>
      </Collapse>
      <ListItemButton><ListItemText primary="Reports" /></ListItemButton>
      <ListItemButton><ListItemText primary="Settings" /></ListItemButton>
    </List>
  );
}

function PageTabs() {
  const [v, setV] = useState(0);
  return (
    <Box>
      <Tabs value={v} onChange={(_, n) => setV(n)}>
        <Tab label="Overview" /><Tab label="Details" /><Tab label="History" />
      </Tabs>
      <div role="tabpanel">{['Overview', 'Details', 'History'][v]} content</div>
    </Box>
  );
}

export default function App() {
  const extra = new URLSearchParams(location.search).has('extra');
  const [showTabs, setShowTabs] = useState(true); // toggled twice by the capture to simulate a remount (route change)
  return (
    <div>
      <button type="button" data-exp-toggle onClick={() => setShowTabs((s) => !s)}>Toggle tabs</button>
      {extra && <div data-exp-region="extra"><TextField label="Email" size="small" /></div>}
      <div data-exp-region="main">
        <Dropdown />
        <SideMenu />
        {showTabs && <PageTabs />}
      </div>
    </div>
  );
}
