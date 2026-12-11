import React from 'react'
import { createRoot } from 'react-dom/client'
import { AppBar, Toolbar, Button, Menu, MenuItem, Drawer, List, ListItemButton, ListItemIcon, ListItemText, Collapse, Tabs, Tab, Box, SvgIcon } from '@mui/material'

const SearchIcon = (p) => <SvgIcon {...p}><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14"/></SvgIcon>
const HomeIcon = (p) => <SvgIcon {...p}><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></SvgIcon>

function App() {
  const [anchor, setAnchor] = React.useState(null)
  const [open, setOpen] = React.useState(false)
  const [tab, setTab] = React.useState(0)
  return (
    <div id="app-root">
      <AppBar position="static">
        <Toolbar>
          <Button color="inherit">Home</Button>
          <Button color="inherit" aria-haspopup="true" onClick={(e) => setAnchor(e.currentTarget)}>Products</Button>
          <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
            <MenuItem onClick={() => setAnchor(null)}>Phones</MenuItem>
            <MenuItem onClick={() => setAnchor(null)}>Laptops</MenuItem>
          </Menu>
          <Button color="inherit">Docs</Button>
          <Button color="inherit">About</Button>
        </Toolbar>
      </AppBar>
      <Box sx={{ display: 'flex' }}>
        <Drawer variant="permanent" sx={{ width: 240, '& .MuiDrawer-paper': { position: 'relative', width: 240 } }}>
          <List component="nav">
            <ListItemButton selected>
              <ListItemIcon><HomeIcon /></ListItemIcon>
              <ListItemText primary="Dashboard" />
            </ListItemButton>
            <ListItemButton onClick={() => setOpen(!open)}>
              <ListItemText primary="Team" />
              <span>{open ? '-' : '+'}</span>
            </ListItemButton>
            <Collapse in={open} timeout="auto" unmountOnExit>
              <List component="div" disablePadding>
                <ListItemButton sx={{ pl: 4 }}><ListItemText primary="Members" /></ListItemButton>
                <ListItemButton sx={{ pl: 4 }}><ListItemText primary="Roles" /></ListItemButton>
              </List>
            </Collapse>
            <ListItemButton><ListItemText primary="Settings" /></ListItemButton>
          </List>
        </Drawer>
        <Box sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button variant="contained">Primary</Button>
            <Button variant="outlined">Default</Button>
            <Button variant="outlined" startIcon={<SearchIcon />}>Search</Button>
          </Box>
          <Tabs value={tab} onChange={(e, v) => setTab(v)}>
            <Tab label="Tab A" /><Tab label="Tab B" /><Tab label="Tab C" />
          </Tabs>
          <Box sx={{ p: 1 }}>Content {['A', 'B', 'C'][tab]}</Box>
        </Box>
      </Box>
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
