<script setup>
const links = [
  { href: '#/', label: 'Home', current: true },
  { href: '#/products', label: 'Products' },
  { href: '#/pricing', label: 'Pricing' },
  { href: '#/docs', label: 'Docs' },
];
</script>

<template>
  <header class="topnav">
    <a class="brand" href="#/">Acme</a>
    <nav class="nav" id="main-nav" aria-label="Main">
      <ul class="list">
        <li v-for="l in links" :key="l.href" class="item">
          <a :class="['link', { current: l.current }]" :href="l.href" :aria-current="l.current ? 'page' : undefined">{{ l.label }}</a>
        </li>
      </ul>
    </nav>
    <button type="button" class="button" data-testid="topnav-signin">Sign in</button>
  </header>
</template>

<style scoped>
.topnav {
  display: flex;
  align-items: center;
  gap: 24px;
  height: 56px;
  padding: 0 16px;
  background-color: #111827;
  color: #f9fafb;
}
.brand {
  font-weight: 700;
  color: inherit;
  text-decoration: none;
}
.nav {
  flex: 1;
}
.list {
  display: flex;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.item {
  margin: 0;
}
.link {
  color: #d1d5db;
  text-decoration: none;
}
.current {
  color: #ffffff;
  font-weight: 600;
  border-bottom: 2px solid #60a5fa;
}
.button {
  padding: 6px 12px;
  border: 0;
  border-radius: 4px;
  background-color: #2563eb;
  color: #ffffff;
  cursor: pointer;
}
</style>
