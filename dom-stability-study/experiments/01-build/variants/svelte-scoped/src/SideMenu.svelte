<script>
  const items = [
    { href: '#/dashboard', label: 'Dashboard' },
    { href: '#/orders', label: 'Orders', current: true },
    { href: '#/customers', label: 'Customers' },
    { href: '#/reports', label: 'Reports' },
    { href: '#/settings', label: 'Settings' },
  ];
</script>

<aside data-testid="sidemenu" class="sidemenu">
  <nav class="menu" id="side-nav" aria-label="Sidebar">
    <ul class="list">
      {#each items as i (i.href)}
        <li class="item">
          <a class="link" class:active={i.current} href={i.href} aria-current={i.current ? 'page' : undefined}>{i.label}</a>
        </li>
      {/each}
    </ul>
  </nav>
</aside>

<style>
  .sidemenu {
    width: 200px;
    padding: 16px 0;
    background-color: #f9fafb;
    border-right: 1px solid #e5e7eb;
  }
  .menu {
    display: block;
  }
  .list {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .item {
    margin: 0;
  }
  .link {
    display: block;
    padding: 8px 16px;
    color: #374151;
    text-decoration: none;
  }
  .active {
    color: #1d4ed8;
    background-color: #dbeafe;
    font-weight: 600;
  }
</style>
