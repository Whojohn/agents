// IDENTICAL in exp3-upgrade/mui7 and mui9.
import { AppBar, Toolbar, Typography, Tabs, Tab, Drawer, List, ListItemButton, ListItemText, Collapse, Button } from '@mui/material';

const item = (label, extra = {}) => <ListItemButton key={label} {...extra}><ListItemText primary={label} /></ListItemButton>;

export default function App() {
  return (
    <div>
      <div data-exp-region="topnav">
        <AppBar position="static">
          <Toolbar>
            <Typography variant="h6" component="span" sx={{ mr: 3 }}>Acme</Typography>
            <Tabs value={0} textColor="inherit" indicatorColor="secondary" aria-label="Top navigation">
              <Tab label="Home" /><Tab label="Products" /><Tab label="Pricing" /><Tab label="About" />
            </Tabs>
          </Toolbar>
        </AppBar>
      </div>
      <div style={{ display: 'flex' }}>
        <div data-exp-region="sidemenu">
          <Drawer variant="permanent" sx={{ width: 220, '& .MuiDrawer-paper': { width: 220, position: 'relative' } }}>
            <List component="nav" aria-label="Side menu">
              {item('Dashboard', { selected: true })}
              {item('Orders')}
              {item('Customers')}
              <Collapse in timeout="auto">
                <List component="div" disablePadding>
                  {item('Active', { sx: { pl: 4 } })}
                  {item('Archived', { sx: { pl: 4 } })}
                </List>
              </Collapse>
              {item('Reports')}
              {item('Settings')}
            </List>
          </Drawer>
        </div>
        <div data-exp-region="content" style={{ padding: 24 }}>
          <Button variant="contained">Save</Button>
          <Button variant="outlined">Cancel</Button>
          <Button variant="contained" color="error">Delete</Button>
        </div>
      </div>
    </div>
  );
}
